<script setup>
definePageMeta({
    layout: 'staff',
});

import { ref, onMounted, computed, reactive } from 'vue'
import { topCountries, allCountries } from '~/assets/data/countries'
import { useDropzone } from "vue3-dropzone";
import dayjs from 'dayjs'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { createInstructorByStaff } from '@/utils/staff/instructorUtils'
const router = useRouter();
const loading = ref(true)
const error = ref('')
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref('')
const isOpen = ref(false)
error.value = '' // Reset error message
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const addedInstructorSucessful = ref(false)


//Image Uploading
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const state = reactive({
    file: null,
});
const { getRootProps, getInputProps, isDragActive, ...rest } = useDropzone({
    onDrop,
    maxSize: 11000000,
    accept: ['.jpg', '.png', '.jpeg', '.gif'],
    maxFiles: 1
});

watch(state, () => {
    console.log('state', state);
});

watch(isDragActive, () => {
    console.log('isDragActive', isDragActive.value, rest);
});


function onDrop(acceptFiles, rejectReasons) {
    if (rejectReasons.length > 0) {
        //console.log("rejected here",rejectReasons)
        alertTitle.value = 'There seems to be a problem uploading your image!'
        alertSubtitle.value = rejectReasons[0].errors[0].message;
        alertButton.value = "Re-upload"
        openDialog();
    } else {
        //console.log(acceptFiles);
        profile_picture.value = URL.createObjectURL(acceptFiles[0])
        state.file = acceptFiles[0];
        //console.log("state", state.file)
    }
}

function handleClickDeleteFile(index) {
    state.file.splice(index, 1);
}

//second photo gallery
const photos = ref([]); // Array to store uploaded photos
const photosDropzone = reactive({
    files: []
});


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

function handleClickDeletePhoto(index) {
    photosDropzone.files.splice(index, 1);
    photos.value.splice(index, 1);
}

const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}

const handleConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)
    if (addedInstructorSucessful.value) {
        navigateTo('/instructors')
    }
    closeDialog()
}


//loading gyms info
const loadGym = async () => {


    //console.log("selected old",selected.value)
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
        const [received, receivedStaff] = await Promise.all([
            fetchGymsInfoByStaff(staffToken),
            getStaffProfile(staffToken, API_BASE_URL),
        ]);
        if (!receivedStaff.staffAccessInstructors) {
            // pick the first gym's name (adjust if you show a list)
            const gymName =
                receivedGyms.success && receivedGyms.data.length > 0
                    ? receivedGyms.data.name
                    : 'your gym'
            alert(`Sorry, you don’t have permission to access instructors at ${gymName}.`)
            return router.replace('/staff/staffDashboard')
        }
        //console.log("received",received)
        if (!received.success) {
            localStorage.removeItem('staffToken') // Clear the token from localStorage
            router.push('/index')
        } else {
            gyms.value = received.data
            selectedGym.value = gyms.value.data
        }
        gymsLoaded.value = true
    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}


//form
// Form data for creating an instructor
const form = ref({
    instructorFirstName: '',
    instructorLastName: '',
    instructorTitle: '',
    alias: '',
    instructorDescription: '',
    instructorAchievements: '',
    country: 'Australia',
    gymId: null
});


const createInstructor = async () => {

    error.value = ''; // Reset error message

    try {
        const staffToken = localStorage.getItem('staffToken');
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

        const formData = new FormData();
        formData.append('instructorFirstName', form.value.instructorFirstName);
        formData.append('instructorLastName', form.value.instructorLastName);
        formData.append('instructorTitle', form.value.instructorTitle);
        formData.append('alias', form.value.alias);
        formData.append('instructorDescription', form.value.instructorDescription);
        formData.append('instructorAchievements', form.value.instructorAchievements);
        formData.append('country', form.value.country);
        formData.append('gymId', selectedGym.value.gymId);

        if (state.file) {
            formData.append('profile_picture', state.file); // Profile picture
        }

        if (photosDropzone.files.length > 0) {
            photosDropzone.files.forEach((file, index) => {
                formData.append(`instructor_images`, file); // Make sure the key is 'instructor_images'
            });
        }
        const { success, data, message } = await createInstructorByStaff(
            staffToken,
            API_BASE_URL,
            formData
        )

        if (!success) {
            error.value = message
            alert(`Error: ${message}`)
            return
        }

        // 4️⃣ On success
        alert('You just added a new instructor!')
        router.push('/staff/staffInstructors')
    } catch (err) {
        error.value = err.message;
    }

};
// Filter out top countries from all countries
const remainingCountries = computed(() => {
    return allCountries.filter(country => !topCountries.includes(country)).sort()
})

