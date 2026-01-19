<script setup>
definePageMeta({
    layout: 'staff',
});
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.

import { useMemberStore } from '@/stores/memberStore';
import { loadStripe } from '@stripe/stripe-js';
import 'flag-icons/css/flag-icons.min.css';

import { fetchMemberSetupIntentByStaff } from '@/utils/staff/memberUtils'
import { setMemberDefaultPaymentMethodByStaff,detachMemberPaymentMethodByStaff,fetchMemberPaymentMethodsByStaff  } from '@/utils/staff/billingUtils'
import { fetchUserInfoByStaff } from '@/utils/staff/userUtils'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allBirthdays = ref([])
const selectedGymBirthdays = ref([])

const memberStore = useMemberStore();
// Additional placeholders, if needed
const gyms = ref(null)
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const gymsMembers = ref('')
const userInfo = ref('')
const selectedMember = ref('')
const addPaymentSection = ref(false)
const bankElement = ref(null);
const clientSecret = ref(null);
const stripe = ref(null);
const elements = ref(null);
const cardElement = ref(null);
const loading = ref(false);
const selectedCardType = ref('credit')
const success = ref(false);

const PUBLISHABLE = config.public.STRIPE_PUBLISHABLE_KEY;

const defaultPaymentMethodId = ref(null);
const paymentMethods = ref([]);
// -------------

// -------------
// 1) Fetch Oldest Students
// -------------

const brandIcons = {
    visa: '../_nuxt/assets/img/cards/visa.svg',
    mastercard: '../_nuxt/assets/img/cards/mastercard.svg',
    amex: '../_nuxt/assets/img/cards/amex.svg',
    discover: '../_nuxt/assets/img/cards/discover.svg',
    diners: '../_nuxt/assets/img/cards/diners.svg',
    unionpay: '../_nuxt/assets/img/cards/unionpay.svg',
    // …
};
function getBrandIcon(brand) {
    return brandIcons[brand.toLowerCase()] || '/icons/card.svg';
}

async function loadPaymentMethods() {
    const staffToken = getToken();
    if (!selectedMember.value) {
        alert('Please login again from your link (773)')
        reloadNuxtApp({
            path: "/",
            ttl: 1000,
        });
        return;
    } else {
        // console.log('Current member from store:', selectedMember.value);
    }
    const memberPaymentMethodsResponse =
        await fetchMemberPaymentMethodsByStaff(staffToken, selectedMember?.value?.memberId, API_BASE_URL);
    //console.log('data',memberPaymentMethodsResponse.default)
    if (memberPaymentMethodsResponse) {

        paymentMethods.value = memberPaymentMethodsResponse.methods;
        defaultPaymentMethodId.value = memberPaymentMethodsResponse.default;
        //console.log('paymentMethods', paymentMethods.value)
        //console.log('defaultPaymentMethodId', defaultPaymentMethodId.value)
    } else {
        console.error('Error loading methods:', message);
    }
}

async function onDelete(pmId) {
    const staffToken = getToken();
    const { success, message } = await detachMemberPaymentMethodByStaff(staffToken, pmId, selectedMember.value.memberId, API_BASE_URL);
    if (success) {
        await loadPaymentMethods();
    } else {
        alert('Delete failed: ' + message);
    }
}

async function onSetDefault(pmId) {
    const staffToken = getToken();
    const { success, message } = await setMemberDefaultPaymentMethodByStaff(staffToken, pmId, selectedMember.value.memberId, API_BASE_URL);
    if (success) {
        defaultPaymentMethodId.value = pmId;
    } else {
        alert('Set default failed: ' + message);
    }
}
const loadAccountInfo = async () => {
    try {

        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            alert('Please login again from your link (7743)')
        reloadNuxtApp({
            path: "/",
            ttl: 1000,
        });
        return;
        }
        const membersResponse = await fetchMembersByStaff(staffToken)
        const userResponse = await fetchUserInfoByStaff(staffToken, API_BASE_URL)
        const received = await fetchGymsInfoByStaff(staffToken)
        userInfo.value = userResponse.data
        gymsMembers.value = membersResponse.data;
        gyms.value = received.data
        //console.log('userInfo', userInfo.value)
        //console.log('selected.value', selected.value)
        // Filter by gym


        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading payment methods:", err)
    }
}

function toggleAddPaymentSection() {
    addPaymentSection.value = !addPaymentSection.value;
}


