<script setup>
// 1) IMPORT what you need
import { ref, watch, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useState } from '#app'     // or your environment's composition API
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils'
import { deleteStaffByUser } from '~/utils/staffUtils'
// 2) DECLARE REFS
const error = ref('')
const gymsLoaded = ref(false)
const selectedGym = ref(null)
const gyms = ref('')
const allStaff = ref('')
const thisGymStaff = ref('')
const loadingOpen = ref('')
const config = useRuntimeConfig()
// If you're using pinia or nuxt, or some global store, this might be how you track the selected gym ID:
const selected = useState('selected')
const API_BASE_URL = config.public.API_BASE_URL;
// 3) Basic router usage if needed
const router = useRouter()
const setSelectedStaff = useState('selectedStaff');
const isOpen = ref(false);

function setOpen(value) {
    isOpen.value = value;
}
// 4) The load function (fetch data, set references, handle errors)
async function loadGym() {
    error.value = '' // clear any previous error

    try {
        const token = localStorage.getItem('token')
        if (!token) {
            // handle token missing logic, e.g. redirect to login
            // router.push('/login')
            return
        }

        const [
            received,
            receivedStaffEmails,
            receivedStaffs,
            receivedInstructors,
        ] = await Promise.all([
            fetchGymsInfo(token),
            fetchStaffEmailByUser(token, API_BASE_URL),
            fetchStaffByUser(token, API_BASE_URL),
            fetchInstructors(token)
        ]);

        if (!received.success || !receivedStaffs.success) {
            localStorage.removeItem('token');
            return router.push('/login');
        } else if (!received.data) {
            // If no gyms are returned
            return navigateTo('/addGym')
        }

        if (!received.success) {
            // handle error, e.g. clear token, redirect
            localStorage.removeItem('token')
            router.push('/login')
            return
        }

        // If successful, store in refs
        gyms.value = received.data
        allStaff.value = receivedStaffs.data.staff
        gymsLoaded.value = true
        //console.log('allstaffs', allStaff.value)
        // For demonstration, find the selected gym
        // (assuming selected.value is a gymId, e.g. number/string)


        selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)
        thisGymStaff.value = allStaff.value.filter(staff => staff.gymId == selected.value)

    } catch (err) {
        error.value = err.message || 'An error occurred'
        console.error('Error loading gyms:', err)
    }
}

// 5) On mounted, load data once
onMounted(async () => {
    await nextTick()
    await loadGym()
})

// 6) Watch for changes in selected; re-find the gym or re-load if needed
watch(selected, (newValue) => {
    // If you only need to re-find from existing gyms:
    if (gyms.value) {
        selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
        thisGymStaff.value = allStaff.value.filter(staff => staff.gymId == selected.value)
    }
    // If you want to fully re-fetch:
    // loadGym()
})

async function confirmDeleteStaff(staff) {
    if (confirm(`Are you sure you want to delete ${staff.staffName}?`)) {
        const token = localStorage.getItem('token')
        const res = await deleteStaffByUser(token, API_BASE_URL, staff.staffId)

        if (res.success) {
            alert('Staff deleted successfully')

            // Filter out the deleted staff from the list
            thisGymStaff.value = thisGymStaff.value.filter(
                s => s.staffId !== staff.staffId
            )
            allStaff.value = allStaff.value.filter(
                s => s.staffId !== staff.staffId
            )
        } else {
            alert(`Error: ${res.message}`)
        }
    }
}
async function addStaff() {
    router.push('/addStaff')
}

function editStaff(staff) {
    setSelectedStaff.value = staff
    navigateTo('/editStaff');
}

async function sendReminder(staff) {
  if (!confirm(`Send login information with login link to ${staff.staffName}?`)) return

  try {
    const token = localStorage.getItem('token')
    const res = await sendStaffReminderByUser(token, API_BASE_URL, staff.staffId)

    if (res.success) {
      alert('Reminder sent!')
    } else {
      alert(`Error: ${res.message}`)
    }
  } catch (err) {
    console.error('sendReminder error:', err)
    alert('Unexpected error sending reminder')
  }
}
</script>

