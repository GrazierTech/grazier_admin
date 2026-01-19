<script setup>
const open = ref(true)
const router = useRouter();
const { currentRoute } = router
import { Check, ChevronsUpDown } from 'lucide-vue-next'
import { getStaffProfile } from '~/utils/staffUtils'
import { ref, nextTick } from 'vue'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL
const gyms = ref([]) // To store the gyms data
const isActive = useState('isActive', () => false);
const selected = useState('selected', () => '');
const selectedgym = useState('selectedgym', () => '');
const userLevel = useState('selected', () => '');
const staff = ref('') // To store the selected option
const error = ref('')
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const sidebarState = (state) => {
    //console.log(state)
    isActive.value = state;
};
const data = ref({
    value: ''
})


const loadStaff = async () => {
  
        try {
            const staffToken = localStorage.getItem('staffToken')
            //console.log('staffToken',staffToken)
          
            if (!staffToken) {
                console.log('staff token missing at topbar')
                navigateTo('/')
            }
            //console.log("gymsLoaded",gymsLoaded.value)
            const received = await getStaffProfile(staffToken, API_BASE_URL)
            console.log("received",received.data)
            if (!received) {
                console.log('staff token missing at topbar')
                localStorage.removeItem('staffToken') // Clear the token from localStorage
                navigateTo('/')
            } else if (received.value=='') {
                console.log('staff token missing at topbar')
                localStorage.removeItem('staffToken') // Clear the token from localStorage
                navigateTo('/')
            } else {
              
                staff.value = received.data // Populate gyms data
                //console.log("staff value",received)
            }
        } catch (err) {
            error.value = err.message
            console.log("err", error.value)
            localStorage.removeItem('staffToken')
            window.alert('Please login through the staff link again.')
            navigateTo('/')
        }
}
onMounted(async () => {
    await nextTick();
    await loadStaff();
});



</script>

<template>
    <div class="z-50 w-full">
        <div class="z-50 w-full lg:pl-[220px] h-[50px] p-4  flex">
            <Icon class="lg:hidden  z-50 cursor-pointer left-0 top-0 align-text-top mr-3 min-w-7 mt-1" size="26"
                name="ci:hamburger" @click=" sidebarState(true)" />
            <div class="w-[200px]">
               
            </div>
            <div class="inline-flex items-start w-[34px] h-[34px] ml-auto">
            <a
                href="/staff/staffEdit"
                title="Edit user info"
                class="flex items-center justify-center w-full h-full"
            >
                <Icon
                class="cursor-pointer text-gray-500"
                size="30"
                name="material-symbols:settings-account-box"
                />
            </a>
            </div>
        </div>
    </div>
</template>

