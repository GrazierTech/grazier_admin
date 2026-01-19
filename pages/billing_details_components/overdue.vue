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
        overdueInvoices.value = resp
        //console.log('overdueInvoices', overdueInvoices)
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



const totalOutstandingCents = computed(() => {
    // 1) grab stripeCustomerIds for the members in the selected gym
    const customerIds = gymsMembers.value
        .filter(m => m.gymId === selectedGym.value.gymId)
        .map(m => m.stripeCustomerId)

    // 2) filter invoices to only those customers
    return overdueInvoices.value
        .filter(inv => customerIds.includes(inv.customer))
        // 3) sum the amount_remaining
        .reduce((sum, inv) => sum + (inv.amount_remaining || 0), 0)
})

// and if you want it in dollars:
const totalOutstanding = computed(() => (totalOutstandingCents.value / 100).toFixed(2))



function formatDate(unixTs) {
    return moment.unix(unixTs).format('MMM D, YYYY')
}

function goToMemberBilling (mId) {
  // make sure store is set
  thisGymMembers.value.find(member => member.memberId == mId)
  memberStore.setMember( thisGymMembers.value.find(member => member.memberId == mId))
  // navigate to whatever your “member details” route is
  router.push(`/MemberBilling`)
}


</script>
<template>


    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Overdue Payments<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">All the overdue payments are here
                        below</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:credit-card-clock" />
            </CardTitle>

        </CardHeader>
        <div v-if="loadingOpen"
                class=" bg-gray-300 bg-opacity-70 flex items-center justify-center rounded-b-lg ">
                <Icon class="z-50 h-60 cursor-pointer text-bottom text-white animate-spin" size="100"
                    name="material-symbols:circles-ext-outline" />

            </div>
        <CardContent v-else class="grid  max-h-[600px] overflow-y-auto text-sm">
            <div>
                <strong>Total Overdue atm</strong>
                <div class="flex items-center text-4xl font-bold text-orange-700">
                    {{ totalOutstanding }}
                </div>
            </div>
            <div v-for="member in invoiceSummary" :key="member.memberId" @click="goToMemberBilling(member.memberId)" class="mt-2 cursor-pointer">
                <h3 class="font-semibold">
                    {{ member.firstName }} {{ member.lastName }}
                    <span class="text-xs text-gray-500">({{ member.email }})</span>
                </h3>
                <ul class="list-disc ml-4">
                    <li v-for="inv in member.invoices" :key="inv.id" class="flex justify-between">
                        <template v-if="inv.due_date">
                            {{ formatDate(inv.due_date) }}
                        </template>
                        <template v-else>
                            No Due Date
                        </template>
                        <span class="font-semibold text-orange-600">
                            {{ (inv.amount_remaining / 100).toFixed(2) }} AUD
                        </span>
                    </li>
                </ul>
            </div>
        </CardContent>
    </Card>

</template>