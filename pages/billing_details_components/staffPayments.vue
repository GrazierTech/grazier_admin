<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { ref, nextTick } from 'vue'
import { BarChart } from '@/components/ui/chart-bar'
import { LineChart } from '@/components/ui/chart-line'
import { getAllUserOpenInvoicesByUser } from '@/utils/billingUtils.js'

import { useMemberStore } from '@/stores/memberStore';

import moment from 'moment-timezone'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const gymsMembers = ref([])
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
const overdueInvoices = ref([])
const totalPaid = ref('')
const totalOverdue = ref('')
const payouts = ref('')
const upcomingAmount = ref('')
const memberStore = useMemberStore();
const staffList = ref('')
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
            //console.log('receivedMembers', gymsMembers)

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
    await loadPayouts()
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
        const resp = await getAllUserOpenInvoicesByUser(token, API_BASE_URL)
        const staffResponse = await fetchStaffByUser(token, API_BASE_URL)
        overdueInvoices.value = resp
        staffList.value = staffResponse?.data?.staff
        console.log('staffResponse', staffResponse)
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




</script>
<template>


    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Staff Payments<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">Staff wages are displayed below for
                        current and past month</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:settings-account-box" />
            </CardTitle>

        </CardHeader>
        <div v-if="loadingOpen" class=" bg-gray-300 bg-opacity-70 flex items-center justify-center rounded-b-lg ">
            <Icon class="z-50 h-60 cursor-pointer text-bottom text-white animate-spin" size="100"
                name="material-symbols:settings-account-box" />

        </div>
        <CardContent v-else class="text-sm max-h-[600px] overflow-y-auto">
    <!-- Header -->
    <div
      class="grid grid-cols-8 px-4 py-2 text-xs border-b font-semibold bg-gray-100"
    >
      <div class="col-span-4">Name</div>
      <div class="text-center col-span-2">Last month</div>
      <div class="text-center col-span-2">This month</div>
    </div>

    <!-- Rows -->
    <div
      v-for="staff in staffList"
      :key="staff.staffId"
      :class="[
        'grid grid-cols-8 px-2 py-1 border-b border-white'

      ]"
    >

      <!-- Name -->
      <div class="col-span-4 font-semibold">{{ staff.staffName }}</div>


      <div class="col-span-2 text-center font-semibold">
        
        ${{ Math.round(Number(staff.amountPreviousMonth) || 0) }}
       
       
      </div>

     
      <div class="col-span-2 text-center font-semibold">
        
        ${{ Math.round(Number(staff.amountCurrentMonth) || 0) }}
       
       
      </div>
    </div>
    
  </CardContent>
    </Card>

</template>