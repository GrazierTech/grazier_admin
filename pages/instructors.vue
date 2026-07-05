<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchSessionsTodayByUser, fetchSessions } from '@/utils/sessionUtils'
import { fetchInstructors, saveInstructorOrderByUser } from '@/utils/getInstructorsByUser'
import { ref, nextTick } from 'vue'
import { useDropzone } from "vue3-dropzone";
import { topCountries, allCountries } from '~/assets/data/countries'
import { sessionInWeekCheck } from '@/utils/sessionUtils';
import draggable from 'vuedraggable'
import 'flag-icons/css/flag-icons.min.css';
import { getCode } from 'country-list'
const selected = useState('selected');
const config = useRuntimeConfig()
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const selectedGym = ref(null) // To store the selected gym object
const selectedInstructors = ref([])
const selectedGymSessions = ref(null)
const selectedInstructor = ref(null)
const gyms = ref('')
const instructors = ref('')
const isOpen = ref(false)
const messageOpen = ref(false)
const loadingOpen = ref(false)
const alertButton = ref("Sure")
const alertSubtitle = ref("Are you sure you want to delete this instructor?");
const alertTitle = ref("Deleting this instructor")
const router = useRouter();
const newUpload = ref(false)
const formActivation = ref(true)
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const isDeleteDialogOpen = ref(false);
const selectedInstructorToDelete = ref(null);
const sessions = ref('')
const instructorCountsArray = ref()
const instructorGridDisplayMode = ref(true)
const instructorsList = ref([])
const API_BASE_URL = config.public.API_BASE_URL;
const state = reactive({
    file: null,
});

const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}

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
        formActivation.value = true;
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
    maxSize: 5000000,
    accept: ['.jpg', '.png', '.jpeg', '.gif'],
    multiple: true, // Allow multiple photo uploads
    maxFiles: 10
});

function onPhotoDrop(acceptFiles, rejectReasons) {
    newUpload.value = true;
    //console.log('acsspet', acceptFiles)
    if (rejectReasons.length > 0) {
        const isSizeError = rejectReasons[0].errors[0].code === 'file-too-large';
        alert(isSizeError ? 'Sorry, maximum image size is 5 MBs.' : rejectReasons[0].errors[0].message);
    } else {
        photosDropzone.files.push(...acceptFiles);
        photos.value = photosDropzone.files.map((file) => ({
            instructorImgUrl: URL.createObjectURL(file), // Create an object URL for preview
        }));
        //console.log("fotos",photos)
    }
}

function handleClickDeletePhoto(index) {
    photosDropzone.files.splice(index, 1);
    photos.value.splice(index, 1);
}
const handleDisplayMode = (checked) => {
    instructorGridDisplayMode.value = checked
}
const form = ref({
    instructorFirstName: '',
    instructorLastName: '',
    instructorTitle: '',
    alias: '',
    instructorDescription: '',
    instructorAchievements: '',
    country: '',
    gymId: null
});

const setOpen = (value) => {
    isOpen.value = value;
};

const handleConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)

    // reloadNuxtApp({
    //     path: "/addGym",
    //     ttl: 1000, // default 10000
    // });

    closeDialog()
}

