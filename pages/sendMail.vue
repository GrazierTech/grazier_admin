<script setup>
// 1) IMPORT what you need
import { ref, watch, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useState } from '#app'     // or your environment's composition API
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { fetchAllMessagesByUser } from '@/utils/messageUtils.js'
import { useSendMailMemberStore } from '@/stores/sendMailStore'

import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import TextAlign from '@tiptap/extension-text-align'
import ImageResize from 'tiptap-extension-resize-image'
import Image from '@tiptap/extension-image'

// 2 new refs for subject and editor content
const content = ref('') // Content for TipTap
const subject = ref('')
const editor = useEditor({
    extensions: [
        StarterKit,
        Underline, // Add Underline extension
        ImageResize,

        TextAlign.configure({
            types: ['heading', 'paragraph'], // Enable text alignment
        }),

        Link.configure({
            openOnClick: true, // Enable clicking links to open in a new tab
            HTMLAttributes: {
                target: '_blank', // Default behavior for opening links
                rel: 'noopener noreferrer',
            },
        }),
    ],
    content: '<p>Input your email message here...</p>',
    onUpdate({ editor }) {
        content.value = editor.getHTML() // Update content ref on changes
    },
})
const message = ref('')  // will be synced from editor
// 2) DECLARE REFS
const error = ref('')
const gymsLoaded = ref(false)
const selectedGym = ref(null)
const gyms = ref('')
const thisGymEmails = ref('')
const allEmails = ref('')
const selectedEmail = ref(null)
const thisGymMembers = ref('')
const allMembers = ref('')

const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const currentPage = ref(1)
const pageSize = 10
// If you're using pinia or nuxt, or some global store, this might be how you track the selected gym ID:
const selected = useState('selected')

// 3) Basic router usage if needed
const router = useRouter()
const isOpen = ref(false);  // Controls the visibility of the dialog
const user = ref('')
const query = ref('')

const sendMailStore = useSendMailMemberStore()
const memberIds = computed(() => sendMailStore.selectedIds)
function setOpen(value) {
    isOpen.value = value;
}

const fileInput = ref(null)
const selectedTab = ref('Send')
const loadingOpen = ref(false)
// 4) The load function (fetch data, set references, handle errors)
async function loadInfo() {
    error.value = '' // clear any previous error

    try {
        const token = localStorage.getItem('token')
        if (!token) {
            // handle token missing logic, e.g. redirect to login
            router.push('/login')
            return
        }

        // fetch the gyms
        const received = await fetchGymsInfo(token)
        const receivedUser = await fetchUserInfo(token, API_BASE_URL)
        // fetch the members
        const receivedMembers = await fetchMembers(token)
        const receivedEmails = await fetchSentEmails(token, API_BASE_URL)
    
        if (!received.success || !receivedMembers.success) {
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

        user.value = receivedUser.data
        // If successful, store in refs
        gyms.value = received.data
        allEmails.value = receivedEmails.data
        allMembers.value = receivedMembers.data
        //console.log('receivedMembers.data',receivedMembers.data)
        thisGymMembers.value = allMembers.value.filter(member => member.gymId == selected.value)
        thisGymEmails.value = allEmails.value.filter(email => email.gymId == selected.value)
        //console.log('user',user.value)
        gymsLoaded.value = true

        selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)

    } catch (err) {
        error.value = err.message || 'An error occurred'
        console.error('Error loading gyms:', err)
    }
}

function removeRecipient(id) {
    sendMailStore.setSelected(
        sendMailStore.selectedIds.filter(x => x !== id)
    )
}

const recipients = computed(() =>
    sendMailStore.selectedIds
        .map(id => {
            const m = thisGymMembers.value.find(x => x.memberId === id)
            return m
                ? {
                    id,
                    name: `${m.firstName} ${m.lastName}`,
                    email: m.email        // ← grab the email
                }
                : null
        })
        .filter(x => x)
)


function addRecipient(id) {
    if (!sendMailStore.selectedIds.includes(id)) {
        sendMailStore.setSelected([...sendMailStore.selectedIds, id])
    }
    query.value = '' // clear the input
}

