<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.

import { useMemberStore } from '@/stores/memberStore';
import { loadStripe } from '@stripe/stripe-js';
import 'flag-icons/css/flag-icons.min.css';
import { getCode } from 'country-list'
import { fetchUserInfoByStaff } from '@/utils/staff/userUtils'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { createInvoiceItemForMemberByStaff,fetchMemberNextInvoiceByStaff, deleteInvoiceItemForMemberByStaff } from '@/utils/staff/billingUtils'
import { fetchMemberSetupIntentByStaff } from '@/utils/staff/memberUtils'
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
const invoiceOpen = ref(false);
const selectedCardType = ref('credit')
const success = ref(false);
const addInvoiceItemSection = ref(false);
const upcomingInvoice = ref('');

const PUBLISHABLE = config.public.STRIPE_PUBLISHABLE_KEY;

const invoiceNumber = ref('')
const invoiceCurrency = ref('')
const invoiceCustomerName = ref('')
const invoiceCustomerEmail = ref('')
const invoice_pdf = ref('')
const invoiceLines = ref('')
const invoiceStatus = ref('')
const invoiceAmountPaid = ref('')
const invoiceAmountRemaining = ref('')
const invoiceAmountDue = ref('')
const invoiceAmountOverdue = ref('')
const invoiceFinalizedAt = ref('')
const invoicePaidAt = ref('')
const invoiceHostedUrl = ref('')

const newItem = ref({
    description: '',
    amount: null,    // in dollars
    quantity: 1,
})

// -------------

// -------------
// 1) Fetch Oldest Students
// -------------



const invoiceIsOpen = (value) => {
    invoiceOpen.value = value;
};
async function loadNextInvoice() {
    try {
        const staffToken = localStorage.getItem('staffToken');
        const nextInvoiceResponse = await fetchMemberNextInvoiceByStaff(
            staffToken,
      /* member */ selectedMember.value.memberId,
            API_BASE_URL
        );
        console.log('nextInvoiceResponse',nextInvoiceResponse)
        upcomingInvoice.value = nextInvoiceResponse.upcomingInvoice;
        // console.log('upcomingInvoice',upcomingInvoice)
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
            return
        } else {
            //console.log('Current member from store:', selectedMember.value);
        }
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            alert('Please login again from your link (1843)')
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

// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {

}, { immediate: true })

