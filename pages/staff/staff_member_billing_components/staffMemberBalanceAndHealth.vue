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

import { fetchUserInfoByStaff } from '@/utils/staff/userUtils'
import { fetchMemberBalanceByStaff, createMemberCreditByStaff,attemptSendMemberInvoiceByStaff,fetchMemberPaymentHistoryByStaff  } from '@/utils/staff/billingUtils'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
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
const memberBalanceAndHealth = ref('');
const addCreditSection = ref('');
const paymentHistory = ref('');
const overdueList = ref('');
const paymentMethods = ref('');
const defaultPaymentMethodId = ref('');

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

const PUBLISHABLE = config.public.STRIPE_PUBLISHABLE_KEY;
const creditItem = ref({
    description: '',
    amount: null,

})


async function loadBalanceHealth() {
    try {
        const staffToken = localStorage.getItem('staffToken');
        memberBalanceAndHealth.value = await fetchMemberBalanceByStaff(
            staffToken,
      /* member */ selectedMember.value.memberId,
            API_BASE_URL
        );
        paymentHistory.value = await fetchMemberPaymentHistoryByStaff(
            staffToken,
      /* member */ selectedMember.value.memberId,
            API_BASE_URL
        );
        const memberPaymentMethodsResponse = await fetchMemberSetupIntentByStaff(staffToken, selectedMember.value.memberId, API_BASE_URL);
        paymentMethods.value = memberPaymentMethodsResponse.methods;
        defaultPaymentMethodId.value = memberPaymentMethodsResponse.default;
        overdueList.value = paymentHistory?.value?.filter(inv => (inv.amount_due > inv.amount_paid && inv.number != null));
        console.log('paymentHistory', paymentHistory)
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
            alert('Please login again from your link (25346)')
            reloadNuxtApp({
                path: "/",
                ttl: 1000,
            });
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
    await loadBalanceHealth()

})
function toggleAddCreditSection() {
    addCreditSection.value = !addCreditSection.value;
}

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


async function addCreditItem() {

    const creditError = ''
    // 1) Validate client-side
    if (creditItem.value.amount < -1000 || creditItem.value.amount > 1000) {
        alert('Amount must be between -$1000 and $1,000')
        return
    }
    try {
        const staffToken = localStorage.getItem('staffToken')
        // convert to cents
        const amountCents = Math.round(creditItem.value.amount * 100)
        // console.log('amountCeamountCentsnts', amountCents)
        //console.log('description', creditItem.value.description)
        const creditResponse = await createMemberCreditByStaff(
            staffToken,
            selectedMember.value.memberId,
            amountCents,
            creditItem.value.description,
            API_BASE_URL
        )
        //console.log('creditResponse',creditResponse)
        alert('Credit applied!')
        await loadBalanceHealth()
        creditItem.value = { description: '', amount: null }
        addCreditSection.value = false
        // …then reload balance/invoices…
    } catch (err) {
        creditError.value = err.message
    }
}

const totalOverdueDollars = computed(() => {
    if (!Array.isArray(memberBalanceAndHealth.value.overdue)) return 0
    const cents = memberBalanceAndHealth.value.overdue
        .reduce((sum, inv) => sum + (inv.amount_due || 0), 0)
    return cents / 100
})

async function invoiceDetails(inv) {

    invoiceNumber.value = inv.number
    invoiceStatus.value = inv.status
    invoiceCustomerName.value = inv.customer_name
    invoiceCustomerEmail.value = inv.customer_email
    invoice_pdf.value = inv.invoice_pdf
    invoiceHostedUrl.value = inv.hosted_invoice_url
    invoiceLines.value = inv.lines.data.map(line => ({
        id: line.id,
        description: line.description,
        quantity: line.quantity,
        amount: line.amount / 100
    }))
    invoiceAmountPaid.value = inv.amount_paid / 100
    invoiceAmountRemaining.value = inv.amount_remaining / 100
    invoiceFinalizedAt.value = inv.status_transitions.finalized_at
    invoicePaidAt.value = inv.status_transitions.paid_at || null

    invoiceIsOpen(true)
}

const invoiceIsOpen = (value) => {
    invoiceOpen.value = value;
};

function formatMoney(amount) {
    return amount.toFixed(2)
}
function formatDate(raw) {
    if (!raw) return ''
    // raw might be a JS Date or a Unix timestamp (seconds or ms)
    let dt
    if (raw instanceof Date) {
        dt = raw
    } else if (typeof raw === 'number') {
        // assume seconds if < 1e12, else ms
        dt = new Date(raw < 1e12 ? raw * 1000 : raw)
    } else {
        return ''
    }
    return dt.toLocaleDateString() + ' ' + dt.toLocaleTimeString()
}
const statusClass = computed(() =>
    invoiceStatus.value === 'paid'
        ? 'text-green-600'
        : invoiceStatus.value === 'open'
            ? 'text-yellow-600'
            : 'text-gray-600'
)

