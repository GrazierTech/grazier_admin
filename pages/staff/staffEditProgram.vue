<script setup>
definePageMeta({
    layout: 'staff',
});
import { ref, onMounted, computed, reactive } from 'vue'
import { topCountries, allCountries } from '~/assets/data/countries'
import { useDropzone } from "vue3-dropzone";
import { useRoute } from 'vue-router';
import { fetchInstructors } from '@/utils/getInstructorsByUser';
import dayjs from 'dayjs'
import draggable from 'vuedraggable'
import VueDraggableNext from 'vuedraggable';
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchInstructorsByStaff } from '@/utils/staff/instructorUtils'
import { updateProgramByStaff, saveProgramOrderByStaff, deleteProgramByStaff } from '@/utils/staff/programUtils'
const router = useRouter();
const loading = ref(true)
const error = ref('')
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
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
const selectedProgram = useState('selectedProgram');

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
        //console.log("gymsLoaded",gymsLoaded.value)
        if (!receivedStaff.staffAccessPrograms) {

            // pick the first gym's name (adjust if you show a list)
            const gymName =
                receivedGyms.success && receivedGyms.data.length > 0
                    ? receivedGyms.data.name
                    : 'your gym'
            alert(`Sorry, you don’t have permission to access programs at ${gymName}.`)
            return router.replace('/staff/staffDashboard')
        }
        //console.log("received",received)
        form.value = {
            ...form.value,
            ...selectedProgram.value
        }

        if (!received.success) {
            localStorage.removeItem('staffToken') // Clear the token from localStorage
            router.push('/login')
        } else {
            gyms.value = received.data
            //console.log('proggas',selectedProgram.value)
            selectedGym.value = gyms.value.data
            totalAttendedSessionsChecked.value = selectedProgram.value.totalSessionsFlag;
            sessionsInRankChecked.value = selectedProgram.value.sessionsInRankFlag;
            daysInRankChecked.value = selectedProgram.value.daysInRankFlag;
            totalAttendedDaysChecked.value = selectedProgram.value.totalDaysFlag;
            selectedInstructorsForProgram.value = selectedProgram.value.instructors.map(instructor => instructor.instructorId);
            rankDetails.value = selectedProgram.value.ranks;
            //console.log('seckond',selectedProgram.value.secondaryColorPlacement)
            rankDetails.value = selectedProgram.value.ranks.sort((a, b) => a.rankId - b.rankId);
            if (selectedProgram.value.secondaryColorPlacement == null) {
                form.value.secondaryColorPlacement = 'none'
                //console.log('seckond', form.secondaryColorPlacement)
            }
            if (selectedProgram.value.programPhotoUrl != null) {
                //console.log('there is a picture', selectedGym.value.profilePictureUrl)
                profile_picture.value = selectedProgram.value.programPhotoUrl
            } else {
                profile_picture.value = '../_nuxt/assets/img/blank_dp.png'
            }
            //console.log('selectedInstructorsForProgram', selectedInstructorsForProgram.value);
        }
        gymsLoaded.value = true
    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}

const toggleDropdown = () => {
    instructorOpen.value = !instructorOpen.value;
};

