<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchBirthdaysByStaff } from '@/utils/staff/dashboardUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { useMemberStore } from '@/stores/memberStore';
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allBirthdays = ref([])
const selectedGymBirthdays = ref([])

const memberStore = useMemberStore();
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
const redirectToMemberDetails = async (memberId) => {
    //console.log('memberid',memberId)
    memberStore.setMember(gymsMembers.value.find(member => member.memberId == memberId));
    //console.log('memberstore',memberStore.currentMember)
    router.push('/memberDetails');
};

// -------------
// 1) Fetch Oldest Students
// -------------
const loadBirthdays = async () => {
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
        const receivedBirthdays = await fetchBirthdaysByStaff(staffToken, API_BASE_URL)
        if (!receivedBirthdays.success) {
            alert('Server has issue please check with Admin [Error at:oldset setudents Pull]')
            return;
        }

        gymsMembers.value = membersResponse.data;
        const data = receivedBirthdays.data || []
        allBirthdays.value = data
        // console.log('receivedBirthdays', receivedBirthdays.value)
        //console.log('selected.value', selected.value)
        // Filter by gym


        selectedGymBirthdays.value = allBirthdays.value

        //console.log('selectedGymBirthdays', selectedGymBirthdays.value)
        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}



// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------


onMounted(async () => {
    await loadBirthdays()
})

const formatBirthday = (dateOfBirth) => {
    // Assuming dateOfBirth is in "YYYY-MM-DD" format.
    return dayjs(dateOfBirth, "YYYY-MM-DD").format("MMM DD");
};

// Function to calculate the number of days until the next birthday
const daysUntilBirthday = (nextBirthdayISO) => {
    const today = dayjs().startOf('day');
    const nextBirthday = dayjs(nextBirthdayISO).startOf('day');
    return nextBirthday.diff(today, 'day');
};

// Function to check if the birthday is today
const isBirthdayToday = (nextBirthdayISO) => {
    // console.log('nextBirthdayISO',nextBirthdayISO)
    // console.log('dayjs()',dayjs())

    return dayjs().isSame(dayjs(nextBirthdayISO), 'day');
};

</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Upcoming Birthdays<br>
                    <span class="text-gray-600 font-normal text-sm">Birthdays incoming!</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="mdi:party-popper" />
            </CardTitle>

        </CardHeader>

        <CardContent class="grid gap-1 max-h-[400px] overflow-y-auto">
            <div>
                <div v-if="!selectedGymBirthdays?.birthdays?.length" class="text-gray-500 italic">
                    There are no upcoming birthdays
                </div>
                <div v-else>
                    <!-- Loop over the member birthdays -->
                    <div v-for="member in selectedGymBirthdays.birthdays" :key="member.memberId"
                        :class="{ 'bg-pink-200 p-2': isBirthdayToday(member.nextBirthday) }"
                        class=" border-b py-1 flex items-center justify-between rounded-lg m-1  cursor-pointer"
                        @click="redirectToMemberDetails(member.memberId)">
                        <!-- Name with birthday formatted (month day) in brackets -->
                        <div class="text-sm flex items-center">
                            <img :src="member.photoUrl ? member.photoUrl : profile_picture" alt="Profile Picture"
                                class="w-8 h-8 rounded-full mr-2" />
                            <span class="font-semibold transition-colors hover:text-green-600">{{ member.firstName }} {{
                                member.lastName }}</span>
                            <small class="pl-1"> ({{ formatBirthday(member.dateOfBirth) }})</small>
                        </div>

                        <!-- Days until birthday or a special display if it's today -->
                        <div class="text-sm">
                            <span v-if="isBirthdayToday(member.nextBirthday)">
                                <Icon name="mdi:cake" size="26"
                                    class="text-red-500 inline-block mr-1 pr-1 animate-ping" />

                            </span>
                            <span v-else>
                                {{ daysUntilBirthday(member.nextBirthday) }} day<span
                                    v-if="daysUntilBirthday(member.nextBirthday) !== 1">s</span> left
                                <Progress :model-value="(1 - (daysUntilBirthday(member.nextBirthday) / 365)) * 100" />
                            </span>
                        </div>
                    </div>
                    <!-- Optionally, you might have a button to load more -->

                </div>
            </div>
        </CardContent>
    </Card>
</template>