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
const gymsMembersWithMembership = ref('')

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
        const userResponse = await fetchUserInfo(token, API_BASE_URL)
        const gymResponse = await fetchGymsInfo(token)
        userInfo.value = userResponse.data
        gymsMembers.value = membersResponse.data;
        gyms.value = gymResponse.data;
        gymsMembersWithMembership.value= gymsMembers.value.filter(m => m.membershipId > 0
        ).length
       
        // console.log('membersResponse acct det', gymsMembers.value)
        //console.log('gyms acct det', gyms.value)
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

const plan = computed(() => userInfo.value?.subscription?.plan || {})

// find the addon objects (or default to zero packs)
const memberAddonPacks = computed(() => {
    return userInfo.value?.addOns?.find(a => a.type === 'members')?.quantity || 0
})
const locationAddonPacks = computed(() => {
    return userInfo.value?.addOns?.find(a => a.type === 'locations')?.quantity || 0
})

const memberCapacity = computed(() =>

    (plan.value.maxMembers || 0) + (memberAddonPacks.value || 0) * 100
)

const memberUsageCount = computed(() =>
    gymsMembersWithMembership.value
)

const memberUsagePercent = computed(() => {
    if (!memberCapacity.value) return 0
    return Math.min(100, (memberUsageCount.value / memberCapacity.value) * 100)
})

const memberUsageColor = computed(() => {
    const p = memberUsagePercent.value
    if (p >= 90) return 'bg-red-600'
    if (p >= 75) return 'bg-orange-500'
    if (p >= 50) return 'bg-yellow-400'
    return 'bg-green-500'
})

const locCapacity = computed(() =>
    (plan.value.maxLocations || 0) + (locationAddonPacks.value || 0)
)

const locUsageCount = computed(() =>
    gyms?.value?.length
)

const locUsagePercent = computed(() => {
    if (!locCapacity.value) return 0
    return Math.min(100, (locUsageCount.value / locCapacity.value) * 100)
})

const locUsageColor = computed(() => {
    const p = locUsagePercent.value
    if (p >= 90) return 'bg-red-600'
    if (p >= 75) return 'bg-orange-500'
    if (p >= 50) return 'bg-yellow-400'
    return 'bg-green-500'
})
</script>

<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Account Usage<br>
                    <span class="text-gray-600 font-normal text-sm">
                        Your account usage limits are below
                    </span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:data-usage" />
            </CardTitle>
        </CardHeader>

        <CardContent class="grid gap-4 max-h-[400px] overflow-y-auto text-sm">
            <!-- Plan limits -->
            <div class="flex items-center">
                <span class="mr-1 rounded bg-green-800 text-white p-1 ">Member limit: </span>
                <span><strong class="mr-1">{{
                    plan.maxMembers }}</strong> (plan)</span> <span v-if="memberAddonPacks > 0">+ <strong class="mr-1">{{
                        memberAddonPacks * 100 }}</strong> (addon) </span>= <span><strong class="mr-1">{{ memberAddonPacks * 100 +
                            plan.maxMembers }}</strong>(total)</span>
                <span class="font-semibold"></span>
            </div>
            <div class="flex items-center">
                <span class="mr-1 rounded bg-green-800 text-white p-1 ">Location limit: </span>

                <span><strong class="mr-1">{{
                    plan.maxLocations }}</strong> (plan)</span> <span v-if="locationAddonPacks > 0">+ <strong class="mr-1">{{
                        locationAddonPacks }}</strong> (addon) </span>= <span><strong class="mr-1">{{ locationAddonPacks  +
                            plan.maxLocations }}</strong>(total)</span>
                <span class="font-semibold"></span>



            </div>

            <!-- …the rest of your usage UI goes here… -->
            <!-- for example: effective total capacity -->
            <div class="flex ">

                <div class="mt-4 space-y-1 w-full">
                    <div class="flex justify-between text-sm font-medium">
                        <span>Members Capacity {{ memberUsageCount }} / {{ memberCapacity }}</span>
                        <span class="ml-auto">{{ Math.round(memberUsagePercent) }}%</span>
                    </div>
                    <div class="w-full h-4 bg-gray-200 rounded overflow-hidden">
                        <div :class="['h-full', memberUsageColor]" :style="{ width: memberUsagePercent + '%' }"></div>
                    </div>
                </div>
            </div>
            <div class="flex flex-col">
                <div class="flex justify-between items-center text-sm font-medium ">
                    <span>Locations: {{ locUsageCount }} / {{ locCapacity }}</span>
                    <span>{{ Math.round(locUsagePercent) }}%</span>
                </div>

                <!-- Slots row -->
                <div class="flex gap-1 w-full">
                    <div v-for="n in locCapacity" :key="n" class="h-4 rounded-sm flex-1" :class="n <= locUsageCount
                        ? locUsageColor
                        : 'border-2 border-gray-300 bg-transparent'"></div>
                </div>
            </div>
        </CardContent>
    </Card>
</template>