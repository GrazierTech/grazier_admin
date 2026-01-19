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
const invoiceSummary = computed(() => {
    //console.log('ruin')
    // ensure it's an array
    const members = Array.isArray(gymsMembers.value)
        ? gymsMembers.value
        : [];
    //console.log('members', members)
    // map stripeCustomerId → member info
    const memberMap = members.reduce((map, m) => {
        map[m.stripeCustomerId] = m;
        return map;
    }, {});
    // console.log('memberMap', memberMap)
    // now group invoices by memberId
    const byMember = overdueInvoices.value.reduce((acc, invoice) => {
        const member = memberMap[invoice.customer];
        if (!member) return acc;      // skip unknown customers
        const key = member.memberId;
        if (!acc[key]) {
            acc[key] = {
                memberId: member.memberId,
                firstName: member.firstName,
                lastName: member.lastName,
                phone: member.phoneNumber,
                email: member.email,
                gymId: member.gymId,
                invoices: []
            };
        }
        acc[key].invoices.push(invoice);
        return acc;
    }, {});

    // if you need an array:
    return Object.values(byMember);
});





function formatDate(unixTs) {
    return moment.unix(unixTs).format('MMM D, YYYY')
}

async function sendStaffKYCReminder(staff) {
  // 1) No auto‑pay → tell them to enable and send back to list
  if (!staff.staffAutomaticPaymentFlag) {
    alert('Please enable automatic payments for this staff member.');
    window.location.href = '/staffs';
    return;
  }

  // 2) Auto‑pay ON but KYC not done → confirm sending a reminder
  if (staff.staffAutomaticPaymentFlag && !staff.payoutsEnabled) {
    const ok = confirm(
      `Are you sure you want to send a reminder email to ${staff.staffEmail}?`
    );
    if (ok) {
      // TODO: call your API to actually send the KYC reminder
      console.log('Reminder sent to', staff.staffEmail);
      alert('Reminder email sent!');
    }
    return;
  }

  // 3) Both true → simply inform them of the upcoming payout estimate
  alert(
    `This staff has automatic payments active and will be paid an estimated $${staff.amountCurrentMonth.toFixed(2)} this month.`
  );
}

</script>
<template>


    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Staff Settings<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">Click on the staff member to send a reminder to complete their
                        KYC</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:emoji-people" />
            </CardTitle>

        </CardHeader>
        <div v-if="loadingOpen" class=" bg-gray-300 bg-opacity-70 flex items-center justify-center rounded-b-lg ">
            <Icon class="z-50 h-60 cursor-pointer text-bottom text-white animate-spin" size="100"
                name="material-symbols:emoji-people" />

        </div>
        <CardContent v-else class="text-sm max-h-[600px] overflow-y-auto">
            <!-- Header -->
            <div class="text-xs  grid grid-cols-6 px-4 py-2 border-b font-semibold bg-gray-100">
                <div class="col-span-4">Name</div>
                <div class="text-center">Auto Pay</div>
                <div class="text-center">KYC</div>
            </div>

            <!-- Rows -->
            <div v-for="staff in staffList" :key="staff.staffId" @click="sendStaffKYCReminder(staff)" :class="[
                'grid grid-cols-6 px-2 py-1 border-b border-white cursor-pointer',
                staff.staffAutomaticPaymentFlag && staff.payoutsEnabled
                    ? 'bg-green-200'          // ✅ both true → light green
                    : staff.staffAutomaticPaymentFlag && !staff.payoutsEnabled
                        ? 'bg-orange-200'            // ⚠️ auto‑pay true, KYC false → light red
                        : !staff.staffAutomaticPaymentFlag && !staff.payoutsEnabled
                            ? 'bg-red-200'         // ✗ both false → orange
                            : 'bg-red-200'           // fallback (e.g. auto‑pay false, KYC true)
            ]">

                <!-- Name -->
                <div class="col-span-4">{{ staff.staffName }}</div>

                <!-- Automatic Payment Flag -->
                <div class="text-center">
                    <span v-if="staff.staffAutomaticPaymentFlag" class="text-green-600 font-bold">
                        <Icon name="material-symbols:check-circle" size="20" />
                    </span>
                    <span v-else class="text-red-600 font-bold">
                        <Icon name="material-symbols:error-circle-rounded" size="20" />
                    </span>
                </div>

                <!-- KYC / Payouts Enabled -->
                <div class="text-center">
                    <span v-if="staff.payoutsEnabled" class="text-green-600 font-bold">
                        <Icon name="material-symbols:check-circle" size="20" />
                    </span>
                    <span v-else class="text-red-600 font-bold">
                        <Icon name="material-symbols:error-circle-rounded" size="20" />
                    </span>
                </div>
            </div>
            <div class="mt-2 ">
                <span class="font-semibold">Legend</span>
                <ul class="mb-4 space-y-2 text-sm ">
                    <li class="flex items-center  bg-gradient-to-r from-green-200 to-white p-1">

                        Only staff with green background will be paid automatically.
                    </li>
                    <li class="flex items-center bg-gradient-to-r from-orange-200 to-white p-1">

                        Orange indicates that the staff has not enabled automatic payments.
                    </li>
                    <li class="flex items-center bg-gradient-to-r from-red-200 to-white p-1">

                        Red means staff needs to login and verify their payout details.
                    </li>
                </ul>
            </div>
        </CardContent>
    </Card>

</template>