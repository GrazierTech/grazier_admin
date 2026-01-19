<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import { useMemberStore } from '@/stores/memberStore';
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { fetchUserOldestStudentsByStaff } from '@/utils/staff/dashboardUtils'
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
        const receivedOldestStudents = await fetchUserOldestStudentsByStaff(staffToken, API_BASE_URL)
        if (!receivedOldestStudents.success) {
            alert('Server has issue please check with Admin [Error at:oldset setudents Pull]')
            return;
        }

        gymsMembers.value = membersResponse.data;
        const data = receivedOldestStudents.data || []
        allOldestStudents.value = data
        //console.log('allOldestStudents', allOldestStudents.value)
        
        // Filter by gym
        selectedGymOldestStudents.value = allOldestStudents.value
        console.log('selectedGymOldestStudents.value', selectedGymOldestStudents.value)
      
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
const maxDays = computed(() => {
  const days = selectedGymOldestStudents.value.members.map(m => m.daysSinceJoined)
  return days.length ? Math.max(...days) : 0
})

onMounted(async () => {
    await loadOldestStudents()
})

function getWidthPercentage(days) {
  if (maxDays.value === 0) return 0
  // multiply then round to one decimal place
  return Math.round((days / maxDays.value * 100) * 10) / 10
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
  <!-- If there are no members, show a message -->
  <div v-if="!selectedGymOldestStudents?.members?.length" class="text-gray-500 italic">
    No oldest students found for this gym.
  </div>

  <!-- Otherwise, show the gym name and list -->
  <div v-else class="mb-4">
  

    <!-- Loop through up to 10 oldest members -->
    <div
      v-for="member in selectedGymOldestStudents.members.slice(0, 10)"
      :key="member.memberId"
      @click="redirectToMemberDetails(member.memberId)"
      class="mb-2 cursor-pointer"
    >
      <div
        class="relative bg-gray-200 rounded overflow-hidden"
        :title="`${member.firstName} ${member.lastName}`"
      >
        <!-- Proportional bar -->
        <div
          class="bg-green-800 text-white px-2 py-0 flex items-center"
          :style="{ width: getWidthPercentage(member.daysSinceJoined) + '%' }"
        >
          {{ member.daysSinceJoined }} days
          <img
            v-if="member.photoUrl"
            :src="member.photoUrl"
            alt="Member Photo"
            class="ml-auto w-6 h-6 object-cover rounded-full"
          />
        </div>
      </div>
    </div>
  </div>
</CardContent>
    </Card>
</template>