<template>

    <!-- Error display -->
    <div v-if="error">
        Error: {{ error }}
    </div>

    <!-- Display some info once gyms are loaded -->
    <div v-if="gymsLoaded">
        <input type="file" accept="image/*" class="hidden" ref="fileInput" @change="onFileChange" />
        <header class="pb-2 flex">
            <div class="content-end"> <img class="aspect-square max-w-[50px] rounded-full mr-3"
                    v-if="selectedGym.profilePictureUrl" :src="selectedGym.profilePictureUrl"
                    alt="Gym Profile Picture" />


                <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else
                    :src="'../_nuxt/assets/img/blank_dp.png'" alt="Gym Profile Picture" />
            </div>
            <div>
                <h1 class="font-bold font-bold text-3xl capitalize">{{ selectedGym.name }}
                    <NuxtLink href="/editGym">
                        <TooltipProvider :delayDuration="100">
                            <Tooltip>
                                <TooltipTrigger>
                                    <Icon class="z-50 cursor-pointer text-bottom text-gray-500" size="20"
                                        name="material-symbols:edit-note" />

                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Edit Gym Information</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                    </NuxtLink>

                </h1>
                <h5 class="text-gray-400 text-sm italic">{{ selectedGym.address + ", " + selectedGym.city + ", " +
                    selectedGym.state
                    + ", " + selectedGym.country }}</h5>
            </div>
        </header>
        <main>
            <Card class="w-full my-4">
                <CardHeader class="pb-3 p-3">
                    <CardTitle class="flex items-center">
                        <span class="w-full bg-green-800 rounded-md p-2 text-white flex items-center">

                            <span class=" font-normal text-sm"> <span class="font-semibold"> Manage Staff Members</span> <br>You can add staff
                                members to setup automatic payments</span>
                            <span @click="addStaff"
                                class=" text-sm  ml-auto flex items-center border border-white rounded p-2 gap-1  cursor-pointer hover:border-green-500  hover:text-green-500">
                                <Icon name="material-symbols:add-circle-rounded" size="25"
                                    class="text-white hover:text-green-500  " />
                                New
                            </span>
                        </span>


                    </CardTitle>
                </CardHeader>

                <CardContent class="p-3">
                    <div class="grid grid-cols-4 font-bold text-xs bg-gray-100 p-2 space-x-6">
                        <div>Name & Email</div>
                        <div>Type</div>
                        <div>Created</div>

                        <div class="flex justify-center">Actions</div>
                    </div>

                    <!-- Staff rows -->
                    <div v-for="staff in thisGymStaff" :key="staff.staffId"
                        class="grid grid-cols-4 text-sm p-2 space-x-6 border-b">
                        <div>
                            <span class="font-semibold">{{ staff.staffName }}</span><br>
                            <span class="text-gray-500 text-xs">{{ staff.staffEmail }}</span>
                        </div>
                        <div class=" justify-start flex flex-col capitalize text-xs md:text-sm"><span
                                class="font-semibold">{{ staff.staffType }}</span>
                            <span class="text-gray-500 text-xs">{{ staff.staffPayrollPeriod }}</span>
                        </div>
                        <div class="items-center flex text-xs md:text-sm">{{ new
                            Date(staff.createdAt).toLocaleDateString() }}</div>

                        <div class="items-center flex flex justify-center space-x-2">
                            <Icon name="material-symbols:edit" class="cursor-pointer text-yellow-500" size="20"
                                @click="editStaff(staff)" />
                            <Icon name="mdi:delete" class="cursor-pointer text-red-500" size="20"
                                @click="confirmDeleteStaff(staff)" />
                            <Icon name="material-symbols:outgoing-mail-outline" class="cursor-pointer text-blue-500" size="20" @click="sendReminder(staff)" />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </main>
        <!-- <Button @click="test()">test</Button> -->
        <Footer />
    </div>
    <Dialog :open="isOpen" @update:open="setOpen">
        <DialogScrollContent class="w-full max-w-[90vw]">
            <DialogHeader class="pb-0 flex flex-col text-left">
                <!-- Subject Line -->
                <DialogTitle class="font-bold underline">

                </DialogTitle>

                <!-- Sender Info -->
                <DialogDescription class="text-sm text-gray-500">

                </DialogDescription>
            </DialogHeader>

            <DialogFooter class="py-6 pt-0">
                <Button class="bg-white text-black border my-2" @click="cancelChanges">Close</Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
    <div v-if="loadingOpen"
        class="z-50 fixed top-1 left-1 w-[100vw] h-[100vh] bg-gray-500 bg-opacity-70 flex items-center justify-center">
        <Icon class="z-50 cursor-pointer text-bottom text-white animate-spin" size="200"
            name="material-symbols:circles-ext-outline" />

    </div>
</template>