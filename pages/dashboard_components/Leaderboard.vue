<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchBirthdaysByUser } from '@/utils/memberUtils'
import { useMemberStore } from '@/stores/memberStore';
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allBirthdays = ref([])
const selectedGymBirthdays = ref([])
const allSimpleMembers = ref('')
const memberStore = useMemberStore();
// Additional placeholders, if needed
const allLeaderboardsForRankings = ref('')
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const gymsMembers = ref('')


// -------------
// 1) Fetch Oldest Students
// -------------
const loadLeaderBoard = async () => {
    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
            return;
        }
        const membersResponse = await fetchMembers(token)
        const receivedOverallLeaderboard = await fetchOverallLeaderOfGymBoardByUser(token, API_BASE_URL)
        const receivedSimpleMembers = await fetchAllSimpleMembersByUser(token, API_BASE_URL)
        gymsMembers.value = membersResponse.data;
       allSimpleMembers.value = receivedSimpleMembers.data
        allLeaderboardsForRankings.value = receivedOverallLeaderboard.data
        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}

const computeAverageLeaderboards = computed(() => {
    // Assume selected.value holds the gymId of the currently selected gym
    // and allLeaderboardsForRankings.value holds the fetched overall leaderboard data.
    const gymId = selected.value;
    const gyms = allLeaderboardsForRankings.value || [];
    const simpleMembers = allSimpleMembers.value || [];

    // Find the gym data for the selected gym
    const gymData = gyms.find(gym => gym.gymId == gymId);
    const simpleMemberData = simpleMembers.find(gym => gym.gymId == gymId);
    //   console.log('gym.gymId',gyms)
    //   console.log('gymId',gymId)
    //console.log('simpleMemberData',simpleMemberData)
    if (!gymData || !gymData.membersFlag) {
        return { allMembers: [], membershipMembers: [] };
    }

    const leaderboards = gymData.leaderboards;

    // Mapping between each leaderboard key and the property that holds the score
    const mappingList = [
        { key: "latestDateLeaderboard", prop: "score" },
        { key: "standingLeaderboard", prop: "standingScore" },
        { key: "attendanceLeaderboard", prop: "attendanceScore" },
        { key: "averageAttendanceLeaderboard", prop: "averageAttendanceScore" },
        { key: "programRankLeaderboard", prop: "percentile" }
    ];

    // Helper function to aggregate scores for a given group ("allMembers" or "membershipMembers")
    function aggregateForGroup(groupKey) {
        // Create a union map of memberId -> { memberId, firstName, lastName, total }
        const unionMap = {};
        mappingList.forEach(mapping => {
            const list = (leaderboards[mapping.key] && leaderboards[mapping.key][groupKey]) || [];
            list.forEach(item => {
                const memberId = item.memberId;
                if (!unionMap[memberId]) {
                    unionMap[memberId] = {
                        memberId,
                        firstName: item.firstName || "",
                        lastName: item.lastName || "",
                        photoUrl: simpleMemberData.members.find(member => member.memberId == memberId).photoUrl,

                        total: 0
                    };
                }
                // Add the score from this leaderboard (or 0 if missing)
                unionMap[memberId].total += Number(item[mapping.prop]) || 0;
            });
        });
        // For each member, compute the average by dividing the total by the number of leaderboards (5)
        const aggregated = Object.values(unionMap).map(item => ({
            ...item,
            averageScore: item.total / mappingList.length,
            rating: computeRating(item.total / mappingList.length)
        }));
        // Sort the aggregated results descending by averageScore
        aggregated.sort((a, b) => b.averageScore - a.averageScore);
        // Assign rank (starting at 1)
        aggregated.forEach((item, index) => {
            item.rank = index + 1;
        });
        return aggregated;
    }

    return {
        allMembers: aggregateForGroup("allMembers"),
        membershipMembers: aggregateForGroup("membershipMembers")
    };
});
function computeRating(score) {
    // Since the gradeBoundaries are defined from highest to lowest,
    // iterate and return the first label that meets the condition.
    for (let boundary of gradeBoundaries) {
        if (score >= boundary.threshold) {
            return boundary.label;
        }
    }
    return "I"; // default label if none matches
}

// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {
    if (allBirthdays.value.length === 0) return;
    console.log('allBirthdays', allBirthdays)
    // Re-filter for the newly selected gym
    const filteredByGym = allBirthdays.value
        .find(item => item.gymId == selected.value)
    selectedGymBirthdays.value = filteredByGym

}, { immediate: true })

onMounted(async () => {
    await loadLeaderBoard()
})
const redirectToMemberDetails = async (memberId) => {
    console.log('gymsMembers',gymsMembers)
    memberStore.setMember(gymsMembers.value.find(member => member.memberId == memberId));
    //console.log('memberstore',memberStore.currentMember)
    router.push('/memberDetails');
};

const gradeBoundaries = [
    { threshold: 95, label: "S+" },
    { threshold: 90, label: "S" },
    { threshold: 85, label: "A+" },
    { threshold: 80, label: "A" },
    { threshold: 75, label: "B+" },
    { threshold: 70, label: "B" },
    { threshold: 65, label: "C+" },
    { threshold: 60, label: "C" },
    { threshold: 55, label: "D+" },
    { threshold: 50, label: "D" },
    { threshold: 45, label: "E+" },
    { threshold: 40, label: "E" },
    { threshold: 35, label: "F+" },
    { threshold: 30, label: "F" },
    { threshold: 25, label: "G+" },
    { threshold: 20, label: "G" },
    { threshold: 15, label: "H+" },
    { threshold: 10, label: "H" },
    { threshold: 5, label: "I+" },
    { threshold: 0, label: "I" }
];


