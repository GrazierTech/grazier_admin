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
const userInfo = ref('')

// -------------
// 1) Fetch Oldest Students
// -------------
const loadAccountInfo = async () => {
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
        const userResponse = await fetchUserInfo(token,API_BASE_URL)
        userInfo.value = userResponse.data
        gymsMembers.value = membersResponse.data;

        //console.log('userInfo acct det', userInfo.value)
        //console.log('selected.value', selected.value)
        // Filter by gym


        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}



// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {

}, { immediate: true })

onMounted(async () => {
    await loadAccountInfo()
})

async function redirectToEditProfile() {
    navigateTo('/editPRofile')
}

</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Account Details<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer" @click="redirectToEditProfile">Click
                        here to edit your profile</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="mdi:party-popper" />
            </CardTitle>

        </CardHeader>
        <CardContent class="grid gap-2 max-h-[400px] overflow-y-auto text-sm">
  <div class="grid grid-cols-2 gap-x-4">
    <div class="text-right pr-2"><strong>Name:</strong></div>
    <div class="flex flex-row">{{ userInfo.name }}<div class="text-gray-300 italic text-xs"> ({{ userInfo.id }})</div></div>   
    <div class="text-right pr-2"><strong>Email:</strong></div>
    <div>{{ userInfo.email }}</div>

    <div class="text-right pr-2"><strong>Mobile:</strong></div>
    <div>{{ userInfo.mobile }}</div>

    <div class="text-right pr-2"><strong>Address:</strong></div>
    <div>
      {{ userInfo.address }}<br />
      <span v-if="userInfo.address2">{{ userInfo.address2 }}<br /></span>
      {{ userInfo.city }}, {{ userInfo.state }} {{ userInfo.postcode }}<br />
      {{ userInfo.country }}
    </div>

    <div class="text-right pr-2"><strong>Time zone:</strong></div>
    <div>{{ userInfo.timezone }}</div>

    <div class="text-right pr-2"><strong>Level:</strong></div>
    <div>{{ userInfo.user_level }}</div>

    <div class="text-right pr-2"><strong>Joined:</strong></div>
    <div>{{ new Date(userInfo.createdAt).toLocaleDateString() }}</div>

    <div class="text-right pr-2"><strong>Last update:</strong></div>
    <div>{{ new Date(userInfo.updatedAt).toLocaleDateString() }}</div>
  </div>
</CardContent>
     </Card>
</template>