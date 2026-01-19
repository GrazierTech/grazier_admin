<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchBirthdaysByUser } from '@/utils/memberUtils'
import { useMemberStore } from '@/stores/memberStore';
import { purchaseUpgrade } from '@/utils/billingUtils';
import FreshImg from '@/assets/img/Fresh.jpeg';
import RookieImg from '@/assets/img/Rookie.jpeg';
import ChampionImg from '@/assets/img/Champion.jpeg';
import UltimateImg from '@/assets/img/Ultimate.jpeg';
import MegaImg from '@/assets/img/Mega.jpeg';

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
const allPlans = ref('')
const selectedPlan = ref('')
const isSubmitting = ref(false);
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
        const plansResponse = await fetchAllPlans(token, API_BASE_URL)
        userInfo.value = userResponse.data
        gymsMembers.value = membersResponse.data;
        allPlans.value = plansResponse.data
        console.log('userInfo', userInfo)

        userInfo.value.addOns.forEach(addOn => {
            if (addOn.type === 'members') memberPacks.value = addOn.quantity
            if (addOn.type === 'locations') locationPacks.value = addOn.quantity
        
        })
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

function getPlanImage(planName) {
    const lookup = {
        Fresh: FreshImg,
        Rookie: RookieImg,
        Champion: ChampionImg,
        Ultimate: UltimateImg,
        Mega: MegaImg,
    };
    return lookup[planName] || '';
}

async function onUpgrade() {
    navigateTo('/accountUpgrade')
    console.
        log('plan', plan)
}

function getFeatures(plan) {
    try {
        return typeof plan.features === 'string'
            ? JSON.parse(plan.features)
            : plan.features;
    } catch {
        return [];
    }
}

// Add-on state
const memberPacks = ref(0);
const locationPacks = ref(0);

function incMembers() { memberPacks.value++; }
function decMembers() { if (memberPacks.value > 0) memberPacks.value--; }
function incLocations() { locationPacks.value++; }
function decLocations() { if (locationPacks.value > 0) locationPacks.value--; }

// cost calculation
const addOnCost = computed(() =>
    memberPacks.value * 30 + locationPacks.value * 50
);


function getBrandIcon(brand) {
    return brandIcons[brand.toLowerCase()] || '/icons/card.svg';
}

async function submitUpgrade() {
    if (isSubmitting.value) return; // prevent double call
    isSubmitting.value = true;
    if (!selectedPlan && memberPacks.value === 0 && locationPacks.value === 0) {
        return alert('Please select a plan or add-ons before upgrading.');
    }
    const token = localStorage.getItem('token');
    if (!token) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
        return;
    }

    const result = await purchaseUpgrade(
        token,
        API_BASE_URL,
        selectedPlan.value?.planId,
        memberPacks.value,
        locationPacks.value
    );

    if (result.success) {
        // your API returns { success:true, subscription: {...}, addOns: [...] }
        alert('Upgrade successful!');
        const userResponse = await fetchUserInfo(token,API_BASE_URL)
        userInfo.value = userResponse.data
        const { data } = result;
        userInfo.value.addOns.forEach(addOn => {
      if (addOn.type === 'members')   memberPacks.value   = addOn.quantity
      if (addOn.type === 'locations') locationPacks.value   = addOn.quantity
      isSubmitting.value = false; // reset for future attempts
    })

       // console.log('result', result);
        //console.log('Upgrade successful!', data.subscription, data.addOns);
        navigateTo('/accountDetails')
        // TODO: refresh the user’s session info or UI here
    } else {
        // errors come back as { success:false, error: '…' }
        const errMsg = result.error || result.message || 'Unknown error';
        alert(`Upgrade error: ${errMsg}`);
    }
}
function getPlanBorderColor(planName) {
    const colors = {
        Fresh: 'border-gray-600',
        Rookie: 'border-green-700',
        Champion: 'border-blue-700',
        Ultimate: 'border-purple-700',
        Mega: 'border-orange-600',
    };
    return colors[planName] || 'border-gray-300';
}

// Background color lookup
function getPlanBgColor(planName) {
    return {
        Fresh: 'bg-gray-600',
        Rookie: 'bg-green-700',
        Champion: 'bg-blue-700',
        Ultimate: 'bg-purple-700',
        Mega: 'bg-orange-600',
    }[planName] || 'bg-white';
}

