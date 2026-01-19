<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import draggable from 'vuedraggable'
import { ref, nextTick } from 'vue'
import { fetchPrograms, saveProgramOrderByUser } from '@/utils/getProgramsByUser'
import { fetchSessionsTodayByUser, fetchSessions } from '@/utils/sessionUtils'
import { useState, navigateTo } from 'nuxt/app';
const selected = useState('selected');
const config = useRuntimeConfig()
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref('')
const programs = ref('')
const sessions = ref('')
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const gymPrograms = ref('')
const gymSessions = ref('')
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const setSelectedProgram = useState('selectedProgram');
const programCountsArray = ref()
const programGridDisplayMode = ref(false)
const programsList = ref([])      // the list we’ll actually drag
const API_BASE_URL = config.public.API_BASE_URL;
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

    reloadNuxtApp({
        path: "/addGym",
        ttl: 1000, // default 10000
    });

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
        const [receivedGyms, receivedPrograms, receivedInstructors, receivedSessions] = await Promise.all([
            fetchGymsInfo(token),
            fetchPrograms(token),
            fetchInstructors(token),
            fetchSessions(token)
        ]);


        if (!receivedGyms.success) {
            localStorage.removeItem('token') // Clear the token from localStorage
            router.push('/login')
        } else if (receivedGyms.data == '') {
            router.push('/addGym')
        } else {
            gyms.value = receivedGyms.data
            programs.value = receivedPrograms.data
            sessions.value = receivedSessions.data
            console.log('test', sessions.value)
            gymSessions.value = sessions?.value?.sessions?.filter(session => session.gymId == selected.value)
            gymPrograms.value = programs?.value?.programsWithImageUrls?.filter(program => program.gymId == selected.value)

            selectedGym.value = gyms?.value?.find(gym => gym.gymId == selected.value)
            //console.log("here", gymPrograms.value)

            // Initialize an empty object to hold counts
            const programCounts = {};
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            // Iterate over sessions
            gymSessions.value.forEach(session => {

                let includeSession = true;

                if (session.sessionFrequency === 'one_time') {
                    const sessionStartDate = new Date(session.sessionStartDate);
                    sessionStartDate.setHours(0, 0, 0, 0);

                    // Exclude the session if sessionStartDate is before today
                    if (sessionStartDate < today) {
                        includeSession = false;
                    }
                }

                if (includeSession) {

                    const programId = session.programId;
                    const programName = session.program.programName; // Assuming programName is available in each session
                    const sessionLength = session.sessionLength;
                    //console.log('progname',session)
                    // If the programId is already counted, increment the count
                    if (programCounts[programId]) {
                        programCounts[programId].count++;
                        programCounts[programId].totalMinutes += sessionLength;
                    } else {
                        // Initialize the count and store programName
                        programCounts[programId] = {
                            programId: programId,
                            programName: programName,
                            count: 1,
                            totalMinutes: sessionLength
                        };
                    }
                }
            });
            programCountsArray.value = Object.values(programCounts);

            //console.log(programCountsArray);

        }

    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}

function getProgramCount(progId) {
    //console.log('progarray',programCountsArray)
    //console.log('progi',progId)
    const counter = programCountsArray?.value?.find(prog => prog.programId == progId)

    //console.log('progi',counter)
    return counter ? counter.count : 0;
}

function getProgramHours(progId) {
    //console.log('progarray',programCountsArray)
    //console.log('progi',progId)
    const counter = programCountsArray?.value?.find(prog => prog.programId == progId)

    //console.log('progi',counter)
    return counter ? (counter.totalMinutes / 60).toFixed(1) : 0;
}


onMounted(async () => {

    if (selected.value == '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000, // default 10000
        });
    }
    await nextTick()
    await loadGym()
    watch(selected, (newValue) => {
        //console.log('selected',selected.value)
        //console.log("gyms value",gyms.value)
        if (selected.value == 'a') {
            gymsLoaded.value = false // Set the flag to true once gyms are loaded
        } else if (selected.value == 0) {

            gymsLoaded.value = false
        } else {
            if (gyms.value != null) {
                const programCounts = {};
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
                gymsLoaded.value = true
                gymPrograms.value = programs.value.programsWithImageUrls.filter(program => program.gymId == selected.value)
                console.log(' gymPrograms.value', gymPrograms.value)
                gymSessions.value = sessions?.value?.sessions?.filter(session => session.gymId == selected.value)
                gymSessions?.value?.forEach(session => {

                    let includeSession = true;

                    if (session.sessionFrequency === 'one_time') {
                        const sessionStartDate = new Date(session.sessionStartDate);
                        sessionStartDate.setHours(0, 0, 0, 0);

                        // Exclude the session if sessionStartDate is before today
                        if (sessionStartDate < today) {
                            includeSession = false;
                        }
                    }

                    if (includeSession) {

                        const programId = session.programId;
                        const programName = session.program.programName; // Assuming programName is available in each session
                        const sessionLength = session.sessionLength;
                        //console.log('progname',session)
                        // If the programId is already counted, increment the count
                        if (programCounts[programId]) {
                            programCounts[programId].count++;
                            programCounts[programId].totalMinutes += sessionLength;
                        } else {
                            // Initialize the count and store programName
                            programCounts[programId] = {
                                programId: programId,
                                programName: programName,
                                count: 1,
                                totalMinutes: sessionLength
                            };
                        }
                    }
                });
                programCountsArray.value = Object.values(programCounts);
            }
        }
        // console.log('selectedGym', selectedGym.value)
    }, { immediate: true })

})



