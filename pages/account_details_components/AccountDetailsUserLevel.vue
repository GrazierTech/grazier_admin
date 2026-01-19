<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchBirthdaysByUser } from '@/utils/memberUtils'
import { useMemberStore } from '@/stores/memberStore';

import FreshImg    from '@/assets/img/Fresh.jpeg';
import RookieImg   from '@/assets/img/Rookie.jpeg';
import ChampionImg from '@/assets/img/Champion.jpeg';
import UltimateImg from '@/assets/img/Ultimate.jpeg';
import MegaImg     from '@/assets/img/Mega.jpeg';

const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allBirthdays = ref([])
const selectedGymBirthdays = ref([])
const planDialog = ref('')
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

async function redirectToEditProfile() {
    navigateTo('/editPRofile')
}
const plan = computed(() => userInfo.value?.subscription?.plan || {});
const features = computed(() => {
    if (!plan.value.features) return [];
    try {
        return typeof plan.value.features === 'string'
            ? JSON.parse(plan.value.features)
            : plan.value.features;
    } catch {
        return [];
    }
});

const planImage = computed(() => {
  switch (plan.value.name) {
    case 'Fresh':     return FreshImg;
    case 'Rookie':    return RookieImg;
    case 'Champion':  return ChampionImg;
    case 'Ultimate':  return UltimateImg;
    case 'Mega':      return MegaImg;
    default:          return '';
  }
});

async function onUpgrade(){
    navigateTo('/accountUpgrade')
    console.log('plan',plan)
}
</script>
<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Plan Details<br>
                    <span class="text-gray-600 font-normal text-sm cursor-pointer" @click="">Click on the button to
                        upgrade</span>
                </span>
                <div v-if="plan.name" class="  ml-auto">
                            <img :src="planImage" :alt="`${plan.name} plan image`"
                                class="mx-auto w-16 h-auto rounded-full " />
                          
                        </div>
            </CardTitle>

        </CardHeader>
        <CardContent class="grid gap-2 max-h-[400px] overflow-y-auto text-sm">
            <div v-if="userInfo && userInfo.subscription" class="">

                <div class="grid grid-cols-1 gap-x-4 text-sm">

                    <div class="text-2xl font-bold flex items-center">
                     
                        {{ plan.name }}
                        <span class="font-normal">(${{ (plan.monthlyAmount / 100).toFixed(2) }}/mo)</span>
                        <div class="flex items-center ml-auto">
                            <!-- Pulsing dot, only if active -->
                            <span v-if="userInfo.subscription.status === 'active'" class="relative flex h-3 w-3">
                                <span
                                    class="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping"></span>
                                <span class="relative inline-flex h-3 w-3 rounded-full bg-green-800"></span>
                            </span>

                            <!-- Status text -->
                            <span :class="[
                                'ml-2 text-lg font-normal h-full',
                                userInfo.subscription.status === 'active' ? 'text-green-800' : 'text-gray-600'
                            ]">
                                {{ userInfo.subscription.status }}
                            </span>
                        </div>
                    </div>
                    <div class="text-left pr-2 mt-2"><strong>Started:</strong> {{
                        dayjs(userInfo.subscription.startDate).format('MMM D, YYYY') }}</div>
                    <div class="text-left pr-2"><strong>Next Billing: </strong> {{
                        dayjs(userInfo.subscription.currentPeriodEnd).format('MMM D, YYYY') }}</div>
                </div>

                <div class="mt-3">
                    <strong>Features:</strong>
                    <ul class="list-disc list-inside ml-4 mt-1 text-sm space-y-1">
                        <li v-for="(f, i) in features" :key="i">{{ f }}</li>
                    </ul>
                </div>
                <!-- only show if plan is not Mega -->
                <div v-if="plan.name !== 'Mega'" @click="onUpgrade(plan)" class="w-[110px] ml-auto cursor-pointer mt-4"
                    title="Upgrade plan">
                    <div class="text-white bg-green-800 p-2 hover:bg-green-900 flex gap-1 rounded-lg items-center">
                        <Icon name="material-symbols:arrow-circle-up" size="25"
                            class="text-white hover:text-green-500" />
                        Upgrade
                    </div>
                </div>
            </div>
        </CardContent>
    </Card>
</template>