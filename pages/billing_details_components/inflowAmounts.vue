<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { ref, nextTick } from 'vue'
import { BarChart } from '@/components/ui/chart-bar'
import { LineChart } from '@/components/ui/chart-line'
import { connectStripe, reauthStripe } from '@/utils/billingUtils.js'

import { useMemberStore } from '@/stores/memberStore';

import moment from 'moment-timezone'
import { Bar } from 'vue-chartjs'
import {
    Chart as ChartJS,
    BarElement,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend
} from 'chart.js'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const gymsMembers = ref('')
const thisGymMembers = ref('')
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref('')
const loadingOpen = ref(false)

const router = useRouter();
const userInfo = ref('')

const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
// Create an array to hold the past 6 months
const months = [];
const payoutStart = ref('')
const payoutEnd = ref('')
const totalScheduled = ref(null)
const currency = ref('')
const totalPaid = ref('')
const totalOverdue = ref('')
const payouts = ref('')
const totalUpcoming = ref('')
const payoutValues = ref('')
const payoutValuesByMonth = ref('')

function initDefaults() {
    const tz = selectedGym.value.timezone || 'UTC'
    const now = moment.tz(tz)
    payoutStart.value = now.clone().startOf('month').format('YYYY-MM-DD')
    payoutEnd.value = now.clone().endOf('month').format('YYYY-MM-DD')
}


const loadGym = async () => {
    //console.log("selected old",selected.value)
    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
        }
        //console.log("gymsLoaded",gymsLoaded.value)
        const received = await fetchGymsInfo(token) // Use the reusable fetchGyms function
        const userResponse = await fetchUserInfo(token, API_BASE_URL)
        const receivedMembers = await fetchMembers(token)
        const receivedPayoutsByMonth = await fetchPayoutByMonthByUser(token, API_BASE_URL)
        if (!received.success) {
            localStorage.removeItem('token') // Clear the token from localStorage
            router.push('/login')
        } else if (received.data == '') {
            navigateTo('/addGym')
        } else {
            userInfo.value = userResponse.data
            gymsMembers.value = receivedMembers.data
            gyms.value = received.data
            selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)
            thisGymMembers.value = gymsMembers.value.filter(member => member.gymId == selected.value)
            gymsLoaded.value = true
            payoutValuesByMonth.value = receivedPayoutsByMonth
            //console.log('receivedPayoutsByMonth', receivedPayoutsByMonth)
            await initDefaults()
      
            // console.log(`Members joined this month to date: ${joinedThisMonth}`);
            //console.log(`Members joined this year to date: ${joinedThisYear}`);
        }

    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}


onMounted(async () => {
    if (selected.value === '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000,
        })
        // early return if you don’t want to run the rest
        return
    }

    await loadGym()
})



// watch must live at top level, not inside onMounted
watch(
    selected,
    (newValue) => {
        if (newValue === 'a' || newValue === 0) {
            gymsLoaded.value = false
            return
        }

        if (gyms.value) {
            selectedGym.value = gyms.value.find(g => g.gymId == newValue)
            thisGymMembers.value = gymsMembers.value.filter(m => m.gymId == newValue)
            gymsLoaded.value = true
        }
    },
    { immediate: true }
)



async function loadPayouts() {
    loadingOpen.value = true
    try {
        const token = localStorage.getItem('token')
        const resp = await fetchScheduledPayoutsByUser(token, {
            startDate: payoutStart.value,
            endDate: payoutEnd.value,
            gymId: selectedGym.value.gymId
        }, API_BASE_URL)
        console.log('resp', resp)
        payoutValues.value = resp.data


    } catch (e) {
        console.error(e)
        alert(e.message || 'Failed to load payouts')
    }
    loadingOpen.value = false
}

watch(
    [payoutStart, payoutEnd],
    ([newStart, newEnd]) => {
        // only call if both are set
        if (newStart && newEnd) {
            loadPayouts()
        }
    }
)
const totalPayoutAmount = computed(() => {
    const arr = payoutValues?.value?.rawPaidPayouts
    if (!Array.isArray(arr)) return 0
    // sum in cents, then convert to dollars
    const cents = arr.reduce((sum, p) => sum + (p.amount || 0), 0)
    return cents / 100
})


