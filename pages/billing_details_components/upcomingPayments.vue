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
const memberStore = useMemberStore();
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

const currency = ref('')
const selectedDatePending = ref([])
const selectedIso = ref(null)
const payoutValues = ref('')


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

            //console.log('receivedPayoutsByMonth', receivedPayoutsByMonth)
            await initDefaults()
            await loadPayouts()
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



const totalUpcomingAmount = computed(() => {
    const list = payoutValues.value?.upcomingByDate
    if (!Array.isArray(list)) return 0

    // coerce p.amount to a Number, sum them up
    const total = list.reduce((sum, p) => {
        const amt = Number(p.amount) || 0
        return sum + amt
    }, 0)

    return total
})

const formattedUpcomingPayouts = computed(() => {
    const list = payoutValues.value?.upcomingByDate || []
    return list
        .map(({ date, amount }) => {
            const rounded = Math.round(amount * 100) / 100
            return {
                iso: date,                                  // keep the real YYYY-MM-DD
                label: moment(date).format('MMM D, ddd'),    // e.g. "Jul 19, Sat"
                amount: rounded.toFixed(2)
            }
        })
        // sort newest first by the ISO string
        .sort((a, b) => moment(b.iso).unix() - moment(a.iso).unix())
})
const maxAmount = computed(() => {
    const arr = formattedUpcomingPayouts.value.map(p => p.amount)
    return arr.length ? Math.max(...arr) : 0
})


function loadPendingTxnsForDate(isoDate) {
    selectedIso.value = isoDate
    // compute Unix range for the whole day:
    const start = moment(isoDate, 'YYYY-MM-DD').startOf('day').unix()
    const end = moment(isoDate, 'YYYY-MM-DD').endOf('day').unix()
    selectedDatePending.value = payoutValues?.value?.rawPendingTxns.filter(txn =>
        txn.available_on >= start && txn.available_on <= end
    )
    //console.log('selectedDatePending',selectedDatePending)
    // console.log('isoDate', isoDate)
    // console.log('start', start)
    // console.log('end', end)
    // console.log('payoutValues?.value?.rawPendingTxns', payoutValues?.value?.rawPendingTxns)
    // console.log('selectedDatePending', selectedDatePending.value)
}

const selectedDatePendingEnriched = computed(() =>
    selectedDatePending.value.map(txn => {
        const member = thisGymMembers.value.find(
            m => m.stripeCustomerId === txn.customer
        )

        return {
            ...txn,
            memberName: member
                ? `${member.firstName} ${member.lastName}`
                : 'Non-member transaction'
        }
    })
)

// 2️⃣ click handler to set the clicked member into your store
function selectMemberByCustomer(customerId) {
    const member = thisGymMembers.value.find(
        m => m.stripeCustomerId === customerId
    )
    if (member) {
        memberStore.setMember(member)
        router.push(`/MemberBilling`)
        // now your store has the member; you can navigate or open a detail pane…
    } else {
        alert('This is a non-member transaction')
    }
}
</script>
<template>
   


    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Upcoming Inflow Payments<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">Upcoming inflow payments for this
                        month ({{ payoutStart }} - {{ payoutEnd }}) Click on the date for more info</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:arrow-drop-down-circle-outline" />
            </CardTitle>

        </CardHeader>
        <div v-if="loadingOpen"
                class=" bg-gray-300 bg-opacity-70 flex items-center justify-center rounded-b-lg ">
                <Icon class="z-50 h-60 cursor-pointer text-bottom text-white animate-spin" size="100"
                    name="material-symbols:circles-ext-outline" />

            </div>
        <CardContent v-else class="grid  max-h-[600px] overflow-y-auto text-sm">
            

            <div class="text-left mt-4 text-sm">
                <div class="">
                    <strong>Total Upcoming for the Month: </strong>
                    <div class="flex items-center text-4xl font-bold text-green-800">{{ totalUpcomingAmount.toFixed(2)
                        }} </div>
                </div>

            </div>
            <div class="mt-2 pb-2">
                <strong>By Date:</strong>
                <div v-for="p in formattedUpcomingPayouts" :key="p.iso" class="flex items-center my-1 cursor-pointer"
                    @click="loadPendingTxnsForDate(p.iso)">
                    <span class="w-28 font-semibold">{{ p.label }}</span>
                    <div class="flex-1 h-2 bg-gray-200 mx-2 rounded overflow-hidden">
                        <div class="h-full bg-green-800" :style="{ width: Math.abs(p.amount) / maxAmount * 100 + '%' }" />
                    </div>
                    <span><strong>{{ p.amount }}</strong></span>
                </div>
            </div>
            <div v-if="selectedDatePending.length" class="mt-4">
                <h4 class="font-semibold">
                    Transactions on {{ moment(selectedIso, 'YYYY-MM-DD').format('MMM D, YYYY') }}
                </h4>
                <ul class="mt-2 space-y-1">
                    <li v-for="txn in selectedDatePendingEnriched" @click="selectMemberByCustomer(txn.customer)"
                        :key="txn.id" class="flex justify-between cursor-pointer">
                        <span class="font-semibold">{{ txn.memberName }} <span
                                class="text-gray-600 text-xs italic font-normal">({{ txn.description || txn.type
                                }})</span></span>
                        <span>
                            <span class="whitespace-nowrap">
                                <strong>{{ (txn.amount / 100).toFixed(2) }}</strong>&nbsp;{{ txn.currency.toUpperCase()
                                }}
                            </span>
                        </span>
                    </li>
                </ul>
            </div>

            <div class="text-gray-500" v-else>
                Please select a date to see its transactions
            </div>



        </CardContent>
    </Card>

</template>