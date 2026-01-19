<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import { useMemberStore } from '@/stores/memberStore';
// ^ If you have these. Otherwise, adapt accordingly.

const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allOldestStudents = ref([])
const selectedGymOldestStudents = ref([])
const memberStore = useMemberStore();
const gymsMembers = ref('')
// Additional placeholders, if needed
const gyms = ref(null)
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;

// -------------
// 1) Fetch Oldest Students
// -------------
const loadOldestStudents = async () => {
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
        const receivedOldestStudents = await fetchUserOldestStudents(token, API_BASE_URL)
        if (!receivedOldestStudents.success) {
            alert('Server has issue please check with Admin [Error at:oldset setudents Pull]')
            return;
        }

        gymsMembers.value = membersResponse.data;
        const data = receivedOldestStudents.data || []
        allOldestStudents.value = data
        //console.log('allOldestStudents', allOldestStudents.value)
        //console.log('selected.value', selected.value)
        // Filter by gym
        selectedGymOldestStudents.value = allOldestStudents.value
            .filter(item => item.gymId == selected.value)
        //console.log('selectedGymOldestStudents', selectedGymOldestStudents.value)
        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}

const redirectToMemberDetails = async (memberId) => {
    //console.log('memberid',memberId)
    memberStore.setMember(gymsMembers.value.find(member => member.memberId == memberId));
    //console.log('memberstore',memberStore.currentMember)
    router.push('/memberDetails');
};


// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {
    if (!allOldestStudents.value) return

    // Re-filter for the newly selected gym
    const filteredByGym = allOldestStudents.value.filter(
        item => item.gymId == newValue
    )
    selectedGymOldestStudents.value = filteredByGym

}, { immediate: true })

onMounted(async () => {
    await loadOldestStudents()
})

function getWidthPercentage(days, gymObj) {
    const maxDays = gymObj.members.reduce((acc, m) => {
        return m.daysSinceJoined > acc ? m.daysSinceJoined : acc
    }, 0)
    // Avoid dividing by zero
    if (maxDays === 0) return 0

    const fraction = days / maxDays
    return (fraction * 100).toFixed(1) // e.g. "25.4"
}

</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Oldest Students<br>
                    <span class="text-gray-600 font-normal text-sm">Your 10 longest-standing members (with a
                        membership)</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="mdi:turtle"/>
            </CardTitle>
        </CardHeader>

        <CardContent class="grid gap-1 max-h-[400px] overflow-y-auto">
            <!-- If the array is empty, show a message -->
            <div v-if="selectedGymOldestStudents.length === 0" class="text-gray-500 italic">
                No oldest students found for this gym.
            </div>

            <!-- Otherwise, loop over gym objects -->
            <div v-else>
                <div v-for="(gymObj, i) in selectedGymOldestStudents" :key="gymObj.gymId" class="mb-4"
                
                >

                    <!-- 1) Compute the max days in a small helper or inlined logic -->
                    <!--    If you *know* the first is the largest, you can do e.g.:
                   const maxDays = gymObj.members[0].daysSinceJoined.
                   Otherwise, do a quick reduce:
            -->
                    <div v-for="(member, idx) in gymObj.members.slice(0, 10)" :key="member.memberId"
                     @click="redirectToMemberDetails(member.memberId)"
                        class="mb-1 rounded flex items-center gap-2 transition-colors duration-500 cursor-pointer">
                        <!-- Photo if available -->
                        <div class="flex-1">
                            <!-- Show a bar indicating (days / maxDays) * 100% width -->
                            <div class="mt-1 bg-black text-white px-2 flex rounded whitespace-nowrap"
                                :style="{ width: getWidthPercentage(member.daysSinceJoined, gymObj) + '%' }"
                                :title="`${member.firstName} ${member.lastName}`">
                                {{ member.daysSinceJoined }} days
                                <img v-if="member.photoUrl" :src="member.photoUrl" alt="Member Photo"
                                    class="ml-auto w-6 h-6 object-cover rounded-full" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </CardContent>
    </Card>
</template>