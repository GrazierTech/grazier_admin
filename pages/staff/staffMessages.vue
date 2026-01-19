
<script setup>
definePageMeta({
    layout: 'staff',
});

// 1) IMPORT what you need
import { ref, watch, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useState } from '#app'     // or your environment's composition API
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembers } from '@/utils/memberUtils.js'
import { fetchAllMessagesByStaff,markMessageReadByStaff } from '@/utils/staff/messageUtils.js'

// 2) DECLARE REFS
const error = ref('')
const gymsLoaded = ref(false)
const selectedGym = ref(null)
const gyms = ref('')
const thisGymMembers = ref('')
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const thisGymMessages = ref('')
const allMessages = ref('')
// If you're using pinia or nuxt, or some global store, this might be how you track the selected gym ID:
const selected = useState('selected')

const signaturePad = ref(null)
const signatureImage = ref(null)
// 3) Basic router usage if needed
const router = useRouter()
const isOpen = ref(false);  // Controls the visibility of the dialog

const sortKey = ref('createdAt')
const sortAsc = ref(false)

const readMessages = ref([])
const selectedMessage = ref('')

function setOpen(value) {
    isOpen.value = value;
}
// 4) The load function (fetch data, set references, handle errors)
async function loadMessages() {
    error.value = '' // clear any previous error

    try {
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            // handle token missing logic, e.g. redirect to login
            // router.push('/login')
            return
        }

        // fetch the gyms
      

        const [received, receivedMessages] = await Promise.all([
            fetchGymsInfoByStaff(staffToken),
            fetchAllMessagesByStaff(staffToken, API_BASE_URL),
       
        ])

        if (!received.success) {
            // handle error, e.g. clear token, redirect
            alert('Please re-login from the link given by your gym (7020)')
            localStorage.removeItem('staffToken')
            router.push('/')
            return
        }
        console.log('receivedMessages', receivedMessages)
        // If successful, store in refs
        gyms.value = received.data

        gymsLoaded.value = true
        allMessages.value = receivedMessages.data
        // For demonstration, find the selected gym
        // (assuming selected.value is a gymId, e.g. number/string)
        //console.log('allMessages.value',allMessages.value)
        thisGymMessages.value = allMessages.value
        selectedGym.value = gyms.value.data

    } catch (err) {
        error.value = err.message || 'An error occurred'
        console.error('Error loading gyms:', err)
    }
}

// 5) On mounted, load data once
onMounted(async () => {

    await loadMessages()
})


const cancelChanges = async () => {

    isOpen.value = false; // Close the dialog after saving
};

function setSort(key) {
    if (sortKey.value === key) {
        sortAsc.value = !sortAsc.value
    } else {
        sortKey.value = key
        sortAsc.value = true
    }
}

// 3) computed sorted array
const sortedMessages = computed(() => {
    return [...thisGymMessages.value].sort((a, b) => {
        // If sorting by createdAt, parse the full timestamp (date + time)
        if (sortKey.value === 'createdAt') {
            const aTime = new Date(a.createdAt).getTime()
            const bTime = new Date(b.createdAt).getTime()
            return sortAsc.value ? aTime - bTime : bTime - aTime
        }

        // Otherwise (string fields) fall back to your existing logic:
        let va = a[sortKey.value]
        let vb = b[sortKey.value]
        if (typeof va === 'string') {
            va = va.toLowerCase()
            vb = vb.toLowerCase()
        }
        if (va < vb) return sortAsc.value ? -1 : 1
        if (va > vb) return sortAsc.value ? 1 : -1
        return 0
    })
})
function formatDate(dt) {
    return new Date(dt).toLocaleDateString()
}
function formatTime(dt) {
    return new Date(dt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
    })
}

async function handleMessageClick(message) {

    if (!this.readMessages.includes(message.messageId)) {
        this.readMessages.push(message.messageId);
    }
    selectedMessage.value = message;
    isOpen.value = true;
    console.log("Message clicked:", message);

    const staffToken = localStorage.getItem('staffToken')
    if (!staffToken) {
        alert('Please re-login from the link given by your gym (7023)')
        reloadNuxtApp({
            path: "/",
            ttl: 1000, // default 10000
        });
        return;
    }

    try {
    const result = await markMessageReadByStaff(staffToken, API_BASE_URL, selectedMessage.value.messageId)

    if (!result || result.success !== true) {
      //console.error('markMessageReadByStaff returned:', result)
      alert(
        'Server error: could not mark message as read. Please contact the administrator.'
      )
      return
    }

    // success! you can update your UI here if needed
    console.log('Message marked read:', result.data)
  } catch (err) {
    console.error('Error while marking message read:', err)
    alert(
      'Network error: unable to reach server. Please check your connection.'
    )
  }
    // Add your logic here – open modal, mark as read, etc.
}


const page = ref(1)
const pageSize = 20

// total pages based on sortedMessages
const totalPages = computed(() =>
    Math.max(1, Math.ceil(sortedMessages.value.length / pageSize))
)

// slice out the current page
const paginatedMessages = computed(() => {
    const start = (page.value - 1) * pageSize
    return sortedMessages.value.slice(start, start + pageSize)
})
</script>

<style scoped>
/* Add minimal styling or none */
</style>