const loadGym = async () => {


    //console.log("selected old",selected.value)
    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
        }
        //console.log("gymsLoaded",gymsLoaded.value)

        //console.log("received", received)

        const [receivedGyms, receivedPrograms, receivedInstructors, receivedSessions] = await Promise.all([
            fetchGymsInfo(token),
            fetchPrograms(token),
            fetchInstructors(token),
            fetchSessions(token)
        ]);

        console.log('receivdo', receivedInstructors)
        if (!receivedGyms.success) {
            localStorage.removeItem('token') // Clear the token from localStorage
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
        } else if (receivedGyms.data == '') {
            reloadNuxtApp({
                path: "/addGym",
                ttl: 1000, // default 10000
            });
        } else if (!receivedInstructors.data?.instructors || receivedInstructors.data.instructors.length === 0) {
            router.push('/addInstructor')
        } else {
            gyms.value = receivedGyms.data
            instructors.value = receivedInstructors.data
            selectedGym.value = gyms?.value?.find(gym => gym.gymId == selected.value)
            selectedInstructors.value = instructors?.value?.instructors?.filter(instructor => instructor.gymId == selected.value)
            selectedInstructors?.value?.forEach(instructor => {
                instructor.InstructorImages.sort((a, b) => a.imageId - b.imageId);
            });
            sessions.value = receivedSessions.data;
            selectedGymSessions.value = sessions?.value?.sessions?.filter(session => session.gymId == selected.value)
            //console.log('here', selectedGymSessions)

            if (selectedInstructors.value == '') {
                //console.log('run that')
                navigateTo('/addInstructor')
            }

            const instructorCounts = {};
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            // Iterate over sessions

            const dayOfWeek = today.getDay();
            const diffToMonday = (dayOfWeek + 6) % 7;
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - diffToMonday);
            startOfWeek.setHours(0, 0, 0, 0);
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + 6);
            endOfWeek.setHours(23, 59, 59, 999);

            selectedGymSessions?.value?.forEach(session => {
                const includeSession = sessionInWeekCheck(session, startOfWeek);
                if (includeSession) {
                    const sessionLength = session.sessionLength || 0;

                    if (Array.isArray(session.instructors) && session.instructors.length > 0) {
                        session.instructors.forEach(instructor => {
                            const instructorId = instructor.instructorId;
                            const instructorName = `${instructor.instructorFirstName} ${instructor.instructorLastName}`.trim();

                            if (instructorCounts[instructorId]) {
                                instructorCounts[instructorId].count++;
                                instructorCounts[instructorId].totalMinutes += sessionLength;
                            } else {
                                instructorCounts[instructorId] = {
                                    instructorId: instructorId,
                                    instructorName: instructorName,
                                    count: 1,
                                    totalMinutes: sessionLength,
                                };
                            }
                        });
                    }
                }
            });

            instructorCountsArray.value = Object.values(instructorCounts);
            gymsLoaded.value = true
            //console.log('instict', instructorCountsArray);
            //console.log("here", gyms.value)
        }

    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}

function getInstructorCount(instructorId) {
    //console.log('progarray',programCountsArray)
    //console.log('progi',instructorCountsArray)
    if (instructorCountsArray.value == undefined) {
        return '0'
    } else {
        const counter = instructorCountsArray.value.find(instructor => instructor.instructorId == instructorId)

        //console.log('progi',counter)
        return counter ? counter.count : 0;
    }
}

function getInstructorHours(instructorId) {
    //console.log('progarray',programCountsArray)
    //console.log('progi',progId)
    if (instructorCountsArray.value == undefined) {
        return '0'
    } else {
        const counter = instructorCountsArray.value.find(instructor => instructor.instructorId == instructorId)
        //console.log('progi',counter)
        return counter ? (counter.totalMinutes / 60).toFixed(1) : 0;
    }
}

onMounted(async () => {
    // if no gym selected yet, redirect
    if (selected.value == '0') {
        reloadNuxtApp({ path: '/dashboard', ttl: 1000 })
        return
    }
    await nextTick()
    await loadGym()
})

// ——— watch selection changes ———
watch(
    selected,
    (newGymId) => {
        gymsLoaded.value = false

        // ignore initial sentinel values
        if (newGymId === 'a' || newGymId === 0) {
            return
        }

        if (!gyms.value || !instructors.value || !sessions.value) {
            return
        }
        //console.log('sessions in watch',sessions)
        // re‑filter everything for the new gym
        selectedGym.value = gyms.value.find(g => g.gymId == newGymId)
        selectedInstructors.value = instructors.value.instructors.filter(i => i.gymId == newGymId)
        selectedGymSessions.value = sessions.value.sessions.filter(s => s.gymId == newGymId)

        // if no instructors, redirect to add
        if (selectedInstructors.value.length === 0) {
            navigateTo('/addInstructor')
        }

        // compute this week's instructor counts
        const counts = {}
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const dayOfWeek = today.getDay()
        const diffToMonday = (dayOfWeek + 6) % 7
        const startOfWeek = new Date(today)
        startOfWeek.setDate(today.getDate() - diffToMonday)
        startOfWeek.setHours(0, 0, 0, 0)

        selectedGymSessions.value.forEach((session) => {
            if (sessionInWeekCheck(session, startOfWeek)) {
                const duration = session.sessionLength || 0
                    (session.instructors || []).forEach((inst) => {
                        const id = inst.instructorId
                        const name = `${inst.instructorFirstName} ${inst.instructorLastName}`.trim()
                        if (!counts[id]) {
                            counts[id] = { instructorId: id, instructorName: name, count: 0, totalMinutes: 0 }
                        }
                        counts[id].count++
                        counts[id].totalMinutes += duration
                    })
            }
        })

        instructorCountsArray.value = Object.values(counts)
        gymsLoaded.value = true
    },
    { immediate: true }
)