function addAllRecipients() {
  // grab the filtered IDs that aren't already selected
  const newIds = filteredMembers.value
    .map(m => m.memberId)
    .filter(id => !sendMailStore.selectedIds.includes(id))

  if (newIds.length) {
    sendMailStore.setSelected([
      ...sendMailStore.selectedIds,
      ...newIds
    ])
  }
  // clear the search
  query.value = ''
}
function clearAllRecipients() {
  sendMailStore.setSelected([]);
}

// 5) On mounted, load data once
onMounted(async () => {

    await loadInfo()

})



// 6) Watch for changes in selected; re-find the gym or re-load if needed
watch(selected, (newValue) => {
    // If you only need to re-find from existing gyms:
    if (gyms.value) {
        selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
        thisGymEmails.value = allEmails.value.filter(member => member.gymId == selected.value)
        thisGymMembers.value = allMembers.value.filter(member => member.gymId == selected.value)
    }
    // If you want to fully re-fetch:
    // loadGym()
})

const filteredMembers = computed(() => {
    const q = query.value.toLowerCase()
    return thisGymMembers.value.filter(m => {
        if (!m.memberId || sendMailStore.selectedIds.includes(m.memberId)) return false

        const fullName = `${m.firstName} ${m.lastName}`.toLowerCase()
        const email = (m.email || '').toLowerCase()

        return fullName.includes(q) || email.includes(q)
    })
})

async function handleSend() {
    await loading(true);
    //console.log('content.trim()', content.value.trim())
    const token = localStorage.getItem('token')
    if (!token) {
        // handle token missing logic, e.g. redirect to login
        router.push('/login')
        return
    }
    //console.log('user', user)
    if (user.value?.subscription?.plan?.name === 'Fresh') {
        alert('Sorry, you don’t have permission to send emails. Please upgrade your account.');
        router.push('/accountUpgrade');
        return;
    }
 
    const payload = {
        subject: subject.value,
        bodyHtml: content.value.trim(),
        memberIds: [...sendMailStore.selectedIds],
        gymId: selected.value    // ← add this line
    }
    const json = JSON.stringify(payload)

    // 2) Measure its byte size
    //    Option A: using a Blob
    const byteSize = new Blob([json]).size

    //    Option B: using TextEncoder
    // const encoder = new TextEncoder()
    // const byteSize = encoder.encode(json).length

    const MAX = 2 * 1024 * 1024  // 2 MB
    //console.log('byteSizeMB',(byteSize / 1024 / 1024).toFixed(1))
    if (byteSize > MAX) {
        alert(`Payload is ${(byteSize / 1024 / 1024).toFixed(1)} MB—must be under 10 MB.`)
        return
    }

    const result = await sendEmailByUser(token, API_BASE_URL, payload)
    if (result.success) {
        await loading(false);
        alert(`Email sent!`)
        reloadNuxtApp({
            path: "/sendMail",
            ttl: 1000, // default 10000
        });

    } else {
        await loading(false);
        alert(`Failed to send: ${result.message}`)
    }
}


function addLink() {
    if (!editor.value || !editor.value.state || !editor.value.state.selection) {
        console.error('Editor is not ready or selection is unavailable.')
        return
    }

    const { selection } = editor.value.state
    if (!selection || selection.empty) {
        alert('Please select some text to create a link.')
        return
    }

    const url = prompt('Enter the URL:')

    if (url && url.trim()) {
        editor.value
            .chain()
            .focus()
            .extendMarkRange('link') // Extend selection to apply the link
            .setLink({ href: url.trim() }) // Set the link
            .run()

        //console.log('Editor Content:', editor.value.getHTML()) // Debugging
    } else {
        alert('Please enter a valid URL.')
    }
}


function triggerFilePicker() {
    // guard in case it’s not mounted yet
    if (fileInput.value && typeof fileInput.value.click === 'function') {
        fileInput.value.click()
    }
}

function onFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
        const ed = editor.value   // <-- unwrap the ref
        if (!ed) return            // guard if editor isn’t ready
        ed.chain()
            .focus()
            .setImage({ src: reader.result })
            .run()
    }
    reader.readAsDataURL(file)

    // reset so you can re-pick the same file again
    e.target.value = ''
}

function selectEmail(email) {
    selectedEmail.value = email
}
function formatDate(dt, includeTime = true) {
    //console.log('dt')
    const date = new Date(dt)
    return includeTime
        ? date.toLocaleString()
        : date.toLocaleDateString()
}


