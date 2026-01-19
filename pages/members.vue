<script setup lang="ts">
import { onMounted, ref, nextTick, computed } from 'vue'
import { createMemberColumns } from '../components/Members/columns'
import DataTable from '../components/Members/DataTable.vue'
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMembers } from '@/utils/memberUtils.js'
import { fetchMemberships } from '@/utils/membershipUtils.js'
import { valueUpdater } from '@/utils/valueUpdater.js'
import { useDropzone } from "vue3-dropzone";
import { useMemberStore } from '@/stores/memberStore';
import { topCountries, allCountries } from '~/assets/data/countries'
import { useSendMailMemberStore } from '@/stores/sendMailStore'
import dayjs from 'dayjs'
import isBetween from 'dayjs/plugin/isBetween';
import isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isBetween)
dayjs.extend(isoWeek);
const config = useRuntimeConfig()
const router = useRouter();
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref('')
const gymsMembers = ref('')
const filterText = ref('') // Filter input text
const sorting = ref<SortingState>([])
const columnVisibility = ref<VisibilityState>({})
const isOpen = ref(false);
const selectedProgramForRank = ref('')
const selectedMember = ref(null)
const formActivation = ref(true)
const member_profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const loadingOpen = ref(false)
const messageOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const dataTableKey = ref(Date.now());
const memberStore = useMemberStore();
const selectedTab = ref('Week');
const selectedGymMemberships = ref('')
const memberships = ref('')
const userInfo = ref('')
const programs = ref('')
const selectedGymPrograms = ref('')
const selectedRanks = ref({});
const membershipFilterFlag = ref(true)

const documents = ref('')
const selectedDocuments = ref('')
const API_BASE_URL = config.public.API_BASE_URL;

const documentOpen = ref(false);  // Controls the visibility of the dialog
const viewDocumentId = ref('')
const viewDocumentTitle = ref('')
const viewDocumentContent = ref('')
const viewDocumentSignatureRequired = ref('')
const viewDocumentSignatureUrl = ref('')
const savedSignatures = ref([]);
const signaturePad = ref(null);
const memberDocuments = ref('')
const memberSignedDocuments = ref('')
const attendance = ref('')
const avgAttendance = ref('')
const topAttendence = ref('')


const sendMailStore = useSendMailMemberStore()
// ————————————————————————
// 2. Track which IDs are selected
const selectedMembers = ref<number[]>([])

function toggleSelectMember(id: number) {
    const i = selectedMembers.value.indexOf(id)
    if (i === -1) selectedMembers.value.push(id)
    else selectedMembers.value.splice(i, 1)
}

function toggleSelectAll(pageRows: Member[]) {
    const pageIds = pageRows.map(r => r.memberId)
    const allOnPage = pageIds.every(id => selectedMembers.value.includes(id))
    if (allOnPage) {
        // uncheck all
        selectedMembers.value = selectedMembers.value.filter(id => !pageIds.includes(id))
    } else {
        // check all
        pageIds.forEach(id => {
            if (!selectedMembers.value.includes(id)) selectedMembers.value.push(id)
        })
    }
    sendMailStore.setSelected([...selectedMembers.value])
}

function setDocumentOpen(value) {
    documentOpen.value = value;
}

const state = reactive({
    file: null,
});

const data = ref<Member[]>([])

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
        member_profile_picture.value = URL.createObjectURL(acceptFiles[0])
        state.file = acceptFiles[0];
        formActivation.value = true;
        //console.log("state", state.file)
    }
}


const form = ref({
    firstName: '',
    lastName: '',
    gender: '',
    phoneNumber: '',
    emergencyPhoneNumber: '',
    email: '',
    emergencyName: '',
    dateOfBirth: '',
    code: '',
    joinDate: '',
    weightClass: '',
    clothingSize: '',
    address: '',
    address2: '',
    city: '',
    postcode: '',
    state: '',
    country: '',
    photoUrl: '',
    levelType: '',
    level: '',
    notes: '',
    membershipId: null,
    gymId: null,
})

const setOpen = (value) => {
    isOpen.value = value;
};

const resetRank = (programId) => {
    selectedRanks.value[programId] = null;
};

const loadGym = async () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            // If no token, redirect to login
            return reloadNuxtApp({ path: "/login", ttl: 1000 });
        }
        //console.time("fetchGymMemberAttendenceStats")
        //console.time("fetchAvgeMemberPerClass")
        //console.time("fetchTopMemberAttendence")

        //console.time("fetchMemberships")
        //console.time("fetchUserDocuments")
        //console.time("fetchUserInfo")
        // Use Promise.all to fetch everything in parallel
        const [
            gymsResponse,
            programsResponse,
            membersResponse,
            membershipsResponse,
            userDocumentsResponse,
            attendanceStatsResponse,
            averageAttendanceResponse,
            topAttendenceResponse,
            userInfoResponse,
        ] = await Promise.all([
            fetchGymsInfo(token),
            fetchPrograms(token),
            fetchMembers(token),
            fetchMemberships(token),
            fetchUserDocuments(token, API_BASE_URL),
            fetchGymMemberAttendenceStats(token, API_BASE_URL),
            fetchAvgeMemberPerClass(token, API_BASE_URL),
            fetchTopMemberAttendence(token, API_BASE_URL),
            fetchUserInfo(token, API_BASE_URL),
        ]);

        // Check for errors or empty data
        if (!gymsResponse.success || !membersResponse.success) {
            localStorage.removeItem('token');
            return router.push('/login');
        } else if (!gymsResponse.data) {
            // If no gyms are returned
            return router.push('/addGym');
        }

        // Debug: log the attendance stats if needed

        // Assign data to your reactive variables
        userInfo.value = userInfoResponse.data
        gyms.value = gymsResponse.data;
        gymsMembers.value = membersResponse.data;
        programs.value = programsResponse.data;
        documents.value = userDocumentsResponse.data;
        memberships.value = membershipsResponse.data;
        attendance.value = attendanceStatsResponse.data
        avgAttendance.value = averageAttendanceResponse.data
        topAttendence.value = topAttendenceResponse.data
        selectedRanks.value = {};
        //console.log('totalMemberCapacity', totalMemberCapacity);


        // Attempt to find the selected gym
        selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value);

        // If membership filter is on, only show members with membershipId
        if (membershipFilterFlag.value) {
            data.value = gymsMembers.value.filter(
                member => member.gymId == selected.value && member.membershipId > 0
            );
        } else {
            data.value = gymsMembers.value.filter(member => member.gymId == selected.value);
        }

        // Filter memberships & programs for the selected gym
        selectedGymMemberships.value = memberships.value.memberships.filter(
            membership => membership.gymId == selected.value
        );
        selectedGymPrograms.value = programs.value.programsWithImageUrls.filter(
            program => program.gymId == selected.value
        );

        // Initialize selectedRanks for each program
        selectedGymPrograms.value.forEach(program => {
            selectedRanks.value[program.programId] = null;
        });

        // Filter documents for the selected gym
        selectedDocuments.value = documents.value.filter(doc => doc.gymId == selected.value);

        // (Optional) If you need to set up attendance stats in your UI
        // e.g., attendanceStats.value = attendanceStatsResponse.data;

        // Load user’s preferred rank/program if you have any logic for that
        loadSelectedProgramForRank(selected.value);

    } catch (err) {
        error.value = err.message;
        console.error("Error loading gym data:", err);
    }
};

const totalMemberCapacity = computed(() => {
    const base = userInfo.value.subscription?.plan?.maxMembers || 0
    const addOnMembers = (userInfo.value.addOns || [])
        .filter((a) => a.type === 'members')
        .reduce((sum, a) => sum + (a.quantity * 100), 0)
    return base + addOnMembers
})


interface Member {
    memberId: number
    firstName: string
    lastName: string
    gender: string
    phoneNumber: string
    emergencyPhoneNumber: string
    email: string
    emergencyName: string
    dateOfBirth: string
    code: string
    joinDate: string
    weightClass: string
    clothingSize: string
    streetAddress: string
    city: string
    postcode: string
    state: string
    country: string
    photoUrl: string
    levelType: string
    level: string
    gymId: number
    notes: string
    membershipId: number
    createdAt: string
}

