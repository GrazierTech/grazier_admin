<script setup>
definePageMeta({
    layout: 'staff',
});


const loading = ref(false)
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { staffConnectStripe } from '@/utils/staff/billingUtils'
import { ref, nextTick } from 'vue'
import moment from 'moment-timezone'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const gymsMembers = ref('')
const thisGymMembers = ref('')
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref('')
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const selectedStaff = ref('')
const returned_stripe = ref('')

const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
// Create an array to hold the past 6 months


const loadGym = async () => {
    //console.log("selected old",selected.value)
    try {
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {

            //    a) …and no gym selected → send back to /
            if (!selectedGym.value) {
                alert('Please login again from your link (8062)')
                reloadNuxtApp({
                    path: '/',
                    ttl: 1000
                })
            }
            //    b) …but gym is selected → send to staff login for that gym
            else {
                alert('Please login again from your link (874)')
                reloadNuxtApp({
                    path: `/loginStaff/${selectedGym.value.gymId}`,
                    ttl: 1000
                })
            }
            return  // stop further execution
        }
        //console.log("gymsLoaded",gymsLoaded.value)
        const received = await fetchGymsInfoByStaff(staffToken) // Use the reusable fetchGyms function
        const receivedMembers = await fetchMembersByStaff(staffToken)
        const receivedStaff = await getStaffProfile(staffToken, API_BASE_URL)
        connectStripeHandle();
        console.log('receivedStaff', receivedStaff)
        //console.log('all good')
        if (!received.success) {
            localStorage.removeItem('staffToken') // Clear the token from localStorage
            router.push('/login')
        } else if (received.data == '') {
            router.push('/addGym')
        } else {

            selectedStaff.value = receivedStaff
            gymsMembers.value = receivedMembers.data
            gyms.value = received.data
            selectedGym.value = gyms.value
            thisGymMembers.value = gymsMembers.value.data
            gymsLoaded.value = true
            //console.log('total members', thisGymMembers.value)         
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



async function connectStripeHandle() {
    const staffToken = localStorage.getItem('staffToken')
    if (!staffToken) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
    }
    try {
        returned_stripe.value = await staffConnectStripe(staffToken, API_BASE_URL)
        console.log('returned', returned_stripe)
    } catch (err) {
        // show your own toast/alert here
        console.error(err)
        alert(err.message)
    }
}

async function reauthHandler() {
    const staffToken = localStorage.getItem('staffToken')
    if (!staffToken) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
    }
    const { success, url, message } = await reauthStripe(staffToken, API_BASE_URL);
    if (success && url) {

        window.location.href = url;
    } else {
        alert(message || 'Failed to update Stripe connection.');
    }
}
// Helper function that computes a rating based on a score
const needsKyc = computed(() => {
  const s = returned_stripe && returned_stripe.status;
  if (!s) return false;
  const missing = (s.missing || []).length > 0;
  return !s.payoutsEnabled || missing || !s.detailsSubmitted;
});

async function goOnboarding() {
  // If backend already sent a fresh link, use it; else request a new one
  if (returned_stripe && returned_stripe.onboardingUrl) {
    window.location.href = returned_stripe.onboardingUrl;
    return;
  }
  // fallback: ask backend to create a fresh onboarding/update link
  const r = await fetch('/billing/staff/stripe/connect-or-status', {
    method: 'POST',
    credentials: 'include'
  });
  const json = await r.json();
  if (json.onboardingUrl) window.location.href = json.onboardingUrl;
}


</script>
<template>

    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Your Receive Payment Methods<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">Your saved payment methods are
                        below</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:credit-card" />
            </CardTitle>

        </CardHeader>
        <CardContent class="grid  max-h-[600px] overflow-y-auto text-sm">
            <div v-if="!returned_stripe" class="text-gray-500">Loading Stripe status…</div>

            <!-- No account yet -->
            <div v-else-if="!returned_stripe.status || !returned_stripe.status.hasAccount" class="flex flex-col gap-4">
                <div class="font-semibold text-red-800">Stripe not connected</div>
                <button @click="startConnect" class="ml-auto p-2 rounded-lg bg-green-800 text-white hover:bg-green-600">
                    Connect your Stripe account
                </button>
            </div>

            <!-- Have account -->
            <div v-else class="flex flex-col gap-4">
                <div class="flex items-center font-semibold"
                    :class="returned_stripe.status.payoutsEnabled ? 'text-green-800' : 'text-amber-800'">
                    <Icon
                        :name="returned_stripe.status.payoutsEnabled ? 'material-symbols:check-circle' : 'material-symbols:warning'"
                        class="mr-1" size="22" />
                    Stripe Connected: {{ returned_stripe.status.accountId }}
                </div>

                <div class="flex flex-wrap gap-2">
                    <span class="rounded-full px-2 py-1 text-xs"
                        :class="returned_stripe.status.payoutsEnabled ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'">
                        Payouts: {{ returned_stripe.status.payoutsEnabled ? 'Enabled' : 'Not ready' }}
                    </span>
                    <span class="rounded-full px-2 py-1 text-xs"
                        :class="returned_stripe.status.chargesEnabled ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'">
                        Charges: {{ returned_stripe.status.chargesEnabled ? 'Enabled' : 'Not ready' }}
                    </span>
                </div>

                <!-- Missing items if any -->
                <div v-if="needsKyc" class="space-y-3">
                    <div v-if="(returned_stripe.status.missing || []).length"
                        class="rounded bg-amber-50 p-3 text-amber-900">
                        <div class="font-medium mb-1">Information needed:</div>
                        <ul class="list-inside list-disc">
                            <li v-for="m in returned_stripe.status.missing" :key="m" class="break-all">{{ m }}</li>
                        </ul>
                    </div>
                    <div v-if="returned_stripe.status.disabledReason" class="rounded bg-red-50 p-3 text-red-800">
                        Reason: {{ returned_stripe.status.disabledReason }}
                    </div>

                    <!-- If KYC needed: open onboarding/update link -->
                    <div class="flex gap-2 ml-auto">
                        <button @click="goOnboarding" class="p-2 rounded-lg bg-black text-white hover:bg-gray-900">
                            Complete verification on Stripe
                        </button>
                        <button @click="refresh" class="p-2 rounded-lg border hover:bg-gray-50">
                            Refresh
                        </button>
                    </div>
                </div>

                <!-- If verified: offer dashboard -->
                <div v-else class="flex gap-2 ml-auto">
                    <button @click="openDashboard" class="p-2 rounded-lg border hover:bg-gray-50">
                        Open Express Dashboard
                    </button>
                    <button @click="refresh" class="p-2 rounded-lg border hover:bg-gray-50">
                        Refresh
                    </button>
                </div>
            </div>
        </CardContent>
    </Card>

</template>