const totalUpcomingAmount = computed(() => {
    const arr = payoutValues?.value?.upcomingByDate
    if (!Array.isArray(arr)) return 0
    // sum in cents, then convert to dollars
    const cents = arr.reduce((sum, p) => sum + (p.amount || 0), 0)
    return cents
})

const chartData = computed(() => {
    if (!payoutValuesByMonth.value) return null

    const labels = payoutValuesByMonth.value.map(r =>
        // parse "YYYY-MM-01" and format "MMM YY"
        moment(r.month + '-01', 'YYYY-MM-DD').format('MMM YY')
    )

    const data = payoutValuesByMonth.value.map(r => r.total)
    return {
        labels,
        datasets: [
            {
                label: 'Payouts',
                data,
                backgroundColor: '#166534'
            }
        ]
    }
})

const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: { display: false },
        title: { display: true, text: 'Payouts by Month' },
        datalabels: {
            display: context => context.dataset.data[context.dataIndex] > 0,
            color: 'white',
            anchor: 'end',
            align: 'start',
            font: { size: 12 },
            formatter: v => `$${v.toFixed(0)}`
        }
    },
    scales: {
        x: {
            grid: { display: false },
            ticks: { /* your x-axis tick settings */ }
        },
        y: {
            beginAtZero: true,
            grid: { display: false },
            ticks: {
                callback: v => `$${v.toFixed(0)}`
            }
        }
    }
}

const formattedPayouts = computed(() => {
    const list = payoutValues.value?.rawPaidPayouts || []
    return list.map(p => ({
        id: p.id,
        date: moment.unix(p.arrival_date).format('MMM D, YYYY'),
        amount: (p.amount / 100).toFixed(2),
        currency: p.currency.toUpperCase()
    }))
})
</script>
<template>
  

    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Inflow Amounts<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">Here are the payments into your bank account</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:credit-card" />
            </CardTitle>

        </CardHeader>
        <div v-if="loadingOpen"
                class=" bg-gray-300 bg-opacity-70 flex items-center justify-center rounded-b-lg ">
                <Icon class="z-50 h-60 cursor-pointer text-bottom text-white animate-spin" size="100"
                    name="material-symbols:circles-ext-outline" />

            </div>
        <CardContent v-else class="grid  max-h-[800px] overflow-y-auto text-sm">
            <div class="grid grid-cols-2 gap-4">
                <div class="">
                    <label class="block text-sm font-medium">Start Date</label>
                    <input type="date" v-model="payoutStart" :min="payoutStart" :max="payoutEnd"
                        class="mt-1 block  border-gray-300 rounded-md border p-1 " />
                </div>
                <div>
                    <label class="block text-sm font-medium">End Date</label>
                    <input type="date" v-model="payoutEnd" :min="payoutStart"
                        class="mt-1 block border-gray-300 rounded-md border p-1" />
                </div>
            </div>

            <div class="text-left mt-4 text-sm">
                <div class="">
                    <strong>Total Paid: </strong>
                    <div class="flex items-center text-4xl font-bold text-green-800">{{ totalPayoutAmount.toFixed(2) }} </div>
                </div>

            </div>
            <div class="mt-2 border-b pb-2 ">
                <strong>By Date: </strong>
                <div v-for="p in formattedPayouts" :key="p.id" class="flex justify-between ">
                    <span class="font-semibold">{{ p.date }}</span>
                    <span><strong>{{ p.amount }} </strong> {{ p.currency }}</span>
                </div>
            </div>
          
            <div class="h-64 mt-2">
                <Bar v-if="chartData" :data="chartData" :options="chartOptions" />
            </div>

            <!-- <div v-if="upcomingAmount !== null" class="text-center mt-4">
                    <div class="text-lg font-semibold">
                        upcomingAmount: {{ totalUpcomingAmount }} {{ currency }}
                    </div>
                </div> -->

        </CardContent>
    </Card>

</template>