<script setup>
definePageMeta({
    layout: 'staff',
});
import { ref, onMounted, computed, reactive } from 'vue'
import { bjjRanks, bjjRanksKids, judo, bwl, standard } from '~/assets/data/rankExamples'
import { useDropzone } from "vue3-dropzone";
import { fetchInstructors } from '@/utils/getInstructorsByUser';
import dayjs from 'dayjs'
import draggable from 'vuedraggable'
import VueDraggableNext from 'vuedraggable';
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { createProgramByStaff } from '@/utils/staff/programUtils'
import { fetchInstructorsByStaff } from '@/utils/staff/instructorUtils'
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
const instructorOpen = ref(false)
error.value = '' // Reset error message
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const addedGymSucessful = ref(false)
const selectedInstructorsForProgram = ref([]);
// Reactive properties for checkboxes
const totalAttendedSessionsChecked = ref(false);
const sessionsInRankChecked = ref(false);
const daysInRankChecked = ref(false);
const totalAttendedDaysChecked = ref(false);

// This should be your list of instructors, already populated elsewhere
const selectedInstructors = ref([]);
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
const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}
//loading gyms info
const loadGym = async () => {


    //console.log("selected old",selected.value)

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
    try {
        // 2) Parallel fetches
        const [gymsRes, staffRes, instrRes] = await Promise.all([
            fetchGymsInfoByStaff(staffToken),
            getStaffProfile(staffToken, API_BASE_URL),
            fetchInstructorsByStaff(staffToken)
        ])
        //console.log('staffRes',staffRes.success)
        // 3) Check gyms fetch
        if (!gymsRes.success) {
            localStorage.removeItem('staffToken')
            alert('Session expired, please log in again.')
            return router.replace('/')
        }
        gyms.value = gymsRes.data
        selectedGym.value = gyms.value.data
       
        // 4) Check staff profile
        if (!staffRes) {
            throw new Error(staffRes.message || 'Failed to load staff profile.')
        }
        if (!staffRes.staffAccessPrograms) {
            const gymName =
                gyms.value[0]?.name ||
                'your gym'
            alert(`Sorry, you don’t have permission to access programs at ${gymName}.`)
            return router.replace('/staff/staffDashboard')
        }

        // 5) Check instructors fetch
        if (!instrRes.success) {
            throw new Error(instrRes.message || 'Failed to load instructors.')
        }
        const allInstructors = Array.isArray(instrRes.data.instructors)
            ? instrRes.data.instructors
            : []

        // 6) Filter by selected gym
        selectedInstructors.value = allInstructors.filter(
            instr => instr.gymId === selectedGym.value.gymId
        )
        gymsLoaded.value = true
    } catch (err) {
        console.error('loadStaffPage error:', err)
        error.value = err.message || 'An unexpected error occurred'
        // fallback redirect
        router.replace('/staff/staffDashboard')
    }

}

const toggleDropdown = () => {
    instructorOpen.value = !instructorOpen.value;
};

watch(selectedInstructorsForProgram, (newValues) => {
    form.instructorIds = newValues
    //console.log('prog type', form.value.programType)
});
//form
const form = ref({
    programName: '',
    programColor: '',
    programType: '',
    programDescription: '',

    automaticPromotion: false,
    secondaryColorPlacement: 'none',

    instructorIds: '',

    rankDetails: '',
    gymId: null
})

