<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchUserInfoByStaff } from '@/utils/staff/userUtils'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { fetchMemberSetupIntentByStaff } from '@/utils/staff/memberUtils'
import { useMemberStore } from '@/stores/memberStore';
import { loadStripe } from '@stripe/stripe-js';
import 'flag-icons/css/flag-icons.min.css';
import { Bar } from 'vue-chartjs'
import { getCode } from 'country-list'

import { fetchMemberPaymentHistoryByStaff  } from '@/utils/staff/billingUtils'
import ChartDataLabels from 'chartjs-plugin-datalabels';
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,

} from 'chart.js'
ChartJS.register(BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend, ChartDataLabels)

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

// -------------

// -------------
// 1) Fetch Oldest Students
// -------------


async function loadPaymentHistory() {
  try {
    const staffToken = localStorage.getItem('staffToken');
    paymentHistory.value = await fetchMemberPaymentHistoryByStaff(
        staffToken,
      /* member */ selectedMember.value.memberId,
      API_BASE_URL
    );
    //console.log('paymentHistory', paymentHistory)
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
        alert('Please login again from your link (783123)')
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
  await loadPaymentHistory()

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

const totalPaid = computed(() =>
  paymentHistory.value.reduce((sum, inv) => sum + (inv.amount_paid || 0), 0) / 100
)

// last 6 months labels
const months = computed(() => {
  const labels = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    labels.push(d.toLocaleString('default', { month: 'short', year: '2-digit' }))
  }
  return labels
})
// sums per month in dollars
const sums = computed(() => {
  const map = Object.fromEntries(months.value.map(m => [m, 0]))
  paymentHistory.value.forEach(inv => {
    const d = new Date(inv.created * 1000)
    const key = d.toLocaleString('default', { month: 'short', year: '2-digit' })
    if (map[key] !== undefined) {
      map[key] += inv.amount_paid / 100
    }
  })
  return Object.values(map)
})

const chartData = computed(() => ({
  labels: months.value,
  datasets: [{
    label: 'Amount Paid',
    data: sums.value,
    backgroundColor: '#166534'
  }]
}))
const chartOptions = {
  responsive: true,
  plugins: {
    legend: { display: false },
    title: { display: true, text: 'Last 6 Months Revenue' },

    // default data labels:
    datalabels: {
      display: (context) => {
        // context.value is the bar’s value
       
        return context.dataset.data[context.dataIndex] > 0;
      },       // ensure they actually render
      color: 'white',        // black text
      anchor: 'end',         // at the tip of the bar
      align: 'start',       // just inside the base
      font: { size: 12 },    // ~font-xs
      formatter: (value) => `$${value.toFixed(0)}`
    }
  },
  scales: {
    x: { grid: { display: false } },
    y: {
      beginAtZero: true,
      grid: { display: false },
      ticks: { callback: v => `$${v.toFixed(0)}` }
    }
  }
}
</script>
<template>
  <Card>
    <CardHeader class="pb-3">
      <CardTitle class="flex items-center">
        <span>
          Your Invoices & Revenue Trends
          <br>
          <span class="text-gray-600 font-normal text-sm">Past invoices & last 6 months revenue</span>
        </span>
        <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:bar-chart" />
      </CardTitle>
    </CardHeader>
    <CardContent class="grid gap-6">
      <div v-if="error" class="text-red-600">{{ error }}</div>
      <!-- Invoices table -->

      <!-- Bar chart -->
      <div class="mt-6">
        <Bar v-if="paymentHistory.length > 0" :data="chartData" :options="chartOptions" />
        <div v-else class="text-gray-500 text-center py-4">
          Loading chart data...
        </div>
      </div>
    </CardContent>
  </Card>


</template>