watch(selectedInstructorsForProgram, (newValues) => {
    form.instructorIds = newValues
    //console.log('Selected instructor IDs:', form.instructorIds);
    //console.log('Selected instructor names:', selectedNames.value);
    // if (Array.isArray(rankDetails.value)) {
    //            console.log('its an array',rankDetails.value)
    //         } else {
    //             console.log('its not an array')
    //         }
    //console.log('rankDetts',rankDetails)
    // Handle selected instructor names here
    //console.log('img',state.file)
    // console.log('totalSessionsFlag', totalAttendedSessionsChecked.value)
    // console.log('sessionsInRankFlag', sessionsInRankChecked.value)
    // console.log('daysInRankFlag', daysInRankChecked.value)
    // console.log('totalDaysFlag', totalAttendedDaysChecked.value)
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

const editProgram = async () => {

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


        // 3️⃣ Call the util
        const { success, data, message } = await updateProgramByStaff(
            staffToken,
            API_BASE_URL, // or however you supply baseUrl
            selectedProgram.value.programId,
            formData
        )

        if (!success) {
            error.value = message
            alert(`Error updating program: ${message}`)
            return
        }

        // 4️⃣ On success, redirect or reload
        alert('Program updated successfully!')
        router.push('/staff/staffPrograms')
    } catch (err) {
        error.value = err.message

    }
}

onMounted(async () => {
    if (!selectedProgram.value) {
        navigateTo('/staff/staffPrograms'); // Redirect back to programs if no program is selected
    } else {
        await nextTick()
        await loadGym()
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
        const { success, data } = await fetchInstructorsByStaff(staffToken)
        if (success) {
            selectedInstructors.value = data.instructors; // Assuming the API returns the instructors list in 'instructors' key
        } else {
            console.error('Failed to load instructors');
        }


    }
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
    rankDetails.value.push({ rankId: newRankId, name: `Rank ${newRankId}`, level: 0, color: 'noColor', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null });
}

function onDragEnd() {
    rankDetails.value.forEach((rank, index) => {
        rank.rankId = index + 1;
    });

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


// Reactive properties for checkboxes
const totalAttendedSessionsChecked = ref(false);
const sessionsInRankChecked = ref(false);
const daysInRankChecked = ref(false);
const totalAttendedDaysChecked = ref(false);

function autoPromoHandleChange() {
    // Toggle the automaticPromotion value
    form.value.automaticPromotion = !form.value.automaticPromotion;
    //console.log('auto promo', form.value.automaticPromotion)
}


function fillWithExampleBJJ() {
    form.value.secondaryColorPlacement = 'bottom'
    rankDetails.value = [
        // White Belt with 0-4 Stripes
        { rankId: 1, name: 'White Belt 0 Stripes', level: 0, color: '#ffffff', levelColor: '#000000', secondaryColor: 'noColor', totalSessions: 78, totalDays: 178, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 2, name: 'White Belt 1 Stripe', level: 1, color: '#ffffff', levelColor: '#000000', secondaryColor: 'noColor', totalSessions: 156, totalDays: 356, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 3, name: 'White Belt 2 Stripes', level: 2, color: '#ffffff', levelColor: '#000000', secondaryColor: 'noColor', totalSessions: 234, totalDays: 534, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 4, name: 'White Belt 3 Stripes', level: 3, color: '#ffffff', levelColor: '#000000', secondaryColor: 'noColor', totalSessions: 312, totalDays: 712, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 5, name: 'White Belt 4 Stripes', level: 4, color: '#ffffff', levelColor: '#000000', secondaryColor: 'noColor', totalSessions: 390, totalDays: 890, daysInRank: 178, sessionsInRank: 78 },

        // Blue Belt with 0-4 Stripes
        { rankId: 6, name: 'Blue Belt 0 Stripes', level: 0, color: '#1e40af', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 468, totalDays: 1068, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 7, name: 'Blue Belt 1 Stripe', level: 1, color: '#1e40af', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 546, totalDays: 1246, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 8, name: 'Blue Belt 2 Stripes', level: 2, color: '#1e40af', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 624, totalDays: 1424, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 9, name: 'Blue Belt 3 Stripes', level: 3, color: '#1e40af', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 702, totalDays: 1602, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 10, name: 'Blue Belt 4 Stripes', level: 4, color: '#1e40af', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 780, totalDays: 1780, daysInRank: 178, sessionsInRank: 78 },

        // Purple Belt with 0-4 Stripes
        { rankId: 11, name: 'Purple Belt 0 Stripes', level: 0, color: '#7e22ce', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 858, totalDays: 1958, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 12, name: 'Purple Belt 1 Stripe', level: 1, color: '#7e22ce', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 936, totalDays: 2136, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 13, name: 'Purple Belt 2 Stripes', level: 2, color: '#7e22ce', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1014, totalDays: 2314, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 14, name: 'Purple Belt 3 Stripes', level: 3, color: '#7e22ce', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1092, totalDays: 2492, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 15, name: 'Purple Belt 4 Stripes', level: 4, color: '#7e22ce', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1170, totalDays: 2670, daysInRank: 178, sessionsInRank: 78 },

        // Brown Belt with 0-4 Stripes
        { rankId: 16, name: 'Brown Belt 0 Stripes', level: 0, color: '#854d0e', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1248, totalDays: 2848, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 17, name: 'Brown Belt 1 Stripe', level: 1, color: '#854d0e', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1326, totalDays: 3026, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 18, name: 'Brown Belt 2 Stripes', level: 2, color: '#854d0e', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1404, totalDays: 3204, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 19, name: 'Brown Belt 3 Stripes', level: 3, color: '#854d0e', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1482, totalDays: 3382, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 20, name: 'Brown Belt 4 Stripes', level: 4, color: '#854d0e', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1560, totalDays: 3560, daysInRank: 178, sessionsInRank: 78 },

        // Black Belt (no stripes)
        { rankId: 21, name: 'Black Belt', level: 0, color: '#000000', levelColor: '#ffffff', secondaryColor: 'noColor', totalSessions: 1638, totalDays: 3738, daysInRank: 178, sessionsInRank: 78 },
        { rankId: 22, name: 'Black Belt 1st Dan', level: 1, color: '#000000', levelColor: '#dc2626', secondaryColor: 'noColor', totalSessions: 2106, totalDays: 4806, daysInRank: 1095, sessionsInRank: 468 },
        { rankId: 23, name: 'Black Belt 2nd Dan', level: 2, color: '#000000', levelColor: '#dc2626', secondaryColor: 'noColor', totalSessions: 2574, totalDays: 5874, daysInRank: 1095, sessionsInRank: 468 },
        { rankId: 24, name: 'Black Belt 3rd Dan', level: 3, color: '#000000', levelColor: '#dc2626', secondaryColor: 'noColor', totalSessions: 3354, totalDays: 7654, daysInRank: 1825, sessionsInRank: 780 },
        { rankId: 25, name: 'Black Belt 4th Dan', level: 4, color: '#000000', levelColor: '#dc2626', secondaryColor: 'noColor', totalSessions: 4134, totalDays: 9434, daysInRank: 1825, sessionsInRank: 780 },
        { rankId: 26, name: 'Black Belt 5th Dan', level: 5, color: '#000000', levelColor: '#dc2626', secondaryColor: 'noColor', totalSessions: 4914, totalDays: 11214, daysInRank: 1825, sessionsInRank: 780 },
        { rankId: 27, name: 'Black Belt 6th Dan', level: 5, color: '#dc2626', levelColor: '#ffffff', secondaryColor: '#000000', totalSessions: 6006, totalDays: 13706, daysInRank: 2555, sessionsInRank: 1092 },

    ];

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

// Function to pre-fill rankDetails with Example Set 2
function fillWithExampleBJJKids() {
    form.value.secondaryColorPlacement = 'middle'
    rankDetails.value = [
        { rankId: 1, name: 'White Belt', color: '#ffffff', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 12, totalDays: 30 },
        { rankId: 2, name: 'White Belt 1 Stripe', color: '#ffffff', level: 1, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 24, totalDays: 60 },
        { rankId: 3, name: 'White Belt 2 Stripes', color: '#ffffff', level: 2, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 36, totalDays: 90 },
        { rankId: 4, name: 'White Belt 3 Stripes', color: '#ffffff', level: 3, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 48, totalDays: 120 },
        { rankId: 5, name: 'White Belt 4 Stripes', color: '#ffffff', level: 4, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 60, totalDays: 150 },
        { rankId: 6, name: 'White Belt 1 Red Stripe', color: '#ffffff', level: 1, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 72, totalDays: 180 },

        // Dark Grey Belt with White Secondary Color
        { rankId: 7, name: 'Grey White Belt', color: '#6b7280', level: 0, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 84, totalDays: 210 },
        { rankId: 8, name: 'Grey White Belt 1 Stripe', color: '#6b7280', level: 1, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 96, totalDays: 240 },
        { rankId: 9, name: 'Grey White Belt 2 Stripe', color: '#6b7280', level: 2, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 108, totalDays: 270 },
        { rankId: 10, name: 'Grey White Belt 3 Stripe', color: '#6b7280', level: 3, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 120, totalDays: 300 },
        { rankId: 11, name: 'Grey White Belt 4 Stripe', color: '#6b7280', level: 4, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 132, totalDays: 330 },
        { rankId: 12, name: 'Grey White Belt 1 Red Stripe', color: '#6b7280', level: 1, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 144, totalDays: 360 },

        { rankId: 13, name: 'Grey Belt', color: '#6b7280', level: 0, levelColor: '#noColor', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 156, totalDays: 390 },
        { rankId: 14, name: 'Grey Belt 1 Stripe', color: '#6b7280', level: 1, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 168, totalDays: 420 },
        { rankId: 15, name: 'Grey Belt 2 Stripe', color: '#6b7280', level: 2, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 180, totalDays: 450 },
        { rankId: 16, name: 'Grey Belt 3 Stripe', color: '#6b7280', level: 3, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 192, totalDays: 480 },
        { rankId: 17, name: 'Grey Belt 4 Stripe', color: '#6b7280', level: 4, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 204, totalDays: 510 },
        { rankId: 18, name: 'Grey Belt 1 Red Stripe', color: '#6b7280', level: 1, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 216, totalDays: 540 },
        { rankId: 19, name: 'Grey Belt 2 Red Stripe', color: '#6b7280', level: 2, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 228, totalDays: 570 },
        { rankId: 20, name: 'Grey Belt 3 Red Stripe', color: '#6b7280', level: 3, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 240, totalDays: 600 },
        { rankId: 21, name: 'Grey Belt 4 Red Stripe', color: '#6b7280', level: 4, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 252, totalDays: 630 },
        { rankId: 22, name: 'Grey Belt 1 Black Stripe', color: '#6b7280', level: 1, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 264, totalDays: 660 },
        { rankId: 23, name: 'Grey Belt 2 Black Stripe', color: '#6b7280', level: 2, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 276, totalDays: 690 },
        { rankId: 24, name: 'Grey Belt 3 Black Stripe', color: '#6b7280', level: 3, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 288, totalDays: 720 },
        // Dark Grey Belt with Black Secondary Color
        { rankId: 25, name: 'Grey Black Belt', color: '#6b7280', level: 0, levelColor: 'noColor', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 300, totalDays: 750 },
        { rankId: 26, name: 'Grey Black Belt 1 Stripe', color: '#6b7280', level: 1, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 312, totalDays: 780 },
        { rankId: 27, name: 'Grey Black Belt 2 Stripes', color: '#6b7280', level: 2, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 324, totalDays: 810 },
        { rankId: 28, name: 'Grey Black Belt 3 Stripes', color: '#6b7280', level: 3, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 336, totalDays: 840 },
        { rankId: 29, name: 'Grey Black Belt 4 Stripes', color: '#6b7280', level: 4, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 348, totalDays: 870 },
        { rankId: 30, name: 'Grey Black Belt 1 Red Stripe', color: '#6b7280', level: 1, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 360, totalDays: 900 },
        { rankId: 31, name: 'Grey Black Belt 2 Red Stripes', color: '#6b7280', level: 2, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 372, totalDays: 930 },
        { rankId: 32, name: 'Grey Black Belt 3 Red Stripes', color: '#6b7280', level: 3, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 384, totalDays: 960 },
        { rankId: 33, name: 'Grey Black Belt 4 Red Stripes', color: '#6b7280', level: 4, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 396, totalDays: 990 },
        { rankId: 34, name: 'Grey Black Belt 1 Black Stripe', color: '#6b7280', level: 1, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 408, totalDays: 1020 },
        { rankId: 35, name: 'Grey Black Belt 2 Black Stripes', color: '#6b7280', level: 2, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 420, totalDays: 1050 },
        { rankId: 36, name: 'Grey Black Belt 3 Black Stripes', color: '#6b7280', level: 3, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 432, totalDays: 1080 },

        { rankId: 37, name: 'Yellow White Belt No Stripes', color: '#eab308', level: 0, levelColor: 'noColor', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 444, totalDays: 1110 },
        { rankId: 38, name: 'Yellow White Belt 1 Stripe', color: '#eab308', level: 1, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 456, totalDays: 1140 },
        { rankId: 39, name: 'Yellow White Belt 2 Stripes', color: '#eab308', level: 2, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 468, totalDays: 1170 },
        { rankId: 40, name: 'Yellow White Belt 3 Stripes', color: '#eab308', level: 3, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 480, totalDays: 1200 },
        { rankId: 41, name: 'Yellow White Belt 4 Stripes', color: '#eab308', level: 4, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 492, totalDays: 1230 },
        { rankId: 42, name: 'Yellow White Belt 1 Red Stripe', color: '#eab308', level: 1, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 504, totalDays: 1260 },
        { rankId: 43, name: 'Yellow White Belt 2 Red Stripes', color: '#eab308', level: 2, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 516, totalDays: 1290 },
        { rankId: 44, name: 'Yellow White Belt 3 Red Stripes', color: '#eab308', level: 3, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 528, totalDays: 1320 },
        { rankId: 45, name: 'Yellow White Belt 4 Red Stripes', color: '#eab308', level: 4, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 540, totalDays: 1350 },
        { rankId: 46, name: 'Yellow White Belt 1 Black Stripe', color: '#eab308', level: 1, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 552, totalDays: 1380 },
        { rankId: 47, name: 'Yellow White Belt 2 Black Stripes', color: '#eab308', level: 2, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 564, totalDays: 1410 },
        { rankId: 48, name: 'Yellow White Belt 3 Black Stripes', color: '#eab308', level: 3, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 576, totalDays: 1440 },

        { rankId: 49, name: 'Yellow Belt No Stripes', color: '#eab308', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 588, totalDays: 1470 },
        { rankId: 50, name: 'Yellow Belt 1 Stripe', color: '#eab308', level: 1, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 600, totalDays: 1500 },
        { rankId: 51, name: 'Yellow Belt 2 Stripes', color: '#eab308', level: 2, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 612, totalDays: 1530 },
        { rankId: 52, name: 'Yellow Belt 3 Stripes', color: '#eab308', level: 3, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 624, totalDays: 1560 },
        { rankId: 53, name: 'Yellow Belt 4 Stripes', color: '#eab308', level: 4, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 636, totalDays: 1590 },
        { rankId: 54, name: 'Yellow Belt 1 Red Stripe', color: '#eab308', level: 1, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 648, totalDays: 1620 },
        { rankId: 55, name: 'Yellow Belt 2 Red Stripes', color: '#eab308', level: 2, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 660, totalDays: 1650 },
        { rankId: 56, name: 'Yellow Belt 3 Red Stripes', color: '#eab308', level: 3, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 672, totalDays: 1680 },
        { rankId: 57, name: 'Yellow Belt 4 Red Stripes', color: '#eab308', level: 4, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 684, totalDays: 1710 },
        { rankId: 58, name: 'Yellow Belt 1 Black Stripe', color: '#eab308', level: 1, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 696, totalDays: 1740 },
        { rankId: 59, name: 'Yellow Belt 2 Black Stripes', color: '#eab308', level: 2, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 708, totalDays: 1770 },
        { rankId: 60, name: 'Yellow Belt 3 Black Stripes', color: '#eab308', level: 3, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 720, totalDays: 1800 },

        { rankId: 61, name: 'Yellow Black Belt No Stripes', color: '#eab308', level: 0, levelColor: 'noColor', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 732, totalDays: 1830 },
        { rankId: 62, name: 'Yellow Black Belt 1 Stripe', color: '#eab308', level: 1, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 744, totalDays: 1860 },
        { rankId: 63, name: 'Yellow Black Belt 2 Stripes', color: '#eab308', level: 2, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 756, totalDays: 1890 },
        { rankId: 64, name: 'Yellow Black Belt 3 Stripes', color: '#eab308', level: 3, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 768, totalDays: 1920 },
        { rankId: 65, name: 'Yellow Black Belt 4 Stripes', color: '#eab308', level: 4, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 780, totalDays: 1950 },
        { rankId: 66, name: 'Yellow Black Belt 1 Red Stripe', color: '#eab308', level: 1, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 792, totalDays: 1980 },
        { rankId: 67, name: 'Yellow Black Belt 2 Red Stripes', color: '#eab308', level: 2, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 804, totalDays: 2010 },
        { rankId: 68, name: 'Yellow Black Belt 3 Red Stripes', color: '#eab308', level: 3, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 816, totalDays: 2040 },
        { rankId: 69, name: 'Yellow Black Belt 4 Red Stripes', color: '#eab308', level: 4, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 828, totalDays: 2070 },
        { rankId: 70, name: 'Yellow Black Belt 1 Black Stripe', color: '#eab308', level: 1, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 840, totalDays: 2100 },
        { rankId: 71, name: 'Yellow Black Belt 2 Black Stripes', color: '#eab308', level: 2, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 852, totalDays: 2130 },
        { rankId: 72, name: 'Yellow Black Belt 3 Black Stripes', color: '#eab308', level: 3, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 864, totalDays: 2160 },

        { rankId: 73, name: 'Orange White Belt No Stripes', color: '#ea580c', level: 0, levelColor: 'noColor', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 876, totalDays: 2190 },
        { rankId: 74, name: 'Orange White Belt 1 Stripe', color: '#ea580c', level: 1, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 888, totalDays: 2220 },
        { rankId: 75, name: 'Orange White Belt 2 Stripes', color: '#ea580c', level: 2, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 900, totalDays: 2250 },
        { rankId: 76, name: 'Orange White Belt 3 Stripes', color: '#ea580c', level: 3, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 912, totalDays: 2280 },
        { rankId: 77, name: 'Orange White Belt 4 Stripes', color: '#ea580c', level: 4, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 924, totalDays: 2310 },
        { rankId: 78, name: 'Orange White Belt 1 Red Stripe', color: '#ea580c', level: 1, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 936, totalDays: 2340 },
        { rankId: 79, name: 'Orange White Belt 2 Red Stripes', color: '#ea580c', level: 2, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 948, totalDays: 2370 },
        { rankId: 80, name: 'Orange White Belt 3 Red Stripes', color: '#ea580c', level: 3, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 960, totalDays: 2400 },
        { rankId: 81, name: 'Orange White Belt 4 Red Stripes', color: '#ea580c', level: 4, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 972, totalDays: 2430 },
        { rankId: 82, name: 'Orange White Belt 1 Black Stripe', color: '#ea580c', level: 1, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 984, totalDays: 2460 },
        { rankId: 83, name: 'Orange White Belt 2 Black Stripes', color: '#ea580c', level: 2, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 996, totalDays: 2490 },
        { rankId: 84, name: 'Orange White Belt 3 Black Stripes', color: '#ea580c', level: 3, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1008, totalDays: 2520 },

        { rankId: 85, name: 'Orange Belt No Stripes', color: '#ea580c', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1020, totalDays: 2550 },
        { rankId: 86, name: 'Orange Belt 1 Stripe', color: '#ea580c', level: 1, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1032, totalDays: 2580 },
        { rankId: 87, name: 'Orange Belt 2 Stripes', color: '#ea580c', level: 2, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1044, totalDays: 2610 },
        { rankId: 88, name: 'Orange Belt 3 Stripes', color: '#ea580c', level: 3, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1056, totalDays: 2640 },
        { rankId: 89, name: 'Orange Belt 4 Stripes', color: '#ea580c', level: 4, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1068, totalDays: 2670 },
        { rankId: 90, name: 'Orange Belt 1 Red Stripe', color: '#ea580c', level: 1, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1080, totalDays: 2700 },
        { rankId: 91, name: 'Orange Belt 2 Red Stripes', color: '#ea580c', level: 2, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1092, totalDays: 2730 },
        { rankId: 92, name: 'Orange Belt 3 Red Stripes', color: '#ea580c', level: 3, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1104, totalDays: 2760 },
        { rankId: 93, name: 'Orange Belt 4 Red Stripes', color: '#ea580c', level: 4, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1116, totalDays: 2790 },
        { rankId: 94, name: 'Orange Belt 1 Black Stripe', color: '#ea580c', level: 1, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1128, totalDays: 2820 },
        { rankId: 95, name: 'Orange Belt 2 Black Stripes', color: '#ea580c', level: 2, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1140, totalDays: 2850 },
        { rankId: 96, name: 'Orange Belt 3 Black Stripes', color: '#ea580c', level: 3, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1152, totalDays: 2880 },

        { rankId: 97, name: 'Orange Black Belt No Stripes', color: '#ea580c', level: 0, levelColor: 'noColor', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1164, totalDays: 2910 },
        { rankId: 98, name: 'Orange Black Belt 1 Stripe', color: '#ea580c', level: 1, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1176, totalDays: 2940 },
        { rankId: 99, name: 'Orange Black Belt 2 Stripes', color: '#ea580c', level: 2, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1188, totalDays: 2970 },
        { rankId: 100, name: 'Orange Black Belt 3 Stripes', color: '#ea580c', level: 3, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1200, totalDays: 3000 },
        { rankId: 101, name: 'Orange Black Belt 4 Stripes', color: '#ea580c', level: 4, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1212, totalDays: 3030 },
        { rankId: 102, name: 'Orange Black Belt 1 Red Stripe', color: '#ea580c', level: 1, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1224, totalDays: 3060 },
        { rankId: 103, name: 'Orange Black Belt 2 Red Stripes', color: '#ea580c', level: 2, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1236, totalDays: 3090 },
        { rankId: 104, name: 'Orange Black Belt 3 Red Stripes', color: '#ea580c', level: 3, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1248, totalDays: 3120 },
        { rankId: 105, name: 'Orange Black Belt 4 Red Stripes', color: '#ea580c', level: 4, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1260, totalDays: 3150 },
        { rankId: 106, name: 'Orange Black Belt 1 Black Stripe', color: '#ea580c', level: 1, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1272, totalDays: 3180 },
        { rankId: 107, name: 'Orange Black Belt 2 Black Stripes', color: '#ea580c', level: 2, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1284, totalDays: 3210 },
        { rankId: 108, name: 'Orange Black Belt 3 Black Stripes', color: '#ea580c', level: 3, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1296, totalDays: 3240 },

        { rankId: 109, name: 'Green White Belt No Stripes', color: '#166534', level: 0, levelColor: 'noColor', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1308, totalDays: 3270 },
        { rankId: 110, name: 'Green White Belt 1 White Stripe', color: '#166534', level: 1, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1320, totalDays: 3300 },
        { rankId: 111, name: 'Green White Belt 2 White Stripes', color: '#166534', level: 2, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1332, totalDays: 3330 },
        { rankId: 112, name: 'Green White Belt 3 White Stripes', color: '#166534', level: 3, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1344, totalDays: 3360 },
        { rankId: 113, name: 'Green White Belt 4 White Stripes', color: '#166534', level: 4, levelColor: '#ffffff', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1356, totalDays: 3390 },
        { rankId: 114, name: 'Green White Belt 1 Red Stripe', color: '#166534', level: 1, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1368, totalDays: 3420 },
        { rankId: 115, name: 'Green White Belt 2 Red Stripes', color: '#166534', level: 2, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1380, totalDays: 3450 },
        { rankId: 116, name: 'Green White Belt 3 Red Stripes', color: '#166534', level: 3, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1392, totalDays: 3480 },
        { rankId: 117, name: 'Green White Belt 4 Red Stripes', color: '#166534', level: 4, levelColor: '#dc2626', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1404, totalDays: 3510 },
        { rankId: 118, name: 'Green White Belt 1 Black Stripe', color: '#166534', level: 1, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1416, totalDays: 3540 },
        { rankId: 119, name: 'Green White Belt 2 Black Stripes', color: '#166534', level: 2, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1428, totalDays: 3570 },
        { rankId: 120, name: 'Green White Belt 3 Black Stripes', color: '#166534', level: 3, levelColor: '#000000', secondaryColor: '#ffffff', sessionsInRank: 12, daysInRank: 30, totalSessions: 1440, totalDays: 3600 },

        { rankId: 121, name: 'Green Belt No Stripes', color: '#166534', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1452, totalDays: 3630 },
        { rankId: 122, name: 'Green Belt 1 Stripe', color: '#166534', level: 1, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1464, totalDays: 3660 },
        { rankId: 123, name: 'Green Belt 2 Stripes', color: '#166534', level: 2, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1476, totalDays: 3690 },
        { rankId: 124, name: 'Green Belt 3 Stripes', color: '#166534', level: 3, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1488, totalDays: 3720 },
        { rankId: 125, name: 'Green Belt 4 Stripes', color: '#166534', level: 4, levelColor: '#ffffff', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1500, totalDays: 3750 },
        { rankId: 126, name: 'Green Belt 1 Red Stripe', color: '#166534', level: 1, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1512, totalDays: 3780 },
        { rankId: 127, name: 'Green Belt 2 Red Stripes', color: '#166534', level: 2, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1524, totalDays: 3810 },
        { rankId: 128, name: 'Green Belt 3 Red Stripes', color: '#166534', level: 3, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1536, totalDays: 3840 },
        { rankId: 129, name: 'Green Belt 4 Red Stripes', color: '#166534', level: 4, levelColor: '#dc2626', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1548, totalDays: 3870 },
        { rankId: 130, name: 'Green Belt 1 Black Stripe', color: '#166534', level: 1, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1560, totalDays: 3900 },
        { rankId: 131, name: 'Green Belt 2 Black Stripes', color: '#166534', level: 2, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1572, totalDays: 3930 },
        { rankId: 132, name: 'Green Belt 3 Black Stripes', color: '#166534', level: 3, levelColor: '#000000', secondaryColor: 'noColor', sessionsInRank: 12, daysInRank: 30, totalSessions: 1584, totalDays: 3960 },

        { rankId: 133, name: 'Green Black Belt No Stripes', color: '#166534', level: 0, levelColor: 'noColor', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1596, totalDays: 3990 },
        { rankId: 134, name: 'Green Black Belt 1 Stripe', color: '#166534', level: 1, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1608, totalDays: 4020 },
        { rankId: 135, name: 'Green Black Belt 2 Stripes', color: '#166534', level: 2, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1620, totalDays: 4050 },
        { rankId: 136, name: 'Green Black Belt 3 Stripes', color: '#166534', level: 3, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1632, totalDays: 4080 },
        { rankId: 137, name: 'Green Black Belt 4 Stripes', color: '#166534', level: 4, levelColor: '#ffffff', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1644, totalDays: 4110 },
        { rankId: 138, name: 'Green Black Belt 1 Red Stripe', color: '#166534', level: 1, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1656, totalDays: 4140 },
        { rankId: 139, name: 'Green Black Belt 2 Red Stripes', color: '#166534', level: 2, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1668, totalDays: 4170 },
        { rankId: 140, name: 'Green Black Belt 3 Red Stripes', color: '#166534', level: 3, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1680, totalDays: 4200 },
        { rankId: 141, name: 'Green Black Belt 4 Red Stripes', color: '#166534', level: 4, levelColor: '#dc2626', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1692, totalDays: 4230 },
        { rankId: 142, name: 'Green Black Belt 1 Black Stripe', color: '#166534', level: 1, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1704, totalDays: 4260 },
        { rankId: 143, name: 'Green Black Belt 2 Black Stripes', color: '#166534', level: 2, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1716, totalDays: 4290 },
        { rankId: 144, name: 'Green Black Belt 3 Black Stripes', color: '#166534', level: 3, levelColor: '#000000', secondaryColor: '#000000', sessionsInRank: 12, daysInRank: 30, totalSessions: 1728, totalDays: 4320 },

    ];

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

function fillWithExampleJudo() {
    rankDetails.value = [
        // White Belt
        { rankId: 1, name: 'White Belt', color: '#ffffff', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 156, daysInRank: 365, totalSessions: 0, totalDays: 0 },

        // Yellow Belt
        { rankId: 2, name: 'Yellow Belt', color: '#eab308', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 156, daysInRank: 365, totalSessions: 156, totalDays: 365 },

        // Orange Belt
        { rankId: 3, name: 'Orange Belt', color: '#ea580c', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 156, daysInRank: 365, totalSessions: 312, totalDays: 730 },

        // Green Belt
        { rankId: 4, name: 'Green Belt', color: '#166534', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 156, daysInRank: 365, totalSessions: 468, totalDays: 1095 },

        // Blue Belt
        { rankId: 5, name: 'Blue Belt', color: '#1e40af', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 156, daysInRank: 365, totalSessions: 624, totalDays: 1460 },

        // Brown Belt
        { rankId: 6, name: 'Brown Belt', color: '#854d0e', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 156, daysInRank: 365, totalSessions: 780, totalDays: 1825 },

        // Black Belt
        { rankId: 7, name: 'Black Belt', color: '#000000', level: 0, levelColor: 'noColor', secondaryColor: 'noColor', sessionsInRank: 156, daysInRank: 365, totalSessions: 936, totalDays: 2190 },
    ];

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

function fillWithExampleBWL() {
    rankDetails.value = [
        { rankId: 1, name: 'Poor', level: 0, color: '#d1d5db', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 2, name: 'Common', level: 1, color: '#ffffff', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 3, name: 'Uncommon', level: 2, color: '#166534', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 4, name: 'Rare', level: 3, color: '#1e40af', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 5, name: 'Epic', level: 4, color: '#7e22ce', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 6, name: 'Legendary', level: 5, color: '#ea580c', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 7, name: 'Artifact', level: 6, color: '#dc2626', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null }
    ];

    // Reassign IDs after adding examples
    rankDetails.value.forEach((rank, index) => {
        rank.id = index + 1;
    });
}

function fillWithExampleStandard() {
    rankDetails.value = [
        { rankId: 1, name: 'Blue', level: 0, color: '#1e40af', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 2, name: 'Silver', level: 0, color: '#6b7280', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 3, name: 'Gold', level: 0, color: '#eab308', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 4, name: 'Diamond', level: 0, color: '#ffffff', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
        { rankId: 5, name: 'Black', level: 0, color: '#000000', levelColor: 'noColor', secondaryColor: 'noColor', totalSessions: null, totalDays: null, daysInRank: null, sessionsInRank: null },
    ];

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
                Edit {{ selectedProgram.programName }} for {{ selectedGym.name }}
            </h3>
            <h5 class="text-gray-400 text-sm italic">
                <Icon class="cursor-pointer align-bottom text-yellow-600" size="25" name="icon-park-solid:gold-medal" />
                Edit this program {{ selectedProgram.programId }}
            </h5>
            <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
        </div>

        <form class="grid " @submit.prevent="editProgram">
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Program Information</div>
            <div class="grid md:grid-cols-12 grid-cols-6 gap-4 border p-6 rounded-md border-gray-400">
                <div class="space-y-0 cursor-pointer items-center md:row-span-3 col-span-6 md:col-span-4 ">
                    <Label for="profile_picture">Program Icon</Label>
                    <div v-bind="getRootProps()" class="justify-center flex ">
                        <input v-bind="getInputProps()" />
                        <div class=" max-w-[240px] rounded-full aspect-square p-2"
                            :style="{ background: form.programColor }">

                            <img class="max-w-[200px] rounded-full aspect-square" v-if="profile_picture"
                                :src="profile_picture" alt="Gym Profile Picture" />
                            <img v-else class="rounded-full aspect-square max-w-[200px] " id="profile_picture"
                                :src=profile_picture />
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
                    <Label for="gender">Program Type</Label>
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
                            class="text-sm w-full bg-white p-2 h-[36px] border rounded text-left overflow-auto">
                            {{ selectedNames.length > 0
                                ? 'Selected ' + selectedNames.length + ' ' + (selectedNames.length === 1 ? 'Instructor' :
                                    'Instructors')
                                : 'Click to Select Instructors' }}
                            <Icon class=" float-right" size="15" name="carbon:chevron-sort" />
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
                                            class="font-large text-md w-full  p-1.5 max-h-[34px]"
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
                                    <select v-model="rankDetails[index].level"
                                        class="border rounded px-2 py-1 w-full max-h-[34px]">
                                        <option v-for="n in 9" :key="n" :value="n - 1">{{ n - 1 }}</option>
                                    </select>
                                </div>
                                <div
                                    class="sm:col-span-1 md:col-span-1 flex items-center border rounded-md border-grey-900">
                                    <div class="w-full">
                                        <select v-model="rankDetails[index].levelColor" id="levelColor"
                                            class="font-large  w-full text-lg p-1 max-h-[34px]"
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
                                        class="ml-auto z-50 cursor-pointer text-bottom text-black hover:text-grey-700 ml-1"
                                        size="20" name="material-symbols:control-point-duplicate" />
                                    <Icon @click="rankDetails.splice(index, 1)"
                                        class="z-50 cursor-pointer text-bottom text-red-700 hover:text-red-900 "
                                        size="20" name="material-symbols:delete-forever" />


                                </div>
                            </div>
                        </template>
                    </VueDraggableNext>

                </div>

            </div>


            <div class="flex justify-end mt-6 space-x-5">
                <Button type="submit"
                    class="bg-darkgreen text-primary-foreground hover:bg-primary/90 sm:w-[100px] w-1/2">
                    Update
                </Button>
                <Button class="sm:w-[100px] w-1/2" asChild>
                    <NuxtLink href="/staff/staffPrograms">Cancel</NuxtLink>
                </Button>

            </div>

        </form>
    </div>
</template>