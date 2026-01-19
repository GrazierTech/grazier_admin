<script setup>
const open = ref(true)
const router = useRouter();
const { currentRoute } = router
import { Check, ChevronsUpDown } from 'lucide-vue-next'

import { ref, nextTick } from 'vue'
import { cn } from '@/lib/utils'
import { useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL
const gyms = ref([]) // To store the gyms data
const isActive = useState('isActive', () => false);
const selected = useState('selected', () => '');

const selectedgym = useState('selectedgym', () => '');
const userLevel = useState('selected', () => '');
const selectedOption = ref('') // To store the selected option
const error = ref('')
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const sidebarState = (state) => {
    //console.log(state)
    isActive.value = state;
};
const data = ref({
    value: ''
})

const route = useRoute()

const fetchFirstGymInfo = async () => {

    //console.log("top Bar Loading")
    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
        }
        //console.log("gymsLoaded",gymsLoaded.value)
        const received = await fetchGymsInfo(token) // Use the reusable fetchGyms function
        //console.log("received",received.data)
        if (!received.success) {
            localStorage.removeItem('token') // Clear the token from localStorage
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
        } else if (received.value == '') {
            //console.log("no jims owned")
            selected.value = 0
            navigateTo('/addGym')
            return
        } else {
            gyms.value = received.data // Populate gyms data
            //console.log("gym value",received.data)
        }
    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }
    //console.log("data",data)
    //console.log("data-value",data.value)
    // Populate form fields with user data
    //console.log(gyms.value.length)
    if (gyms.value.length > 0) {
        // Check localStorage for a previously selected gym id.
        const storedGymId = localStorage.getItem('selectedGym');
        if (storedGymId) {
            selected.value = storedGymId;
            // Optionally, find the matching gym object.
            const foundGym = gyms.value.find(gym => String(gym.gymId) === storedGymId);
            if (foundGym) {
                selectedgym.value = foundGym;
            } else {
                // If no gym found, default to the first gym.
                selected.value = String(gyms.value[0].gymId);
                selectedgym.value = gyms.value[0];
            }
        } else {
            // If nothing is stored, default to the first gym.
            selected.value = String(gyms.value[0].gymId);
            selectedgym.value = gyms.value[0];
        }
    }


}

const handleGymSelection = (value) => {
    //console.log('currentRoute',currentRoute.value.name)
    if (value == 0) {
        navigateTo('/addGym')
    } else if (value > 0) {
        if (currentRoute.value.name == 'addGym') { router.push('/dashboard') }
        else if (currentRoute.value.name == 'editProfile') { router.push('/dashboard') }
    }
    //console.log("gym value",value)
}

onMounted(async () => {
    await nextTick();
    await fetchFirstGymInfo();
    watch(selected, (newVal) => {
        //console.log('newVal',newVal)
        localStorage.setItem('selectedGym', newVal);
        handleGymSelection(newVal);
    }, { immediate: true })
    //onsole.log('userinfo',userInfo)
});

const getNumberGyms = () => {
    //console.log("gym value",gyms.value.length)
    return gyms.value.length
}



</script>

<template>
    <div class="z-50 w-full">
        <div class="z-50 w-full lg:pl-[220px] h-[50px] p-4  flex">
            <Icon class="lg:hidden  z-50 cursor-pointer left-0 top-0 align-text-top mr-3 min-w-7 mt-1" size="26"
                name="ci:hamburger" @click=" sidebarState(true)" />
            <div class="w-[200px]">
                <Select id="gym" v-model="selected" class="border-white bg-red-500 "
                :disabled="['memberDetails', 'editStaff','memberBilling'].includes(route.name)">
                    <SelectTrigger class="">
                        <SelectValue placeholder="Add your first place" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectGroup>
                            <SelectItem v-if="getNumberGyms() > 1" value="a" class="text-green-700">
                                <Icon class="cursor-pointer font-medium align-middle" size="19" color="green"
                                    name="material-symbols:globe-asia" /> All Places
                            </SelectItem>

                            <SelectItem v-for="gym in gyms" :key="gym.gymId" :value="String(gym.gymId)">
                                <div class="flex gap-x-1.5 font-medium items-center">
                                    <img v-if="gym.profilePictureUrl" :src="gym.profilePictureUrl"
                                        class="rounded-full aspect-square max-w-[16px] max-h-[16px]" />
                                    <img v-else :src="profile_picture"
                                        class="rounded-full aspect-square max-w-[16px] max-h-[16px]" />
                                    {{ gym.name }}
                                </div>
                            </SelectItem>
                            <SelectItem value="0" class="text-green-700 font-medium">
                                <Icon class="cursor-pointer " size="15" color="green"
                                    name="material-symbols:add-location-alt-outline" /> Add a new place
                            </SelectItem>
                        </SelectGroup>
                    </SelectContent>
                </Select>
            </div>
            <div class="inline items-start w-[34px] h-[34px] ml-auto ">
                <NuxtLink href="/editProfile" class="" title="Edit user info">
                    <Icon class="cursor-pointer text-gray-500" size="30" name="material-symbols:settings-account-box" />
                </NuxtLink>
            </div>
        </div>
    </div>
</template>
