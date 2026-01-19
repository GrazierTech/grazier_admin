<script setup>
definePageMeta({
    layout: 'member',
});

import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { toDate } from 'radix-vue/date'

const df = new DateFormatter('en-AU', {
    dateStyle: 'short',
})
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;

const dataLoaded = ref(false)
const memberDocuments = ref(null);
const error = ref(null);
const selectedDocuments = ref(null)
const router = useRouter();
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const viewDocumentTitle = ref('')
const viewDocumentContent = ref('')
const viewDocumentSignatureRequired = ref('')
const isOpen = ref(false);  // Controls the visibility of the dialog
const viewDocumentSignatureUrl = ref('')
function setOpen(value) {
    isOpen.value = value;
}
onMounted(async () => {
    const memberToken = localStorage.getItem('memberToken');
    if (!memberToken) {
        console.log('token issue: memberDashboard');
        navigateTo('/');
        return;
    }

    const { success, data, message } = await fetchMemberDocumentsFromMember(memberToken, API_BASE_URL);

    if (!success) {
        console.log('Error fetching member profile:', message);
        error.value = message || 'An error occurred';
        return;
    }

    memberDocuments.value = data; // data contains { pastBookings, upcomingBookings }
    selectedDocuments.value = memberDocuments.value
    console.log('memberDocuments', memberDocuments.value);
    dataLoaded.value = true;
});
function viewDocument(document) {

    viewDocumentTitle.value = document.documentTitle
    viewDocumentContent.value = document.documentContent
    viewDocumentSignatureRequired.value = document.signature_required
    viewDocumentSignatureUrl.value = document.signed_url;


    // We can set any data we want to show in the dialog here


    // Actually open the dialog
    isOpen.value = true;
}
const cancelChanges = async () => {

    isOpen.value = false; // Close the dialog after saving
};
</script>

<template>
    <header class="pb-2 flex mb-6">
        <div>
            <h1 class="font-bold text-xl md:text-3xl capitalize">My Documents</h1>
            <h5 class="text-gray-400 text-sm italic">Here are all the documents you have</h5>
        </div>
    </header>
    <main v-if="dataLoaded">
        <Card class="w-full my-4">
            <CardHeader class="pb-3 p-3">
                <CardTitle class="flex items-center">
                    <span>
                        Waivers & Contracts <br>
                        <span class="text-gray-600 font-normal text-sm">Here are the contracts & waivers you have
                            added</span>
                    </span>


                </CardTitle>
            </CardHeader>

            <CardContent class="grid gap-1 max-h-[400px] overflow-y-auto p-3">
                <!-- Heading row -->
                <div class="grid grid-cols-4 font-bold text-xs bg-gray-100 p-2 space-x-6">
                    <div>Name</div>
                    <div>Signed</div>
                    <div>Date</div>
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
                            :name="document.signed ? 'material-symbols:check-circle' : 'material-symbols:cancel'"
                            :class="document.signed ? 'text-green-500' : 'text-red-500'" size="20" />
                    </div>
                    <div>{{ new Date(document.createdAt).toLocaleDateString() }}</div>
                    <div class="flex justify-center space-x-2">
                        <Icon name="ic:outline-visibility" class="cursor-pointer text-blue-500" size="20"
                            @click="viewDocument(document)" />

                    </div>
                </div>
            </CardContent>
        </Card>

    </main>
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
                <template v-if="viewDocumentSignatureUrl">
                    <img :src="viewDocumentSignatureUrl" alt="Signature" class="border rounded-md" />
                </template>
            </client-only>
            <DialogFooter class="py-6 pt-0 ">

                <Button class="bg-white text-black border my-2" @click="cancelChanges">Close</Button>

            </DialogFooter>

        </DialogScrollContent>
    </Dialog>
</template>