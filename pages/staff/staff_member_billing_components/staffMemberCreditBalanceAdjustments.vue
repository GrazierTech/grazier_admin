<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchMemberSetupIntentByUser } from '@/utils/memberUtils'
import { useMemberStore } from '@/stores/memberStore';
import { loadStripe } from '@stripe/stripe-js';
import 'flag-icons/css/flag-icons.min.css';
import { getCode } from 'country-list'

import { fetchUserInfoByStaff } from '@/utils/staff/userUtils'
import { fetchMemberBalanceByStaff,fetchMemberBalanceTransactionsByStaff } from '@/utils/staff/billingUtils'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { fetchMemberSetupIntentByStaff } from '@/utils/staff/memberUtils'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allBirthdays = ref([])
const selectedGymBirthdays = ref([])
const threeMonthsAgo = dayjs().subtract(3, 'month').unix();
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
const creditBalanceAscending = ref(true);
const clientSecret = ref(null);
const stripe = ref(null);

const memberCreditBalanceAdjustments = ref('');
const addCreditSection = ref('');

const PUBLISHABLE = config.public.STRIPE_PUBLISHABLE_KEY;



async function loadCreditBalanceAdjustments() {
    try {
        const staffToken = localStorage.getItem('staffToken');
        memberCreditBalanceAdjustments.value = await fetchMemberBalanceTransactionsByStaff(
            staffToken,
      /* member */ selectedMember.value.memberId,
            API_BASE_URL
        );
        console.log('memberCreditBalanceAdjustments', memberCreditBalanceAdjustments)
    } catch (e) {
        error.value = e.message;
    }
}

const loadAccountInfo = async () => {
    try {
        selectedMember.value = memberStore.currentMember
        if (!selectedMember.value) {
            alert("No member selected");
            router.push('/staff/staffMembers');
        } else {
            //console.log('Current member from store:', selectedMember.value);
        }
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            alert('Please login again from your link (9086)')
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
        console.error("Error loading oldest students:", err)
    }
}
function toggleCreditSort() {
    creditBalanceAscending.value = !creditBalanceAscending.value
}


const sortedAdjustments = computed(() => {
    return [...recentAdjustments.value].sort((a, b) => {
        // compare timestamps
        if (creditBalanceAscending.value) {
            return b.created - a.created // latest → oldest
        } else {
            return a.created - b.created // oldest → latest
        }
    })
})

// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {

}, { immediate: true })

onMounted(async () => {


    await loadAccountInfo()
    await initStripe()
    await loadCreditBalanceAdjustments()

})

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

    } catch (e) {
        error.value = e.message || 'Failed to initialize payment form.';
    }
}

const recentAdjustments = computed(() =>
    memberCreditBalanceAdjustments?.value?.filter(
        txn => txn.created >= threeMonthsAgo
    )
);
</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Your Balance Adjustments<br />
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">
                        All the balance adjustments for the last 3 months
                    </span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:balance" />

            </CardTitle>
            <div class="w-[130px] ml-auto text-white bg-green-800 p-2 hover:bg-green-600 flex gap-1 rounded-lg items-center cursor-pointer"
                @click="toggleCreditSort">
                <Icon
                    :name="creditBalanceAscending ? 'material-symbols:arrow-drop-up' : 'material-symbols:arrow-drop-down'"
                    size="25" class="text-white hover:text-green-500" />
                <span>{{ creditBalanceAscending ? 'Latest First' : 'Oldest First' }}</span>
            </div>
        </CardHeader>
        <CardContent class="grid gap-4 max-h-[400px] overflow-y-auto text-sm">
            <ul v-if="memberCreditBalanceAdjustments">
                <li v-for="tx in sortedAdjustments" :key="tx.id" class="flex flex-row border-b py-2">
                    <div class="flex flex-col">
                        <span class="font-semibold">
                            {{ tx.description ? tx.description : 'Credit Note' }}
                        </span>
                        <span class="text-xs text-gray-500">{{ dayjs.unix(tx.created).format('DD/MMM/YY') }}</span>
                    </div>
                    <div class="ml-auto flex flex-col text-right">
                        <div class="font-semibold"> {{ (tx.amount / 100).toFixed(2) }} {{ tx.currency.toUpperCase() }}
                        </div>
                        <div class="text-gray-500"> (balance afterwards: {{ (tx.ending_balance / 100).toFixed(2) }})
                        </div>

                    </div>
                </li>
                <li class="text-gray-500" v-if="!recentAdjustments.length">No adjustments in the last 3 months.</li>
            </ul>
            <div class="text-gray-500" v-else>
                Loading balance adjustments..
            </div>
        </CardContent>
    </Card>


</template>