const createProgram = async () => {
    error.value = '' // Reset error message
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

        const formData = new FormData()
        formData.append('programName', form.value.programName)
        formData.append('programColor', form.value.programColor)
        formData.append('programType', form.value.programType)
        formData.append('programDescription', form.value.programDescription)
        formData.append('automaticPromotion', form.value.automaticPromotion)
        formData.append('secondaryColorPlacement', form.value.secondaryColorPlacement)
        formData.append('gymId', selectedGym.value.gymId)

        formData.append('totalSessionsFlag', totalAttendedSessionsChecked.value)
        formData.append('sessionsInRankFlag', sessionsInRankChecked.value)
        formData.append('daysInRankFlag', daysInRankChecked.value)
        formData.append('totalDaysFlag', totalAttendedDaysChecked.value)
        // Append instructorIds as a JSON string if it's an array
        if (Array.isArray(form.instructorIds)) {
            formData.append('instructorIds', JSON.stringify(form.instructorIds))
            //console.log('isntructor ids in form',JSON.stringify(form.instructorIds))
        } else {
            console.log('error, instructors need to be in an array')
        }

        // Append rankDetails as a JSON string if it's an array of objects
        if (Array.isArray(rankDetails.value)) {
            formData.append('rankDetails', JSON.stringify(rankDetails.value))
        } else {
            formData.append('rankDetails', rankDetails.value)
        }

        // If there's an image file, append it
        if (state.file) {
            formData.append('profile_picture', state.file) // Ensure this matches the multer field
        }


        const { success, data, message } = await createProgramByStaff(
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
        alert('You just added a new program!')
        router.push('/staff/staffPrograms')
    } catch (err) {
        error.value = err.message
    }

}

onMounted(async () => {
    await nextTick()
    await loadGym()



})
const selectedNames = computed(() => {
    return selectedInstructorsForProgram.value.map(id => {
        const instructor = selectedInstructors.value.find(instr => instr.instructorId === id);
        return instructor ? instructor.instructorFirstName : '';
    });
});

