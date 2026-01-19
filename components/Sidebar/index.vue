<script setup>
import { fetchUserInfo } from '@/utils/userUtils'
import Topbar from '@/components/Topbar';
const open = ref(false)
const isActive = useState('isActive');
const selected = useState('selected');
const userInfo = useState('userInfo', () => '');
const userLevel = ref('')
const plan = ref('')
const error = ref('')
const router = useRouter();
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const allocateUser = (val) => {
    //console.log("gym value",val)
    userLevel.value = val.data.user_level;
}
onMounted(async () => {
    await nextTick()
    const token = localStorage.getItem('token')
    //console.log(token);
    if (!token) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
    }
    const userInfo = await fetchUserInfo(token,API_BASE_URL)
    //console.log("userInfoz",userInfo)
    plan.value = userInfo.data.subscription.plan

    if (!userInfo.success) {
        localStorage.removeItem('token') // Clear the token from localStorage
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
    } else {
        allocateUser(userInfo);
    }

})

async function redirectAccountDetails(){
    reloadNuxtApp({
            path: "/accountDetails",
            ttl: 1000, // default 10000
        });
   
}

function getPlanBgColor(planName) {
  return {
    Fresh:    'bg-gray-600',
    Rookie:   'bg-green-700',
    Champion: 'bg-blue-700',
    Ultimate: 'bg-purple-700',
    Mega:     'bg-orange-600',
  }[planName] || 'bg-gray-300';
}

</script>

<template>
    <div>
        <Transition>
            <div v-if="isActive" class="fixed top-0 left-0 z-[999]  h-screen bg-white w-[200px] ">
                <Icon class="absolute right-4 top-4 z-50 cursor-pointer" size="30" name="material-symbols:close-rounded"
                    @click="open = false; isActive = false" />
                <SidebarMenu />
            </div>
        </Transition>
        <div class="fixed hidden lg:flex w-[200px] h-screen flex flex-col justify-between border-r">
            <SidebarMenu />
            <div class="text-center ">
                <div variant="" @click="redirectAccountDetails"   :class="['text-xs text-white p-1 cursor-pointer', getPlanBgColor(plan.name)]">{{ plan?.name }}</div>

            </div>
        </div>

    </div>
</template>