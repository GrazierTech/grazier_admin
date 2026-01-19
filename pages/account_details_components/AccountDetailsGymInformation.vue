<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchBirthdaysByUser } from '@/utils/memberUtils'
import { useMemberStore } from '@/stores/memberStore';

import 'flag-icons/css/flag-icons.min.css';
import { getCode } from 'country-list'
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
        const received = await fetchGymsInfo(token)
        userInfo.value = userResponse.data
        gymsMembers.value = membersResponse.data;
        gyms.value = received.data
        //console.log('userInfo', userInfo.value)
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

const COUNTRY_ALIASES = {
    'united states': 'US',
    'united states of america': 'US',
    'usa': 'US',
    'viet nam': 'VN',
    'vietnam': 'VN',
    // …add others as needed
}
const flagCode = (country) => {
    if (!country) return 'un'  // UN “earth” for empty
    const key = country.trim().toLowerCase()
    // 1) try exact match
    let code = getCode(country)
    // 2) fallback to our alias map
    if (!code && COUNTRY_ALIASES[key]) {
        code = COUNTRY_ALIASES[key]
    }
    // 3) fallback to UN
    return code ? code.toLowerCase() : 'un'
}
function editGym(id) {
    selected.value = String(id)
  router.push('/editGym')
}

</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Your Gyms<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer">Click
                        here on your gym to edit</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:home" />
            </CardTitle>

        </CardHeader>
        <CardContent class="grid gap-4 max-h-[400px] overflow-y-auto text-sm">
            <div v-for="gym in gyms" :key="gym.gymId" class="border-b pb-4 last:border-0">
                <div class="flex flex-row cursor-pointer"   @click="editGym(gym.gymId)">

                    <img :src="gym.profilePictureUrl || profile_picture" alt="Gym avatar"
                        class="w-10 h-10 rounded-full object-cover mr-3" />
                    <div class="flex flex-col font-semibold">

                        <div class="flex flex-row"> <span v-if="flagCode(gym.country)" class="fi mr-1"
                                :class="`fi-${flagCode(gym.country)}`" aria-hidden="true"> </span>{{ gym.name }} <span
                                class="text-sm text-gray-500 italic ml-1 font-normal"> ({{ gym.timezone }})</span>

                        </div>
                        <div class="font-normal">
                            {{ gym.address }}
                            <span v-if="gym.address2">{{ gym.address2 }}</span>
                            {{ gym.city }}, {{ gym.state }}, {{ gym.country }}  {{ gym.postcode }}
                        </div>
                        <span class="">{{ gym.contact_number }}</span>
                    </div>

                </div>
            </div>
        </CardContent>
    </Card>
</template>