onMounted(async () => {


    await loadAccountInfo()
    await initStripe()
    await loadNextInvoice()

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


function formatDate(ts) {
    return new Date(ts * 1000).toLocaleDateString()
}
function formatDateTime(ts) {
    const d = new Date(ts * 1000)
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`
}
function formatMoney(cents, currency) {

    return (cents / 100).toLocaleString(undefined, { style: 'currency', currency: currency.toUpperCase() })
}

function toggleAddInvoiceItemSection() {
    addInvoiceItemSection.value = !addInvoiceItemSection.value;
}

async function addInvoiceItem() {
    try {
        const staffToken = localStorage.getItem('staffToken')
        // amount in cents
        const amount_cents = Math.round(newItem.value.amount * 100)
        await createInvoiceItemForMemberByStaff(staffToken, selectedMember.value.memberId, newItem.value.description, amount_cents, newItem.value.quantity, API_BASE_URL)
        // Optionally reload your preview/invoice display here...
        alert('Invoice item queued successfully!')
        await loadNextInvoice()
        // reset form
        newItem.value = { description: '', amount: null, quantity: 1 }
        addInvoiceItemSection.value = false
    } catch (err) {
        console.error(err)
        alert('Failed to add invoice item: ' + err.message)
    }
}

async function removeLine(lineId) {
  // find the line in the preview
  const line = upcomingInvoice.value.lines.data.find(i => i.id === lineId);
  const invoiceItemId = line.parent.invoice_item_details?.invoice_item;
  // guard: only manual invoice items have invoice_item_details
  if (!invoiceItemId) {
    alert("Cannot remove subscription lines.");
    return;
  }

  // ask the user to confirm
  const ok = window.confirm("Are you sure you want to delete this line item?");
  if (!ok) return;

  try {
    const staffToken = localStorage.getItem("staffToken");
    await deleteInvoiceItemForMemberByStaff(
        staffToken,
      selectedMember.value.memberId,
      invoiceItemId,
      API_BASE_URL
    );
    // re-load the next (preview) invoice
    await loadNextInvoice();
  } catch (err) {
    console.error("removeLine error:", err);
    alert(err.message);
  }
}

</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Upcoming Invoice<br />
                    <span class="text-gray-600 font-normal text-sm">What’s coming next on your card</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="mdi:calendar-clock" />
            </CardTitle>
        </CardHeader>
        <CardContent class="grid gap-4 max-h-[500px] overflow-y-auto text-sm">
            <div v-if="upcomingInvoice">
                <!-- Top‐level info -->
                <div class="space-y-1">
                    <div>
                        <strong>Period:</strong>
                        {{ formatDate(upcomingInvoice.period_start) }}
                        –
                        {{ formatDate(upcomingInvoice.period_end) }}
                    </div>
                    <div>
                        <strong>Total Due:</strong>
                        {{ formatMoney(upcomingInvoice.amount_due, upcomingInvoice.currency) }}
                    </div>
                    <div v-if="upcomingInvoice.next_payment_attempt">
                        <strong>Next Payment Attempt:</strong>
                        {{ formatDateTime(upcomingInvoice.next_payment_attempt) }}
                    </div>
                </div>

                <!-- Line items -->
                <div class="pt-4">
                    <div class="font-medium mb-2">Line Items:</div>
                    <ul class="divide-y">
                        <li v-for="item in upcomingInvoice.lines.data" :key="item.id"
                            class="py-2 flex justify-between items-start">
                            <div>
                                <div class="font-semibold">{{ item.description }}</div>
                                <div class="text-gray-500 text-xs">
                                    Qty: {{ item.quantity }} &middot;
                                    {{ formatMoney(item.amount, item.currency) }}
                                    {{ item.pricing?.price_details?.unit_amount_decimal
                                        ? `( $${(item.pricing.price_details.unit_amount_decimal / 100).toFixed(2)} each )`
                                        : '' }}
                                    
                                </div>
                            </div>
                            <div class="font-medium">
                                {{ formatMoney(item.amount, item.currency) }}
                                <button   v-if="item.parent.invoice_item_details" @click="removeLine(item.id)" class="text-red-600 hover:underline">
                                        ⨉
                                    </button>
                                   
                            </div>
                           
                        </li>
                    </ul>
                </div>

                <!-- Invoice URL -->
                <div v-if="upcomingInvoice.hosted_invoice_url" class="pt-4">
                    <a :href="upcomingInvoice.hosted_invoice_url" target="_blank"
                        class="text-green-600 hover:underline">
                        View full invoice
                    </a>
                </div>
                <div @click="toggleAddInvoiceItemSection" class="w-[110px] ml-auto cursor-pointer mt-4"
                    title="Add a payment method">
                    <div class="text-white bg-green-800 p-2 hover:bg-green-900 flex gap-1 rounded-lg items-center">
                        <Icon
                            :name="addInvoiceItemSection ? 'material-symbols:expand-circle-up-rounded' : 'material-symbols:add-circle-rounded'"
                            size="25" class="text-white hover:text-green-500" />
                        <span>{{ addInvoiceItemSection ? 'Minimize' : 'Add Item' }}</span>
                    </div>

                </div>
                <div v-show="addInvoiceItemSection" class="space-y-4  ">
                    <div class="text-base font-semibold tracking-normal">Add an invoice item</div>

                    <div class="grid grid-cols-1 sm:grid-cols-5 gap-4">
                        <!-- Product name -->
                        <div class=" sm:col-span-2">
                            <label class="block text-sm font-medium">Description</label>
                            <input v-model="newItem.description" type="text" placeholder="E.g. ‘One-off fee’"
                                class="p-1 mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                        </div>

                        <!-- Unit amount in dollars -->
                        <div class=" sm:col-span-2">
                            <label class="block text-sm font-medium sm:col-span-2">Amount (AUD)</label>
                            <input v-model.number="newItem.amount" type="number" min="-10000" step="0.01" placeholder="50.00" max="10000"
                                class="p-1 mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                        </div>

                        <!-- Quantity -->
                        <div class=" ">
                            <label class="block text-sm font-medium">Quantity</label>
                            <input v-model.number="newItem.quantity" type="number" min="1" step="1" placeholder="1"
                                class="p-1 mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                        </div>
                    </div>

                    <div class="text-right">
                        <button @click="addInvoiceItem()"
                            :disabled="newItem.amount == 0 || !newItem.description || newItem.quantity < 1"
                            class="px-4 py-2 bg-green-800 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
                            Add to Next Invoice
                        </button>
                    </div>
                </div>
            </div>
            <div v-else class="text-center text-gray-500">
                No upcoming invoice found.
            </div>
        </CardContent>
    </Card>
    <Dialog :open="invoiceOpen" @update:open="invoiceIsOpen">
        <DialogTrigger></DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle class="mb-4"></DialogTitle>
                <DialogDescription class="flex justify-end items-start flex-col">



                </DialogDescription>
            </DialogHeader>
            <DialogFooter>


            </DialogFooter>
        </DialogContent>
    </Dialog>
</template>