const totalPages = computed(() => Math.ceil(thisGymEmails.value.length / pageSize))
const paginatedEmails = computed(() => {
    const start = (currentPage.value - 1) * pageSize
    return thisGymEmails.value.slice(start, start + pageSize)
})
function prevPage() {
    if (currentPage.value > 1) currentPage.value--
}

function nextPage() {
    if (currentPage.value < totalPages.value) currentPage.value++
}
const loading = async (state) => {
    loadingOpen.value = state

    if (state) {
        await new Promise(resolve => setTimeout(resolve, 20)); // Simulate loading delay
    }
}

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
                <CardHeader class=" p-3 pb-0">
                    <CardTitle class="flex items-center">
                        <span class="w-full bg-green-800 rounded-md p-2 text-white">
                            Send Email<br>
                            <span class=" font-normal text-sm">You can select between send email or outbox below</span>
                        </span>


                    </CardTitle>
                </CardHeader>

                <CardContent class="grid gap-1 overflow-y-auto p-3">
                    <Tabs default-value="Send" class="space-y-4 py-0 px-0" v-model="selectedTab">
                        <TabsList>
                            <TabsTrigger value="Send">
                                Send
                            </TabsTrigger>
                            <TabsTrigger value="Sent">
                                Sent (Outbox)
                            </TabsTrigger>

                        </TabsList>

                        <TabsContent value="Send" class="space-y-4">
                            <div class="mb-4">
                                <label class="block mb-1 font-medium text-gray-700">Recipients</label>

                                <!-- Selected tags -->
                                <div class="flex flex-wrap gap-2 mb-2">
                                    <span v-for="r in recipients" :key="r.id"
                                        class="flex items-center bg-green-800 text-white rounded-full px-3 py-2 text-sm cursor-pointer"
                                        :title="r.email">
                                        {{ r.name }}
                                        <button type="button" class="ml-2 text-red-500 hover:text-red-700"
                                            @click="removeRecipient(r.id)">&times;</button>
                                    </span>
                                </div>
                               

                                <!-- Dropdown to add more -->
                                <div class="mb-4 relative">
                                    <label class="block mb-1 font-medium">Add Recipient</label>
                                    <input v-model="query" type="text" placeholder="Type a name..."
                                        class="w-full border rounded p-2" />

                                    <!-- dropdown list -->
                                    <ul v-if="query && filteredMembers.length"
                                        class="absolute z-10 w-full bg-white border rounded mt-1 max-h-48 overflow-auto">
                                        <li v-for="m in filteredMembers" :key="m.memberId"
                                            @click="addRecipient(m.memberId)"
                                            class="px-3 py-2 hover:bg-gray-100 cursor-pointer">
                                            {{ m.firstName }} {{ m.lastName }}
                                        </li>
                                    </ul>
                                </div>
                                <button v-if="filteredMembers.length!=0"
                                    @click="addAllRecipients()"
                                     class=" text-white bg-green-800 hover:bg-green-600 text-sm px-3 py-2 rounded-md mr-2"
                                >
                                    Add all {{ filteredMembers.length }} members
                                </button>
                            <button
      v-if="sendMailStore.selectedIds.length"
      @click="clearAllRecipients"
      class="text-white bg-green-800 hover:bg-green-600 text-sm px-3 py-2 rounded-md"
    >
      Clear All
    </button>
                            </div>
                            <div class="mb-4">
                                <label for="email-subject" class="block text-sm font-medium mb-1">Subject</label>
                                <input id="email-subject" v-model="subject" type="text" placeholder="Enter subject…"
                                    class="w-full border rounded p-2" />
                            </div>
                            <div class="mb-4 grid">
                                <div class="menu-bar ">

                                    <button :class="{ active: editor.isActive('bold') }" class="flex items-center"
                                        @click="editor.chain().focus().toggleBold().run()">
                                        <Icon size="20" name="material-symbols:format-bold" />
                                    </button>
                                    <button :class="{ active: editor.isActive('italic') }" class="flex items-center"
                                        @click="editor.chain().focus().toggleItalic().run()">
                                        <Icon size="20" name="material-symbols:format-italic" />
                                    </button>
                                    <button :class="{ active: editor && editor.isActive('underline') }"
                                        class="flex items-center"
                                        @click="editor.chain().focus().toggleUnderline().run()">
                                        <Icon size="20" name="material-symbols:format-underlined" />
                                    </button>
                                    <button :class="{ active: editor.isActive('strike') }" class="flex items-center"
                                        @click="editor.chain().focus().toggleStrike().run()">
                                        <Icon size="20" name="material-symbols:format-strikethrough" />
                                    </button>
                                    <button :class="{ active: editor.isActive({ textAlign: 'left' }) }"
                                        class="flex items-center"
                                        @click="editor.chain().focus().setTextAlign('left').run()">
                                        <Icon size="20" name="material-symbols:format-align-left" />
                                    </button>
                                    <button :class="{ active: editor.isActive({ textAlign: 'center' }) }"
                                        class="flex items-center"
                                        @click="editor.chain().focus().setTextAlign('center').run()">
                                        <Icon size="20" name="material-symbols:format-align-center" />
                                    </button>
                                    <button :class="{ active: editor.isActive({ textAlign: 'right' }) }"
                                        class="flex items-center"
                                        @click="editor.chain().focus().setTextAlign('right').run()">
                                        <Icon size="20" name="material-symbols:format-align-right" />
                                    </button>
                                    <!-- Bullet Points Button -->
                                    <button :class="{ active: editor && editor.isActive('bulletList') }"
                                        class="flex items-center"
                                        @click="editor && editor.chain().focus().toggleBulletList().run()">
                                        <Icon size="20" name="material-symbols:format-list-bulleted" />
                                    </button>

                                    <!-- Numbered List Button -->
                                    <button :class="{ active: editor && editor.isActive('orderedList') }"
                                        class="flex items-center"
                                        @click="editor && editor.chain().focus().toggleOrderedList().run()">
                                        <Icon size="20" name="material-symbols:format-list-numbered" />
                                    </button>

                                    <!-- Link Button -->
                                    <button :class="{ active: editor && editor.isActive('link') }"
                                        class="flex items-center" @click="addLink()">
                                        <Icon size="20" name="material-symbols:link" />
                                    </button>
                                    <button @click="editor.chain().focus().unsetLink().run()" class="flex items-center">
                                        <Icon size="20" name="material-symbols:link-off" />
                                    </button>


                                    <button class="flex items-center" @click="triggerFilePicker">
                                        <Icon name="material-symbols:image" size="20" />
                                    </button>
                                </div>
                                <label class="block text-sm font-medium mb-1"></label>

                                <div class="border rounded">

                                    <EditorContent :editor="editor" class="min-h-[200px] p-2 tiptap-editor" />
                                </div>
                            </div>

                            <button class="px-4 py-2 bg-green-800 text-white rounded disabled:opacity-50"
                                :disabled="!subject || !content.trim() || !recipients.length" @click="handleSend">
                                Send Mail
                            </button>
                        </TabsContent>
                        <TabsContent value="Sent" class="space-y-4">
                            <div>
                                <Card>
                                    <CardHeader class="flex justify-between pb-2 px-4">
                                        <CardTitle class="text-sm font-medium flex">
                                            <span>Sent Emails</span>
                                            <Icon class="h-4 w-4 text-muted-foreground ml-auto text-gray-500" size="20"
                                                name="material-symbols:send" />
                                        </CardTitle>

                                    </CardHeader>

                                    <CardContent class="grid overflow-y-auto p-3">
                                        <!-- Table header -->
                                        <div class="grid grid-cols-5 font-bold text-xs bg-gray-100 p-2">
                                            <div>Subject</div>
                                            <div>Sent By</div>
                                            <div>Date Sent</div>
                                            <div class="col-span-2 text-center">Recipients</div>
                                        </div>

                                        <!-- Paginated Email rows -->
                                        <div v-for="email in paginatedEmails" :key="email.emailId"
                                            class="grid grid-cols-5 text-sm p-2 border-b hover:bg-gray-50 cursor-pointer"
                                            @click="selectEmail(email)">
                                            <div>{{ email.subject }}</div>

                                            <!-- Sent By: staffName if present, otherwise the original user name -->
                                            <div>
                                                {{ email.staffName || user?.name || '—' }}
                                            </div>

                                            <div>{{ formatDate(email.createdAt) }}</div>

                                            <div class="col-span-2 truncate">
                                                {{email.recipients.map(r => `${r.firstName} ${r.lastName}`).join(', ')
                                                }}
                                            </div>
                                        </div>
                                    </CardContent>

                                    <!-- Pagination controls -->
                                    <CardFooter class="flex justify-end space-x-2 p-3">
                                        <button class="px-3 py-1 border rounded disabled:opacity-50"
                                            :disabled="currentPage === 1" @click="prevPage">
                                            Previous
                                        </button>
                                        <button class="px-3 py-1 border rounded disabled:opacity-50"
                                            :disabled="currentPage === totalPages" @click="nextPage">
                                            Next
                                        </button>
                                    </CardFooter>
                                </Card>

                                <!-- 2) Details panel -->
                                <Card v-if="selectedEmail" class="mt-4">
                                    <CardContent class="">
                                        <div class="p-4  bg-white">
                                            <h3 class="text-xl font-semibold mb-2">{{ selectedEmail.subject }}</h3>
                                            <p class="text-gray-500 mb-4">
                                                Sent: {{ new Date(selectedEmail.createdAt).toLocaleString() }}
                                            </p>

                                            <div class="mb-4">
                                                <h4 class="font-medium mb-1">Recipients</h4>

                                                <span class="" v-for="r in selectedEmail.recipients" :key="r.memberId">
                                                    <span class="font-semibold">{{ r.firstName }} {{ r.lastName }}
                                                    </span>
                                                    <{{ r.email }}>;
                                                </span>

                                            </div>

                                            <div>
                                                <h4 class="font-medium mb-1">Message:</h4>
                                                <!-- raw HTML from the API -->
                                                <div class="prose max-w-none" v-html="selectedEmail.bodyHtml"></div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                        </TabsContent>
                    </Tabs>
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
<style>
.menu-bar {
    display: flex;
    gap: 10px;
}