const test = () => {
    //console.log("gym value",gyms.value.length)
    console.log('test', selectedGym.value)
    console.log('test2', gyms.value.find(gym => gym.gymId == selected.value))
}

const saveChanges = async () => {
    // Logic for saving changes
    newUpload.value = false;
    await updateInstructor();
    // console.log("pulled back instr", instructors.value)
    const instructorList = Array.isArray(instructors.value)
        ? instructors.value
        : instructors.value?.instructors ?? []
    selectedInstructors.value = instructorList.filter(instructor => instructor.gymId == selected.value)
    //dataTableKey.value = Date.now();
    isOpen.value = false; // Close the dialog after saving
};
const cancelChanges = async () => {
    newUpload.value = false;
    // Logic for saving changes
    //dataTableKey.value = Date.now();
    isOpen.value = false; // Close the dialog after saving
};

const handleEditInstructor = (instructorId) => {
    // Define the edit and delete actions
    loadingOpen.value = true

    isOpen.value = true;
    // Navigate to the edit page (assuming you're using Vue Router)
    //router.push(`/edit-member/${memberId}`);
    selectedInstructor.value = selectedInstructors.value.find(instructor => instructor.instructorId == instructorId)
    //console.log("seleceted instruct", selectedInstructor.value)
    if (selectedInstructor.value != null && selectedInstructor.value.instructorPhotoUrl) {
        profile_picture.value = selectedInstructor.value.instructorPhotoUrl
    } else {
        profile_picture.value = '../_nuxt/assets/img/blank_dp.png'
    }
    form.value = {
        ...form.value,
        ...selectedInstructor.value
    }

    photos.value = selectedInstructor.value.InstructorImages

    //console.log("instructorimga", selectedInstructor.value.InstructorImages)
    //console.log("photo", photos)
    //photos.value = selectedInstructor.value.InstructorImages;
    //console.log("selected inst img",selectedInstructor.value.InstructorImages)
    loadingOpen.value = false
    //console.log(selectedMember.value.photoUrl)
}


// Filter out top countries from all countries
const remainingCountries = computed(() => {
    return allCountries.filter(country => !topCountries.includes(country)).sort()
})

// Combine top countries with alphabetically sorted remaining countries
const sortedCountries = computed(() => {
    return [...topCountries, ...remainingCountries.value]
})



const updateInstructor = async () => {

    error.value = ''; // Reset error message
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
            return;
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
        //onsole.log("dpzone", photosDropzone.files)
        if (photosDropzone.files.length > 0) {
            photosDropzone.files.forEach((file, index) => {
                formData.append(`instructor_images`, file); // Make sure the key is 'instructor_images'
            });
        }
        //console.log('formData',formData)
        // Use $fetch instead of useFetch
        const response = await $fetch(`${config.public.API_BASE_URL}/instructor/` + selectedInstructor.value.instructorId, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        // Update the instructor array with the response data
        instructors.value = response;
        instructors.value.forEach(instructor => {
            instructor.InstructorImages.sort((a, b) => a.imageId - b.imageId);
        });

        //console.log("instractor", instructors.value)
        // Handle the success response here, e.g., show a success message or redirect
        alertTitle.value = 'Instructor details updated successfully';
        alertSubtitle.value = 'The instructor details have been successfully updated.';
        alertButton.value = "Great!";
        openDialog();
    } catch (err) {
        console.log('Error updating instructor', err);
        error.value = err.message;
    }

}

const openDeleteDialog = (instructorId) => {
    selectedInstructorToDelete.value = instructorId;
    const deletingInstructor = selectedInstructors.value.find(instructor => instructor.instructorId == selectedInstructorToDelete.value)
    alertTitle.value = "You are deleting " + deletingInstructor.instructorFirstName + ' ' + deletingInstructor.instructorLastName
    isDeleteDialogOpen.value = true;
};