function getPlanFontColor(planName) {
    return {
        Fresh: 'text-gray-600',
        Rookie: 'text-green-700',
        Champion: 'text-blue-700',
        Ultimate: 'text-purple-700',
        Mega: 'text-orange-600',
    }[planName] || 'text-white';
}

async function selectNewPlan(newPlan) {
    console.log('selectedPlan', selectedPlan)
    selectedPlan.value = newPlan;
}


</script>

<template>
    <!-- Plans Grid -->
    <div class="mb-4 ">
        <div class="pl-1 text-lg font-bold text-center flex flex-col w-full items-center justify-center">
            <h1 class="text-2xl mb-1 ">Upgrade Your Plan</h1>
            <h1 class="text-4xl mb-2">No Hidden Fees</h1>
            <p class="text-lg font-light text-black max-w-xl pb-2 ">
                Unlock premium features with transparent pricing, a reliable system you can trust, and flexible options
                that grow with your business.
            </p>
        </div>
    </div>
    <div class="grid grid-cols-1  md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5  py-1 ">
        <div v-for="plan in allPlans" :key="plan.planId" :class="[
            getPlanBgColor(plan.name),
            'border p-6 shadow transition-transform transform duration-300 ease-in-out text-white flex flex-col',
            selectedPlan.name === plan.name ? 'scale-105 z-[99]' : 'hover:scale-105'
        ]"
            class="border p-6 shadow hover:shadow-lg transition-transform transform hover:scale-105 duration-300 ease-in-out text-white flex flex-col">
            <img :src="getPlanImage(plan.name)" :alt="`${plan.name} plan image`"
                class="w-32 h-auto mx-auto mb-2 rounded-full border-8" :class="getPlanBorderColor(plan.name)" />
            <h2 class="text-xl font-bold mb-2 text-center">{{ plan.name }}</h2>
            <p class="text-3xl font-bold mb-4 text-center">
                ${{ (plan.monthlyAmount / 100).toFixed(0) }}
                <span class="text-base font-normal">/mo</span>
            </p>
            <div class="flex items-center ">
                <Icon name="material-symbols:groups-3" class="text-white  mr-2" size="28" /><strong
                    class="mr-2">Members:
                </strong> up to
                <span class="font-semibold text-2xl ml-2">{{ plan.maxMembers }}</span><br />
            </div>

            <div class="flex items-center ">
                <Icon name="material-symbols:other-houses" class="text-white  mr-2" size="28" /><strong
                    class="mr-2">Locations:</strong> up to <span class="font-semibold text-3xl  ml-2">{{
                        plan.maxLocations }}</span>
            </div>
            <ul class="my-4 space-y-1 text-sm text-left">
                <li v-for="feat in getFeatures(plan)" :key="feat">
                    • {{ feat }}
                </li>
            </ul>
            <div v-if="plan.name === userInfo.subscription.plan.name"
                class="w-full py-2 mt-auto text-center font-bold text-white items-center flex justify-center">
                <Icon name="material-symbols:check-rounded" class="text-white  mr-2" size="28" /> Current Plan
            </div>
            <button v-else @click="selectNewPlan(plan)"
                class="w-full bg-white py-2 rounded hover:bg-gray-200 mt-auto font-bold flex items-center justify-center"
                :class="getPlanFontColor(plan.name)">
                <Icon v-if="selectedPlan.name === plan.name" name="material-symbols:check-rounded " class="mr-2"
                    size="24" />
                {{ selectedPlan.name === plan.name ? `Selected ${plan.name}` : `Choose ${plan.name}` }}
            </button>
        </div>
    </div>



    <!-- Add Capacity Section -->
    <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <h3 class="text-2xl font-bold mb-4">Add Extra Capacity</h3>
            <div class="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <!-- Members -->
                <div class="p-2 border flex flex-col space-y-6 bg-green-800 text-white ">
                    <div class="items-center flex flex-row">
                        <h4 class="font-medium text-xl mr-1">+100 Members Capacity </h4>
                        <p class="text-gray-600">($30/Per)</p>
                    </div>

                    <div class="flex items-center justify-center space-x-3 mb-2 ">

                        <button @click="decMembers" :disabled="memberPacks === 0"
                            class="px-3 py-1 bg-white rounded disabled:opacity-50 font-bold text-green-800">–</button>
                        <span class="w-16 bg-white text-green-800 p-1 rounded font-semibold text-center">{{ memberPacks
                            * 100 }}</span>
                        <button @click="incMembers"
                            class="px-3 py-1 bg-white rounded font-bold text-green-800">+</button>
                    </div>

                    <p class="mt-auto ml-auto  font-semibold">Members Subtotal: ${{ memberPacks * 30 }}</p>
                </div>

                <!-- Locations -->
                <div class="p-2 border flex flex-col space-y-6  bg-green-800 text-white ">
                    <div class="items-center flex flex-row">
                        <h4 class="font-medium text-xl mr-1">+1 Location Capacity </h4>
                        <p class="text-gray-600">($50/Per)</p>
                    </div>
                    <div class="flex items-center justify-center space-x-3 mb-2 ">
                        <button @click="decLocations" :disabled="locationPacks === 0"
                            class="px-3 py-1 bg-white rounded bg-white disabled:opacity-50 text-green-800">–</button>
                        <span class="w-16 bg-white text-green-800 p-1 rounded font-semibold text-center">{{
                            locationPacks }}</span>
                        <button @click="incLocations" class="px-3 py-1 bg-white  rounded text-green-800">+</button>
                    </div>

                    <p class="mt-auto ml-auto  font-semibold">Locations Subtotal: ${{ locationPacks * 50 }}</p>

                </div>
            </div>
        </div>
        <div class="">
            <h3 class="text-2xl font-bold mb-4">Total Cost</h3>
            <div class="border p-4 space-y-2 text-normal font-medium">

                <!-- Computed plan object (selected or current) -->
                <div class="flex justify-between font-normal bg-green-100 p-2">
                    <span>Total Members</span>
                    <span>{{ (selectedPlan?.maxMembers ?? userInfo?.subscription?.plan?.maxMembers) + (memberPacks *
                        100)
                        }}</span>
                </div>
                <div class="flex justify-between font-normal bg-green-100 p-2">
                    <span>Total Locations</span>
                    <span>{{ (selectedPlan?.maxLocations ?? userInfo?.subscription?.plan?.maxLocations) + locationPacks
                    }}</span>
                </div>

                <hr class="my-2" />

                <div class="flex justify-between bg-gray-100 p-2">
                    <span>Plan ({{ selectedPlan?.name ?? userInfo?.subscription?.plan?.name }})</span>
                    <span>
                        ${{ ((selectedPlan?.monthlyAmount ?? userInfo?.subscription?.plan?.monthlyAmount) /
                            100).toFixed(0)
                        }}
                    </span>
                </div>
                <div class="flex justify-between bg-gray-100 p-2">
                    <span>Extra Members Packs ({{ memberPacks }} × 100)</span>
                    <span>${{ memberPacks * 30 }}</span>
                </div>
                <div class="flex justify-between bg-gray-100 p-2">
                    <span>Extra Locations Packs ({{ locationPacks }})</span>
                    <span>${{ locationPacks * 50 }}</span>
                </div>

                <hr class="my-2" />

                <div class="flex justify-between text-xl font-bold">
                    <span>Total Monthly Cost</span>
                    <span>
                        ${{
                            (
                                (selectedPlan?.monthlyAmount ?? userInfo?.subscription?.plan?.monthlyAmount) / 100
                                + (memberPacks * 30)
                                + (locationPacks * 50)
                            ).toFixed(0)
                        }}
                    </span>
                </div>
            </div>
        </div>
    </div>
    <div class="mt-6 text-right">
        <button @click="submitUpgrade()"  class="bg-green-800 text-white py-2 px-6 rounded disabled:opacity-50"   :disabled="isSubmitting">
            Purchase Upgrade (Total: ${{ (
                (selectedPlan?.monthlyAmount ?? userInfo?.subscription?.plan?.monthlyAmount) / 100
                + (memberPacks * 30)
                + (locationPacks * 50)
            ).toFixed(0) }})
        </button>
    </div>

</template>