.menu-bar button {
    padding: 5px 10px;
    border: 1px solid #ccc;
    background-color: #f9f9f9;
    cursor: pointer;
    border-radius: 4px;
}

.menu-bar button:hover {
    background-color: #e0e0e0;
}

.menu-bar button.active {
    background-color: #007bff;
    color: #fff;
    border-color: #0056b3;
}

#documentContent {
    height: 600px;
    /* Set the editor height */
    overflow-y: auto;
    /* Enable scrolling for overflow */
}

#documentContent:focus-within {
    outline: none;
    /* Remove focus outline */
}

.tiptap {
    outline: none;
    /* Ensure the editor itself doesn't have an outline */

}

.tiptap-editor u {
    text-decoration: underline;
}

.tiptap-editor ul {
    list-style-type: disc;
    margin-left: 20px;
}

.tiptap-editor ol {
    list-style-type: decimal;
    margin-left: 20px;
}

.tiptap-editor a {
    color: blue;
    text-decoration: underline;
    cursor: pointer;
}

.tiptap-editor ol {
    list-style-type: none;
    /* Remove default numbering */
    counter-reset: list-counter;
    /* Initialize counter */
    margin-left: 20px;
}

.tiptap-editor ol li {
    counter-increment: list-counter;
    /* Increment counter for each list item */
    margin-bottom: 8px;
}

.tiptap-editor ol li::before {
    content: counter(list-counter) ".";
    /* Display the counter followed by a dot */
    font-weight: bold;
    /* Make the number bold */
    margin-right: 10px;
    /* Add space between the number and the text */
}

/* Style for small screens */
@media (max-width: 768px) {
    .menu-bar {
        flex-wrap: wrap;
        /* Allow toolbar buttons to wrap onto new lines */
        gap: 5px;
        /* Reduce spacing for smaller screens */
    }

    #documentContent {
        min-height: 200px;
        /* Reduce height for smaller devices */
        padding: 8px;
        /* Add padding for better touch interaction */
    }

    .tiptap-editor {
        font-size: 14px;
        /* Adjust font size for readability on mobile */
    }

    .form-checkbox {
        width: 16px;
        height: 16px;
    }

    button {
        padding: 8px 10px;
        /* Adjust button padding */
        font-size: 14px;
        /* Adjust button text size */
    }

    input[type="text"] {
        font-size: 14px;
        /* Adjust input text size */
        padding: 6px;
        /* Reduce padding for compact input fields */
    }
}
</style>