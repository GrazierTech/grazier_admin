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
                        <span class="w-full bg-green-800 rounded-md p-2 text-white flex items-center">

                            <span class=" font-normal text-sm"> <span class="font-semibold">Waivers & Contracts</span> <br>Here are the contracts & waivers
                                you have
                                added</span>
                            <span  @click="goToAddDocument" class=" text-sm  ml-auto flex items-center border border-white rounded p-2 gap-1  cursor-pointer hover:border-green-500  hover:text-green-500">
                                <Icon name="material-symbols:add-circle-rounded" size="25"
                                    class="text-white hover:text-green-500  " />
                                New
                            </span>
                        </span>


                    </CardTitle>
                </CardHeader>

                <CardContent class="grid gap-1 max-h-[400px] overflow-y-auto p-3">
                    <!-- Heading row -->
                    <div class="grid grid-cols-4 font-bold text-xs bg-gray-100 p-2 space-x-6">
                        <div>Name</div>
                        <div>Req Signature</div>
                        <div>Updated</div>
                        <div class="flex justify-center space-x-2">
                            <span>Actions</span>
                        </div>
                    </div>

                    <!-- Document rows -->
                    <div v-for="document in selectedDocuments" :key="document.documentId"
                        class="grid grid-cols-4 text-sm p-2 space-x-6 border-b">
                        <div>{{ document.documentTitle }}</div>
                        <div class="flex items-center justify-left">
                            <Icon
                                :name="document.signature_required ? 'material-symbols:check-circle' : 'material-symbols:cancel'"
                                :class="document.signature_required ? 'text-green-500' : 'text-red-500'" size="20" />
                        </div>
                        <div>{{ new Date(document.updatedAt).toLocaleDateString() }}</div>
                        <div class="flex justify-center space-x-2">
                            <Icon name="ic:outline-visibility" class="cursor-pointer text-blue-500" size="20"
                                @click="viewDocument(document)" />
                            <Icon name="material-symbols:edit" class="cursor-pointer text-yellow-500" size="20"
                                @click="editDocument(document)" />
                            <Icon name="mdi:delete" class="cursor-pointer text-red-500" size="20"
                                @click="deleteDocument(document)" />
                        </div>
                    </div>
                </CardContent>
            </Card>

        </main>
        <Footer />
    </div>
    <Dialog :open="isOpen" @update:open="setOpen">
        <DialogScrollContent class="w-full max-w-[90vw] ">
            <DialogHeader class=" pb-0 flex ">

                <DialogTitle class="font-bold underline text-left">
                    {{ viewDocumentTitle }}

                </DialogTitle>
                <DialogDescription class="text-left  pb-2">
                </DialogDescription>
            </DialogHeader>
            <div class="grid  overflow-y-auto px-0">
                <div class="flex flex-col justify-between ">

                    <div v-html="viewDocumentContent" />
                </div>
            </div>
            <client-only>
                Sign Below:
                <VueSignaturePad v-if="viewDocumentSignatureRequired" ref="signaturePad" width="100%" height="200px"
                    class="border rounded-md" />
            </client-only>
            <DialogFooter class="py-6 pt-0 ">

                <Button class="bg-white text-black border my-2" @click="cancelChanges">Close</Button>

            </DialogFooter>

        </DialogScrollContent>
    </Dialog>
</template>

<script setup>
// 1) IMPORT what you need
import { ref, watch, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useState } from '#app'     // or your environment's composition API
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { deleteUserDocument } from '@/utils/documentsUtils'

// 2) DECLARE REFS
const error = ref('')
const gymsLoaded = ref(false)
const selectedGym = ref(null)
const gyms = ref('')
const thisGymMembers = ref('')
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const selectedDocuments = ref('')
const allDocuments = ref('')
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
const userInfo = ref('')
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

        // fetch the gyms
        const received = await fetchGymsInfo(token)
        const receivedDocuments = await fetchUserDocuments(token, API_BASE_URL)
        // fetch the members
        const receivedMembers = await fetchMembers(token)
        const userResponse = await fetchUserInfo(token,API_BASE_URL)
        userInfo.value = userResponse.data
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

        // If successful, store in refs
        gyms.value = received.data
        allDocuments.value = receivedDocuments.data
        //console.log('allDocuments', allDocuments.value)
        thisGymMembers.value = receivedMembers.data
        gymsLoaded.value = true
        // For demonstration, find the selected gym
        // (assuming selected.value is a gymId, e.g. number/string)
        selectedDocuments.value = allDocuments.value.filter(doc => doc.gymId == selected.value)
        selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)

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
        selectedDocuments.value = allDocuments.value.filter(doc => doc.gymId == selected.value)
    }
    // If you want to fully re-fetch:
    // loadGym()
})
function goToAddDocument() {
    if (userInfo.value?.subscription?.plan?.name === 'Fresh') {
        alert('Sorry, you don’t have permission to send emails. Please upgrade your account.');
        router.push('/accountUpgrade');
        return;
    }
 
    router.push('/addDocument')
}

async function deleteDocument(document) {
    if (!confirm(`Are you sure you want to delete "${document.documentTitle}"? This action cannot be undone.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const response = await deleteUserDocument(token, API_BASE_URL, document.documentId);

        if (response.success) {
            alert('Document deleted successfully!');
            await loadGym(); // Refresh the list after deletion
        } else {
            throw new Error(response.message || 'Failed to delete document.');
        }
    } catch (err) {
        console.error('Error deleting document:', err);
        alert(err.message);
    }
}

function editDocument(document) {
    //console.log('here')
    router.push({
        path: '/editDocument',
        query: { documentId: document.documentId },
    });
}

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
</script>

<style scoped>
/* Add minimal styling or none */
</style>