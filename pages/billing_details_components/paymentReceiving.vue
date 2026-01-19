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
const userInfo = ref('')

const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
// Create an array to hold the past 6 months
const months = [];

const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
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
            //console.log('gyms', gyms.value)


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


async function connectStripeHandle() {
    const token = localStorage.getItem('token')
    if (!token) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
    }
    try {
        const url = await connectStripe(token, API_BASE_URL)
        window.location.href = url
    } catch (err) {
        // show your own toast/alert here
        console.error(err)
        alert(err.message)
    }
}

async function reauthHandler() {
    const token = localStorage.getItem('token')
    if (!token) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
    }
    const { success, url, message } = await reauthStripe(token, API_BASE_URL);
    if (success && url) {

        window.location.href = url;
    } else {
        alert(message || 'Failed to update Stripe connection.');
    }
}
// Helper function that computes a rating based on a score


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
                <div v-if="!userInfo.stripeAccountId" class="flex flex-col gap-6">
                    <div class="flex items-center font-semibold text-red-800 animate-pulse">
                        <Icon name="material-symbols:error" class="text-red-800 mr-1" size="25" /> Stripe currently not
                        setup
                    </div>

                    <!-- If not yet connected -->
                    <button @click="connectStripeHandle"
                        class="btn btn-green ml-auto p-2 rounded-lg bg-green-800 text-white hover:bg-green-600">
                        Connect your Stripe account
                    </button>
                </div>
                <!-- If already connected -->
                <div v-else class="flex flex-col gap-6">
                    <div class="flex items-center font-semibold text-green-800">
                        <Icon name="material-symbols:check-circle" class="text-green-800 mr-1 " size="25" /> Stripe
                        Connected: {{ userInfo.stripeAccountId }}
                    </div>

                    <button @click="reauthHandler"
                        class="btn btn-green ml-auto p-2 rounded-lg bg-green-800 text-white hover:bg-green-600">
                        Re-authenticate / Update bank details
                    </button>
                </div>

            </CardContent>
        </Card>

</template>