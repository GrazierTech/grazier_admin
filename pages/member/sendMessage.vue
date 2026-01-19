<script setup>
definePageMeta({
  layout: 'member',
});

import { ref } from 'vue'
import { useDropzone } from "vue3-dropzone";
import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { getAllMessagesByMember } from '@/utils/messageUtils.js'
const df = new DateFormatter('en-AU', {
  dateStyle: 'short',
})
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;

const router = useRouter();
const success = ref(false)
const error = ref(null);
const isOpen = ref(false)
const member = ref('')
const selectedMembership = ref('')
const selectedMemberRanks = ref('')
const member_profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const memberSentMessages = ref('')
const selectedMessage = ref('')
const photos = ref([]); // Array to store uploaded photos
const photosDropzone = reactive({
  files: []
});

function setOpen(value) {
    isOpen.value = value;
}

const cancelChanges = async () => {
    isOpen.value = false; // Close the dialog after saving
};

onMounted(async () => {
  loadMember();
});



const loadMember = async () => {

  //console.log("selected old",selected.value)
  try {
    const memberToken = localStorage.getItem('memberToken')
    if (!memberToken) {
      reloadNuxtApp({
        path: "/",
        ttl: 1000, // default 10000
      });
    }
    //console.log("gymsLoaded",gymsLoaded.value)
    const received = await getMemberProfile(memberToken, API_BASE_URL)
    const receivedMessages = await getAllMessagesByMember(memberToken, API_BASE_URL)
    memberSentMessages.value = receivedMessages.data
    //console.log("receivedMessages",receivedMessages.data)
    if (!received) {
      console.log('member token missing at MemberEdit1')
      localStorage.removeItem('memberToken') // Clear the token from localStorage
      navigateTo('/')
    } else if (received.value == '') {
      console.log('member token missing at MemberEdit1')
      localStorage.removeItem('memberToken') // Clear the token from localStorage
      navigateTo('/')
    } else {
      member.value = received // 

      selectedMembership.value = member.value.membership
      selectedMemberRanks.value = member.value.memberRanks
      form.senderName = member.value.firstName + ' ' + member.value.lastName;
      form.senderEmail = member.value.email;
      form.senderPhone = member.value.phoneNumber;
      //console.log('received',member.value)
      if (member.value != null && member.value.photoUrl) {
        member_profile_picture.value = member.value.photoUrl
      } else {
        member_profile_picture.value = '../_nuxt/assets/img/blank_dp.png'
      }

      //console.log("member value",  "/loginMember/"+ member.value.gymId)

    }
  } catch (err) {
    error.value = err.message
    console.log("err", error.value)
  }
}

const {
  getRootProps: getPhotoRootProps,
  getInputProps: getPhotoInputProps,
  isDragActive: isPhotoDragActive,
  ...photoDropzoneRest
} = useDropzone({
  onDrop: onPhotoDrop,
  maxSize: 6000000,
  accept: ['.jpg', '.png', '.jpeg', '.gif'],
  multiple: true, // Allow multiple photo uploads
  maxFiles: 10
});

function onPhotoDrop(acceptFiles, rejectReasons) {
  //console.log('acsspet', acceptFiles)
  if (rejectReasons.length > 0) {
    alertTitle.value = 'There seems to be a problem uploading your images!';
    alertSubtitle.value = rejectReasons[0].errors[0].message;
    alertButton.value = "Re-upload";
    openDialog();
  } else {
    photosDropzone.files.push(...acceptFiles);
    photos.value = photosDropzone.files.map(file => URL.createObjectURL(file));
  }
}

const openDialog = () => {
  isOpen.value = true
}

const closeDialog = () => {
  isOpen.value = false
}

const handleConfirm = () => {
  // Handle the confirmation action here
  closeDialog()
}
const form = reactive({
  title: 'Message in regards to: ',
  content: '',
  source: 'member form (send messages)',            // e.g. "homepage" or "memberPage"
  memberId: member.value.memberId,
  senderName: member.value.firstName + ' ' + member.value.lastName,        // can default from profile
  senderEmail: member.value.email,       // ditto
  senderPhone: member.value.phoneNumber,       // ditto
  gymId: member.value.gymId,
})