const selectedRankMap = computed(() => {
    const map = {};
    //console.log("selectedGymPrograms", selectedGymPrograms)
    selectedGymPrograms.value.forEach((program) => {
        //console.log('here',selectedRanks)
        const selectedRankId = selectedRanks.value[program.programId];
        //console.log('selectedRanks', selectedRanks[33])
        if (selectedRankId) {

            const rank = program.ranks.find((rank) => rank.rankId === selectedRankId);
            if (rank) {

                map[program.programId] = rank;
            }
        }
    });
    //console.log('mappu', map)
    return map;
});


onMounted(async () => {
    loadingOpen.value = true
    if (selected.value == '0') {
        reloadNuxtApp({
            path: "/members",
            ttl: 1000, // default 10000
        });
    }


    //console.log('Load Gym Getting Run here')
    await loadGym()
    watch(selected, (newValue) => {
        const token = localStorage.getItem('token')
        if (!token) {
            router.push('/login')
            return
        }
        //console.log('selected',selected.value)
        if (selected.value == 'a') {
            gymsLoaded.value = false // Set the flag to true once gyms are loaded
        } else if (selected.value == 0) {

            gymsLoaded.value = false
        } else if (gyms.value != null) {
            //console.log("here too", gyms.value)
            selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
            gymsLoaded.value = true
            if (membershipFilterFlag.value) {
                //console.log('memberLimit on')
                data.value = gymsMembers.value.filter(member => (member.gymId == selected.value) && (member.membershipId > 0))
            } else {
                //console.log('memberLimit off')
                data.value = gymsMembers.value.filter(member => member.gymId == selected.value)
            }
            //console.log('documents', documents)
            selectedDocuments.value = documents.value.filter(doc => doc.gymId == selected.value)
            selectedGymMemberships.value = memberships.value.memberships.filter(membership => membership.gymId == selected.value)
            selectedRanks.value = {};
            selectedGymPrograms.value = programs.value.programsWithImageUrls.filter(program => program.gymId == selected.value)
            selectedGymPrograms.value.forEach(program => {
                //console.log('program', program)
                selectedRanks.value[program.programId] = null; // or set a default rankId if needed
            });
            loadSelectedProgramForRank(selected.value)
        } else {

        }
        // console.log('selectedGym', selectedGym.value)
    }, { immediate: true })
    loadingOpen.value = false
})

function loadSelectedProgramForRank(gymId) {
    const savedProgramId = localStorage.getItem(getLocalStorageKey(gymId));

    if (savedProgramId) {
        // Find the program in selectedGymPrograms with this programId
        //console.log('savedprogid here',savedProgramId)
        //console.log('savedprogid here',selectedGymPrograms.value)
        const program = selectedGymPrograms.value.find(
            (p) => p.programId == savedProgramId
        );
        //console.log('program here',program)
        if (program) {
            selectedProgramForRank.value = program;
        } else {
            // If the programId doesn't match any program, leave it blank
            selectedProgramForRank.value = null;
            localStorage.removeItem(getLocalStorageKey(gymId)); // Clean up invalid data
        }
    } else {
        selectedProgramForRank.value = '';
    }
}

const filteredMembers = computed(() => {
    //console.log('data.value',data.value)
    if (!filterText.value) return data.value;

    const searchValue = filterText.value.toLowerCase();

    return data.value.filter((member) => {
        //console.log('member details', member);

        const fullName = `${member.firstName || ''} ${member.lastName || ''}`.toLowerCase();

        return (
            fullName.includes(searchValue) ||
            (member.email || '').toLowerCase().includes(searchValue) ||
            (member.emergencyName || '').toLowerCase().includes(searchValue) ||
            (member.phoneNumber || '').toLowerCase().includes(searchValue) ||
            (member.emergencyPhoneNumber || '').toLowerCase().includes(searchValue) ||
            (member.levelType || '').toLowerCase().includes(searchValue) ||
            (member.level || '').toLowerCase().includes(searchValue) ||
            (member.country || '').toLowerCase().includes(searchValue) ||
            (member.state || '').toLowerCase().includes(searchValue) ||
            (member.city || '').toLowerCase().includes(searchValue) ||
            (member.postcode || '').toLowerCase().includes(searchValue) ||
            (member.gender || '').toLowerCase().includes(searchValue) ||
            (member.notes || '').toLowerCase().includes(searchValue)
        );
    });
});

const loading = async (state) => {
    loadingOpen.value = state

    if (state) {
        await new Promise(resolve => setTimeout(resolve, 20)); // Simulate loading delay
    }
}

// Define the edit and delete actions
const editMember = async (memberId: number) => {
    loadingOpen.value = true
    formActivation.value = true;
    isOpen.value = true;
    savedSignatures.value = [];
    state.file = null;
    // Navigate to the edit page (assuming you're using Vue Router)
    //router.push(`/edit-member/${memberId}`);
    selectedMember.value = gymsMembers.value.find(member => member.memberId == memberId)
    if (selectedMember.value != null && selectedMember.value.photoUrl) {
        member_profile_picture.value = selectedMember.value.photoUrl
    } else {
        member_profile_picture.value = '../_nuxt/assets/img/blank_dp.png'
    }



    for (const programId in selectedRanks.value) {
        // Convert programId to a number if necessary
        const pid = Number(programId);

        // Find a memberRank with matching programId
        const memberRank = selectedMember.value.memberRanks.find(
            (mr) => mr.programId == pid
        );


        // If found, update selectedRanks[programId] with the rankId
        if (memberRank) {
            selectedRanks.value[programId] = memberRank.rankId;

        } else {
            selectedRanks.value[programId] = null;
        }
    }

    // Output the updated selectedRanks


    form.value = {
        ...form.value,
        ...selectedMember.value
    }


    try {
        const token = localStorage.getItem('token');
        const docs = await fetchMemberDocuments(
            token,
            config.public.API_BASE_URL,
            memberId,         // the memberId passed to editMember
            selected.value    // assuming this is your gymId
        );

        // Save the fetched signed documents to memberSignedDocuments.
        memberSignedDocuments.value = docs.data;

        // Copy all documents from selectedDocuments into memberDocuments.
        // This makes a shallow copy so we can then modify memberDocuments.
        memberDocuments.value = [...selectedDocuments.value];
        //console.log('memberSignedDocuments.value', memberDocuments.value);

        // For each document in memberDocuments, if there is a matching document in memberSignedDocuments
        // (based on documentId), replace it with the signed version.
        memberDocuments.value = memberDocuments.value.map(doc => {
            const signedDoc = memberSignedDocuments.value.find(
                s => s.documentId === doc.documentId
            );
            return signedDoc ? signedDoc : doc;
        });

        //console.log('Merged memberDocuments.value', memberDocuments.value);
    } catch (err) {
        console.error("Error fetching member documents:", err);
    }
    loadingOpen.value = false
    //console.log(selectedMember.value.photoUrl)

    //console.log('membership ID',form.value.membershipId )

};

const enableForm = (flag: boolean) => {
    formActivation.value = true;
}

const redirectToMemberDetails = async (memberId) => {
    //console.log('memberid',memberId)
    memberStore.setMember(gymsMembers.value.find(member => member.memberId == memberId));
    //console.log('memberstore',memberStore.currentMember)
    router.push('/memberDetails');
};

const handleEditClick = async (memberId) => {
    //console.log('memberid',memberId)
    memberStore.setMember(gymsMembers.value.find(member => member.memberId == memberId));
    //console.log('memberstore',memberStore.currentMember)
    router.push('/memberDetails');
};