<template>

    <!-- Error display -->
    <div v-if="error">
        Error: {{ error }}
    </div>

    <!-- Display some info once gyms are loaded -->
    <div v-if="gymsLoaded">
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
                        <span class="w-full bg-green-800 rounded-md p-2 text-white">
                            Messages<br>
                            <span class=" font-normal text-sm">Here are all your messages</span>
                        </span>


                    </CardTitle>
                </CardHeader>

                <CardContent class="grid gap-1 overflow-y-auto p-3">
                    <!-- Empty state -->
                    <div v-if="!thisGymMessages.length" class="p-4 text-center text-gray-500">
                        No messages have been sent to you yet!
                    </div>

                    <!-- Message list -->
                    <div v-else>
                        <!-- Header with click-to-sort -->
                        <div class="grid grid-cols-5 gap-4 font-bold text-xs text-gray-600 border-b pb-2">
                            <div @click="setSort('subject')" class="cursor-pointer">
                                Subject
                                <span v-if="sortKey === 'subject'">{{ sortAsc ? '↑' : '↓' }}</span>
                            </div>
                            <div @click="setSort('createdAt')" class="cursor-pointer">
                                Datetime
                                <span v-if="sortKey === 'createdAt'">{{ sortAsc ? '↑' : '↓' }}</span>
                            </div>

                            <div @click="setSort('senderName')" class="cursor-pointer">
                                From
                                <span v-if="sortKey === 'senderName'">{{ sortAsc ? '↑' : '↓' }}</span>
                            </div>
                            <div class="cursor-default">Source</div>
                            <div class="cursor-default">Read</div>
                        </div>

                        <!-- Rows -->
                        <div v-for="message in paginatedMessages" :key="message.messageId" :class="[
                            'grid grid-cols-5 gap-4 py-2 border-b items-center text-xs font-semibold cursor-pointer transition-colors ',
                            (message.isRead || readMessages.includes(message.messageId))
                                ? 'bg-gray-100 text-gray-700 font-normal'
                                : 'bg-white hover:bg-gray-100 text-bold'
                        ]" @click="handleMessageClick(message)">
                            <!-- Subject -->
                            <div class="truncate " :class="[
                                '',
                                (message.isRead || readMessages.includes(message.messageId))
                                    ? 'font-normal'
                                    : 'font-bold'
                            ]">
                                {{ message.subject || 'No Subject' }}
                            </div>

                            <!-- Date -->
                            <div class="font-normal">
                                {{ formatDate(message.createdAt) }} ({{ formatTime(message.createdAt) }})
                            </div>

                            <!-- Time -->

                            <!-- From + email/phone -->
                            <div class="font-normal">
                                <div>{{ message.senderName }}</div>
                                <div class="text-xs text-gray-500">
                                    {{ message.senderEmail || message.senderPhone }}
                                </div>
                            </div>

                            <!-- Source -->
                            <div class="font-normal">
                                {{ message.source || '-' }}
                            </div>

                            <div class="font-normal">
                                <Icon :name="(message.isRead || readMessages.includes(message.messageId))
                                        ? 'material-symbols:check-circle'
                                        : 'material-symbols:radio-button-unchecked'
                                    " :class="(message.isRead || readMessages.includes(message.messageId))
            ? 'text-green-500'
            : 'text-gray-400'
        " size="20" />
                            </div>

                        </div>
                    </div>
                </CardContent>
                <CardFooter class="flex items-center justify-center text-sm">
                    <div class="flex justify-between items-center mt-4">
                        <button class="px-2 py-1 bg-gray-200 rounded disabled:opacity-50 m-2" :disabled="page === 1"
                            @click="page--">Previous</button>

                        <span>Page {{ page }} / {{ totalPages }}</span>

                        <button class="px-2 py-1 bg-gray-200 rounded disabled:opacity-50 m-2"
                            :disabled="page === totalPages" @click="page++">Next</button>
                    </div>
                </CardFooter>
            </Card>

        </main>
        <Footer />
    </div>
    <Dialog :open="isOpen" @update:open="setOpen">
        <DialogScrollContent class="w-full max-w-[90vw]">
            <DialogHeader class="pb-0 flex flex-col text-left">
                <!-- Subject Line -->
                <DialogTitle class="font-bold underline">
                    {{ selectedMessage?.subject || 'No Subject' }}
                </DialogTitle>

                <!-- Sender Info -->
                <DialogDescription class="text-sm text-gray-500">
                    From: {{ selectedMessage?.senderName }} <br />
                    Source: {{ selectedMessage?.source }}
                </DialogDescription>
            </DialogHeader>

            <!-- Body Content -->
            <div class="mt-4 text-sm text-gray-800 whitespace-pre-wrap">
                {{ selectedMessage?.body }}
            </div>

            <!-- Attachment Links -->
            <div v-if="selectedMessage?.attachments && selectedMessage.attachments.length" class="mt-6">
                <h4 class="font-semibold text-sm mb-2">Attachments:</h4>
                <ul class="space-y-1">
                    <li v-for="(attachment, index) in selectedMessage.attachments"
                        :key="attachment.attachmentId || index"
                        class="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                        <Icon name="material-symbols:attach-file-rounded" size="18" />
                        <a :href="attachment.attachmentUrl" target="_blank" rel="noopener noreferrer">
                            Attachment {{ index + 1 }}
                        </a>
                    </li>
                </ul>

                <!-- Image Previews -->
                <div class="mt-4 space-y-2">
                    <div v-for="(attachment, index) in selectedMessage.attachments"
                        :key="'preview-' + (attachment.attachmentId || index)" class="flex items-center space-x-2">
                        <!-- if it's an image URL -->
                        <img v-if="/\.(jpe?g|png|gif|webp)$/i.test(attachment.attachmentUrl)"
                            :src="attachment.attachmentUrl" alt="Attachment Preview"
                            class="max-w-full rounded border" />

                        <!-- otherwise show a placeholder message -->
                        <div v-else class="text-sm text-gray-500 italic">
                            Attachment {{ index + 1 }} is not previewable
                        </div>
                    </div>
                </div>
            </div>
            <DialogFooter class="py-6 pt-0">
                <Button class="bg-white text-black border my-2" @click="cancelChanges">Close</Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
</template>