const handleDeleteConfirm = async () => {
    if (!selectedInstructorToDelete.value) return;

    try {
        const token = localStorage.getItem('token');
        await $fetch(
            `${config.public.API_BASE_URL}/instructor/${selectedInstructorToDelete.value}`,
            {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            }
        );

        // Remove from local list
        selectedInstructors.value = selectedInstructors.value.filter(
            inst => inst.instructorId !== selectedInstructorToDelete.value
        );

        // Close dialog
        isDeleteDialogOpen.value = false;

        // Success alert
        alert('Instructor deleted successfully');
    } catch (err) {
        console.error('Error deleting instructor:', err);
        // Error alert
        const msg =
            err.data?.error ||
            err.data?.message ||
            err.message ||
            'An unexpected error occurred';
        alert(`Failed to delete instructor: ${msg}`);
    }
};

const COUNTRY_ALIASES = {
    'united states': 'US',
    'united states of america': 'US',
    'usa': 'US',
    'viet nam': 'VN',
    'vietnam': 'VN',
    // …add others as needed
}

const handleCancelDelete = () => {
    isDeleteDialogOpen.value = false;
};
const flagCode = (country) => {
    if (!country) return 'un'  // UN “earth” for empty
    const key = country.trim().toLowerCase()
    // 1) try exact match
    let code = getCode(country)
    // 2) fallback to our alias map
    if (!code && COUNTRY_ALIASES[key]) {
        code = COUNTRY_ALIASES[key]
    }
    // 3) fallback to UN
    return code ? code.toLowerCase() : 'un'
}

watch(
    () => selectedInstructors.value,
    v => instructorsList.value = [...v],
    { immediate: true }
)

