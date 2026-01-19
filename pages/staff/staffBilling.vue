<script setup>
definePageMeta({
    layout: 'staff',
});

const loading = ref(false)
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { ref, nextTick } from 'vue'
import { BarChart } from '@/components/ui/chart-bar'
import { LineChart } from '@/components/ui/chart-line'
import Container from '@/pages/staff/staff_dashboard_components/Container.vue'

import StaffPaymentReceiving from '@/pages/staff/staffPaymentReceiving.vue';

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
const membersJoinedThisMonth = ref('')
const membersJoinedThisMonthPct = ref('')
const membersJoinedThisYear = ref('')
const barChartData = ref('')
const selectedStaff = ref('')

const currentDate = new Date();
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const allLeaderboardsForRankings = ref('')

// Create an array to hold the past 6 months
const months = [];

const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}



const handleConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)

    reloadNuxtApp({
        path: "/addGym",
        ttl: 1000, // default 10000
    });

    closeDialog()
}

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
    //.log('done')
    if (selected.value == '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000, // default 10000
        });
    }

    await loadGym()


})



// Helper function that computes a rating based on a score


</script>
<template>
    <div v-if="gymsLoaded">
        <header class=" pb-2 flex">

            <div>
                <h1 class="font-bold font-bold text-3xl capitalize">{{ selectedGym.name }}
                    Welcome {{ selectedStaff?.staffName }}
                </h1>

                <h5 class="text-gray-400 text-sm italic">{{ selectedStaff?.staffEmail }} ({{ selectedStaff?.staffPhone
                    }})</h5>
            </div>
        </header>
        <main>
            <div class="items-start justify-center gap-6 rounded-lg p-8 md:grid lg:grid-cols-2 xl:grid-cols-3">
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1">
                    <Container>
                        <StaffPaymentReceiving />
                    </Container>
                    <Container>
                 
                    </Container>
                </div>
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1">

                    <Container>

                    </Container>
                    <Container>
                 
                    </Container>
                    <Container>

                    </Container>
                    <Container>

                    </Container>
                </div>
                <div
                    class="col-span-2 grid items-start gap-6 lg:col-span-2 lg:grid-cols-2 xl:col-span-1 xl:grid-cols-1">
                    <Container>
                     
                    </Container>
                    <Container>
                     
                    </Container>
                    <Container>
                     
                    </Container>
                </div>
            </div>
        </main>
        <Footer />
    </div>
    <AlertDialog :open="isOpen">
        <AlertDialogTrigger></AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ alertTitle }}</AlertDialogTitle>
                <AlertDialogDescription>
                    {{ alertSubtitle }}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel @click="handleConfirm">{{ alertButton }}</AlertDialogCancel>

            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>