onMounted(async () => {
    selectedMember.value = memberStore.currentMember
    if (!selectedMember.value) {
        alert("No member selected");
        router.push('/staff/staffMembers');
        return
    } else {
        //console.log('Current member from store:', selectedMember.value);
    }

    await loadAccountInfo()
    await initStripe()
    await loadPaymentMethods()
})
const getToken = () => localStorage.getItem('staffToken');
async function initStripe() {
    try {
        const staffToken = localStorage.getItem('staffToken')
        // 1a) Create or reuse a Stripe Customer & SetupIntent on your backend

        const csResponse = await fetchMemberSetupIntentByStaff(staffToken, selectedMember.value.memberId, API_BASE_URL);
        //console.log('rcsResponse',csResponse)

        if (!csResponse) {
            throw new Error(message || 'Could not get SetupIntent');
        }

        clientSecret.value = csResponse.clientSecret;
        //console.log('clientSecret',clientSecret)
        // 1b) Mount Stripe Elements
        stripe.value = await loadStripe(PUBLISHABLE, {
            stripeAccount: csResponse.stripeConnectAccount
        });
        elements.value = stripe.value.elements();
        cardElement.value = elements.value.create('card', {
            hidePostalCode: true
        });
        bankElement.value = elements.value.create('auBankAccount');
        bankElement.value.mount('#bank-element');
        cardElement.value.mount('#card-element');
    } catch (e) {
        error.value = e.message || 'Failed to initialize payment form.';
    }
}

async function saveCard() {
    const staffToken = localStorage.getItem('staffToken')
    if (!stripe.value || !clientSecret.value) return;
    loading.value = true;
    error.value = '';
    //console.log('clientSecret', clientSecret)
    try {

        const { setupIntent, error: stripeError } = await stripe.value.confirmCardSetup(
            clientSecret.value,
            {
                payment_method: {
                    card: cardElement.value,
                    billing_details: {
                        name: `${selectedMember.value.firstName} ${selectedMember.value.lastName}`,
                        email: selectedMember.value.email
                    }
                }
            }
        );
        console.log('error', error)
        if (stripeError) {
            error.value = stripeError.message;
        } else {
            const pmId = setupIntent.payment_method;
            // 2) immediately make it default
            const { success, message } = await setMemberDefaultPaymentMethodByStaff(staffToken, pmId, selectedMember.value.memberId, API_BASE_URL);
            if (success) {

            } else {
                alert('set default payment failed: ' + message);
            }
              alert('Added a new card successfully')
            await loadPaymentMethods();
            toggleAddPaymentSection()
        }
    } catch (e) {
        error.value = e.message || 'An unexpected error occurred.';
    } finally {
        loading.value = false;
    }
}