async function onDragEnd() {

    const gymId = selected.value
    const orderPayload = instructorsList.value.map((inst, idx) => ({
        gymId,
        instructorId: inst.instructorId,
        sortOrder: idx
    }))
    //console.log('orderPayload',orderPayload)
    const token = localStorage.getItem('token')
    const { success, message } = await saveInstructorOrderByUser(
        token,
        API_BASE_URL,
        orderPayload
    )
    if (success) {
        alert('Order saved!')
    } else {
        alert(`Failed to save order: ${message}`)
    }
}
</script>
<template>
    <div v-if="gymsLoaded">
        <header class="pb-2 flex flex-col gap-2">

            <div>
                <h1 class="font-bold font-bold text-3xl capitalize">Instructors at {{ selectedGym.name }}
                    <NuxtLink href="/editGym">
                        <TooltipProvider>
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
            <div class="flex gap-2">

                <div class=" flex items-center  ">

                    <a href="/addInstructor" class="h-full" title="Add an instructor">
                        <div class="text-white bg-green-800 p-2 hover:bg-green-900 flex gap-1 rounded-lg">
                            <Icon name="material-symbols:add-circle-rounded" size="25"
                                class="text-white hover:text-green-500  " /> New Instructor
                        </div>
                    </a>

                </div>
                <div class="rounded-lg border items-center gap-2 text-sm p-2 flex border-gray-300">
                    <Label for="gym-edit">Toggle Display Mode</Label>
                    <Switch :checked="instructorGridDisplayMode" @update:checked="handleDisplayMode" id="display-mode"
                        class="…your classes…" />
                </div>
            </div>
        </header>
        <main>
            <div v-if="!instructorGridDisplayMode">
                <draggable v-model="instructorsList" @end="onDragEnd" item-key="instructorId"
                    class="sm:columns-2 lg:columns-3 2xl:columns-4 gap-4">
                    <template #item="{ element: instructor }">
                        <div class="mb-4 break-inside-avoid">
                            <Card class="p-4 bg-white flex flex-col p-0 bg-gray-100 shadow-none border-none">
                                <div class="flex flex-row gap-2">
                                    <div class="relative inline-block ">
                                        <img class=" rounded-t-lg cursor-pointer"
                                            :src="instructor.instructorPhotoUrl || '../_nuxt/assets/img/blank_dp.png'"
                                            alt="Instructor Picture"
                                            @click="handleEditInstructor(instructor.instructorId)" />
                                        <div
                                            class="absolute top-2 cursor-pointer right-2 font-semibold text-white bg-green-800 text-xs p-1 rounded items-center flex">
                                            <Icon name="material-symbols:drag-indicator" size="15" />Drag Order
                                        </div>
                                    </div>
                                </div>

                                <div class="col-span-1 flex flex-col text-left px-4">
                                    <div class=" flex gap-2 items-center justify-center">
                                        <div
                                            class='relative bottom-5 rounded-full aspect-square p-2 bg-green-800 flex items-center justify-center'>
                                            <Icon @click="handleEditInstructor(instructor.instructorId)"
                                                class="cursor-pointer text-white" size="25"
                                                name="material-symbols:edit-note" />
                                        </div>
                                        <div
                                            class='relative bottom-5  rounded-full aspect-square p-2 bg-red-800 flex items-center justify-center'>
                                            <Icon @click="openDeleteDialog(instructor.instructorId)"
                                                class="cursor-pointer text-white" size="25"
                                                name="material-symbols:delete" />

                                        </div>
                                    </div>
                                    <h3 class="text-lg font-semibold text-left relative bottom-5 cursor-pointer"
                                        @click="handleEditInstructor(instructor.instructorId)">{{
                                        instructor.instructorFirstName }} "{{
                                            instructor.alias }}" {{
                                            instructor.instructorLastName }}</h3>
                                    <div class="flex flex-row relative bottom-5">
                                        <span v-if="flagCode(instructor.country)" class="fi"
                                            :class="`fi-${flagCode(instructor.country)}`" aria-hidden="true"> </span>
                                        <p v-if="instructor.instructorTitle" class="text-gray-600 text-sm ml-2 cursor-pointer"
                                            @click="handleEditInstructor(instructor.instructorId)">{{
                                            instructor.instructorTitle }}</p>

                                        <p v-else="instructor.instructorTitle " class="text-gray-600 text-sm ml-2 cursor-pointer"
                                            @click="handleEditInstructor(instructor.instructorId)">
                                            Instructor</p>
                                    </div>



                                    <div
                                        class="col-span-1 flex flex-col md:justify-leftitems-center md:col-span-3 text-sm ">
                                        <h2 class="font-bold">Instructor Stats</h2>
                                        <p>Total Sessions this week: <span class="font-bold">{{
                                            getInstructorCount(instructor.instructorId) }}</span></p>
                                        <p>Total Hours this week: <span class="font-bold">{{
                                            getInstructorHours(instructor.instructorId)
                                                }}</span></p>
                                    </div>
                                    <span class="text-xs text-gray-400">ID:{{
                                        instructor.instructorId }}</span>
                                </div>
                                <div class=" col-span-1 flex justify-right md:col-span-3 mb-4">
                                    <Carousel v-if="instructor.InstructorImages.length > 0"
                                        class=" relative max-w-[160px]   mx-auto">
                                        <CarouselContent>
                                            <CarouselItem v-for="(image, index) in instructor.InstructorImages"
                                                :key="index">
                                                <Card>
                                                    <CardContent
                                                        class="flex aspect-square max-h-[160px] items-center justify-center p-2">
                                                        <img :src="image.instructorImgUrl" alt="Instructor Image"
                                                            class="w-full h-full object-cover rounded-md" />
                                                    </CardContent>
                                                </Card>
                                            </CarouselItem>
                                        </CarouselContent>
                                        <CarouselPrevious />
                                        <CarouselNext />
                                    </Carousel>
                                </div>

                            </Card>
                        </div>
                    </template>
                </draggable>
            </div>

            <div v-else>
                <draggable v-model="instructorsList" @end="onDragEnd" item-key="instructorId"
                    class="columns-1 lg:columns-2 gap-4 space-y-4">
                    <template #item="{ element: instructor }">
                        <Card class="relative flex overflow-hidden rounded-lg shadow-none border-none bg-gray-100">
                            <!-- 1) background image -->
                            <div class="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                                @click="handleEditInstructor(instructor.instructorId)"
                                :style="{
                                backgroundImage: `url(${instructor.instructorPhotoUrl || '../_nuxt/assets/img/blank_dp.png'})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'top',
                            }" />

                            <!-- 2) gradient (lower z-index) -->
                            <div
                                class="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l to-gray-100 via-gray-100/50 from-transparent z-10 pointer-events-none" />

                            <!-- 3) drag badge (highest z-index) -->
                            <div class="absolute top-2 right-2 z-50 flex items-center space-x-1 bg-green-800 text-white text-xs font-semibold px-2 py-1 rounded cursor-move"
                                title="Drag to reorder">
                                <Icon name="material-symbols:drag-indicator" size="15" />
                                <span>Drag Order</span>
                            </div>
                            <!-- 2) Gradient overlay to fade from transparent → card background -->
                            <div
                                class="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l to-gray-100 via-gray-100/50 from-transparent" />

                            <div class="col-span-1 flex flex-col text-left px-4 py-4 text-nowrap ">

                                <h3 class="text-lg font-semibold text-left relative text-nowrap cursor-pointer"
                                    @click="handleEditInstructor(instructor.instructorId)">{{
                                    instructor.instructorFirstName }}<span v-if="instructor.alias"> "{{
                                        instructor.alias }}"</span> {{
                                            instructor.instructorLastName }}</h3>
                                <div class="flex flex-row relative ">
                                    <span v-if="flagCode(instructor.country)" class="fi"
                                        :class="`fi-${flagCode(instructor.country)}`" aria-hidden="true"> </span>
                                    <p v-if="instructor.instructorTitle" class="text-gray-600 text-sm ml-2 cursor-pointer"
                                        @click="handleEditInstructor(instructor.instructorId)">{{
                                        instructor.instructorTitle }}</p>

                                    <p v-else="instructor.instructorTitle " class="text-gray-600 text-sm ml-2 cursor-pointer"
                                        @click="handleEditInstructor(instructor.instructorId)">
                                        Instructor</p>
                                </div>
                                <br>


                                <div class="col-span-1 flex flex-col md:col-span-3 text-sm ">
                                    <h2 class="font-bold">Instructor Stats</h2>
                                    <p>Total Sessions this week: <span class="font-bold">{{
                                        getInstructorCount(instructor.instructorId) }}</span></p>
                                    <p>Total Hours this week: <span class="font-bold">{{
                                        getInstructorHours(instructor.instructorId)
                                            }}</span></p>
                                    <span class="text-xs text-gray-400">ID:{{
                                        instructor.instructorId }}</span>
                                </div>
                                <br>
                                <div class=" flex gap-2 items-left justify-left mt-auto mb-2">
                                    <div
                                        class=' rounded-full aspect-square p-2 bg-green-800 flex items-center justify-center'>
                                        <Icon @click="handleEditInstructor(instructor.instructorId)"
                                            class="cursor-pointer text-white" size="25"
                                            name="material-symbols:edit-note" />
                                    </div>
                                    <div
                                        class='  rounded-full aspect-square p-2 bg-red-800 flex items-center justify-center'>
                                        <Icon @click="openDeleteDialog(instructor.instructorId)"
                                            class="cursor-pointer text-white" size="25"
                                            name="material-symbols:delete" />

                                    </div>
                                </div>
                            </div>



                        </Card>
                    </template>
                </draggable>
            </div>
        </main>
        <Footer />
    </div>
    <AlertDialog :open="messageOpen">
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

    <Dialog :open="isOpen" @update:open="setOpen">
        <DialogScrollContent class="w-full max-w-[90vw] ">
            <DialogHeader class="p-2 pb-0 flex ">

                <DialogTitle class="text-left">
                    <Icon class=" align-bottom text-yellow-600" size="25" name="streamline:chess-knight-solid" /> {{
                        form.instructorFirstName }} {{ form.instructorLastName }} details

                </DialogTitle>
                <DialogDescription class="text-left border-b pb-2">


                </DialogDescription>
            </DialogHeader>
            <div class="grid  overflow-y-auto px-0">
                <div class="flex flex-col justify-between ">

                    <form class="">
                        <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Instructor
                            Information
                        </div>
                        <div class="grid  md:grid-cols-12 grid-cols-6 gap-2 border p-6 rounded-md border-gray-400">
                            <div class="space-y-3 cursor-pointer items-start self-start row-span-3 md:col-span-4 col-span-6">
                                <Label for="profile_picture">Instructor Picture</Label>
                                <div v-bind="getRootProps()" class="justify-center flex ">
                                    <input v-bind="getInputProps()" />
                                    <img :src="profile_picture" alt="Profile"
                                        class="rounded-full aspect-square w-full max-w-[200px] object-cover" />

                                </div>
                                <p class="text-xs text-gray-400 ">Click to upload an profile picture (not required).
                                    Max:10mbs & only images</p>
                            </div>

                            <div class="space-y-2 col-span-6 md:col-span-3">
                                <Label for="instructorFirstName">Instructor First Name</Label>
                                <Input id="instructorFirstName" v-model="form.instructorFirstName" placeholder="Bob"
                                    required />
                            </div>
                            <div class="space-y-2 col-span-6 md:col-span-2">
                                <Label for="alias"> Alias</Label>
                                <Input id="alias" v-model="form.alias" placeholder="The Bull" />
                            </div>
                            <div class="space-y-2 col-span-6 md:col-span-3">
                                <Label for="instructorLastName"> Last Name</Label>
                                <Input id="instructorLastName" v-model="form.instructorLastName" placeholder="Fury"
                                    required />
                            </div>
                            <div class="space-y-2 md:col-span-3 col-span-6">
                                <Label for="instructorTitle"> Title</Label>
                                <Input id="instructorTitle" v-model="form.instructorTitle"
                                    placeholder="eg. Head Instructor" required />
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
                                <Textarea id="instructorDescription" v-model="form.instructorDescription"
                                    class="resize-y h-[128px]" placeholder="eg. Bob was born in Hawaii" />
                            </div>

                        </div>
                        <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Instructor
                            Achievements
                        </div>
                        <div class="grid sm:grid-cols-4 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">
                            <div class="space-y-2 row-span-5 col-span-8 order-1">
                                <Label for="instructorAchievements">List all the instructor's Achievements
                                    here</Label>
                                <Textarea id="instructorAchievements" v-model="form.instructorAchievements"
                                    class="resize-y h-[128px]"
                                    placeholder="eg. Bob was first in fishing extravaganza" />
                            </div>
                        </div>
                        <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Add Photos
                        </div>
                        <div class="grid md:grid-cols-4 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">


                            <div v-bind="getPhotoRootProps()"
                                class="justify-center flex cursor-pointer text-sm p-4 border-4 border-green-400 col-span-1 bg-green-800 rounded-lg text-white gap-4 max-h-26"
                                style="">
                                <input v-bind="getPhotoInputProps()" />
                                <Icon class="cursor-pointer align-bottom min-w-10" color="white" size="60"
                                    name="icon-park-outline:upload-picture"
                                    style="animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;	animation: ping 3s cubic-bezier(0, 0, 0.1, 0.2) infinite;" />
                                <p class="text-center">Click or drag & drop to reupload photos <br> (10 Maximum, 5mbs
                                    max)</p>
                            </div>

                            <div class="flex flex-wrap gap-4 col-span-3">
                                <div v-for="(photo, index) in photos" :key="index" class="relative">
                                    <img :src="photo.instructorImgUrl"
                                        class="w-40 h-40 object-cover rounded-md border" />
                                    <button v-if="newUpload" @click="handleClickDeletePhoto(index)"
                                        class="absolute top-1 right-1 w-8 h-8 text-white bg-red-500 rounded-md p-1">
                                        &times;
                                    </button>
                                </div>
                            </div>


                        </div>

                    </form>

                </div>
            </div>

            <DialogFooter class="py-6 pt-0 ">
                <Button class="bg-white text-black border my-2" @click="cancelChanges">Cancel</Button>
                <Button @click="saveChanges" class="my-2">Save changes</Button>
            </DialogFooter>

        </DialogScrollContent>
    </Dialog>
    <AlertDialog :open="isDeleteDialogOpen">
        <AlertDialogTrigger></AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ alertTitle }}</AlertDialogTitle>
                <AlertDialogDescription>
                    {{ alertSubtitle }}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel @click="handleCancelDelete">Cancel</AlertDialogCancel>
                <Button @click="handleDeleteConfirm">{{ alertButton }}</Button>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>