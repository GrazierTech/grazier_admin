<script setup>

import Topbar from '@/components/Topbar';
import { getStaffProfile } from '~/utils/staffUtils'
const open = ref(false)
const isActive = useState('isActive');
const selected = useState('selected');
const userInfo = useState('userInfo', () => '');
const userLevel = ref('')
const error = ref('')
const router = useRouter();
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const allocateUser = (val) => {
    //console.log("gym value",val)
    userLevel.value = 'basic';
}
onMounted(async () => {
    await nextTick()
    const staffToken = localStorage.getItem('staffToken')
    //console.log(token);
    if (!staffToken) {
        reloadNuxtApp({
            path: "/",
            ttl: 1000, // default 10000
        });
    }
 
    
    if (!staffToken) {
        localStorage.removeItem('staffToken') // Clear the token from localStorage
        console.log('staff token missing at staffSide')
        navigateTo('/')
    } else {
        allocateUser(staffToken);
    }

})
</script>

<template>
    <div>
        <Transition>
            <div v-if="isActive" class="fixed top-0 left-0 z-[999]  h-screen bg-white w-[200px] ">
                <Icon class="absolute right-4 top-4 z-50 cursor-pointer" size="30" name="material-symbols:close-rounded"
                    @click="open = false; isActive = false" />
                <SidebarStaffMenu />
            </div>
        </Transition>
        <div class="fixed hidden lg:flex w-[200px] h-screen flex flex-col justify-between border-r">
            <SidebarStaffMenu />
            <div class="text-center ">
                <div variant="" class="bg-green-800 text-xs text-white p-1">{{ userLevel }}</div>

            </div>
        </div>

    </div>
</template>