<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.

import { fetchMessagesByStaff } from '@/utils/staff/messageUtils'
import { useMemberStore } from '@/stores/memberStore';
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allMessages = ref([])
const selectedGymMessages = ref([])
const readMessages = ref([])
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

const selectedMessage = ref('')
function setOpen(value) {
    isOpen.value = value;
}

const cancelChanges = async () => {
    isOpen.value = false; // Close the dialog after saving
};

const loadMessages = async () => {
    try {
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {

            //    a) …and no gym selected → send back to /
            if (!selectedGym.value) {
                alert('Please login again from your link (802)')
                reloadNuxtApp({
                    path: '/',
                    ttl: 1000
                })
            }
            //    b) …but gym is selected → send to staff login for that gym
            else {
                alert('Please login again from your link (803)')
                reloadNuxtApp({
                    path: `/loginStaff/${selectedGym.value.gymId}`,
                    ttl: 1000
                })
            }
            return  // stop further execution
        }

        const receivedMessages = await fetchMessagesByStaff(staffToken, API_BASE_URL)
        if (!receivedMessages.success) {
            alert('Server has issue please check with Admin [Error at:oldset setudents Pull]')
            return;
        }


        const data = receivedMessages.data || []
        allMessages.value = data
        //console.log('allMessages', allMessages.value)
        //console.log('selected.value', selected.value)
        // Filter by gym


        selectedGymMessages.value = allMessages.value

        console.log('selectedGymMessages', selectedGymMessages.value)
        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}


onMounted(async () => {
    await loadMessages()
})
async function handleMessageClick(message) {
    if (!this.readMessages.includes(message.messageId)) {
        this.readMessages.push(message.messageId);
    }
    selectedMessage.value = message;
    isOpen.value = true;
    console.log("Message clicked:", message);

    const staffToken = localStorage.getItem('staffToken')
    if (!staffToken) {

        //    a) …and no gym selected → send back to /
        if (!selectedGym.value) {
            alert('Please login again from your link (802)')
            reloadNuxtApp({
                path: '/',
                ttl: 1000
            })
        }
        //    b) …but gym is selected → send to staff login for that gym
        else {
            alert('Please login again from your link (803)')
            reloadNuxtApp({
                path: `/loginStaff/${selectedGym.value.gymId}`,
                ttl: 1000
            })
        }
        return  // stop further execution
    }
    const receivedMessages = await markMessageReadByStaff(staffToken, API_BASE_URL, message.messageId)
    //console.log('receivedMessages',receivedMessages)
    if (!receivedMessages.success) {
        alert('Server has issue please check with Admin [Error at:making message read]')
        return;
    }
    // Add your logic here – open modal, mark as read, etc.
}


</script>
<template>
    <Card>
        <div v-if="selectedGymMessages && selectedGymMessages.length"
            class=" relative -top-1 -left-1 h-3 w-3 rounded-full bg-red-500 animate-pulse"></div>
        <CardHeader class="pb-0">
            <CardTitle class="flex items-center">
                <span>
                    Messages<br>
                    <span class="text-gray-600 font-normal text-sm">Here are your latest messgaes which are
                        unread</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="material-symbols:android-messages" />
            </CardTitle>

        </CardHeader>

        <div class="max-h-[400px] overflow-y-auto">
            <!-- No unread messages case -->
            <div v-if="!selectedGymMessages || selectedGymMessages.length === 0"
                class="pl-6 pt-4  text-gray-500 italic">
                No unread messages
            </div>

            <!-- Otherwise, show the list -->
            <div v-else>
                <div v-for="message in selectedGymMessages" :key="message.messageId"
                    class="px-2 pt-1 border rounded hover:bg-gray-50 m-4 cursor-pointer transition" :class="readMessages.includes(message.messageId)
                        ? 'bg-gray-200'
                        : 'hover:bg-gray-200'" @click="handleMessageClick(message)">
                    <div :class="[
                        'text-sm font-medium truncate',
                        readMessages.includes(message.messageId)
                            ? 'text-gray-400'
                            : 'text-black'
                    ]">
                        {{ message.subject || 'No Subject' }}
                    </div>
                    <div class="text-xs text-gray-500">
                        From: {{ message.senderName }}
                    </div>
                    <div class="text-xs text-gray-400 italic flex items-center">
                        <span>Source: {{ message.source }}</span>
                        <span v-if="message.attachments && message.attachments.length > 0"
                            class="ml-auto text-gray-400">
                            <Icon name="material-symbols:attachment" size="20" />
                        </span>
                    </div>
                </div>
            </div>
        </div>
        <CardFooter class="pb-4 pt-4 flex">
            <router-link to="/messages" class="ml-auto">
                <button class="px-2 py-1 bg-green-800 text-white rounded hover:bg-green-700 transition">
                    View All Messages
                </button>
            </router-link>
        </CardFooter>
    </Card>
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
                        :key="'preview-' + (attachment.attachmentId || index)">
                        <img v-if="/\.(jpe?g|png|gif|webp)$/i.test(attachment.attachmentUrl)"
                            :src="attachment.attachmentUrl" alt="Attachment Preview"
                            class="max-w-full rounded border" />
                    </div>
                </div>
            </div>
            <DialogFooter class="py-6 pt-0">
                <Button class="bg-white text-black border my-2" @click="cancelChanges">Close</Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
</template>