const sendMessage = async () => {
  error.value = ''

  const memberToken = localStorage.getItem('memberToken')
  if (!memberToken) {
    return reloadNuxtApp({ path: '/loginMember' })
  }

  const formData = new FormData()
  formData.append('subject', form.title)
  formData.append('body', form.content)
  formData.append('source', form.source)
  formData.append('memberId', form.memberId)
  formData.append('senderName', form.senderName)
  formData.append('senderEmail', form.senderEmail)
  formData.append('senderPhone', form.senderPhone)


  //console.log('photosDropzone.value.files::',photosDropzone.files)
  if (photosDropzone.files && photosDropzone.files.length) {

    photosDropzone.files.forEach(file => {
      formData.append('message_images', file)

    })
  }

  try {
    const data = await $fetch(`${config.public.API_BASE_URL}/message/create`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${memberToken}`
      },
      body: formData
    })

    alert('The message has been sent!')
    // e.g. router.push('/somepage')

    router.push('/member/memberDashboard')
  } catch (err) {
    // `$fetch` throws an Error whose `.data` holds the JSON body
    error.value = (err.data && err.data.error) || err.message || 'Failed to send message'
  }
}

const formatDateTime = (isoString) => {
  return new Date(isoString).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function handleClickDeletePhoto(index) {
    photosDropzone.files.splice(index, 1);
    photos.value.splice(index, 1);
}
async function handleMessageClick(message) {
 
    selectedMessage.value = message;
    isOpen.value = true;
    console.log("Message clicked:", message);

   
    // Add your logic here – open modal, mark as read, etc.
}

</script>

<template>
  <header class="pb-2 mb-6">
    <h1 class="font-bold text-xl md:text-3xl">
      Send a message to the {{ member?.gym?.name }} team
    </h1>
    <p class="text-gray-400 text-sm italic">
      You can send a message here directly to the management team of
      {{ member?.gym?.name }}.
    </p>
  </header>

  <main>
    <div class="items-start justify-center gap-6 rounded-lg p-8 md:grid lg:grid-cols-2 xl:grid-cols-2">
                <div class="col-span-2 grid items-start gap-6 lg:col-span-1">
               
      <Card class="p-4">
        <form class="space-y-4 ">
          <div>

            <label class="block font-medium mb-2">Subject</label>
            <input v-model="form.title" type="text" required class="w-full border rounded p-2"
              placeholder="Message title" />
          </div>

          <div>
            <label class="block font-medium mb-2">Message</label>
            <textarea v-model="form.content" required rows="5" class="w-full border rounded p-2"
              placeholder="Your message"></textarea>
          </div>


          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block font-medium" mb-2>Your Name</label>
              <input v-model="form.senderName" type="text" required class="w-full border rounded p-2" />
            </div>
            <div>
              <label class="block font-medium mb-2">Your Email</label>
              <input v-model="form.senderEmail" type="email" required class="w-full border rounded p-2" />
            </div>
            <div>
              <label class="block font-medium mb-2">Your Phone</label>
              <input v-model="form.senderPhone" type="tel" class="w-full border rounded p-2" />
            </div>
          </div>
          <div v-bind="getPhotoRootProps()"
            class="justify-center flex cursor-pointer text-sm p-4 border-4 border-green-400 col-span-1 bg-green-800 rounded-lg text-white gap-4 max-h-26"
            style="">
            <input v-bind="getPhotoInputProps()" />
            <Icon class="cursor-pointer align-bottom min-w-10" color="white" size="60"
              name="icon-park-outline:upload-picture" style="" />
            <p class="text-center">Click or drag & drop to upload photos <br> (10 Maximum, 5mbs max)</p>
          </div>

          <div class="flex flex-wrap gap-4 col-span-3">
            <div v-for="(photo, index) in photos" :key="index" class="relative">
              <img :src="photo" class="w-40 h-40 object-cover rounded-md border" />
              <button @click="handleClickDeletePhoto(index)"
                class="absolute top-1 right-1 w-8 h-8 text-white bg-red-500 rounded-md p-1">
                &times;
              </button>
            </div>
          </div>
          <div>
            <button @click="sendMessage()" type="submit" class="bg-green-800 text-white px-4 py-2 rounded hover:bg-blue-700">
              Send Message
            </button>
          </div>

          <p v-if="error" class="text-red-600">{{ error }}</p>
          <p v-if="success" class="text-green-600">Message sent!</p>
        </form>
      </Card>
      </div>
      <div class="col-span-2 grid items-start gap-6 lg:col-span-1">
      <Card class=" p-4">
        <div class="block font-medium"> Sent Messages</div>

        <div v-if="!memberSentMessages || memberSentMessages.length === 0" class="p-4 text-center text-gray-500 italic">
          Have not yet sent a message
        </div>

        <!-- Otherwise, show the list -->
        <div v-else>
          <div v-for="message in memberSentMessages" :key="message.messageId"
            class="px-2 pt-1 border rounded hover:bg-gray-50 my-4 cursor-pointer transition"   @click="handleMessageClick(message)">
            <div class="font-semibold"
          >
              {{ message.subject || 'No Subject' }}
            </div>
            <div class="text-xs text-gray-500">
              Sent: {{ formatDateTime(message.createdAt) }}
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
      </Card>
      </div>
    </div>

  </main>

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