// Combine top countries with alphabetically sorted remaining countries
const sortedCountries = computed(() => {
    return [...topCountries, ...remainingCountries.value]
})


onMounted(async () => {

    await loadGym()

})


</script>
<template>
    <div v-if="gymsLoaded">
        <div class="">
            <h3 class="font-bold font-bold text-3xl ">
                Add an Instructor for {{ selectedGym?.name }}
            </h3>
            <h5 class="text-gray-400 text-sm italic">

                Instructors or teachers can be allocated to programs and timetables
            </h5>
            <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
        </div>

        <form class="grid " @submit.prevent="createInstructor">
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Instructor Information
            </div>
            <div class="grid  md:grid-cols-12 grid-cols-6 gap-4   rounded-md border p-6 border-gray-400">
                <div class="space-y-3 cursor-pointer items-center row-span-3 md:col-span-4 col-span-6">
                    <Label for="profile_picture">Instructor Picture</Label>
                    <div v-bind="getRootProps()" class="justify-center flex ">
                        <input v-bind="getInputProps()" />
                        <img class="rounded-full aspect-square max-w-[200px] " id="profile_picture"
                            :src=profile_picture />

                    </div>
                    <p class="text-xs text-gray-400 ">Click to upload an profile picture (not required).
                        Max:10mbs & only images</p>
                </div>

                <div class="space-y-2 col-span-6 md:col-span-3">
                    <Label for="instructorFirstName">Instructor First Name</Label>
                    <Input id="instructorFirstName" v-model="form.instructorFirstName" placeholder="Bob" required />
                </div>
                <div class="space-y-2 col-span-6 md:col-span-2">
                    <Label for="alias"> Alias</Label>
                    <Input id="alias" v-model="form.alias" placeholder="The Bull" />
                </div>
                <div class="space-y-2 col-span-6 md:col-span-3">
                    <Label for="instructorLastName"> Last Name</Label>
                    <Input id="instructorLastName" v-model="form.instructorLastName" placeholder="Fury" required />
                </div>
                <div class="space-y-2 md:col-span-3 col-span-6">
                    <Label for="instructorTitle"> Title</Label>
                    <Input id="instructorTitle" v-model="form.instructorTitle" placeholder="eg. Head Instructor"
                        required />
                </div>
                <div class="space-y-0  md:col-span-3 col-span-6 order-1 md:order-2">
                    <Label for="country">Nationality</Label>
                    <select class="p-1 border rounded w-full" v-model="form.country">
                        <option v-for="country in sortedCountries" :key="country" :value="country">
                            {{ country }}
                        </option>
                    </select>
                </div>
                <div class="space-y-2 row-span-2 md:col-span-5 col-span-6 order-2 md:order-1">
                    <Label for="instructorDescription">Instructor Description</Label>
                    <Textarea id="instructorDescription" v-model="form.instructorDescription" class="resize-y h-[128px]"
                        placeholder="eg. Bob was born in Hawaii" />
                </div>

            </div>
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Instructor Achievements
            </div>
            <div class="grid sm:grid-cols-4 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">
                <div class="space-y-2 row-span-5 col-span-8 order-1">
                    <Label for="instructorAchievements">List all the instructor's Achievements here</Label>
                    <Textarea id="instructorAchievements" v-model="form.instructorAchievements"
                        class="resize-y h-[128px]" placeholder="eg. Bob was first in fishing extravaganza" />
                </div>
            </div>
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Add Photos</div>
            <div class="grid md:grid-cols-4 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">


                <div v-bind="getPhotoRootProps()"
                    class="justify-center flex cursor-pointer text-sm p-4 border-4 border-green-400 col-span-1 bg-green-800 rounded-lg text-white gap-4 max-h-26"
                    style="">
                    <input v-bind="getPhotoInputProps()" />
                    <Icon class="cursor-pointer align-bottom min-w-10" color="white" size="60"
                        name="icon-park-outline:upload-picture"
                        style="animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;	animation: ping 3s cubic-bezier(0, 0, 0.1, 0.2) infinite;" />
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


            </div>
            <div class="flex justify-end mt-6 space-x-5">
                <Button class="sm:w-[100px] w-1/2" asChild>
                    <NuxtLink href="/instructors">Cancel</NuxtLink>
                </Button>
                <Button type="submit"
                    class="bg-darkgreen text-primary-foreground hover:bg-primary/90 sm:w-[100px] w-1/2">
                    Submit
                </Button>
            </div>

        </form>
    </div>
    <AlertDialog :open="isOpen">
        <AlertDialogTrigger></AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ alertTitle }}</AlertDialogTitle>
                <AlertDialogDescription>
                    {{ alertSubtitle }}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel @click="handleConfirm">{{ alertButton }}</AlertDialogCancel>

            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>