async function saveBank() {
    const staffToken = localStorage.getItem('staffToken')
    if (!stripe.value || !clientSecret.value) return;
    loading.value = true;
    error.value = "";

    try {
        const { setupIntent, error: stripeError } = await stripe.value.confirmAuBecsDebitSetup(
            clientSecret.value,
            {
                payment_method: {
                    au_becs_debit: bankElement.value,
                    billing_details: {
                        name: userInfo.value.name,
                        email: userInfo.value.email
                    }
                    // you can also pass billing_details if you want:
                    // billing_details: { name: form.firstName + " " + form.lastName, email: form.email }
                },
            }
        );
        if (stripeError) {
            error.value = stripeError.message;
        } else {
            const pmId = setupIntent.payment_method;
            // 2) immediately make it default
            const { success, message } = await setMemberDefaultPaymentMethodByStaff(staffToken, pmId, selectedMember.value.memberId, API_BASE_URL);
            if (success) {
                await loadPaymentMethods();
            } else {
                alert('Delete failed: ' + message);
            }
            alert('Added a new debit account successfully')
            await loadPaymentMethods();
            toggleAddPaymentSection();
        }
    } catch (e) {
        error.value = e.message || "An unexpected error occurred.";
    } finally {
        loading.value = false;
    }
}
</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Your Payment Methods<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">Your saved payment methods are
                        below</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:credit-card" />
            </CardTitle>

        </CardHeader>
        <CardContent class="grid  max-h-[600px] overflow-y-auto text-sm">
            <div v-if="!paymentMethods.length" class="py-4 text-center text-gray-500">
                No saved cards.
            </div>

            <div v-for="pm in paymentMethods" :key="pm.id" class="flex items-center justify-between py-2">
                <!-- Left: Brand + last4 -->
                <div v-if="pm.type == 'card'" class="flex items-center space-x-2">
                    <img :src="getBrandIcon(pm.card.brand)" class="h-6" alt="" />
                    <span class="font-medium">
                        {{ pm.card.brand.charAt(0).toUpperCase() + pm.card.brand.slice(1) }}
                        •••• {{ pm.card.last4 }}
                    </span>
                    <div class="text-sm text-gray-500">
                        (Exp {{ pm.card.exp_month }}/{{ pm.card.exp_year }})
                    </div>
                </div>
                <div v-else-if="pm.type == 'au_becs_debit'" class="flex items-center space-x-2">
                    <Icon name="material-symbols:account-balance-rounded" size="15" class="text-black" />
                    <span class="font-medium">
                        •••• {{ pm.au_becs_debit.last4 }}
                    </span>
                    <div class="text-sm text-gray-500">
                        ({{ pm.billing_details.email }})
                    </div>
                </div>

                <!-- Middle: Expiry -->


                <!-- Right: Default tick / Set Default + Delete -->
                <div class="flex items-center space-x-2">
                    <template v-if="pm.id === defaultPaymentMethodId" class="text-green-800">
                        <!-- A green tick for the default one -->
                        <Icon name="material-symbols:check-circle-rounded" class="text-green-800" size="20" />
                    </template>
                    <template v-else>
                        <button class="text-white bg-blue-500 hover:underline text-xs p-1 rounded-md"
                            @click="onSetDefault(pm.id)">
                            Set Default
                        </button>
                    </template>
                    <button title="Delete" class="text-red-600 hover:underline text-sm flex items-center"
                        @click="onDelete(pm.id)">
                        <Icon name="material-symbols:credit-card-off" class="text-red-600" size="20" />
                    </button>
                </div>
            </div>
            <div @click="toggleAddPaymentSection" class="h-full w-[110px] ml-auto cursor-pointer mt-4"
                title="Add a payment method">
                <div class="text-white bg-green-800 p-2 hover:bg-green-900 flex gap-1 rounded-lg items-center">
                    <Icon
                        :name="addPaymentSection ? 'material-symbols:expand-circle-up-rounded' : 'material-symbols:add-circle-rounded'"
                        size="25" class="text-white hover:text-green-500" />
                    <span>{{ addPaymentSection ? 'Minimize' : 'Add New' }}</span>
                </div>
            </div>
            <div class="flex gap-6 my-4" v-show="addPaymentSection">
                <div @click="selectedCardType = 'credit'" :class="[
                    'flex-1 cursor-pointer p-4 border rounded-lg text-center transition',
                    selectedCardType === 'credit'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-300 bg-white'
                ]">
                    <Icon name="material-symbols:add-card" size="24" class="mb-2" />
                    <div class="font-medium">Credit Card</div>
                </div>

                <!-- Debit Card -->
                <div @click="selectedCardType = 'debit'" :class="[
                    'flex-1 cursor-pointer p-4 border rounded-lg text-center transition',
                    selectedCardType === 'debit'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-300 bg-white'
                ]">
                    <Icon name="material-symbols:account-balance-rounded" size="24" class="mb-2" />
                    <div class="font-medium">Debit Card</div>
                </div>

            </div>

            <div v-show="addPaymentSection">
                <div>
                    <div class="text-base font-semibold tracking-normal">Add a Payment Method</div>

                </div>
                <div>
                    <p class="text-gray-600"> Enter your {{ selectedCardType === 'credit' ? 'card' : 'bank account' }}
                        details
                        below; no charges will be made now.</p>
                    <!-- Stripe Elements placeholder -->
                    <div v-show="selectedCardType === 'credit'">
                        <div id="card-element" class="mb-4 p-3 border rounded"></div>
                    </div>
                    <div v-show="selectedCardType === 'debit'">
                        <div id="bank-element" class="mb-4 p-3 border rounded"></div>
                    </div>

                    <!-- Save Button -->
                    <button @click="selectedCardType === 'credit' ? saveCard() : saveBank()"
                        :disabled="loading || !clientSecret"
                        class="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 transition">
                        {{ loading ? 'Saving…' : 'Save ' + (selectedCardType === 'credit' ? 'Card' : 'Bank') }}
                    </button>
                    <!-- Feedback -->
                    <p v-if="error" class="text-red-600 mt-3">{{ error }}</p>
                    <p v-if="success" class="text-green-600 mt-3">✅ Saved successfully!</p>
                </div>
            </div>
        </CardContent>
    </Card>
</template>