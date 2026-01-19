<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { ref, nextTick } from 'vue'
import { BarChart } from '@/components/ui/chart-bar'
import { LineChart } from '@/components/ui/chart-line'
import Container from './dashboard_components/Container.vue'
import Notifications from './dashboard_components/Notifications.vue'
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
            //console.log('total members', thisGymMembers.value)


            // Get current date
            const currentDate = new Date();

            // Get the start of the current month
            const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);

            // Get the start of the current year
            const startOfYear = new Date(currentDate.getFullYear(), 0, 1);

            // Loop to get the past 6 months
            for (let i = 5; i >= 0; i--) {
                const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
                const monthName = date.toLocaleString('default', { month: 'short' }); // 'Jan', 'Feb', etc.
                months.push({
                    name: monthName,
                    year: date.getFullYear(),
                    month: date.getMonth(), // 0-11
                    total: 0, // Initialize count to 0
                });
            }
            // Assuming thisGymMembers.value is your array of members
            const stats = computeJoinStats(thisGymMembers.value)

            months.splice(0, months.length, ...stats.months)          // if `months` is a ref‑backed array
            barChartData.value = stats.barChartData
            membersJoinedThisMonth.value = stats.joinedThisMonth
            membersJoinedThisYear.value = stats.joinedThisYear
            membersJoinedThisMonthPct.value = stats.membersJoinedThisMonthPct
            // console.log(`Members joined this month to date: ${joinedThisMonth}`);
            //console.log(`Members joined this year to date: ${joinedThisYear}`);
        }

    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}

function computeJoinStats(members) {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfYear = new Date(now.getFullYear(), 0, 1)

    // build the last 6 month buckets
    const months = []
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthName = d.toLocaleString('default', { month: 'short' })
        months.push({ name: monthName, year: d.getFullYear(), month: d.getMonth(), total: 0 })
    }

    let joinedThisMonth = 0
    let joinedThisYear = 0

    members.forEach(m => {
        const jd = new Date(m.joinDate)
        if (isNaN(jd)) return
        if (jd >= startOfMonth && jd <= now) joinedThisMonth++
        if (jd >= startOfYear && jd <= now) joinedThisYear++
        const bucket = months.find(x => x.year === jd.getFullYear() && x.month === jd.getMonth())
        if (bucket) bucket.total++
    })

    const barChartData = months.map(m => ({ name: m.name, total: m.total }))

    const pctThisMonth = members.length
        ? Math.round((joinedThisMonth / members.length) * 100)
        : 0

    return {
        months,
        joinedThisMonth,
        joinedThisYear,
        barChartData,
        membersJoinedThisMonthPct: pctThisMonth,
    }
}

onMounted(async () => {
    if (selected.value == '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000, // default 10000
        });
    }
    await nextTick()
    await loadGym()
    watch(selected, (newValue) => {
        //console.log('selected',selected.value)
        //console.log("gyms value",gyms.value)

        if (selected.value == 'a') {
            gymsLoaded.value = false // Set the flag to true once gyms are loaded
        } else if (selected.value == 0) {

            gymsLoaded.value = false
        } else {
            //console.log("here too", gyms.value)
            if (gyms.value != null) {

                selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
                thisGymMembers.value = gymsMembers.value.filter(member => member.gymId == selected.value)
                const stats = computeJoinStats(thisGymMembers.value)

                months.splice(0, months.length, ...stats.months)          // if `months` is a ref‑backed array
                barChartData.value = stats.barChartData
                membersJoinedThisMonth.value = stats.joinedThisMonth
                membersJoinedThisYear.value = stats.joinedThisYear
                membersJoinedThisMonthPct.value = stats.membersJoinedThisMonthPct
                gymsLoaded.value = true
            }
        }
        // console.log('selectedGym', selectedGym.value)
    }, { immediate: true })

})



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
                        <Notifications />
                    </Container>
                    <Container>
                        <OldestStudents />
                    </Container>
                </div>
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1  mb-6">
                    <Container>
                        <Leaderboard />
                    </Container>
                    <Container>
                        <TodayClasses />
                    </Container>
                </div>
                <div
                    class="col-span-2 grid items-start gap-6 lg:col-span-2 lg:grid-cols-2 xl:col-span-1 xl:grid-cols-1">
                    <Container>
                        <Card className=" border rounded-lg p-2 col-span-1" x-chunk="charts-01-chunk-0">
                            <CardHeader className="space-y-0 pb-2">
                                <CardDescription class="text-black font-semibold text-md">Total & New Members by Month
                                </CardDescription>
                                <CardTitle className="text-4xl tabular-nums">
                                    {{ thisGymMembers.length }}
                                    <span
                                        className="font-sans text-sm font-normal tracking-normal text-muted-foreground mr-1">
                                        total members
                                    </span>
                                    <span class="text-green-600 text-2xl">+{{ membersJoinedThisMonth }}</span>
                                    <span
                                        className="font-sans text-xs font-normal tracking-normal text-muted-foreground mr-1 text-green-600">
                                        this month
                                    </span>
                                    <span class="text-green-600 text-sm">(+{{ membersJoinedThisMonthPct }}%)</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <BarChart :data="barChartData" index="name" :categories="['total']"  class="min-w-[100px]"
                                    :colors="['#166534']" :y-formatter="(tick, i) =>
                                        typeof tick === 'number'
                                            ? new Intl.NumberFormat('us').format(tick)
                                            : ''" :rounded-corners="4" :show-data-labels="true" :show-y-axis="true" />
                            </CardContent>
                            <CardFooter className="flex-col items-start gap-1">

                            </CardFooter>
                        </Card>
                    </Container>
                    <Container>
                        <Birthdays />


                    </Container>
                    <Container>
                        <DashboardMessages />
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