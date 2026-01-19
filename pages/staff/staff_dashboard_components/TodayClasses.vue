<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import moment from 'moment-timezone'
import { fetchSessionsTodayByStaff } from '@/utils/staff/sessionUtils'
import { useMemberStore } from '@/stores/memberStore';
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allGymTodaySessions = ref('')
const selectedGymTodaySessions = ref([])
const selectedSessionBookingList = ref('')
const memberStore = useMemberStore();
const selectedGym = ref('')
// Additional placeholders, if needed
const gyms = ref(null)
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const gymsMembers = ref('')
const sessionDetailsOpen = ref(false)
const redirectToMemberDetails = async (memberId) => {
    //console.log('memberid',memberId)
    memberStore.setMember(gymsMembers.value.find(member => member.memberId == memberId));
    //console.log('memberstore',memberStore.currentMember)
    router.push('/memberDetails');
};

// -------------
// 1) Fetch Oldest Students
// -------------
const loadlTodaySessions = async () => {
    try {
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {

            //    a) …and no gym selected → send back to /
            if (!selectedGym.value) {
                alert('Please login again from your link (802)')
                reloadNuxtApp({
                    path: '/',
                    ttl: 1000
                })
            }
            //    b) …but gym is selected → send to staff login for that gym
            else {
                alert('Please login again from your link (803)')
                reloadNuxtApp({
                    path: `/loginStaff/${selectedGym.value.gymId}`,
                    ttl: 1000
                })
            }
            return  // stop further execution
        }
        const membersResponse = await fetchMembersByStaff(staffToken)
        const receivedAllTodaySessions = await fetchSessionsTodayByStaff(staffToken, API_BASE_URL)
        const received = await fetchGymsInfoByStaff(staffToken)
        if (!receivedAllTodaySessions.success) {
            alert('Server has issue please check with Admin [Error at:today sessions Pull]')
            return;
        }
        if (!received.success) {
            localStorage.removeItem('staffToken') // Clear the staffToken from localStorage
            router.push('/login')
        } else if (received.data == '') {
            router.push('/addGym')
        } else {
            gyms.value = received.data
            selectedGym.value = gyms.value
        }
        gymsMembers.value = membersResponse.data;
        allGymTodaySessions.value = receivedAllTodaySessions.data;
        selectedGymTodaySessions.value = allGymTodaySessions.value


        console.log('selectedGymTodaySessions', selectedGymTodaySessions)
        //console.log('selected.value', selected.value)
        // Filter by gym



        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}

function getContrastColor(hexColor) {
    if (!hexColor) return "black"
    let hex = hexColor.replace("#", "");
    if (hex.length === 3) {
        hex = hex.split("").map(ch => ch + ch).join("");
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    // YIQ formula for brightness
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    // Use a threshold of 155 for deciding text color
    return brightness > 155 ? "black" : "white";
}

// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------

onMounted(async () => {
    await loadlTodaySessions()
})

function sessionStatus(session) {

    // 1) Determine the gym’s timezone
    const tz = session.gym?.timezone || 'UTC';

    // 2) Build a moment for the session start in that zone
    const dateStr = session.occurrence.occurrenceDate; // "YYYY-MM-DD"
    const hh = String(session.occurrence.startHour).padStart(2, '0');
    const mm = String(session.occurrence.startMinutes).padStart(2, '0');

    const startMoment = moment.tz(
        `${dateStr} ${hh}:${mm}`,     // the input string
        'YYYY-MM-DD HH:mm',           // the format
        tz                             // the timezone
    );

    // 3) Compute the end time by adding sessionLength minutes
    const endMoment = startMoment.clone().add(session.sessionLength, 'minutes')

    // 4) Determine if it crossed into the next calendar day
    const crossesMidnight = !startMoment.isSame(endMoment, 'day')

    // 5) “Now” in the gym’s timezone
    const now = moment().tz(tz)

    // 6) Has it started? Has it ended (today)?
    const hasStarted = now.isSameOrAfter(startMoment)
    const hasEnded = !crossesMidnight && now.isAfter(endMoment)
    //console.log('startMoment', startMoment)
    //console.log('now', now)
    return { hasStarted, hasEnded }
}
const sortedSessions = computed(() => {
    const tz = selectedGym?.timezone || 'UTC'
    const now = moment().tz(tz)

    // helper to get the exact start moment in the gym's tz
    const getStart = s =>
        moment.tz(s.occurrence.occurrenceDate, tz)
            .hour(+s.occurrence.startHour)
            .minute(+s.occurrence.startMinutes)

    // helper to get the end moment by adding sessionLength
    const getEnd = s =>
        getStart(s)
            .clone()
            .add(s.sessionLength, 'minutes')

    return [...selectedGymTodaySessions.value].sort((a, b) => {
        const aEnded = getEnd(a).isBefore(now)
        const bEnded = getEnd(b).isBefore(now)

        // 1) finished sessions first
        if (aEnded !== bEnded) {
            return aEnded ? -1 : 1
        }

        // 2) then by start time ascending
        return getStart(a).valueOf() - getStart(b).valueOf()
    })
})

function sessionDetails(session) {
    selectedSessionBookingList.value = session;
    sessionDetailsIsOpen(true)
}
const sessionDetailsIsOpen = (value) => {
    sessionDetailsOpen.value = value;
};
</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Upcoming Sessions<br>
                    <span class="text-gray-600 font-normal text-sm">Today's Sessions</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:sunny" />
            </CardTitle>

        </CardHeader>

        <CardContent class="grid gap-1 max-h-[400px] overflow-y-auto">
            <!-- If there are no sessions, show a friendly message -->
            <div v-if="!sortedSessions.length" class=" text-left text-gray-500 italic">
                There are no sessions starting today
            </div>

            <!-- Otherwise show the table header and list -->
            <template v-else>
                <div class="grid grid-cols-4 font-bold text-xs bg-gray-100 p-2">
                    <div>Session</div>
                    <div>Time</div>
                    <div>Capacity</div>
                    <div>Bookings</div>
                </div>

                <div v-for="session in sortedSessions" :key="session.sessionId" @click="sessionDetails(session)"
                    class="grid grid-cols-4 text-sm p-2 border-b cursor-pointer"
                    :class="{ 'bg-gray-200 text-gray-700': sessionStatus(session).hasEnded }" :style="{
                        background: sessionStatus(session).hasEnded
                            ? ''
                            : `linear-gradient(to right, ${session.sessionColor} 0%, transparent 100%)`,
                        color: sessionStatus(session).hasEnded
                            ? 'darkgray'
                            : getContrastColor(session.sessionColor)
                    }">
                    <!-- Session Name + SessionId -->
                    <div class="flex items-center">
                        <span v-if="sessionStatus(session).hasStarted && !sessionStatus(session).hasEnded"
                            class="w-2 h-2 bg-green-500 rounded-full mr-1 animate-ping"></span>
                        <span>{{ session.sessionName || session.sessionId }}</span>
                    </div>

                    <!-- Time -->
                    <div>
                        {{ session.occurrence.startHour }}:
                        {{ session.occurrence.startMinutes.toString().padStart(2, '0') }} -
                        {{ session.sessionEndHour }}:
                        {{ session.sessionEndMinutes.toString().padStart(2, '0') }}
                    </div>

                    <!-- Capacity -->
                    <div>
                        <span v-if="!session.sessionCapacityFlag">Unlimited</span>
                        <span v-else>
                            {{ session.occurrence.attendees }}/{{ session.sessionCapacity }}
                        </span>
                    </div>

                    <!-- Number of bookings -->
                    <div class="flex justify-center">
                        {{ session.bookings?.length || 0 }}
                    </div>
                </div>
            </template>
        </CardContent>
    </Card>
    <Dialog :open="sessionDetailsOpen" @update:open="sessionDetailsIsOpen">

        <DialogContent class="w-[400px]">
            <DialogHeader>
                <DialogTitle>Who’s Checked‑In</DialogTitle>
            </DialogHeader>

            <div v-if="!selectedSessionBookingList.bookings.length" class="py-8 text-center text-gray-500">
                No one has checked in yet.
            </div>

            <!-- Scrollable list of bookings -->
            <div v-else class="max-h-64 overflow-y-auto">
                <div v-for="booking in selectedSessionBookingList.bookings" :key="booking.bookingId"
                    class="flex items-center justify-between py-2 px-4 border-b last:border-none">
                    <!-- avatar + name -->
                    <div class="flex items-center">
                        <img :src="booking.member.photoUrl || profile_picture" alt="avatar"
                            class="w-8 h-8 rounded-full mr-3 object-cover" />
                        <span class="font-medium">
                            {{ booking.member.firstName }} {{ booking.member.lastName }}
                        </span>
                    </div>

                    <!-- check / cross -->
                    <Icon v-if="booking.checkedIn" name="mdi:check-circle" class="text-green-500" size="20" />
                    <Icon v-else name="mdi:close-circle" class="text-red-500" size="20" />
                </div>
            </div>

            <DialogFooter>
                <Button variant="ghost" @click="sessionDetailsIsOpen(false)">Close</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

</template>