const rankDetails = ref([
    { id: 1, name: 'Rank Example', level: 0, color: '#000000', levelColor: '#000000', secondaryColor: '#000000', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
]);

function addRankDetail() {
    //console.log('ranktdeios',rankDetails)
    const newRankId = rankDetails.value.length === 0 ? 1 : rankDetails.value.length + 1;
    rankDetails.value.push({ id: newRankId, name: `Rank ${newRankId}`, level: 0, color: 'noColor', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null });
}

function onDragEnd() {
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
    //console.log('New order:', rankDetails);
}

function updateRankName(index, newName) {
    rankDetails.value[index].name = newName;
}
function duplicateRankDetail(index) {
    const rankToDuplicate = { ...rankDetails.value[index] }; // Clone the selected rank detail
    rankDetails.value.splice(index + 1, 0, rankToDuplicate); // Insert the duplicate below the original

    // Reassign the ID based on the new order
    rankDetails.value.forEach((rank, idx) => {
        rank.id = idx + 1;
    });
}

function autoPromoHandleChange() {
    // Toggle the automaticPromotion value
    form.value.automaticPromotion = !form.value.automaticPromotion;
    //console.log('auto promo', form.value.automaticPromotion)
}

function fillWithExampleBJJ() {
    form.value.secondaryColorPlacement = 'bottom'
    rankDetails.value = bjjRanks;

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

// Function to pre-fill rankDetails with Example Set 2
function fillWithExampleBJJKids() {
    form.value.secondaryColorPlacement = 'middle'
    rankDetails.value = bjjRanksKids;

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

function fillWithExampleJudo() {
    rankDetails.value = judo;

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

function fillWithExampleBWL() {
    rankDetails.value = bwl;

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

function fillWithExampleStandard() {
    rankDetails.value = standard;

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

function fillWithExampleReset() {
    rankDetails.value = [{}
    ];

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

// Set default selection and pre-fill the rankDetails
const selectedExample = ref('Preset');

function handlePresetSelection() {
    if (selectedExample.value === 'BJJ') {
        fillWithExampleBJJ();
    } else if (selectedExample.value === 'BJJKids') {
        fillWithExampleBJJKids();
    } else if (selectedExample.value === 'Judo') {
        fillWithExampleJudo();
    } else if (selectedExample.value === 'BWL') {
        fillWithExampleBWL();
    } else if (selectedExample.value === 'Preset') {
        fillWithExampleReset();
    } else if (selectedExample.value === 'Standard') {
        fillWithExampleStandard();
    }
}
</script>
<template>

    <div v-if="gymsLoaded">
        <div class="">
            <h3 class="font-bold font-bold text-3xl ">
                Add Programs for {{ selectedGym.name }}
            </h3>
            <h5 class="text-gray-400 text-sm italic">

                Timetables can be created for these programs in the timetable tab
            </h5>
            <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
        </div>

        <form class="grid " @submit.prevent="createProgram">
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Program Information</div>
            <div class="grid md:grid-cols-12 grid-cols-6 gap-4 border p-6 rounded-md border-gray-400">
                <div class="space-y-0 cursor-pointer items-center md:row-span-3 col-span-6 md:col-span-4 ">
                    <Label for="profile_picture">Program Icon</Label>
                    <div v-bind="getRootProps()" class="justify-center flex ">
                        <input v-bind="getInputProps()" />
                        <div
  class="w-[240px] aspect-square rounded-full p-2"
  :style="{ background: form.programColor }"
>
  <div class="w-full h-full rounded-full overflow-hidden">
    <img
      id="profile_picture"
      :src="profile_picture"
      alt="Program"
      class="w-full h-full object-cover"
    />
  </div>
</div>

                    </div>
                    <p class="text-xs text-gray-400 text-center pt-4">Click to upload an icon(not required).
                        Max:10mbs & only images</p>
                </div>

                <div class="space-y-2 col-span-6 md:col-span-4">
                    <Label for="programName">Program Name</Label>
                    <Input id="programName" v-model="form.programName" placeholder="eg. Clay making, Pilates or Boxing"
                        required />
                </div>
                <div class="space-y-2 col-span-6 md:col-span-4">
                    <Label for="color">Program Color</Label>
                    <Select v-model="form.programColor">
                        <SelectTrigger class="">
                            <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent class="font-medium">
                            <SelectGroup>
                                <SelectItem value="black">
                                    <div class="items-center flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="black"
                                            name="material-symbols:dark-mode" />
                                        Midnight Black
                                    </div>

                                </SelectItem>
                                <SelectItem value="#1e40af">
                                    <div class="items-center text-blue-800 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="blue"
                                            name="material-symbols:water-drop" />
                                        Poseidon Blue
                                    </div>
                                </SelectItem>
                                <SelectItem value="#166534">
                                    <div class="items-center text-green-800 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="green"
                                            name="material-symbols:leaf-spark-sharp" />
                                        Deep Nagrand Green
                                    </div>
                                </SelectItem>
                                <SelectItem value="#eab308">
                                    <div class="items-center text-yellow-500 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="yellow"
                                            name="material-symbols:electric-bolt" />
                                        Enel Yellow
                                    </div>
                                </SelectItem>
                                <SelectItem value="#ea580c">
                                    <div class="items-center text-orange-600 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="orange"
                                            name="solar:sledgehammer-bold" />
                                        Sulfuras Orange
                                    </div>
                                </SelectItem>
                                <SelectItem value="#854d0e">
                                    <div class="items-center text-yellow-800 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="brown"
                                            name="material-symbols:nordic-walking-rounded" />
                                        Earthbender Brown
                                    </div>
                                </SelectItem>
                                <SelectItem value="#dc2626">
                                    <div class="items-center text-red-600 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="red"
                                            name="solar:fire-bold" />
                                        Ase Red
                                    </div>
                                </SelectItem>
                                <SelectItem value="#7e22ce">
                                    <div class="items-center text-purple-700 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="purple"
                                            name="streamline:octopus-solid" />
                                        Kraken Purple
                                    </div>
                                </SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                    <p class="text-gray-400 italic text-xs">This color will appear in timetable and other places</p>
                </div>
                <div class="space-y-2 col-span-6 md:col-span-4">
                    <Label for="programType">Program Type</Label>
                    <Select v-model="form.programType" class="font-bold">
                        <SelectTrigger class="">
                            <SelectValue placeholder="Select Program Type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                <SelectItem value="Martial Arts Studios" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="material-symbols:sports-martial-arts" />
                                    Martial Arts Studios
                                </SelectItem>
                                <SelectItem value="Fitness and Wellness Centers" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="material-symbols:fitness-center" />
                                    Fitness and Wellness Centers
                                </SelectItem>
                                <SelectItem value="Creative Studios" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="material-symbols:wall-art" />
                                    Creative Studios
                                </SelectItem>
                                <SelectItem value="Wellness and Healing Spaces" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="solar:health-bold" />
                                    Wellness and Healing Spaces
                                </SelectItem>
                                <SelectItem value="Outdoor and Adventure Centers" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="material-symbols:camping" />
                                    Outdoor and Adventure Centers
                                </SelectItem>
                                <SelectItem value="Dance and Movement Studios" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="mdi:human-female-dance" />
                                    Dance and Movement Studios
                                </SelectItem>
                                <SelectItem value="Mind-Body Connection Studios" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="material-symbols:menstrual-health-rounded" />
                                    Mind-Body Connection Studios
                                </SelectItem>
                                <SelectItem value="Sports Clubs" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="material-symbols:sports-and-outdoors" />
                                    Sports Clubs
                                </SelectItem>
                                <SelectItem value="Music and Performance Spaces" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20"
                                        name="material-symbols:music-cast" />
                                    Music and Performance Spaces
                                </SelectItem>
                                <SelectItem value="Other" class="font-bold">
                                    <Icon class="cursor-pointer align-bottom text-black-600" size="20" name="mdi:dog" />
                                    Other
                                </SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div>

                <!-- Instructors -->

                <div class="space-y-2 col-span-6 md:col-span-4">
                    <Label for="">Instructors</Label> <br>
                    <div class="relative inline-block w-full h-[18px]">
                        <button @click="toggleDropdown" type="button"
                            class="text-sm w-full bg-white p-2 h-[36px] border rounded text-left">
                            {{ selectedNames.length > 0 ? selectedNames.join(', ') : 'Select Instructors' }}
                            <Icon class="float-right" size="15" name="carbon:chevron-sort" />
                        </button>
                        <div v-if="instructorOpen"
                            class="absolute bg-white border rounded shadow mt-1 z-10 w-full dropdown-menu">
                            <div v-for="instructor in selectedInstructors" :key="instructor.instructorId"
                                class="flex items-center p-2">
                                <label class="flex items-center w-full cursor-pointer">
                                    <input type="checkbox" :value="instructor.instructorId"
                                        v-model="selectedInstructorsForProgram" class="mr-2" />
                                    <span>{{ instructor.instructorFirstName }} {{ instructor.instructorLastName
                                    }}</span>
                                </label>
                            </div>
                        </div>
                    </div>
                    <p class="text-gray-400 italic text-xs mt-2">The selected instructors are allocated to these
                        programs</p>
                </div>
                <div class="space-y-2 row-span-2 col-span-8 order-1">
                    <Label for="post">Program Description</Label>
                    <Textarea v-model="form.programDescription" class="resize-y h-[64px]"
                        placeholder="Brief description of this program eg. Yoga helps with body flexibility" />
                </div>
            </div>
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Promotion Information
            </div>
            <div class="grid md:grid-cols-8 grid-cols-1 gap-4  ">
                <div class="col-span-8 grid lg:grid-cols-4 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">
                    <div class="space-y-2 lg:col-span-1 col-span-1 align-bottom">
                        <div class="border rounded-md p-2 flex">
                            <Label for="autoPromotion" class="text-sm ">
                                Automatic Promotion
                            </Label>
                            <Switch class="ml-auto" id="autoPromotion" :checked="form.automaticPromotion"
                                @update:checked="autoPromoHandleChange()" />
                        </div>
                        <p class="text-gray-400 italic text-xs">If enabled, the system will automatically promote
                            students, otherwise a notice will appear when the rank is satisfied</p>
                    </div>
                    <div class="space-y-2 col-span-1">
                        <Label for="">Promotion Requirements</Label><br>
                        <input type="checkbox" id="totalSessions" v-model="totalAttendedSessionsChecked" />
                        <label for="totalSessions" class="text-sm">
                            Total Attended Sessions
                        </label><br>

                        <input type="checkbox" id="totalHours" v-model="sessionsInRankChecked" />
                        <label for="totalHours" class="text-sm">
                            Sessions Attended Since Last Rank
                        </label>
                    </div>
                    <div class="space-y-2 col-span-1 lg:pt-7">
                        <input type="checkbox" id="daysInRank" v-model="daysInRankChecked" />
                        <label for="daysInRank" class="text-sm">
                            Total Days at Latest Rank
                        </label><br>

                        <input type="checkbox" id="totalDays" v-model="totalAttendedDaysChecked" />
                        <label for="totalDays" class="text-sm">
                            Total Attended Days
                        </label>
                    </div>

                    <div class="space-y-2 col-span-1">
                        <Label for="">Promotion Options</Label><br>
                        <label for="secondaryColorPlacement" class="text-sm  ">
                            Secondary Color on Rank
                        </label><br>
                        <Select v-model="form.secondaryColorPlacement">
                            <SelectTrigger class="">
                                <SelectValue placeholder="Select placement" />
                            </SelectTrigger>
                            <SelectContent class="font-medium">
                                <SelectGroup>
                                    <SelectItem value="none">
                                        <div class="items-center  flex ">
                                            None
                                        </div>
                                    </SelectItem>

                                    <SelectItem value="bottom">
                                        <div class="items-center  flex ">
                                            Bottom
                                        </div>
                                    </SelectItem>
                                    <SelectItem value="middle">
                                        <div class="items-center  flex ">
                                            Middle
                                        </div>
                                    </SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                        <p class="text-gray-400 italic text-xs">This will appear on the colored level band</p>
                    </div>

                </div>

                <div class="col-span-8 grid xl:grid-cols-4 grid-cols-1 gap-0 border p-6 rounded-md border-gray-400">

                    <div class="space-y-0  col-span-4 font-bold flex mb-2 grid sm:grid-cols-2 grid-cols-1">
                        Ranking Details
                        <!-- Add Rank Button -->
                        <div class="col-span-1 flex">
                            <Button @click="addRankDetail" type="button"
                                class="w-1/2 ml-auto bg-green-700 text-white hover:bg-green-900 sm:w-[100px]">
                                + Add Rank
                            </Button>



                            <select id="presetSelection" v-model="selectedExample" @change="handlePresetSelection"
                                class="border w-1/2  rounded-md h-[36px] bg-black text-white ml-2 sm:w-[140px] font-medium text-sm  px-4">
                                <option value="Preset">Preset</option>
                                <option value="BJJ">BJJ (Belt Ranks)</option>
                                <option value="BJJKids">BJJ Kids (Belt Ranks)</option>
                                <option value="Judo">Judo (Belt Ranks)</option>
                                <option value="BWL">BWL</option>
                                <option value="Standard">Standard</option>
                            </select>

                        </div>

                    </div>
                    <div
                        class="col-span-4  text-sm flex lg:grid-cols-12 grid-cols-1 text-gray-500 hidden lg:grid text-xs p-2">
                        <!-- Input field to edit the rank title -->

                        <div class=" px-2 py-1 rounded  col-span-2">
                            Rank Name
                        </div>
                        <!-- Remove button for each rank -->
                        <div class=" px-2 py-1 rounded  col-span-2">
                            Main Color
                        </div>
                        <div class=" px-2 py-1 rounded  col-span-1">
                            Stripe/Lvl
                        </div>
                        <div class=" px-2 py-1 rounded  col-span-1">
                            Color
                        </div>
                        <div class=" px-2 py-1 rounded  col-span-1">
                            Secondary
                        </div>
                        <div class=" px-2 py-1 rounded  col-span-3">
                            Promotion Requirement
                        </div>
                        <div class=" px-2 py-1 rounded col-span-1">
                            Display
                        </div>
                        <div class=" px-2 py-1 rounded col-span-1">
                            Duplicate/Del
                        </div>
                    </div>

                    <VueDraggableNext v-model="rankDetails" @end="onDragEnd" item-key="id"
                        class="col-span-4 space-y-2 text-sm">
                        <template #item="{ element, index }">
                            <div
                                class="p-2 bg-gray-100 border rounded-md flex items-center space-x-2 space-y-2 md:space-y-2 grid lg:grid-cols-12 sm:grid-cols-6 grid-cols-3">
                                <!-- Input field to edit the rank title -->
                                <div class="sm:col-span-2 md:col-span-2 col-span-2 flex items-center md:mt-2 mt-2">
                                    <Icon @click="rankDetails.splice(index, 1)"
                                        class="z-50 cursor-move text-bottom text-black mr-1" size="20"
                                        name="material-symbols:drag-pan" />
                                    <Input type="text" v-model="rankDetails[index].name"
                                        @input="updateRankName(index, $event.target.value)"
                                        class=" px-2 py-1 border  " />

                                </div>
                                <div
                                    class="sm:col-span-1 md:col-span-1 lg:col-span-2 flex items-center border rounded-md border-grey-900">
                                    <div class="w-full">
                                        <select v-model="rankDetails[index].color" id="color"
                                            class="font-large text-md w-full  p-1.5"
                                            :style="{ color: rankDetails[index].color }">
                                            <option value="#000000">
                                                &#11044; Selected
                                            </option>
                                            <option value="#000000" class="text-black">
                                                &#11044; Black
                                            </option>
                                            <option value="#1e40af" class="text-blue-800">
                                                &#11044; Blue
                                            </option>
                                            <option value="#166534" class="text-green-800">
                                                &#11044; Green
                                            </option>
                                            <option value="#eab308" class="text-yellow-500">
                                                &#11044; Yellow
                                            </option>
                                            <option value="#ea580c" class="text-orange-600">
                                                &#11044; Orange
                                            </option>
                                            <option value="#854d0e" class="text-yellow-800">
                                                &#11044; Brown
                                            </option>
                                            <option value="#dc2626" class="text-red-600">
                                                &#11044; Red
                                            </option>
                                            <option value="#7e22ce" class="text-purple-700">
                                                &#11044; Purple
                                            </option>
                                            <option value="#6b7280" class="text-gray-500">
                                                &#11044; Gray
                                            </option>
                                            <option value="#d1d5db" class="text-gray-300">
                                                &#11044; Light Gray
                                            </option>
                                            <option value="#0d9488" class="text-teal-600">
                                                &#11044; Teal
                                            </option>
                                            <option value="#db2777" class="text-pink-600">
                                                &#11044; Pink
                                            </option>
                                            <option value="#fbbf24" class="text-amber-400">
                                                &#11044; Amber
                                            </option>
                                            <option value="noColor" class="text-black">
                                                &#8856; None
                                            </option>
                                        </select>
                                    </div>
                                </div>
                                <!-- Dropdown for selecting a number from 0-8 -->
                                <div class="sm:col-span-1 md:col-span-1 flex items-center ">
                                    <select v-model="rankDetails[index].level" class="border rounded px-2 py-1 w-full">
                                        <option v-for="n in 9" :key="n" :value="n - 1">{{ n - 1 }}</option>
                                    </select>
                                </div>
                                <div
                                    class="sm:col-span-1 md:col-span-1 flex items-center border rounded-md border-grey-900">
                                    <div class="w-full">
                                        <select v-model="rankDetails[index].levelColor" id="levelColor"
                                            class="font-large  w-full text-lg p-1"
                                            :style="{ color: rankDetails[index].levelColor === 'noColor' ? '#000000' : rankDetails[index].levelColor }">

                                            <option value="#000000">
                                                &#11044;
                                            </option>
                                            <option value="#ffffff" class="text-black">
                                                &#11096;White
                                            </option>
                                            <option value="#000000" class="text-black">
                                                &#11044;
                                            </option>

                                            <option value="#1e40af" class="text-blue-800">
                                                &#11044;
                                            </option>
                                            <option value="#166534" class="text-green-800">
                                                &#11044;
                                            </option>
                                            <option value="#eab308" class="text-yellow-500">
                                                &#11044;
                                            </option>
                                            <option value="#ea580c" class="text-orange-600">
                                                &#11044;
                                            </option>
                                            <option value="#854d0e" class="text-yellow-800">
                                                &#11044;
                                            </option>
                                            <option value="#dc2626" class="text-red-600">
                                                &#11044;
                                            </option>
                                            <option value="#7e22ce" class="text-purple-700">
                                                &#11044;
                                            </option>
                                            <option value="#6b7280" class="text-gray-500">
                                                &#11044;
                                            </option>
                                            <option value="#d1d5db" class="text-gray-300">
                                                &#11044;
                                            </option>
                                            <option value="#0d9488" class="text-teal-600">
                                                &#11044;
                                            </option>
                                            <option value="#db2777" class="text-pink-600">
                                                &#11044;
                                            </option>
                                            <option value="#fbbf24" class="text-amber-400">
                                                &#11044;
                                            </option>
                                            <option value="noColor" class="text-black">
                                                &#8856;
                                            </option>
                                        </select>
                                    </div>
                                </div>
                                <div
                                    class="sm:col-span-1 md:col-span-1 flex items-center border rounded-md border-grey-900">
                                    <div class="w-full">
                                        <select v-model="rankDetails[index].secondaryColor" id="secondaryColor"
                                            class="font-large w-full text-lg p-1"
                                            :style="{ color: rankDetails[index].secondaryColor === 'noColor' ? '#000000' : rankDetails[index].secondaryColor }">

                                            <option value="#000000">
                                                &#11044;
                                            </option>
                                            <option value="#000000" class="text-black">
                                                &#11044;
                                            </option>
                                            <option value="#1e40af" class="text-blue-800">
                                                &#11044;
                                            </option>
                                            <option value="#166534" class="text-green-800">
                                                &#11044;
                                            </option>
                                            <option value="#eab308" class="text-yellow-500">
                                                &#11044;
                                            </option>
                                            <option value="#ea580c" class="text-orange-600">
                                                &#11044;
                                            </option>
                                            <option value="#854d0e" class="text-yellow-800">
                                                &#11044;
                                            </option>
                                            <option value="#dc2626" class="text-red-600">
                                                &#11044;
                                            </option>
                                            <option value="#7e22ce" class="text-purple-700">
                                                &#11044;
                                            </option>
                                            <option value="#6b7280" class="text-gray-500">
                                                &#11044;
                                            </option>
                                            <option value="#d1d5db" class="text-gray-300">
                                                &#11044;
                                            </option>
                                            <option value="#0d9488" class="text-teal-600">
                                                &#11044;
                                            </option>
                                            <option value="#db2777" class="text-pink-600">
                                                &#11044;
                                            </option>
                                            <option value="#fbbf24" class="text-amber-400">
                                                &#11044;
                                            </option>
                                            <option value="noColor" class="text-black">
                                                &#8856;
                                            </option>
                                        </select>
                                    </div>
                                </div>

                                <div class="sm:col-span-2 lg:col-span-3 md:col-span-2 col-span-2 items-center text-xs">
                                    <div v-if="totalAttendedSessionsChecked" class="flex items-center">
                                        <input id="" type="number" v-model="rankDetails[index].totalSessions"
                                            max="99999"
                                            class="w-[60px] mr-1 p-1 border-b border-b-solid border-b-2" />Total
                                        Sessions
                                    </div>
                                    <div v-if="totalAttendedDaysChecked"> <input id="" type="number"
                                            v-model="rankDetails[index].totalDays" max="99999"
                                            class="w-[60px] mr-1 p-1 border-b border-b-solid border-b-2" />Total Days
                                    </div>
                                    <div v-if="daysInRankChecked"> <input id="" type="number"
                                            v-model="rankDetails[index].daysInRank" max="99999"
                                            class="w-[60px] mr-1 p-1 border-b border-b-solid border-b-2" />Days in Rank
                                    </div>
                                    <div v-if="sessionsInRankChecked"> <input id="" type="number"
                                            v-model="rankDetails[index].sessionsInRank" max="99999"
                                            class="w-[60px] mr-1 p-1 border-b border-b-solid border-b-2" />Sessions in
                                        Rank</div>
                                </div>
                                <div class="col-span-1 lg:col-span-1 sm:col-span-3  border-black">
                                    <div v-if="form.secondaryColorPlacement == 'none'"
                                        class=" flex items-center w-full min-h-[20px] "
                                        :style="{ backgroundColor: rankDetails[index].color === 'noColor' ? 'transparent' : rankDetails[index].color }">
                                        <div v-for="n in rankDetails[index].level" :key="n"
                                            v-if="rankDetails[index].levelColor != 'noColor'"
                                            class="w-1/12 max-w-[7px] min-h-[20px] ml-1"
                                            :style="{ backgroundColor: rankDetails[index].levelColor }"></div>

                                    </div>
                                    <div class=" w-full " v-if="form.secondaryColorPlacement == 'bottom'">
                                        <div class="  w-full h-[10px] flex"
                                            :style="{ backgroundColor: rankDetails[index].color === 'noColor' ? 'transparent' : rankDetails[index].color }">
                                            <div v-for="n in rankDetails[index].level" :key="n"
                                                v-if="rankDetails[index].levelColor != 'noColor'"
                                                class="w-1/12 max-w-[7px] h-[10px] ml-1"
                                                :style="{ backgroundColor: rankDetails[index].levelColor }"></div>

                                        </div>
                                        <div class="  w-full h-[10px] flex"
                                            :style="{ backgroundColor: rankDetails[index].secondaryColor === 'noColor' ? rankDetails[index].color : rankDetails[index].secondaryColor }">
                                            <div v-for="n in rankDetails[index].level" :key="n"
                                                v-if="rankDetails[index].levelColor != 'noColor'"
                                                class="w-1/12 max-w-[7px] h-[10px] ml-1"
                                                :style="{ backgroundColor: rankDetails[index].levelColor }"></div>

                                        </div>
                                    </div>
                                    <div class=" w-full" v-if="form.secondaryColorPlacement == 'middle'">
                                        <div class="  w-full h-[7px] flex"
                                            :style="{ backgroundColor: rankDetails[index].color === 'noColor' ? 'transparent' : rankDetails[index].color }">
                                            <div v-for="n in rankDetails[index].level" :key="n"
                                                v-if="rankDetails[index].levelColor != 'noColor'"
                                                class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                                :style="{ backgroundColor: rankDetails[index].levelColor }"></div>

                                        </div>
                                        <div class="  w-full h-[7px] flex"
                                            :style="{ backgroundColor: rankDetails[index].secondaryColor === 'noColor' ? rankDetails[index].color : rankDetails[index].secondaryColor }">
                                            <div v-for="n in rankDetails[index].level" :key="n"
                                                v-if="rankDetails[index].levelColor != 'noColor'"
                                                class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                                :style="{ backgroundColor: rankDetails[index].levelColor }"></div>

                                        </div>
                                        <div class="  w-full h-[7px] flex"
                                            :style="{ backgroundColor: rankDetails[index].color === 'noColor' ? 'transparent' : rankDetails[index].color }">
                                            <div v-for="n in rankDetails[index].level" :key="n"
                                                v-if="rankDetails[index].levelColor != 'noColor'"
                                                class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                                :style="{ backgroundColor: rankDetails[index].levelColor }"></div>

                                        </div>
                                    </div>
                                </div>
                                <div class="col-span-3 sm:col-span-1 flex items-center">
                                    <Icon @click="duplicateRankDetail(index)"
                                        class="z-50 cursor-pointer text-bottom text-black hover:text-grey-700 ml-1"
                                        size="20" name="material-symbols:control-point-duplicate" />
                                    <Icon @click="rankDetails.splice(index, 1)"
                                        class="z-50 ml-auto  cursor-pointer text-bottom text-red-700 hover:text-red-900 "
                                        size="20" name="material-symbols:delete-forever" />


                                </div>
                            </div>
                        </template>
                    </VueDraggableNext>

                </div>

            </div>


            <div class="flex justify-end mt-6 space-x-5">
                <Button class="sm:w-[100px] w-1/2" asChild>
                    <NuxtLink href="/programs">Cancel</NuxtLink>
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
                <AlertDialogCancel @click="closeDialog">{{ alertButton }}</AlertDialogCancel>

            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>