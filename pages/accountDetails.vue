<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { ref, nextTick } from 'vue'
import { BarChart } from '@/components/ui/chart-bar'
import { LineChart } from '@/components/ui/chart-line'
import Container from './dashboard_components/Container.vue'
import AccountDetailsInformation from './account_details_components/AccountDetailsInformation.vue'
import AccountDetailsGymInformation from './account_details_components/AccountDetailsGymInformation.vue'
import AccountDetailsPayments from './account_details_components/AccountDetailsPayments.vue'
import AccountDetailsUserLevel from './account_details_components/AccountDetailsUserLevel.vue'
import AccountDetailsUsage from './account_details_components/AccountDetailsUsage.vue'
import AccountDetailsBilling from './account_details_components/AccountDetailsBilling.vue'
import OldestStudents from './dashboard_components/OldestStudents.vue'
import Birthdays from './dashboard_components/Birthdays.vue'
import Leaderboard from './dashboard_components/Leaderboard.vue'
import DashboardMessages from './dashboard_components/DashboardMessages.vue'
import TodayClasses from './dashboard_components/TodayClasses.vue'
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
const route = useRoute();
const membersJoinedThisMonth = ref('')
const membersJoinedThisMonthPct = ref('')
const membersJoinedThisYear = ref('')
const barChartData = ref('')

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

const handlePaymentsSaved = () => {
    reloadNuxtApp({
        path: route.fullPath,
        ttl: 1000,
    })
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
      selectedGym.value    = gyms.value.find(g => g.gymId == newValue)
      thisGymMembers.value = gymsMembers.value.filter(m => m.gymId == newValue)
      gymsLoaded.value = true
    }
  },
  { immediate: true }
)



// Helper function that computes a rating based on a score


</script>
<template>
    <div v-if="gymsLoaded">
        <header class=" pb-2 flex">
            <div class="content-end"> <img class="aspect-square max-w-[50px] rounded-full mr-3"
                    v-if="selectedGym.profilePictureUrl" :src="selectedGym.profilePictureUrl"
                    alt="Gym Profile Picture" />


                <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else
                    :src="'../_nuxt/assets/img/blank_dp.png'" alt="Gym Profile Picture" />
            </div>
            <div>
                <h1 class="font-bold font-bold text-3xl capitalize">{{ selectedGym.name }}
                    <NuxtLink href="/editGym">
                        <TooltipProvider :delayDuration="100">
                            <Tooltip>
                                <TooltipTrigger>
                                    <Icon class="z-50 cursor-pointer text-bottom text-gray-500" size="20"
                                        name="material-symbols:edit-note" />

                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Edit Gym Information</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                    </NuxtLink>
                    <!-- <Button @click="test()"></Button> -->
                </h1>

                <h5 class="text-gray-400 text-sm italic">{{ selectedGym.address + ", " + selectedGym.city + ", " +
                    selectedGym.state
                    + ", " + selectedGym.country }} ({{ selectedGym.timezone }} {{ gymLocalTime }})</h5>
            </div>
        </header>
        <main>
            <div class="items-start justify-center gap-6 rounded-lg p-8 md:grid lg:grid-cols-2 xl:grid-cols-3">
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1 mb-6">
                    <Container>
                        <AccountDetailsInformation />
                    </Container>
                    <Container>
                        <AccountDetailsGymInformation />
                    </Container>
                </div>
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1  mb-6">
                    <Container>
                        <AccountDetailsPayments @saved="handlePaymentsSaved" />
                    </Container>
                    <Container>
                        <AccountDetailsUserLevel />
                    </Container>
                    <Container>
                     
                    </Container>
                </div>
                <div
                    class="col-span-2 grid items-start gap-6 lg:col-span-2 lg:grid-cols-2 xl:col-span-1 xl:grid-cols-1">
                    <Container>
                      <AccountDetailsUsage/>
                    </Container>
                    <Container>
                     
                      <AccountDetailsBilling />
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