</script>
<template>
<Card >
   
    <Tabs default-value="membershipMembers" class="p-2 ">
        <TabsList>
            <TabsTrigger value="membershipMembers">
                Membership Members
            </TabsTrigger>
            <TabsTrigger value="allMembers">
                All Members
            </TabsTrigger>

        </TabsList>

        <TabsContent value="membershipMembers" class="mt-0">
            <Card className="  p-2 col-span-1" x-chunk="charts-01-chunk-0">
                <CardHeader class="py-3 px-0">
                    <CardTitle class="flex items-center">
                        <span>
                            Leaderboard for Membership Members<br>
                            <span class="text-gray-600 font-normal text-sm">Overall ranking for all areas for members
                                with membership</span>
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div v-for="(member, index) in computeAverageLeaderboards.membershipMembers.slice(0, 15)"
                        :key="member.memberId" @click="redirectToMemberDetails(member.memberId)"
                        :class="index === 0 ? 'text-xl font-bold h-[100px]' : 'text-sm text-base'"
                        class="py-1 border-b border-gray-200 items-center flex cursor-pointer" :style="index === 0
                            ? {
                                backgroundImage: `linear-gradient(to right, rgba(255,255,255,1) 0%, transparent 100%), url(${member.photoUrl ? member.photoUrl : profile_picture})`,
                                backgroundPosition: 'right center, right center',
                                backgroundRepeat: 'no-repeat, no-repeat',
                                backgroundSize: '50%, 50%'
                            }
                            : {
                                backgroundImage: `linear-gradient(to right, rgba(255,255,255,1) 0%, rgba(255,255,255,0.5) 100%), url(${member.photoUrl ? member.photoUrl : profile_picture})`,
                                backgroundPosition: 'right center, right center',
                                backgroundRepeat: 'no-repeat, no-repeat',
                                backgroundSize: '50%, 50%'
                            }">
                        <span class="mr-2 flex items-center">
                            <template v-if="index === 0">
                                <!-- Crown icon for rank 1 -->
                                <Icon class="text-yellow-300" size="50" name="mdi:crown" />
                            </template>
                            <template v-else-if="index === 1">
                                <!-- Trophy for rank 2 -->
                                <Icon class="text-gray-400" size="25" name="mdi:trophy" />
                            </template>
                            <template v-else-if="index === 2">
                                <!-- Trophy for rank 3 -->
                                <Icon class="text-yellow-700" size="25" name="mdi:trophy" />
                            </template>
                            <template v-else>
                                <!-- Otherwise, display the rank number -->
                                <span class="font-bold">
                                    {{ index + 1 }}
                                </span>
                            </template>
                        </span>

                        <span class="mr-2">
                            {{ member.firstName }} {{ member.lastName }}
                        </span>

                        <span class="ml-auto mr-2" :class="{
                            'text-red-700': member.rating === 'S' || member.rating === 'S+',
                            'text-orange-500': member.rating === 'A' || member.rating === 'A+',
                            'text-purple-700': member.rating === 'B' || member.rating === 'B+',
                            'text-blue-700': member.rating === 'C' || member.rating === 'C+',
                            'text-green-800': member.rating === 'D' || member.rating === 'D+',
                            'text-black': member.rating === 'E' || member.rating === 'E+',
                            'text-gray-700': member.rating === 'F+' || member.rating === 'F'
                        }" style="-webkit-text-stroke: 1px black; text-stroke: 1px black;">
                            {{ member.rating }}
                        </span>
                    </div>

                </CardContent>


            </Card>
        </TabsContent>
        <TabsContent value="allMembers" class="mt-0">
            <Card className=" p-2 col-span-1" x-chunk="charts-01-chunk-0">
                <CardHeader class="py-3 px-0">
                    <CardTitle class="flex items-center">
                        <span>
                            Leaderboard for All Members<br>
                            <span class="text-gray-600 font-normal text-sm">Overall ranking for all areas for all
                                members with
                                or without membership</span>
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div v-for="(member, index) in computeAverageLeaderboards.allMembers.slice(0, 15)"
                        :key="member.memberId" @click="redirectToMemberDetails(member.memberId)"
                        :class="index === 0 ? 'text-xl font-bold h-[100px]' : 'text-sm text-base'"
                        class="py-1 border-b border-gray-200 items-center flex cursor-pointer" :style="index === 0
                            ? {
                                backgroundImage: `linear-gradient(to right, rgba(255,255,255,1) 0%, transparent 100%), url(${member.photoUrl ? member.photoUrl : profile_picture})`,
                                backgroundPosition: 'right center, right center',
                                backgroundRepeat: 'no-repeat, no-repeat',
                                backgroundSize: '50%, 50%'
                            }
                            : {
                                backgroundImage: `linear-gradient(to right, rgba(255,255,255,1) 0%, rgba(255,255,255,0.5) 100%), url(${member.photoUrl ? member.photoUrl : profile_picture})`,
                                backgroundPosition: 'right center, right center',
                                backgroundRepeat: 'no-repeat, no-repeat',
                                backgroundSize: '50%, 50%'
                            }">
                        <span class="mr-2 flex items-center">
                            <template v-if="index === 0">
                                <!-- Crown icon for rank 1 -->
                                <Icon class="text-yellow-300" size="50" name="mdi:crown" />
                            </template>
                            <template v-else-if="index === 1">
                                <!-- Trophy for rank 2 -->
                                <Icon class="text-gray-400" size="25" name="mdi:trophy" />
                            </template>
                            <template v-else-if="index === 2">
                                <!-- Trophy for rank 3 -->
                                <Icon class="text-yellow-700" size="25" name="mdi:trophy" />
                            </template>
                            <template v-else>
                                <!-- Otherwise, display the rank number -->
                                <span class="font-bold">
                                    {{ index + 1 }}
                                </span>
                            </template>
                        </span>

                        <span class="mr-2">
                            {{ member.firstName }} {{ member.lastName }}
                        </span>

                        <span class="ml-auto mr-2" :class="{
                            'text-red-700': member.rating === 'S' || member.rating === 'S+',
                            'text-orange-500': member.rating === 'A' || member.rating === 'A+',
                            'text-purple-700': member.rating === 'B' || member.rating === 'B+',
                            'text-blue-700': member.rating === 'C' || member.rating === 'C+',
                            'text-green-800': member.rating === 'D' || member.rating === 'D+',
                            'text-black': member.rating === 'E' || member.rating === 'E+',
                            'text-gray-700': member.rating === 'F+' || member.rating === 'F'
                        }" style="-webkit-text-stroke: 1px black; text-stroke: 1px black;">
                            {{ member.rating }}
                        </span>
                    </div>

                </CardContent>


            </Card>
        </TabsContent>
    </Tabs>
</Card>
</template>