const deleteMember = async (memberId: number) => {

    if (confirm('Are you sure you want to delete this member?')) {
        try {
            const token = localStorage.getItem('token');

            const response = await fetch(`${config.public.API_BASE_URL}/member/${memberId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to delete member.');
            }

            //console.log(`Member with ID ${memberId} deleted successfully.`);
            // Update the UI as needed
            alert('You have successfully deleted a member')
            data.value = data.value.filter(member => member.memberId !== memberId);
        } catch (error) {
            console.error(`Error deleting member with ID ${memberId}:`, error);
            alert('Failed to delete the member. Please try again.');
        }
    }
};

function getLocalStorageKey(gymId) {
    return `selectedProgramForRank_${gymId}`;
}


const baseCols = createMemberColumns(handleEditClick, deleteMember, redirectToMemberDetails, selectedProgramForRank);

const memberColumns = [
    // 3a. Prepend the select-box column
    {
        id: 'select',
        header: ({ table }) => {
            // all filtered rows, across pages
            const allRows = table.getFilteredRowModel().rows.map(r => r.original)
            const allSelected = allRows.every(r => selectedMembers.value.includes(r.memberId))

            return h('div', { class: 'flex justify-center' }, [
                h('input', {
                    type: 'checkbox',
                    checked: allSelected,
                    title: 'Send mail to selected',  // tooltip on hover
                    onChange: () => toggleSelectAll(allRows),
                    class: 'form-checkbox h-4 w-4 '
                })
            ])
        },
        cell: ({ row }) => {
            const id = row.original.memberId
            return h('input', {
                type: 'checkbox',
                checked: selectedMembers.value.includes(id),
                'aria-label': `Select member ${row.original.firstName}`,
                onChange: () => toggleSelectMember(id),
                class: 'form-checkbox h-4 w-4 mx-auto flex justify-center'
            })
        },
    },
    // 3b. Then all your normal columns
    ...baseCols,
]

const saveChanges = async () => {
    // Logic for saving changes
    await updateMember();

    isOpen.value = false; // Close the dialog after saving
};
const cancelChanges = async () => {
    // Logic for saving changes
    isOpen.value = false; // Close the dialog after saving
};
// Filter out top countries from all countries
const remainingCountries = computed(() => {
    return allCountries.filter(country => !topCountries.includes(country)).sort()
})

// Combine top countries with alphabetically sorted remaining countries
const sortedCountries = computed(() => {
    return [...topCountries, ...remainingCountries.value]
})

watch(selectedProgramForRank, (newProgram) => {
    //console.log('preference here', localStorage.getItem(getLocalStorageKey(selected.value)))
    if (newProgram && newProgram.programId) {
        // Save the programId to localStorage with key based on gymId
        localStorage.setItem(getLocalStorageKey(selected.value), newProgram.programId);
    } else {
        // If no selection, remove it from localStorage
        localStorage.removeItem(getLocalStorageKey(selected.value));
    }
});


const updateMember = async () => {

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
        formData.append('firstName', form.value.firstName);
        formData.append('lastName', form.value.lastName);
        formData.append('gender', form.value.gender);
        formData.append('phoneNumber', form.value.phoneNumber);
        formData.append('emergencyPhoneNumber', form.value.emergencyPhoneNumber);
        formData.append('email', form.value.email);
        formData.append('emergencyName', form.value.emergencyName);
        formData.append('dateOfBirth', form.value.dateOfBirth);
        formData.append('weightClass', form.value.weightClass);
        formData.append('clothingSize', form.value.clothingSize);
        formData.append('address', form.value.address);
        formData.append('address2', form.value.address2);
        formData.append('city', form.value.city);
        formData.append('state', form.value.state);
        formData.append('country', form.value.country);
        formData.append('postcode', form.value.postcode);
        formData.append('levelType', form.value.levelType);
        formData.append('level', form.value.level);
        formData.append('membershipId', form.value.membershipId);
        formData.append('notes', form.value.notes);
        formData.append('selectedRanks', JSON.stringify(selectedRanks.value))


        if (state.file) {
            console.log('newProfile picture:', state.file)
            formData.append('profile_picture', state.file); // Ensure this matches the multer field
        }
        //console.log('savedSignatures.value)',savedSignatures.value)
        formData.append('signatures', JSON.stringify(savedSignatures.value));
        // Use $fetch instead of useFetch
        const response = await $fetch(`${config.public.API_BASE_URL}/member/` + selectedMember.value.memberId, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        // Update the gymsMembers array with the response data
        gymsMembers.value = response;
        membershipFilterFlag.value = true;
        data.value = gymsMembers.value.filter(member => (member.gymId == selected.value) && (member.membershipId > 0))
        //console.log('data.value:',data.value)
        // Optionally, update the dataTableKey to force a re-render
        dataTableKey.value = Date.now();

        // Handle the success response here, e.g., show a success message or redirect
        alertTitle.value = 'Member details updated successfully';
        alertSubtitle.value = 'The member details have been successfully updated.';
        alertButton.value = "Great!";
        openDialog();
    } catch (err) {
        console.log('Error updating member', err);
        error.value = err.message;
    }

}

const openDialog = () => {
    messageOpen.value = true
}

const closeDialog = () => {
    messageOpen.value = false
}

const handleConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)

    closeDialog()
}
// Computed property to get the count of members joined within the selected time period
const membersCount = computed(() => {
    // Helper to parse a string date but truncate to day
    function toDayOnly(dateString) {
        return dayjs(dateString).startOf('day');
    }

    let periodStart;

    if (selectedTab.value === 'Week') {
        // If you want to start the week on Monday:
        periodStart = dayjs().startOf('isoWeek').format("YYYY-MM-DD")
    } else if (selectedTab.value === 'Month') {
        periodStart = dayjs().startOf('month').startOf('day');
    } else if (selectedTab.value === 'Year') {
        periodStart = dayjs().startOf('year').startOf('day');
    } else {
        // Default or fallback
        periodStart = dayjs().startOf('day');
    }

    //console.log('periodStart',periodStart)
    // Finally, count how many members have a joinDate strictly after periodStart
    return data.value.filter(member => {
        const joinedDate = toDayOnly(member.joinDate);
        // "joinedDate >= periodStart" at day granularity
        return !joinedDate.isBefore(periodStart, 'day');
    }).length;
});

const memberCountIncrease = computed(() => {
    // A small helper to parse to day-only
    function toDayOnly(dateString) {
        return dayjs(dateString).startOf('day');
    }

    function calcPctChange(current, previous) {
        if (previous === 0) {
            return current === 0
                ? '0%'
                : '+' + (current * 100).toFixed(1) + '%';
        }
        const diff = current - previous;
        const pct = ((diff / previous) * 100).toFixed(1);
        return diff >= 0 ? `+${pct}%` : `${pct}%`;
    }

    // 1) YEAR
    if (selectedTab.value === 'Year') {
        const startThisYear = dayjs().startOf('year').startOf('day'); // e.g. 2025-01-01
        const startLastYear = startThisYear.subtract(1, 'year');       // e.g. 2024-01-01

        // "This year" => on or after startThisYear
        const TY = data.value.filter(member => {
            const d = toDayOnly(member.joinDate);
            return !d.isBefore(startThisYear, 'day'); // means d >= startThisYear
        }).length;

        // "Last year" => on or after startLastYear AND before startThisYear
        //   (or up to startThisYear if you want to include that boundary).
        const LY = data.value.filter(member => {
            const d = toDayOnly(member.joinDate);
            return !d.isBefore(startLastYear, 'day') && d.isBefore(startThisYear, 'day');
        }).length;

        return calcPctChange(TY, LY);
    }

    // 2) MONTH
    else if (selectedTab.value === 'Month') {
        const today = dayjs().startOf('day');
        const thisMonthStart = today.startOf('month');  // e.g. 2025-02-01
        const todayDay = today.date();                  // day of month, e.g. 18

        // "This month" => on or after thisMonthStart up to (and including) today
        const TY = data.value.filter(member => {
            const d = toDayOnly(member.joinDate);
            return !d.isBefore(thisMonthStart, 'day') && !d.isAfter(today, 'day');
        }).length;

        // "Last month" => from lastMonthStart up to lastMonthStart + (todayDay - 1) days
        const lastMonthStart = thisMonthStart.subtract(1, 'month');
        const lastMonthEnd = lastMonthStart.add(todayDay - 1, 'day');
        const LY = data.value.filter(member => {
            const d = toDayOnly(member.joinDate);
            return !d.isBefore(lastMonthStart, 'day') && !d.isAfter(lastMonthEnd, 'day');
        }).length;

        return calcPctChange(TY, LY);
    }

    // 3) WEEK
    else if (selectedTab.value === 'Week') {
        // If you want your "week" to start on Monday rather than Sunday:
        //   .startOf('week') + 1 day 
        const today = dayjs().startOf('day');
        const thisWeekStart = today.startOf('isoWeek')

        // dayOffset = how many days from "this Monday" to "today"
        const dayOffset = today.diff(thisWeekStart, 'day');

        // "This week" => on or after thisWeekStart up to (and including) today
        const TY = data.value.filter(member => {
            const d = toDayOnly(member.joinDate);
            return !d.isBefore(thisWeekStart, 'day') && !d.isAfter(today, 'day');
        }).length;

        // "Last week" => from lastWeekStart to lastWeekStart + (dayOffset) days
        const lastWeekStart = thisWeekStart.subtract(1, 'week');
        const lastWeekEnd = lastWeekStart.add(dayOffset, 'day');
        const LY = data.value.filter(member => {
            const d = toDayOnly(member.joinDate);
            return !d.isBefore(lastWeekStart, 'day') && !d.isAfter(lastWeekEnd, 'day');
        }).length;

        return calcPctChange(TY, LY);
    }

    // Default if no matching tab
    return '0%';
});


// A small helper for calculating percentage change
function calcPctChange(current, previous) {
    if (previous === 0) {
        return current === 0
            ? '0%'
            : '+' + (current * 100).toFixed(1) + '%';
    }
    const diff = current - previous;
    const pct = ((diff / previous) * 100).toFixed(1);
    return diff >= 0 ? `+${pct}%` : `${pct}%`;
}

const selectedMembership = computed(() => {
    // Look up the membership by comparing membershipId.

    const membership = memberships.value.memberships.find(
        (membership) => membership.membershipId === form.value.membershipId
    );
    //console.log('membership', membership)
    // If a membership is selected and it has the capacity flag...
    if (membership && membership.membershipDurationEnrolmentCapacityFlag) {
        // If total members count has reached or exceeded the capacity...
        if (membership.totalMembers >= membership.membershipDurationEnrolmentCapacity) {
            alert(
                `Warning: Enrolment capacity has been reached. Capacity: ${membership.membershipDurationEnrolmentCapacity}, Total members: ${membership.totalMembers}`
            );
            // Reset the selected membership to empty so that the <select> shows "None"

            // Return a dummy object for display purposes (or you could return null)
            return membership;
        }
    }
    if (membership && membership.membershipDurationType === 'seasonal') {
        const endDate = new Date(membership.membershipDurationSeasonalEndDate);
        const today = new Date();
        // compare only date portion if you want to ignore time:
        if (endDate < today) {
            alert(
                `Warning: This seasonal membership expired on ${endDate.toLocaleDateString()}.`
            );
        }
    }
    // Otherwise, return the found membership.
    return membership;
});

function formatPaymentStructureType(type) {
    if (type === 'sub') return 'Subscription';
    else if (type === 'per') return 'Per Session';
    else if (type === 'one') return 'One-Off';
    else return '';
}

// Helper function to format dates
function formatDate(dateString) {
    if (!dateString) return '';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, options);
}

// Computed property to determine the duration text
const membershipDurationText = computed(() => {
    const type = selectedMembership.value.membershipDurationType;
    if (type === 'ongoing') {
        return 'Ongoing';
    } else if (type === 'seasonal') {
        const startDate = formatDate(selectedMembership.value.membershipDurationSeasonalStartDate);
        const endDate = formatDate(selectedMembership.value.membershipDurationSeasonalEndDate);
        return `${startDate} to ${endDate}`;
    } else if (type === 'duration') {
        const duration = selectedMembership.value.membershipDuration;
        const unit = selectedMembership.value.membershipDurationUnit || 'months';
        return `${duration} ${unit}`;
    } else {
        return '';
    }
});
const membershipBackgroundColor = computed(() => {
    const color = selectedMembership.value.membershipColor;
    if (!color || color === 'noColor') {
        return '#333333'; // Dark gray color
    }
    return color;
});

function membershipFlagHandleChange() {
    // Toggle the automaticPromotion value
    membershipFilterFlag.value = !membershipFilterFlag.value;
    //console.log('auto promo', form.value.automaticPromotion)
    if (membershipFilterFlag.value) {
        //console.log('memberLimit on')
        data.value = gymsMembers.value.filter(member => (member.gymId == selected.value) && (member.membershipId > 0))
    } else {
        //console.log('memberLimit off')
        data.value = gymsMembers.value.filter(member => member.gymId == selected.value)
    }

}

function viewDocument(document) {
    // Build default placeholders if no membership is selected,
    // otherwise build placeholders based on membership data.
    let placeholders = {};
    if (!selectedMembership.value || !selectedMembership.value.membershipDurationType) {
        placeholders = {
            gym_name: selectedGym.value.name,
            member_first_name: form.value.firstName,
            member_last_name: form.value.lastName,
            dob: form.value.dayOfBirth + '/' + form.value.monthOfBirth + '/' + form.value.yearOfBirth,
            address:
                form.value.address + ' ' + form.value.address2 + ', ' +
                form.value.city + ', ' + form.value.state + ' ' +
                form.value.postcode + ', ' + form.value.country,
            phone: form.value.phoneNumber,
            email: form.value.email,
            today_date: new Date(),
            contact_name: form.value.emergencyName,
            contact_phone: form.value.emergencyPhoneNumber,
            // Default placeholders when no membership is selected
            membership_duration: 'Please select a membership first',
            start_date: 'Please select a membership first',
            end_date: 'Please select a membership first',
            signup_fee: 'Please select a membership first',
            cancel_fee: 'Please select a membership first',
            membership_title: 'Please select a membership first',
            membership_fees: 'Please select a membership first',
            membership_recurrence: 'Please select a membership first',
            membership_late_fee: 'Please select a membership first',
            membership_access_days: 'Please select a membership first',
            membership_limit_sessions: 'Please select a membership first'
        };
    } else {
        const membershipType = selectedMembership.value.membershipDurationType;
        let membershipDurationPlaceholder = '';
        let startDatePlaceholder = '';
        let endDatePlaceholder = '';

        if (membershipType === 'duration') {
            membershipDurationPlaceholder =
                selectedMembership.value.membershipDuration + ' ' +
                selectedMembership.value.membershipDurationPeriod;
            startDatePlaceholder = 'N/A';
            endDatePlaceholder = 'N/A';
        } else if (membershipType === 'seasonal') {
            membershipDurationPlaceholder = 'Seasonal';
            startDatePlaceholder = selectedMembership.value.membershipDurationSeasonalStartDate;
            endDatePlaceholder = selectedMembership.value.membershipDurationSeasonalEndDate;
        } else if (membershipType === 'ongoing') {
            membershipDurationPlaceholder = 'Unlimited';
            startDatePlaceholder = 'No start date';
            endDatePlaceholder = 'No end date';
        } else {
            membershipDurationPlaceholder = 'Unknown';
            startDatePlaceholder = 'N/A';
            endDatePlaceholder = 'N/A';
        }

        placeholders = {
            gym_name: selectedGym.value.name,
            member_first_name: form.value.firstName,
            member_last_name: form.value.lastName,
            dob: form.value.dayOfBirth + '/' + form.value.monthOfBirth + '/' + form.value.yearOfBirth,
            address:
                form.value.address + ' ' +
                form.value.address2 + ', ' +
                form.value.city + ', ' +
                form.value.state + ' ' +
                form.value.postcode + ', ' +
                form.value.country,
            phone: form.value.phoneNumber,
            email: form.value.email,
            today_date: new Date(),
            contact_name: form.value.emergencyName,
            contact_phone: form.value.emergencyPhoneNumber,
            // Derived membership placeholders based on the membership data
            membership_duration: membershipDurationPlaceholder,
            start_date: startDatePlaceholder,
            end_date: endDatePlaceholder,
            signup_fee: selectedMembership.value.membershipPaymentSignupFee,
            cancel_fee: selectedMembership.value.membershipDurationCancellationFee,
            membership_title: selectedMembership.value.membershipName,
            membership_fees: selectedMembership.value.membershipPaymentAmount,
            membership_recurrence: selectedMembership.value.membershipPaymentPeriodType,
            membership_late_fee: selectedMembership.value.membershipPaymentLateFee,
            membership_access_days: getAccessDaysLabel(selectedMembership.value.membershipAccessDaysType),
            membership_limit_sessions:
                selectedMembership.value.signaturePad +
                ' per ' +
                selectedMembership.value.membershipAccessSessionsPeriodType,
        };
    }

    // Update viewDocument reactive properties.
    viewDocumentId.value = document.documentId;
    viewDocumentTitle.value = document.documentTitle;
    viewDocumentContent.value = replacePlaceholders(document.documentContent, placeholders);
    viewDocumentSignatureRequired.value = document.signature_required;
    viewDocumentSignatureUrl.value = document.signed_url;
    documentOpen.value = true;
}


function getAccessDaysLabel(rawValue) {
    switch (rawValue) {
        case 'noSat':
            return 'No Saturdays';
        case 'weekend':
            return 'Weekend only';
        case 'weekday':
            return 'Weekdays only';
        case 'unlimited':
            return 'Unlimited';
        default:
            return 'Unknown';
    }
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

const cancelDocumentChanges = async () => {

    documentOpen.value = false; // Close the dialog after saving
};


const saveSignature = async () => {
    if (!viewDocumentSignatureRequired.value) {
        console.log("Signature not required for this document.");
        return;
    }
    if (!signaturePad.value) {
        console.error("Signature pad is not available.");
        return;
    }

    let dataUrl = '';

    if (typeof signaturePad.value.getDataUrl === 'function') {
        // If the component has its own getDataUrl method, we might need to draw a white background manually.
        // First, try to access the canvas.
        const canvas = signaturePad.value.$el.querySelector('canvas');
        if (!canvas) {
            console.error("Unable to locate canvas element inside signature pad component.");
            return;
        }
        const context = canvas.getContext('2d');
        // Save the current state.
        context.save();
        // Set the composite operation to draw behind existing content.
        context.globalCompositeOperation = 'destination-over';
        // Fill the entire canvas with white.
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        // Restore the state.
        context.restore();

        // Now use the component's method if it exists.
        dataUrl = signaturePad.value.getDataUrl("image/jpeg");
    } else {
        const canvas = signaturePad.value.$el.querySelector('canvas');
        if (!canvas) {
            console.error("Unable to locate canvas element inside signature pad component.");
            return;
        }
        const context = canvas.getContext('2d');
        context.save();
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.restore();
        dataUrl = canvas.toDataURL("image/jpeg");
    }

    // Convert the data URL into a Blob.
    const blob = dataURLtoBlob(dataUrl);
    // Convert the Blob to a Base64 string.
    const base64String = await blobToBase64(blob);
    //console.log('base64String', base64String);

    // Create a signature object with the Base64 code (and other metadata)
    const newSignature = {
        documentId: viewDocumentId.value,
        documentTitle: viewDocumentTitle.value,
        documentContent: viewDocumentContent.value,
        signatureBase64: base64String // This is now a string, not a file
    };

    // Save it (update or push)
    const existingIndex = savedSignatures.value.findIndex(sig => sig.documentId === viewDocumentId.value);
    if (existingIndex !== -1) {
        savedSignatures.value.splice(existingIndex, 1, newSignature);
    } else {
        savedSignatures.value.push(newSignature);
    }
    //console.log("Saved Signatures:", savedSignatures.value);

    if (signaturePad.value.clear) {
        signaturePad.value.clear();
    }
    documentOpen.value = false;
    // Handle the success response here, e.g., show a success message or redirect
    alertTitle.value = 'Document signed successfully';
    alertSubtitle.value = 'Please click on Save changes to upload the signed docuement to the cloud';
    alertButton.value = "Sure";
    openDialog();
};

// Helper function to convert a data URL (base64) into a Blob.
function dataURLtoBlob(dataUrl) {
    const arr = dataUrl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : '';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
}

// Helper function to convert a Blob to a Base64 string.
function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}
// Existing property for percentage
const attendanceComparison = computed(() => {
    const sourceArray = membershipFilterFlag.value
        ? attendance.value.membershipMembers
        : attendance.value.allMembers;

    if (!sourceArray) {
        return '0%';
    }

    const gymId = Number(selected.value);
    const gymObj = sourceArray.find(obj => obj.gymId === gymId);

    if (!gymObj) {
        return 'N/A';
    }

    switch (selectedTab.value) {
        case 'Week':
            return gymObj.weekPercentage;
        case 'Month':
            return gymObj.monthPercentage;
        case 'Year':
            return gymObj.yearPercentage;
        default:
            return 'N/A';
    }
});

// New property for the raw counts
const attendanceCount = computed(() => {
    // 1) Decide which data array to use
    const sourceArray = membershipFilterFlag.value
        ? attendance.value.membershipMembers
        : attendance.value.allMembers;

    if (!sourceArray) {
        return 0; // Or some default if data is not loaded yet
    }

    // 2) Find the gym object for the selected gymId
    const gymId = Number(selected.value);
    const gymObj = sourceArray.find(obj => obj.gymId === gymId);

    if (!gymObj) {
        return 0; // If no match found
    }

    // 3) Return the correct count based on selectedTab.value
    switch (selectedTab.value) {
        case 'Week':
            return gymObj.weekCount;
        case 'Month':
            return gymObj.monthCount;
        case 'Year':
            return gymObj.yearCount;
        default:
            return 0;
    }
});

const avgAttendanceCount = computed(() => {
    // 1) Decide which data array to use
    const sourceArray = membershipFilterFlag.value
        ? avgAttendance.value.membershipMembers
        : avgAttendance.value.allMembers;

    if (!sourceArray) {
        return 0; // Or some default if data is not loaded yet
    }

    // 2) Find the gym object for the selected gymId
    const gymId = Number(selected.value);
    const gymObj = sourceArray.find(obj => obj.gymId === gymId);

    if (!gymObj) {
        return 0; // If no match found
    }

    // 3) Return the correct count based on selectedTab.value
    switch (selectedTab.value) {
        case 'Week':
            return gymObj.weekCount;
        case 'Month':
            return gymObj.monthCount;
        case 'Year':
            return gymObj.yearCount;
        default:
            return 0;
    }
});

const avgAttendanceComparison = computed(() => {
    const sourceArray = membershipFilterFlag.value
        ? avgAttendance.value.membershipMembers
        : avgAttendance.value.allMembers;

    if (!sourceArray) {
        return '0%';
    }

    const gymId = Number(selected.value);
    const gymObj = sourceArray.find(obj => obj.gymId === gymId);

    if (!gymObj) {
        return 'N/A';
    }

    switch (selectedTab.value) {
        case 'Week':
            return gymObj.weekPercentage;
        case 'Month':
            return gymObj.monthPercentage;
        case 'Year':
            return gymObj.yearPercentage;
        default:
            return 'N/A';
    }
});


// Include the computed property from above:
const topAttendanceMembers = computed(() => {


    const gymId = Number(selected.value);
    const sourceArray = topAttendence.value.find((obj) => obj.gymId === gymId);


    if (!sourceArray) {
        return [];
    }

    //console.log('sourceArray.value.membershipOnly',sourceArray.membershipOnly)
    const gymObj = membershipFilterFlag.value
        ? sourceArray.membershipOnly
        : sourceArray.allMembers;


    if (!gymObj) {
        return [];
    }

    let topMembers = [];
    switch (selectedTab.value) {
        case 'Week':
            topMembers = gymObj.week || [];
            break;
        case 'Month':
            topMembers = gymObj.month || [];
            break;
        case 'Year':
            topMembers = gymObj.year || [];
            break;
        default:
            topMembers = [];
    }

    return topMembers.slice(0, 3).map((member) => ({
        memberId: member.memberId,
        firstName: member.firstName,
        lastName: member.lastName,
        bookingCount: member.bookingCount,
        minutesAttended: member.minutesAttended,
    }));

});


function goToSend() {
    if (!selectedMembers.value.length) return

    sendMailStore.setSelected([...selectedMembers.value])
    router.push({
        path: "/sendMail"
    })
}

const currentMemberCount = computed(() =>
    gymsMembers.value.filter(m =>
        m.gymId == selected.value && m.membershipId > 0
    ).length
)



function goToAddMember() {

    if (currentMemberCount.value < totalMemberCapacity.value) {
        router.push('/addMember')
    } else {
        const msg = `You’re at ${currentMemberCount.value}/${totalMemberCapacity.value} members.\n` +
            `You’ve reached your capacity. Would you like to upgrade your plan?`
        if (window.confirm(msg)) {
            router.push('/accountUpgrade')
        }
    }
}
</script>

<template>
    <div v-if="loadingOpen"
        class="z-50 fixed top-1 left-1 w-[100vw] h-[100vh] bg-gray-500 bg-opacity-70 flex items-center justify-center">
        <Icon class="z-50 cursor-pointer text-bottom text-white animate-spin" size="200"
            name="material-symbols:circles-ext-outline" />

    </div>

    <div v-if="gymsLoaded">
        <header class="pb-2">
            <h1 class="font-bold font-bold text-3xl ">Members for {{ selectedGym.name }}


            </h1>

            <h5 class="text-gray-400 text-sm italic">Here is the list of all the members in the selected gym</h5>
        </header>
        <main>
            <Tabs default-value="Week" class="space-y-4 mt-3 py-2" v-model="selectedTab">
                <TabsList>
                    <TabsTrigger value="Week">
                        Week
                    </TabsTrigger>
                    <TabsTrigger value="Month">
                        Month
                    </TabsTrigger>
                    <TabsTrigger value="Year">
                        Year
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="Week" class="space-y-4">
                    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Members Joined this {{ selectedTab }}
                                </CardTitle>

                                <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                                    name="material-symbols:person-play-rounded" />
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ membersCount }}
                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': memberCountIncrease.startsWith('+'),
                                        'text-red-700': memberCountIncrease.startsWith('-')
                                    }" class="text-sm font-bold">
                                        {{ memberCountIncrease }}
                                    </span>
                                    Week on week change (from last week)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Attendance This Week
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ attendanceCount }}

                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': attendanceComparison.startsWith('+'),
                                        'text-red-700': attendanceComparison.startsWith('-')
                                    }" class="text-sm font-bold">{{ attendanceComparison }}
                                    </span> Week on week change (from last week)

                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Average Attendance/Class this Week
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <rect width="20" height="14" x="2" y="5" rx="2" />
                                    <path d="M2 10h20" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ avgAttendanceCount }}

                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': avgAttendanceComparison.startsWith('+'),
                                        'text-red-700': avgAttendanceComparison.startsWith('-')
                                    }" class="text-sm font-bold">
                                        {{ avgAttendanceComparison }}
                                    </span>

                                    Week on week change (from last week)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Most Active Students this Week
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    <div v-if="topAttendanceMembers.length === 0" class="text-sm">
                                        No attendees this week
                                    </div>
                                    <div v-else>
                                        <div v-for="(member, index) in topAttendanceMembers" :key="member.memberId"
                                            :class="index === 0 ? 'text-sm font-bold' : 'text-xs font-normal'"
                                            class="flex items-center mb-1">

                                            <Icon
                                                :name="index === 0 ? 'material-symbols:trophy' : 'material-symbols:trophy-outline'"
                                                :size="20" :class="index === 0 ? 'text-yellow-600' : ''" class="mr-1" />

                                            <span>
                                                {{ member.firstName }} {{ member.lastName }} ({{ member.bookingCount }})
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                </TabsContent>

                <TabsContent value="Month" class="space-y-4">
                    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Members Joined this {{ selectedTab }}
                                </CardTitle>

                                <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                                    name="material-symbols:person-play-rounded" />
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ membersCount }}
                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': memberCountIncrease.startsWith('+'),
                                        'text-red-700': memberCountIncrease.startsWith('-')
                                    }" class="text-sm font-bold">
                                        {{ memberCountIncrease }}
                                    </span>
                                    Month on month (from last month)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Attendance This Month
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ attendanceCount }}

                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': attendanceComparison.startsWith('+'),
                                        'text-red-700': attendanceComparison.startsWith('-')
                                    }" class="text-sm font-bold">{{ attendanceComparison }}
                                    </span>
                                    Month on month (from last month)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Average Attendance/Class this Month
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <rect width="20" height="14" x="2" y="5" rx="2" />
                                    <path d="M2 10h20" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ avgAttendanceCount }}

                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': avgAttendanceComparison.startsWith('+'),
                                        'text-red-700': avgAttendanceComparison.startsWith('-')
                                    }" class="text-sm font-bold">
                                        {{ avgAttendanceComparison }}
                                    </span>
                                    Month on month (from last month)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Most Active Students this Month
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    <div v-if="topAttendanceMembers.length === 0" class="text-sm">
                                        No attendees this month
                                    </div>
                                    <div v-else>
                                        <div v-for="(member, index) in topAttendanceMembers" :key="member.memberId"
                                            :class="index === 0 ? 'text-sm font-bold' : 'text-xs font-normal'"
                                            class="flex items-center mb-1">

                                            <Icon
                                                :name="index === 0 ? 'material-symbols:trophy' : 'material-symbols:trophy-outline'"
                                                :size="20" :class="index === 0 ? 'text-yellow-600' : ''" class="mr-1" />

                                            <span>
                                                {{ member.firstName }} {{ member.lastName }} ({{ member.bookingCount }})
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                </TabsContent>

                <TabsContent value="Year" class="space-y-4">
                    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Members Joined this {{ selectedTab }}
                                </CardTitle>

                                <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                                    name="material-symbols:person-play-rounded" />
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ membersCount }}
                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': memberCountIncrease.startsWith('+'),
                                        'text-red-700': memberCountIncrease.startsWith('-')
                                    }" class="text-sm font-bold">
                                        {{ memberCountIncrease }}
                                    </span>
                                    from last year (Last year from the start of the year till now)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Attendance This Year
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ attendanceCount }}

                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': attendanceComparison.startsWith('+'),
                                        'text-red-700': attendanceComparison.startsWith('-')
                                    }" class="text-sm font-bold">{{ attendanceComparison }}
                                    </span>
                                    from last year (Last year from the start of the year till now)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Average Attendance/Class this Year
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <rect width="20" height="14" x="2" y="5" rx="2" />
                                    <path d="M2 10h20" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    {{ avgAttendanceCount }}

                                </div>
                                <p class="text-xs text-muted-foreground">
                                    <span :class="{
                                        'text-green-800': avgAttendanceComparison.startsWith('+'),
                                        'text-red-700': avgAttendanceComparison.startsWith('-')
                                    }" class="text-sm font-bold">
                                        {{ avgAttendanceComparison }}
                                    </span>
                                    from last year (Last year from the start of the year till now)
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle class="text-xs font-medium">
                                    Most Active Student this Year
                                </CardTitle>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                    class="h-4 w-4 text-muted-foreground">
                                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                                </svg>
                            </CardHeader>
                            <CardContent>
                                <div class="text-2xl font-bold">
                                    <div v-if="topAttendanceMembers.length === 0" class="text-sm">
                                        No attendees this year
                                    </div>
                                    <div v-else>
                                        <div v-for="(member, index) in topAttendanceMembers" :key="member.memberId"
                                            :class="index === 0 ? 'text-sm font-bold' : 'text-xs font-normal'"
                                            class="flex items-center mb-1">

                                            <Icon
                                                :name="index === 0 ? 'material-symbols:trophy' : 'material-symbols:trophy-outline'"
                                                :size="20" :class="index === 0 ? 'text-yellow-600' : ''" class="mr-1" />

                                            <span>
                                                {{ member.firstName }} {{ member.lastName }} ({{ member.bookingCount }})
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                </TabsContent>


            </Tabs>
            <div class="flex items-center  flex-wrap gap-2">
                <div class="relative max-w-xs mt-2">
                    <!-- Search icon inside the input -->
                    <Icon name="material-symbols:search-rounded" size="20"
                        class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none" />
                    <!-- Input with extra left padding -->
                    <Input v-model="filterText" type="text" placeholder="Type here to filter!"
                        class="w-full pl-10 pr-3 py-2 border rounded" />
                </div>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button @click="goToAddMember"
                                class="mt-2 p-2 rounded bg-green-700 hover:bg-green-900 text-white">
                                + Member
                            </button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p v-if="currentMemberCount >= totalMemberCapacity">Member capacity reached!</p>
                            <p v-else>Add a member</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <NuxtLink href="" class=" ">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger>
                                <Button class="bg-black  align-middle mt-2 p-2 hover:bg-green-900">Invite</Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Invite a member through email!</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </NuxtLink>
                <div class="flex text-xs justify-center items-center  mt-2 font-semibold bg-gray-500 rounded-lg">
                    <span class="text-center text-white">Display Rank for: </span>

                    <select id="programsDropdown" v-model="selectedProgramForRank"
                        class="block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm text-sm">
                        <option v-for="program in selectedGymPrograms" :key="program.programId" :value="program">{{
                            program.programName }}</option>
                    </select>
                </div>
                <div class="rounded-md border  mt-2 text-sm p-2 flex border-gray-300">
                    <h3 class="font-medium">Active memberships only</h3>
                    <Switch class="ml-2" :checked="membershipFilterFlag"
                        @update:checked="membershipFlagHandleChange()" />
                </div>

                <!-- Shadcn Vue Switch -->

            </div>
            <div class="flex items-center py-3 flex-wrap gap-2">
                <Button class="bg-green-800 disabled:opacity-50" :disabled="selectedMembers.length === 0"
                    @click="goToSend">
                    Send Mail
                </Button>
            </div>
            <DataTable :key="dataTableKey" :columns="memberColumns" :data="filteredMembers" />
        </main>
        <Footer />
    </div>
    <Dialog :open="isOpen" @update:open="setOpen">
        <DialogScrollContent class="w-full w-fit sm:max-w-[95vw] p-4 gap-0">
            <DialogHeader class="p-2 pb-0 ">

                <DialogDescription class="text-left ">
                    <DialogTitle class="text-left text-black"> {{ form.firstName }} {{ form.lastName }} details

                    </DialogTitle>
                </DialogDescription>
            </DialogHeader>
            <form>
                <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Personal Information
                </div>
                <div
                    class="grid  lg:grid-cols-12 sm:grid-cols-8 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">
                    <div
                        class="space-y-3 cursor-pointer items-center row-span-3 lg:col-span-4 sm:col-span-4 col-span-1">
                        <Label for="profile_picture">Logo/Profile Picture (click)</Label>
                        <div v-bind="getRootProps()" class="justify-center flex ">
                            <input id="profile_picture" v-bind="getInputProps()" />
                            <img class="rounded-full aspect-square max-w-[188px] " id="profile_picture"
                                :src=member_profile_picture />

                        </div>
                        <p class="text-xs text-gray-400 ">Click to upload a logo or profile picture (not
                            required).
                            Max:10mbs & only images</p>
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-4 col-span-1">
                        <Label for="firstName">First Name</Label>
                        <Input id="firstName" :disabled=!formActivation v-model="form.firstName" placeholder=""
                            required />
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-4 col-span-1">
                        <Label for="lastName">Last Name</Label>
                        <Input id="lastName" :disabled=!formActivation v-model="form.lastName" placeholder=""
                            required />
                    </div>
                    <div class="space-y-2 lg:col-span-2 sm:col-span-4 col-span-1">
                        <Label for="gender">Gender</Label>

                        <Select v-model="form.gender" :disabled=!formActivation>
                            <SelectTrigger class="">
                                <SelectValue placeholder="Select a gender" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>

                                    <SelectItem value="Male">
                                        <Icon class="cursor-pointer  align-middle" size="19" color="green"
                                            name="material-symbols:male" />
                                        Male
                                    </SelectItem>
                                    <SelectItem value="Female">
                                        <Icon class="cursor-pointer  align-middle" size="19" color="green"
                                            name="material-symbols:female" />
                                        Female
                                    </SelectItem>
                                    <SelectItem value="Other">
                                        Other
                                    </SelectItem>

                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-3 col-span-1">
                        <Label for="email">Email</Label>
                        <Input id="email" :disabled=!formActivation v-model="form.email" placeholder="" required />
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-3 col-span-1">
                        <Label for="phoneNumber">Phone Number</Label>
                        <Input id="phoneNumber" :disabled=!formActivation v-model="form.phoneNumber" placeholder=""
                            required />
                    </div>
                    <div class="space-y-2 lg:col-span-2 sm:col-span-2 col-span-1">
                        <Label for="dateOfBirth">DOB</Label>
                        <Input id="dateOfBirth" :disabled=!formActivation v-model="form.dateOfBirth"
                            placeholder="1990-01-01" required />

                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-3 col-span-1">
                        <Label for="emergencyName">Emergency Contact Name</Label>
                        <Input id="emergencyName" :disabled=!formActivation v-model="form.emergencyName"
                            placeholder="" />
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-3 col-span-1">
                        <Label for="emergencyPhoneNumber">Emergency Contact Number</Label>
                        <Input id="emergencyPhoneNumber" :disabled=!formActivation v-model="form.emergencyPhoneNumber"
                            placeholder="" />
                    </div>
                    <div class="space-y-2 lg:col-span-2 sm:col-span-2 col-span-1">
                        <Label for="clothingSize">Cloth Size</Label>
                        <Input id="clothingSize" :disabled=!formActivation v-model="form.clothingSize"
                            placeholder="M" />
                    </div>
                    <div class="space-y-2 row-span-2 lg:col-span-12 sm:col-span-8 col-span-1">
                        <Label for="post">Extra Notes</Label>
                        <Textarea v-model="form.notes" :disabled=!formActivation class="resize-y h-[128px]"
                            placeholder="Any notes for this member" />
                    </div>
                </div>
                <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Address Information
                </div>
                <div
                    class="grid  lg:grid-cols-12 sm:grid-cols-8 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">
                    <div class="space-y-2 lg:col-span-6 sm:col-span-4 col-span-1">
                        <Label for="address">Address Line 1</Label>
                        <Input id="address" :disabled=!formActivation v-model="form.address" placeholder="" required />
                    </div>
                    <div class="space-y-2 lg:col-span-6 sm:col-span-4 col-span-1">
                        <Label for="address2">Address Line 2</Label>
                        <Input id="address2" :disabled=!formActivation v-model="form.address2" placeholder="" />
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-2 col-span-1">
                        <Label for="city">City</Label>
                        <Input id="city" :disabled=!formActivation v-model="form.city" placeholder="" required />
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-2 col-span-1">
                        <Label for="postcode">Postcode</Label>
                        <Input id="postcode" :disabled=!formActivation v-model="form.postcode" placeholder=""
                            required />
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-2 col-span-1">
                        <Label for="state">State</Label>
                        <Input id="state" :disabled=!formActivation v-model="form.state" placeholder="" required />
                    </div>
                    <div class="space-y-2 lg:col-span-3 sm:col-span-2 col-span-1">
                        <Label for="country">Country</Label>
                        <select class="p-1 border rounded w-full" :disabled=!formActivation v-model="form.country">
                            <option v-for="country in sortedCountries" :key="country" :value="country">
                                {{ country }}
                            </option>
                        </select>

                    </div>
                </div>
                <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Membership Information
                </div>
                <div
                    class="grid lg:grid-cols-12 sm:grid-cols-8 grid-cols-1 gap-4  p-6 rounded-md border border-gray-400">
                    <div class="space-y-2 lg:col-span-3 sm:col-span-2 col-span-1">
                        <Label for="membership">Membership</Label>
                        <select id="membership" v-model="form.membershipId" class="mt-1 block w-full pl-3 pr-10 py-2 text-base border
           focus:outline-none focus:ring-indigo-500 focus:border-indigo-500
           sm:text-sm rounded-md" required>
                            <option disabled value="">Select a membership</option>
                            <option value="">None</option>
                            <option v-for="membership in selectedGymMemberships" :key="membership.membershipId"
                                :value="membership.membershipId"
                                :style="{ backgroundColor: membership.membershipColor }">
                                {{ membership.membershipName }}
                            </option>
                        </select>
                    </div>
                    <div v-if="selectedMembership"
                        class="col-span-1 lg:col-span-9 sm:col-span-6 border p-2 rounded-lg border-4 mt-8"
                        :style="{ borderColor: selectedMembership.membershipColor }">
                        <h3 class="text-lg font-bold p-2 w-auto rounded-md text-white flex items-center"
                            :style="{ backgroundColor: membershipBackgroundColor }">
                            <img v-if="selectedMembership.membershipPictureUrl"
                                :src="selectedMembership.membershipPictureUrl"
                                class="rounded-full aspect-square max-w-[28px] max-h-[28px] mr-2" />
                            <div>
                                {{ selectedMembership.membershipName }} <span class="text-sm font-normal italic ">
                                    {{
                                        formatPaymentStructureType(selectedMembership.paymentStructureType) }}
                                </span>
                            </div>
                        </h3>
                        <div class="grid md:grid-cols-8 grid-cols-4">
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:alarm-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium">Type <br>
                                    <span class="font-normal text-sm">{{
                                        selectedMembership.membershipDurationType }}
                                    </span>
                                </p>
                            </div>
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:calendar-month-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium">
                                    Duration <br />
                                    <span class="font-normal text-sm">{{ membershipDurationText }}</span>
                                </p>
                            </div>
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:attach-money-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium">
                                    Amount <br />
                                    <span class="font-normal text-sm">${{
                                        selectedMembership.membershipPaymentAmount
                                    }}</span>
                                </p>
                            </div>
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:local-drink-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium text-xs">
                                    Sign-up fee <span class="font-normal text-sm">${{
                                        selectedMembership.membershipPaymentSignupFee }}</span> <br>
                                    Late fee <span class="font-normal text-sm">${{
                                        selectedMembership.membershipPaymentLateFee }}</span>
                                </p>
                            </div>
                            <div class="md:col-span-8 col-span-4 p-2 w-content items-center ">
                                <div v-for="program in selectedMembership.programs" :key="program.programId">
                                    <div class="font-normal text-sm text-white p-2 rounded-md float-left m-1" :style="{
                                        backgroundColor:
                                            program.programColor === '' ? '#333333' : program.programColor,
                                    }">{{ program.programName }}</div>
                                </div>
                            </div>
                        </div>
                        <!-- Display other membership details as needed -->
                    </div>
                    <div v-else="selectedMembership"
                        class="col-span-1 sm:col-span-9 border p-2 rounded-lg border-4 font-bold text-gray-400 text-center justify-center items-center flex">
                        Select a membership on the left dropdown
                    </div>

                </div>
                <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Rank Information
                </div>
                <div
                    class="gap-4 border p-0 sm:p-6 rounded-md rounded-lg border border-gray-400 space-y-2 text-sm col-span-1 sm:col-span-12 bg-gray-200 sm:bg-white">
                    <!-- Header Row -->
                    <div class="sm:grid-cols-6 hidden sm:grid gap-4 font-medium">
                        <div class="col-span-1">Program</div>
                        <div class="col-span-1 sm:col-span-3">Rank</div>
                        <div class="col-span-1">Display</div>
                        <div class="col-span-1">Reset</div>
                    </div>

                    <!-- Program Rows -->
                    <div v-for="program in selectedGymPrograms" :key="program.programId"
                        class="grid sm:grid-cols-6 grid-cols-1 gap-4 items-center sm:border-0 m-2 sm:m-0 sm:mb-0 mb-8 border-2 p-1 rounded-md bg-white">
                        <!-- Program Name -->

                        <div class="col-span-1 text-white p-2 rounded-md text-center" :style="{
                            backgroundColor:
                                program.programColor === '' ? '#333333' : program.programColor,
                        }">{{ program.programName }}</div>

                        <!-- Rank Dropdown -->
                        <div class="col-span-1 sm:col-span-3">
                            <select v-model="selectedRanks[program.programId]" class="border rounded-md p-2 w-full">
                                <option :value="null">Select Rank</option>
                                <option v-for="rank in program.ranks" :key="rank.rankId" :value="rank.rankId">
                                    {{ rank.name }}
                                </option>
                            </select>
                        </div>
                        <div class="col-span-1  h-full w-full flex items-center">
                            <div v-if="selectedRankMap[program.programId]"
                                class="col-span-1 h-full w-full flex items-center">
                                <div v-if="program.secondaryColorPlacement == 'none' || program.secondaryColorPlacement == null"
                                    class=" flex items-center w-full min-h-[20px] border-black border-solid border-2"
                                    :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                    <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                        class="w-1/12 max-w-[7px] min-h-[20px] ml-1"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                    </div>

                                </div>
                                <div class=" w-full self-center" v-if="program.secondaryColorPlacement == 'bottom'">
                                    <div class="  w-full h-[10px] flex  border-black  border-solid border-l-2 border-r-2 border-t-2 "
                                        :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                        <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                            class="w-1/12 max-w-[7px] h-[9px] ml-1"
                                            :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                        </div>
                                    </div>
                                    <div class="  w-full h-[10px] self-center flex border-black border-black border-solid  border-l-2 border-r-2 border-b-2"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].secondaryColor === 'noColor' ? selectedRankMap[program.programId].color : selectedRankMap[program.programId].secondaryColor }">
                                        <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                            class="w-1/12 max-w-[7px] h-[8px] ml-1"
                                            :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                        </div>

                                    </div>
                                </div>
                                <div class=" w-full  self-center" v-if="program.secondaryColorPlacement == 'middle'">
                                    <div class="  w-full h-[7px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                        <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                            class="w-1/12 max-w-[7px] h-[6px] ml-1"
                                            :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                        </div>

                                    </div>
                                    <div class="  w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].secondaryColor === 'noColor' ? selectedRankMap[program.programId].color : selectedRankMap[program.programId].secondaryColor }">
                                        <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                            class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                            :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                        </div>

                                    </div>
                                    <div class="  w-full h-[7px] self-center  flex border-black border-solid border-l-2 border-r-2 border-b-2"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                        <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                            class="w-1/12 max-w-[7px] h-[5px] ml-1"
                                            :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                        </div>

                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Reset Button -->
                        <div class="col-span-1">
                            <Icon size="25" class="cursor-pointer " :style="{ color: program.programColor }"
                                name="material-symbols:forward-circle-rounded" @click="resetRank(program.programId)" />

                        </div>
                    </div>
                    <div v-if="memberDocuments.length > 0"
                        class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Documents</div>
                    <div v-if="memberDocuments.length > 0"
                        class="gap-4 border p-6 rounded-md border-gray-400 space-y-2 text-sm">
                        <div v-for="document in memberDocuments" :key="document.documentId"
                            class="grid grid-cols-4 text-sm p-2 space-x-6 bg-gray-100 rounded-lg">
                            <div class="col-span-3 items-center flex font-semibold">{{ document.documentTitle }}</div>

                            <div class="flex justify-end space-x-2 col-span-1 items-center">
                                <Icon v-if="document.signed" size="20" class="text-black"
                                    name="material-symbols:check" />
                                <div class="rounded p-2 bg-black text-white cursor-pointer flex items-center gap-1 px-4"
                                    @click="viewDocument(document)">
                                    <!-- Optionally keep the same icon or use different icons based on signature_required -->

                                    <Icon :name="document.signed
                                        ? 'material-symbols:visibility-outline'
                                        : (document.signature_required
                                            ? 'material-symbols:ink-pen'
                                            : 'material-symbols:visibility-outline')" size="20"
                                        class="cursor-pointer" />
                                    <!-- Conditional Text:
             - If document.signed is true, display "View".
             - Otherwise, if signature_required is true, display "Sign"; else, display "View".
        -->
                                    {{ document.signed ? 'View' : (document.signature_required ? 'Sign' : 'View') }}
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
                <div class="space-y-2 col-span-1 sm:col-span-6 text-gray-500 text-sm">
                    ID: {{ selectedMember.memberId }} / Code: {{ selectedMember.code }} / Joined Date:
                    {{
                        selectedMember.joinDate }}
                </div>
            </form>




            <DialogFooter class="pt-6 pt-0">
                <Button class="bg-white text-black border mt-2" @click="cancelChanges">Cancel</Button>
                <Button class="mt-2" :disabled=!formActivation @click="saveChanges">Save changes</Button><br>


            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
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
    <Dialog :open="documentOpen" @update:open="setDocumentOpen">
        <DialogScrollContent class="w-full max-w-[90vw] ">
            <DialogHeader class=" pb-0 flex ">

                <DialogTitle class="font-bold underline text-left">
                    {{ viewDocumentTitle }} <span class="text-gray-300 font-normal text-xs">{{ viewDocumentId }}</span>

                </DialogTitle>
                <DialogDescription class="text-left pb-2">
                </DialogDescription>
            </DialogHeader>
            <div class="grid  overflow-y-auto px-0">
                <div class="flex flex-col justify-between ">

                    <div v-html="viewDocumentContent" />
                </div>
            </div>
            <client-only>
                <!-- If viewDocumentSignatureUrl exists, display the signature image -->
                <template v-if="viewDocumentSignatureUrl">
                    <img :src="viewDocumentSignatureUrl" alt="Signature" class="border rounded-md" />
                </template>
                <!-- Otherwise, if a signature is required, show the signature pad -->
                <VueSignaturePad v-else-if="viewDocumentSignatureRequired" ref="signaturePad" width="100%"
                    height="200px" class="border rounded-md" />
            </client-only>

            <DialogFooter class="py-6 pt-0">
                <!-- Only show the "Signed" button if no signature image exists and a signature is required -->
                <Button v-if="!viewDocumentSignatureUrl && viewDocumentSignatureRequired"
                    class="bg-white text-black border my-2" @click="saveSignature">
                    Signed
                </Button>
                <Button class="bg-white text-black border my-2" @click="cancelDocumentChanges">
                    Close
                </Button>
            </DialogFooter>

        </DialogScrollContent>
    </Dialog>
</template>
