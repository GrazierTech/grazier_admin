<script setup>
// 1) IMPORT what you need
import { ref, watch, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useState } from '#app'     // or your environment's composition API
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { fetchAllMessagesByUser } from '@/utils/messageUtils.js'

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
const viewDocumentTitle = ref('')
const viewDocumentContent = ref('')
const viewDocumentSignatureRequired = ref('')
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
        const token = localStorage.getItem('token')
        if (!token) {
            // handle token missing logic, e.g. redirect to login
            // router.push('/login')
            return
        }

        // fetch the gyms
        const received = await fetchGymsInfo(token)
        const receivedMessages = await fetchAllMessagesByUser(token, API_BASE_URL)
        // fetch the members

        if (!received.success || !receivedMessages.success) {
            localStorage.removeItem('token');
            return router.push('/login');
        } else if (!received.data) {
            // If no gyms are returned
            return router.push('/addGym');
        }
       
        if (!received.success) {
            // handle error, e.g. clear token, redirect
            localStorage.removeItem('token')
            router.push('/login')
            return
        }
        console.log('receivedMessages', receivedMessages)
        // If successful, store in refs
        gyms.value = received.data

        gymsLoaded.value = true
        allMessages.value = receivedMessages.data
        // For demonstration, find the selected gym
        // (assuming selected.value is a gymId, e.g. number/string)
        thisGymMessages.value = allMessages.value.filter(msg => msg.gymId == selected.value)
        selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)

    } catch (err) {
        error.value = err.message || 'An error occurred'
        console.error('Error loading gyms:', err)
    }
}

// 5) On mounted, load data once
onMounted(async () => {

    await loadMessages()
})

// 6) Watch for changes in selected; re-find the gym or re-load if needed
watch(selected, (newValue) => {
    // If you only need to re-find from existing gyms:
    if (gyms.value) {
        selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
        thisGymMessages.value = allMessages.value.filter(doc => doc.gymId == selected.value)
    }
    // If you want to fully re-fetch:
    // loadGym()
})



function viewDocument(document) {
    const placeholders = {
        gym_name: selectedGym.value.name,
        member_first_name: 'John',
        member_last_name: 'Doe',
        today_date: new Date()
        // Add additional key-value pairs as needed
    };
    viewDocumentTitle.value = document.documentTitle
    viewDocumentContent.value = replacePlaceholders(document.documentContent, placeholders);
    viewDocumentSignatureRequired.value = document.signature_required


    console.log('selectedGym:', selectedGym);
    // We can set any data we want to show in the dialog here


    // Actually open the dialog
    isOpen.value = true;
}

function replacePlaceholders(template, replacements) {
    let result = template;
    for (const [key, value] of Object.entries(replacements)) {
        // Regex: match {key} or { key } with optional whitespace
        const regex = new RegExp(`{\\s*${key}\\s*}`, 'g');
        // Replace with <strong>value</strong> for bold text
        result = result.replace(regex, `<strong>${value}</strong>`);
    }
    return result;
}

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

    const token = localStorage.getItem('token')
    if (!token) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });
        return;
    }

    const receivedMessages = await markMessageReadByUser(token, API_BASE_URL, message.messageId)
    //console.log('receivedMessages',receivedMessages)
    if (!receivedMessages.success) {
        alert('Server has issue please check with Admin [Error at:making message read]')
        return;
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
