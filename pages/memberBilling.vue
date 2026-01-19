<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { ref, nextTick } from 'vue'
import { BarChart } from '@/components/ui/chart-bar'
import { LineChart } from '@/components/ui/chart-line'
import Container from './dashboard_components/Container.vue'
import MemberPaymentMethods from './billing_member_details_components/memberPaymentMethods.vue'
import memberInvoiceHistory from './billing_member_details_components/memberInvoiceHistory.vue'
import MemberUpcomingInvoice from './billing_member_details_components/memberUpcomingInvoice.vue'
import MemberPaymentGraph from './billing_member_details_components/memberPaymentGraph.vue'
import MemberBalanceAndHealth from './billing_member_details_components/memberBalanceAndHealth.vue'
import MemberCreditBalanceAdjustments from './billing_member_details_components/memberCreditBalanceAdjustments.vue'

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
const selectedMember = ref('')

const currentDate = new Date();
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const allLeaderboardsForRankings = ref('')
const memberStore = useMemberStore();
// Create an array to hold the past 6 months
const months = [];

const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}

const gymLocalTime = computed(() => {
    const tz = selectedGym.value.timezone || 'UTC'

    return moment().tz(tz).format('h:mm A')
})

const handleConfirm = () => {
    reloadNuxtApp({
        path: "/addGym",
        ttl: 1000, // default 10000
    });

    closeDialog()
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
        selectedMember.value = memberStore.currentMember
        if (!selectedMember.value) {
            alert("No member selected");
            router.push('/members');
            return
        } else {
            console.log('Current member from store:', selectedMember.value);
        }
        //console.log("gymsLoaded",gymsLoaded.value)
        const received = await fetchGymsInfo(token) // Use the reusable fetchGyms function

        const receivedMembers = await fetchMembers(token)

        if (!received.success) {
            localStorage.removeItem('token') // Clear the token from localStorage
            router.push('/login')
        } else if (received.data == '') {
            navigateTo('/addGym')
        } else {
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
    console.log('memberStore', memberStore.currentMember)
    if (selected.value === '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000,
        })
        // early return if you don’t want to run the rest
        return
    }

    await nextTick()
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
function goToDetails() {
  // make sure store is set
  memberStore.setMember(selectedMember.value)
  // navigate to whatever your “member details” route is
  router.push(`/memberDetails`)
}


// Helper function that computes a rating based on a score


</script>
<template>
    <div v-if="gymsLoaded">
        <header v-if="selectedMember" class=" flex w-full gap-2 flex-col">
            <div class="flex ">
                <div class="content-end">
                    <img class="aspect-square max-w-[50px] rounded-full mr-3" v-if="selectedMember.photoUrl"
                        :src="selectedMember.photoUrl" alt="Gym Profile Picture" />
                    <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else :src="profile_picture"
                        alt="Gym Profile Picture" />
                </div>
                <div class="">
                    <h1 class="font-bold text-3xl capitalize flex ">
                        {{ selectedMember.firstName }} {{ selectedMember.lastName }} <span
                            class="text-xs text-muted-foreground">{{ selectedMember.memberId }}</span>
                    </h1>
                    <h5 class="text-gray-400 text-sm italic">
                        {{ selectedMember.email }} {{ selectedMember.phoneNumber }}
                    </h5>
                </div>
            </div>
            <nav class="text-sm text-gray-400  flex items-center space-x-2">
                <NuxtLink to="/members" class="hover:underline"
                    @click="() => {  router.push('/members') }">Members</NuxtLink>
                <span>/</span>
                <span class="cursor-pointer hover:underline" @click="goToDetails">
                    {{ selectedMember.firstName }} {{ selectedMember.lastName }}
                </span>
                <span>/</span>
                <span class="font-semibold text-gray-600  ">Billing</span>
            </nav>

            <!-- <div class="flex gap-2">
                <Button class="bg-green-800 " @click="editMember()">Edit Member</Button>
            </div> -->

        </header>
        <main>
            <div class="items-start justify-center gap-6 rounded-lg p-4 md:grid lg:grid-cols-2 xl:grid-cols-3">
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1 mb-6">
                    <Container>
                        <MemberPaymentMethods />
                    </Container>
                    <Container>
                        <memberInvoiceHistory />
                    </Container>
                </div>
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1  mb-6">
                    <Container>
                        <MemberUpcomingInvoice />
                    </Container>
                    <Container>
                        <MemberPaymentGraph />
                    </Container>
                    <Container>

                    </Container>
                </div>
                <div
                    class="col-span-2 grid items-start gap-6 lg:col-span-2 lg:grid-cols-2 xl:col-span-1 xl:grid-cols-1">
                    <Container>
                        <MemberBalanceAndHealth />
                    </Container>
                    <Container>
                        <MemberCreditBalanceAdjustments />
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