async function sendInvoice(inv) {

const sendError = ''
// 1) Validate client-side

try {
    const staffToken = localStorage.getItem('staffToken')
    // convert to cents

    const sendInvoiceResponse = await attemptSendMemberInvoiceByStaff(
        staffToken,
        selectedMember.value.memberId,
        inv.id,
        API_BASE_URL
    )
    //console.log('creditResponse',creditResponse)
    alert('Invoice resent successfully!');
    await loadBalanceHealth()

    // …then reload balance/invoices…
} catch (err) {
    sendError.value = err.message
}
}
</script>
<template>
   <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Your Balances<br />
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">
                        Member's current balance and recent failures
                    </span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:balance" />
            </CardTitle>
        </CardHeader>
        <CardContent class="grid gap-4 max-h-[400px] overflow-y-auto text-sm">
            <div v-if="memberBalanceAndHealth" class="space-y-2 flex flex-col">
                <div>
                    <strong>Current Balance:</strong>
                    <div class="flex items-center text-4xl font-bold"
                        :class="memberBalanceAndHealth.balance <= 0 ? 'text-green-800' : 'text-orange-600'">
                        {{ (memberBalanceAndHealth.balance).toFixed(2) }}
                        {{ memberBalanceAndHealth.currency?.toUpperCase() }}
                    </div>
                </div>
                <div>
                    <strong>Current Due:</strong>
                    <div class="flex items-center text-2xl font-bold"
                        :class="totalOverdueDollars <= 0 ? 'text-green-800' : 'text-orange-600'">
                        {{ (totalOverdueDollars).toFixed(2) }}
                        {{ memberBalanceAndHealth.currency?.toUpperCase() }}
                    </div>
                </div>
                <div>
                    <strong>Status:</strong>
                    {{ memberBalanceAndHealth.status }}
                    <span v-if="memberBalanceAndHealth.status === 'owing'">
                        (need to pay)
                    </span>
                    <span v-else-if="memberBalanceAndHealth.status === 'credit'">
                        (surplus)
                    </span>
                </div>
                <div @click="toggleAddCreditSection" class=" ml-auto w-[120px] cursor-pointer mt-4"
                    title="Add a payment method">
                    <div class="text-white bg-green-800 p-2 hover:bg-green-600 flex gap-1 rounded-lg items-center">
                        <Icon
                            :name="addCreditSection ? 'material-symbols:expand-circle-up-rounded' : 'material-symbols:add-circle-rounded'"
                            size="25" class="text-white hover:text-green-500" />
                        <span>{{ addCreditSection ? 'Minimize' : 'Add Credit' }}</span>
                    </div>

                </div>
                <div v-show="addCreditSection" class="space-y-4 ">
                    <div class="text-base font-semibold tracking-normal">Add an invoice item</div>

                    <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <!-- Product name -->
                        <div class=" sm:col-span-2">
                            <label class="block text-sm font-medium">Description</label>
                            <input v-model="creditItem.description" type="text" placeholder="E.g. ‘One-off credit"
                                class="p-1 mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                        </div>

                        <!-- Unit amount in dollars -->
                        <div class=" sm:col-span-2">
                            <label class="block text-sm font-medium sm:col-span-2">Amount (AUD)</label>
                            <input v-model.number="creditItem.amount" type="number" min="-1000" step="0.01"
                                placeholder="50.00" max="1000"
                                class="p-1 mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                        </div>

                    </div>

                    <div class="text-right">
                        <button @click="addCreditItem()"
                            :disabled="creditItem.amount <= -1000 || !creditItem.description"
                            class="px-4 py-2 bg-green-800 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
                            Add to Account
                        </button>
                    </div>
                </div>
                <div>
                    <p v-if="error" class="text-red-600">{{ error }}</p>
                    <table v-else class="w-full text-sm border-spacing-y-2 ">
                        <thead>
                            <tr>
                                <th class="text-left">Info</th>
                                <th class="text-right">Actions</th>

                            </tr>
                        </thead>
                        <tbody class="">
                            <tr v-for="inv in overdueList" :key="inv.id"
                                class="border-b border-gray-200 hover:bg-gray-50">


                                <td @click="invoiceDetails(inv)" class="text-left cursor-pointer">
                                    <span class="font-semibold">{{ dayjs.unix(inv.created).format('MMM D, YYYY')
                                    }}</span><br>
                                    <template v-if="inv.amount_due > 0 && inv.amount_due != inv.amount_paid" class="">
                                        <span class="text-red-600 font-semibold">Overdue: <span
                                                class="text-black font-normal">{{ (inv.amount_due / 100).toFixed(2)
                                                }}</span></span>

                                    </template>
                                    <template v-else-if="inv.amount_paid > 0">
                                        <span class="text-green-600 font-semibold">Paid:</span>
                                        {{ (inv.amount_paid / 100).toFixed(2) }}
                                    </template>
                                </td>
                                <td class="text-right space-x-2 text-xs gap-2">
                                    <!-- <button @click.prevent="attemptCharge(inv)"
                                        class="bg-green-800 hover:bg-green-600 text-white px-3 py-1 rounded">
                                        Charge Now
                                    </button> -->
                                    <button @click.prevent="sendInvoice(inv)"
                                        class="bg-green-800 hover:bg-green-600 text-white px-3 py-1 rounded">
                                        Send Invoice
                                    </button>
                                </td>

                            </tr>
                            <tr v-if="overdueList.length === 0" class="">
                                <td colspan="3" class="text-center text-gray-500 pt-4 pb-4">No due payments</td>
                            </tr>



                        </tbody>


                    </table>

                </div>



            </div>
            <div v-else class="text-gray-500">
                Loading member balance information..
            </div>

        </CardContent>
    </Card>

    <Dialog :open="invoiceOpen" @update:open="invoiceIsOpen">
        <DialogTrigger></DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle class="mb-4">Invoice #{{ invoiceNumber }}</DialogTitle>
                <DialogDescription class="flex justify-end items-start flex-col">


                    <div class="w-full max-w-md bg-white h-full p-6 overflow-auto text-black">


                        <section class="space-y-2 mb-6 text-sm">
                            <p><strong>Status:</strong> <span :class="statusClass">{{ invoiceStatus }}</span></p>
                            <p><strong>Customer:</strong> {{ invoiceCustomerName }} &lt;{{ invoiceCustomerEmail }}&gt;
                            </p>
                            <p><strong>Issued:</strong> {{ formatDate(invoiceFinalizedAt) }}</p>
                            <p v-if="invoicePaidAt"><strong>Paid:</strong> {{ formatDate(invoicePaidAt) }}</p>
                        </section>

                        <table class="w-full text-sm border-collapse mb-4">
                            <thead>
                                <tr class="bg-gray-100">
                                    <th class="p-2 text-left">Description</th>
                                    <th class="p-2 text-right">Qty</th>
                                    <th class="p-2 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="line in invoiceLines" :key="line.id" class="border-t ">
                                    <td class="p-2">{{ line.description }}</td>
                                    <td class="p-2 text-right">{{ line.quantity }}</td>
                                    <td class="p-2 text-right">{{ formatMoney(line.amount) }}</td>
                                </tr>
                            </tbody>
                            <tfoot class="border-t font-semibold">
                                <tr>
                                    <td class="p-2 text-right" colspan="2">Subtotal</td>
                                    <td class="p-2 text-right">{{ formatMoney(invoiceAmountPaid +
                                        invoiceAmountRemaining) }}
                                    </td>
                                </tr>
                                <tr>
                                    <td class="p-2 text-right" colspan="2">Amount Paid</td>
                                    <td class="p-2 text-right text-green-600">{{ formatMoney(invoiceAmountPaid) }}</td>
                                </tr>
                                <tr v-if="invoiceAmountRemaining > 0">
                                    <td class="p-2 text-right" colspan="2">Amount Due</td>
                                    <td class="p-2 text-right text-red-600">{{ formatMoney(invoiceAmountRemaining) }}
                                    </td>
                                </tr>
                                <tr>
                                    <td class="p-2 text-right" colspan="2"><strong>Total</strong></td>
                                    <td class="p-2 text-right"><strong>{{ formatMoney(invoiceAmountPaid +
                                        invoiceAmountRemaining) }}</strong></td>
                                </tr>
                            </tfoot>
                        </table>

                        <div class="space-x-2">
                            <a v-if="invoice_pdf" :href="invoice_pdf" target="_blank"
                                class="text-blue-600 hover:underline text-sm">Download PDF</a>
                            <a v-if="invoiceHostedUrl" :href="invoiceHostedUrl" target="_blank"
                                class="text-blue-600 hover:underline text-sm">View Online</a>
                        </div>
                    </div>


                </DialogDescription>
            </DialogHeader>
            <DialogFooter>


            </DialogFooter>
        </DialogContent>
    </Dialog>

</template>