const test = () => {
    //console.log("gym value",gyms.value.length)
    console.log('test', selectedGym.value)
    console.log('test2', gyms.value.find(gym => gym.gymId == selected.value))

}

const deleteProgram = async (programId) => {
    const confirmed = confirm("Are you sure you want to delete this program?");
    if (!confirmed) return;

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const response = await fetch(`${config.public.API_BASE_URL}/program/${programId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to delete the program');
        }

        // Reload the programs after successful deletion
        gymPrograms.value = gymPrograms.value.filter(program => program.programId !== programId);

        alert('Program deleted successfully!');
    } catch (err) {
        error.value = err.message;
        alert('Error deleting program: ' + err.message);
    }
};

const editProgram = (program) => {
    setSelectedProgram.value = program;
    navigateTo('/editProgram');
};

const handleDisplayMode = (checked) => {
    programGridDisplayMode.value = checked
}

watch(
    () => gymPrograms.value,
    v => programsList.value = Array.isArray(v) ? [...v] : [],
    { immediate: true }
)

async function onProgramDragEnd() {
    const gymId = selected.value
    const orderPayload = programsList.value.map((p, idx) => ({
        gymId,
        programId: p.programId,
        sortOrder: idx
    }));
    const token = localStorage.getItem('token');
    const { success, message } = await saveProgramOrderByUser(
        token,
        API_BASE_URL,
        orderPayload
    );
    if (success) {
        alert('Program order saved successfully');
    } else {
        alert(`Failed to save order: ${message}`);
    }
}
</script>
<template>
    <div v-if="gymsLoaded">
        <header class="pb-2 flex flex-col gap-2">

            <div>
                <h1 class="font-bold font-bold text-3xl capitalize">Programs for {{ selectedGym.name }}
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
            <div class="flex  items-center gap-2">
                <div class="flex flex-row items-center">

                </div>

                <div class=" flex items-center  ">

                    <a href="/addProgram" class="h-full" title="Add an Program">
                        <div class="text-white bg-green-800 p-2 hover:bg-green-900 flex gap-1 rounded-lg">
                            <Icon name="material-symbols:add-circle-rounded" size="25"
                                class="text-white hover:text-green-500  " /> New Program
                        </div>
                    </a>

                </div>
                <div class="rounded-lg border items-center gap-2 text-sm p-2 flex border-gray-300">
                    <Label for="gym-edit">Toggle Display Mode</Label>
                    <Switch :checked="programGridDisplayMode" @update:checked="handleDisplayMode" id="display-mode"
                        class="…your classes…" />
                </div>
            </div>
        </header>
        <main>


            <div v-if="!programGridDisplayMode">
                <draggable v-model="programsList" @end="onProgramDragEnd" item-key="programId"
                    class="sm:columns-2 lg:columns-3 2xl:columns-4 gap-4">
                    <template #item="{ element: program }">
                        <div class="mb-4 break-inside-avoid">
                            <Card class="flex flex-col bg-gray-100 shadow-none border-none">
                                <!-- image + drag badge -->
                                <div class="relative">
                                    <img class="rounded-t-lg w-full object-cover h-48"
                                        :src="program.programPhotoUrl || '/_nuxt/assets/img/blank_dp.png'"
                                        alt="Program" />
                                    <div class="absolute top-2 right-2 flex items-center space-x-1 bg-green-800 text-white text-xs font-semibold px-2 py-1 rounded cursor-move"
                                        title="Drag to reorder">
                                        <Icon name="material-symbols:drag-indicator" size="15" />
                                        <span>Drag Order</span>
                                    </div>
                                </div>

                                <!-- Program info -->
                                <span class="w-100 h-[10px]"
                                    :style="{ backgroundColor: program.programColor || 'transparent' }"></span>
                                <div class="col-span-1 flex flex-col text-left px-4">
                                    <div class=" flex gap-2 items-center justify-center h-[50%]">
                                        <div
                                            class='relative bottom-6 rounded-full aspect-square p-2 bg-green-800 flex items-center justify-center'>
                                            <Icon @click="editProgram(program)" class="cursor-pointer text-white"
                                                size="25" name="material-symbols:edit-note" />
                                        </div>
                                        <div
                                            class='relative bottom-6  rounded-full aspect-square p-2 bg-red-800 flex items-center justify-center'>
                                            <Icon @click="deleteProgram(program.programId)"
                                                class="cursor-pointer text-white" size="25"
                                                name="material-symbols:delete" />

                                        </div>
                                    </div>
                                    <h3 class="font-semibold text-lg relative bottom-6 ">{{ program.programName }}</h3>
                                    <p class="text-gray-600 italic relative bottom-6 ">{{ program.programType }}</p>
                                    <p class="text-sm relative bottom-6 ">
                                        Total Sessions:
                                        <span class="font-bold">{{ getProgramCount(program.programId) }}</span>
                                    </p>
                                    <p class="text-sm relative bottom-6 ">
                                        Total Hours:
                                        <span class="font-bold">{{ getProgramHours(program.programId) }}</span>
                                    </p>
                                </div>

                                <!-- Instructors -->
                                <div class="relative bottom-4 col-span-1 flex flex-col text-left px-4">
                                    <h4 class="font-semibold">Instructors</h4>
                                    <div class="mt-1 space-y-1">
                                        <template v-if="program.instructors.length">
                                            <div v-for="inst in program.instructors" :key="inst.instructorId"
                                                class="flex items-center text-sm">
                                                <img :src="inst.instructorPhotoUrl"
                                                    class="w-6 h-6 rounded-full mr-2 object-cover" alt="Inst" />
                                                {{ inst.instructorFirstName }} {{ inst.instructorLastName }}
                                            </div>
                                        </template>
                                        <div v-else class="text-sm italic text-gray-500">
                                            No instructors allocated yet
                                        </div>
                                    </div>
                                </div>
                                <!-- Settings -->
                                <div class=" col-span-1 flex flex-col text-left px-4 mb-2">
                                    <div class="flex items-center">
                                        <span class="font-semibold mr-1">Auto-Promo:</span>
                                        <Icon :name="program.automaticPromotion
                                            ? 'material-symbols:check-circle-rounded'
                                            : 'material-symbols:cancel-outline-rounded'" size="16"
                                            :class="program.automaticPromotion ? 'text-green-600' : 'text-red-500'" />
                                    </div>
                                    <div class="flex items-center">
                                        <span class="font-semibold mr-1">Sessions Enabled:</span>
                                        <Icon :name="program.totalSessionsFlag
                                            ? 'material-symbols:check-circle-rounded'
                                            : 'material-symbols:cancel-outline-rounded'" size="16"
                                            :class="program.totalSessionsFlag ? 'text-green-600' : 'text-red-500'" />
                                    </div>

                                    <!-- add the other flags similarly… -->
                                </div>

                                <!-- Actions -->

                            </Card>
                        </div>
                    </template>
                </draggable>
            </div>

            <!-- Alternate grid mode (one or two columns) -->
            <div v-else>
                <draggable v-model="programsList" @end="onProgramDragEnd" item-key="programId"
                    class="columns-1 lg:columns-2 gap-4">
                    <template #item="{ element: program }">
                        <div class="mb-4 break-inside-avoid">
                            <Card class="relative p-4 flex items-center bg-gray-100 shadow-none border-none">
                                <!-- 1) Drag badge in top-right -->
                                <div class="absolute top-2 right-2 flex items-center space-x-1 bg-green-800 text-white text-[10px] font-semibold px-2 py-1 rounded cursor-move"
                                    title="Drag to reorder">
                                    <Icon name="material-symbols:drag-indicator" size="12" />
                                    <span>Drag</span>
                                </div>

                                <!-- Program image -->
                                <div class="relative mr-4 rounded-full p-1 border-4"
                                    :style="{ borderColor: program.programColor || 'transparent' }">
                                    <img class="w-16 h-16 rounded-full object-cover"
                                        :src="program.programPhotoUrl || '/_nuxt/assets/img/blank_dp.png'"
                                        alt="Program" />
                                </div>

                                <!-- Info -->
                                <div class="flex-1">
                                    <h3 class="font-semibold">{{ program.programName }}</h3>
                                    <p class="text-xs italic text-gray-600">{{ program.programType }}</p>
                                    <!-- … -->
                                    <p class="text-sm">
                                        Total Sessions:
                                        <span class="font-bold">{{ getProgramCount(program.programId) }}</span>
                                    </p>
                                    <p class="text-sm">
                                        Total Hours:
                                        <span class="font-bold">{{ getProgramHours(program.programId) }}</span>
                                    </p>
                                </div>

                                <!-- 2) Action icons in bottom-right -->
                                <div class="absolute bottom-2 right-2 flex space-x-2">
                                    <div
                                        class="rounded-full aspect-square p-1 bg-green-800 flex items-center justify-center">
                                        <Icon @click="editProgram(program)" class="cursor-pointer text-white" size="17"
                                            name="material-symbols:edit-note" />
                                    </div>
                                    <div
                                        class="rounded-full aspect-square p-1 bg-red-800 flex items-center justify-center">
                                        <Icon @click="deleteProgram(program.programId)"
                                            class="cursor-pointer text-white" size="17"
                                            name="material-symbols:delete" />
                                    </div>
                                </div>
                            </Card>
                        </div>
                    </template>
                </draggable>
            </div>

        </main>
        <Footer />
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