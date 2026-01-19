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
import { fetchMemberPaymentHistoryByUser} from '@/utils/billingUtils'
import { fetchUserInfoByStaff } from '@/utils/staff/userUtils'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { fetchMemberPaymentHistoryByStaff } from '@/utils/staff/billingUtils'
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
const paymentHistory = ref([]);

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

// -------------

// -------------
// 1) Fetch Oldest Students
// -------------

// styling helper
const statusClass = computed(() =>
  invoiceStatus.value === 'paid'
    ? 'text-green-600'
    : invoiceStatus.value === 'open'
      ? 'text-yellow-600'
      : 'text-gray-600'
)

// formatting helpers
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


const invoiceIsOpen = (value) => {
    invoiceOpen.value = value;
};
async function loadPaymentHistory() {
    try {
    const staffToken = localStorage.getItem('staffToken');
    paymentHistory.value = await fetchMemberPaymentHistoryByStaff(
        staffToken,
      /* member */ selectedMember.value.memberId,
      API_BASE_URL
    );
    //console.log('paymentHistory',paymentHistory)
  } catch (e) {
    error.value = e.message;
  }
}

const loadAccountInfo = async () => {
    try {
        selectedMember.value  = memberStore.currentMember
    if (!selectedMember.value) {
        alert("No member selected");
        router.push('/staff/staffMembers');
    } else {
        //console.log('Current member from store:', selectedMember.value);
    }
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            alert('Please login again from your link (783)')
        reloadNuxtApp({
            path: "/",
            ttl: 1000,
        });
        return;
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

onMounted(async () => {
 
  
    await loadAccountInfo()
    await initStripe()
    await loadPaymentHistory()

})

async function initStripe() {
    try {
        const staffToken = localStorage.getItem('staffToken')
        // 1a) Create or reuse a Stripe Customer & SetupIntent on your backend
     
        const csResponse= await fetchMemberSetupIntentByStaff(staffToken, selectedMember.value.memberId,API_BASE_URL);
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
const totalPaid = computed(() => {
  return paymentHistory.value
    .reduce((sum, inv) => sum + (inv.amount_paid || 0), 0) / 100;
});

async function invoiceDetails(inv){
   
    invoiceNumber.value          = inv.number
  invoiceStatus.value          = inv.status
  invoiceCustomerName.value    = inv.customer_name
  invoiceCustomerEmail.value   = inv.customer_email
  invoice_pdf.value            = inv.invoice_pdf
  invoiceHostedUrl.value       = inv.hosted_invoice_url
  invoiceLines.value           = inv.lines.data.map(line => ({
    id:          line.id,
    description: line.description,
    quantity:    line.quantity,
    amount:      line.amount / 100
  }))
  invoiceAmountPaid.value      = inv.amount_paid / 100
  invoiceAmountRemaining.value = inv.amount_remaining / 100
  invoiceFinalizedAt.value     = inv.status_transitions.finalized_at
  invoicePaidAt.value          = inv.status_transitions.paid_at || null

  invoiceIsOpen(true)
}
</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Your Invoices<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">All the member's past invoices (click for details)</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:history" />
            </CardTitle>

        </CardHeader>
        <CardContent class="grid  max-h-[800px] overflow-y-auto text-sm">
            <p v-if="error" class="text-red-600">{{ error }}</p>
      <table v-else class="w-full text-sm  border-separate border-spacing-y-2">
        <thead>
          <tr>
            <th class="text-left">Date</th>
            <th class="text-left">Invoice ID</th>
            <th class="text-right">Amount</th>
          
          </tr>
        </thead>
        <tbody>
          <tr   v-for="inv in paymentHistory.filter(inv => inv.number != null)"  :key="inv.id" class="">
            
              <td @click="invoiceDetails(inv)">{{ dayjs.unix(inv.created).format('MMM D, YYYY') }}</td>
              <td  @click="invoiceDetails(inv)" class="text-xs text-gray-400 cursor-pointer">{{ inv.number }}</td>
              <td  @click="invoiceDetails(inv)" class="text-right cursor-pointer">
                <template v-if="inv.amount_due > 0 && inv.amount_due != inv.amount_paid">
                  <span class="text-red-600 font-semibold">Overdue:</span>
                  {{ (inv.amount_due / 100).toFixed(2) }}
                </template>
                <template v-else-if="inv.amount_paid > 0">
                  <span class="text-green-600 font-semibold">Paid:</span>
                  {{ (inv.amount_paid / 100).toFixed(2) }}
                </template>
              </td>
          
          </tr>
          <tr v-if="paymentHistory.length === 0" class="">
            <td colspan="3" class="text-center text-gray-500 pt-4 pb-4">No payments yet</td>
          </tr>


        </tbody>
   
        <tfoot class="border-t-2 font-bold">
          <tr>
            <td class="text-left">Total Paid</td>
            <td></td>
            <td class="text-right">{{ totalPaid.toFixed(2) }} {{ paymentHistory[0]?.currency.toUpperCase() || '' }}</td>
            
          </tr>
         
        </tfoot>
      </table>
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
          <p><strong>Customer:</strong> {{ invoiceCustomerName }} &lt;{{ invoiceCustomerEmail }}&gt;</p>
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
              <td class="p-2 text-right">{{ formatMoney(invoiceAmountPaid + invoiceAmountRemaining) }}</td>
            </tr>
            <tr>
              <td class="p-2 text-right" colspan="2">Amount Paid</td>
              <td class="p-2 text-right text-green-600">{{ formatMoney(invoiceAmountPaid) }}</td>
            </tr>
            <tr v-if="invoiceAmountRemaining > 0">
              <td class="p-2 text-right" colspan="2">Amount Due</td>
              <td class="p-2 text-right text-red-600">{{ formatMoney(invoiceAmountRemaining) }}</td>
            </tr>
            <tr>
              <td class="p-2 text-right" colspan="2"><strong>Total</strong></td>
              <td class="p-2 text-right"><strong>{{ formatMoney(invoiceAmountPaid + invoiceAmountRemaining) }}</strong></td>
            </tr>
          </tfoot>
        </table>

        <div class="space-x-2">
          <a
            v-if="invoice_pdf"
            :href="invoice_pdf"
            target="_blank"
            class="text-blue-600 hover:underline text-sm"
          >Download PDF</a>
          <a
            v-if="invoiceHostedUrl"
            :href="invoiceHostedUrl"
            target="_blank"
            class="text-blue-600 hover:underline text-sm"
          >View Online</a>
        </div>
      </div>
  

                </DialogDescription>
            </DialogHeader>
            <DialogFooter>


            </DialogFooter>
        </DialogContent>
    </Dialog>
</template>

