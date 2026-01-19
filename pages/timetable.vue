<script setup>
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { ref, onMounted, nextTick, reactive } from 'vue'
import { fetchPrograms } from '@/utils/getProgramsByUser'
import { fetchInstructors } from '@/utils/getInstructorsByUser'
import { fetchSessions } from '@/utils/sessionUtils'
import { debounce } from 'lodash'; // Install lodash if not installed
import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { sessionInWeekCheck } from '@/utils/sessionUtils'; // Adjust the path as necessary
import { toDate } from 'radix-vue/date'
import moment from 'moment-timezone'
const debugging = false;
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref('')
const sessions = ref('')
const isOpen = ref(false)
const alertOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const programs = ref('')
const gymPrograms = ref('')
const gymSessions = ref('')
const selectedProgram = ref('all')
const sessionLength = ref('')
const sessionHour = ref('06')
const originalStartDayBeforeEdit = ref('')
const sessionMinutes = ref('00')
const selectedSessionProgram = ref('Please Select')
const instructorOpen = ref(false)
const roomOpen = ref(false)
const roomSettingsOpen = ref(false)
const instructors = ref('')
const gymInstructors = ref('')
const gymRooms = ref([])
const deleteOpen = ref(false)
const selectedInstructors = ref('all')
const selectedVisibility = ref('all')
const selectedRoom = ref('all')
const selectedInstructorsForSession = ref([]);
const selectedRoomsForSession = ref([]);
const sessionEndHours = ref('')
const sessionEndMinutes = ref('')
const programInstructors = ref('')
const selectedSessionInstructors = ref([]);
const selectedSessionRooms = ref([]);
const config = useRuntimeConfig()
const sessionDialogTitle = ref('Create Session');
const loadingOpen = ref(false)
const roomName = ref('')
const roomColor = ref('')
const showDeleteForSession = ref(true)
const hoursOfDay = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}`);
const minutesOfHour = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']; // Commonly used minute intervals, or you can use '00' to '59'
const sessionDialogSubtitle = ref('Create a session slot on your timetable (You can drag to other days of the week to duplicate)');
const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const daysOfWeekNumber = {
    'Sun': 0,
    'Mon': 1,
    'Tue': 2,
    'Wed': 3,
    'Thu': 4,
    'Fri': 5,
    'Sat': 6,
};
const weekOffset = ref(0); // 0 for current week, -1 for previous week, +1 for next week
const daySessions = ref({
    Sun: [],
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
});
const selectedSessionStartDate = ref()

const openDialog = () => {
    alertOpen.value = true
}
const closeDialog = () => {
    alertOpen.value = false
}
const handleConfirm = () => {
    closeDialog()
}

function isToday(date) {

    const tz = selectedGym.value.timezone || 'UTC'
    const mDate = moment(date).format('YYYY-MM-DD')
    // compute “today” in the gym’s timezone
    const mNow = moment().tz(tz).format('YYYY-MM-DD')

    //   console.log('date',date)
    //   console.log('tz',tz)
    //   console.log('mDate',mDate)
    //   console.log('mNow',mNow)
    //   console.log('mDate.isSame(mNow', mDate === mNow)
    return mDate === mNow
}


function isTodayOrFuture(index) {
    // Calculate the date for the current day
    const tz = selectedGym.value.timezone || 'UTC'
    const currentDate = new Date(startOfWeek.value);
    currentDate.setDate(currentDate.getDate() + index);
    currentDate.setHours(0, 0, 0, 0); // Normalize time to midnight

    // Get today's date
    const today = moment().tz(tz).format('YYYY-MM-DD')

    //console.log('currentDate',currentDate)
    const currentDateM = moment(currentDate).format('YYYY-MM-DD')
    // Compare the dates
    return currentDateM >= today;
}

function calculateWeekDates(offset = 0, tz = 'UTC') {
    const now = moment().tz(tz)
    const monday = now.clone().startOf('isoWeek').add(offset, 'weeks').startOf('day')
    const sunday = monday.clone().endOf('isoWeek').endOf('day')
    return {
        monday: monday.toDate(),
        sunday: sunday.toDate(),
    }
}

const weekDates = computed(() => {
    const tz = selectedGym.value?.timezone || 'UTC'
    return calculateWeekDates(weekOffset.value, tz)
})

const startOfWeek = computed(() => weekDates.value.monday)
const endOfWeek = computed(() => weekDates.value.sunday)


const formatDate = (date) => {
    //console.log('date',date)
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString(undefined, options);
};


const previousWeek = () => {
    weekOffset.value -= 1
}
const nextWeek = () => {
    weekOffset.value += 1
}
const resetWeek = () => {
    weekOffset.value = 0
}

const updateWeekDates = () => {

    const dates = calculateWeekDates(weekOffset.value);
    startOfWeek.value = dates.monday;
    endOfWeek.value = dates.sunday;
};



function addDaysToDate(date, numberOfDays) {
    // Create a new Date object to avoid mutating the original date
    const result = new Date(date);
    //   console.log('Type of date:', typeof date);
    // console.log('Value of date:', date);

    // Add the number of days
    result.setDate(result.getDate() + numberOfDays);
    return result;
}


const form = ref({
    sessionName: '',
    sessionProgram: 'Please Select',
    sessionProgramId: '',
    sessionFrequency: 'weekly',
    sessionInstructor: 'Please Select',
    sessionInstructorIds: '',
    sessionColor: '#000000',
    sessionDay: '',
    sessionStartDate: '',
    sessionHours: '06',
    sessionMinutes: '00',
    sessionLength: '',

    sessionEndHours: '',
    sessionEndMinutes: '',
    sessionDescription: '',
    sessionVisibility: 'members',

    sessionCapacityFlag: false,
    sessionCapacity: '0',

    sessionBookingTimeLimitFlag: false,
    sessionBookingTimeLimitMinutes: '0',

    sessionCancelBookingTimeLimitFlag: false,
    sessionCancelBookingTimeLimitMinutes: '0',

    sessionCheckInUnbookedFlag: false,
    sessionCheckInCodeFlag: false,

    gymId: null,

})
const loadGym = async () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const [receivedGyms, receivedPrograms, receivedInstructors, receivedSessions] = await Promise.all([
            fetchGymsInfo(token),
            fetchPrograms(token),
            fetchInstructors(token),
            fetchSessions(token)
        ]);

        if (!receivedGyms.success) {
            localStorage.removeItem('token');
            router.push('/login');
        } else if (!receivedGyms.data.length) {
            router.push('/addGym');
        } else {
            gyms.value = receivedGyms.data;
            programs.value = receivedPrograms.data;
            instructors.value = receivedInstructors.data;

            // No need to call fetchSessions again
            if (receivedSessions.success && receivedSessions.data && Array.isArray(receivedSessions.data.sessions)) {
                sessions.value = receivedSessions.data;
                gymSessions.value = sessions.value.sessions.filter(session => session.gymId == selected.value);
                //console.log('all sesisons', gymSessions.value)
                filterSessionsByDay();
            } else {
                gymSessions.value = []; // Set gymSessions to an empty array
                console.log("No sessions found or sessions is not available.");
            }
            //console.log('gymSessions',gymSessions)
            gymPrograms.value = programs.value.programsWithImageUrls.filter(program => program.gymId == selected.value);
            gymInstructors.value = instructors.value.instructors.filter(instructor => instructor.gymId == selected.value);

            selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value);

            //console.log("gymz here",selectedGym.value)
            gymRooms.value = selectedGym.value.rooms
            gymRooms.value = gymRooms.value.map((room) => ({
                ...room,
                isEditing: false,
                originalName: room.roomName,
                originalColor: room.roomColor,
            }));
        }

        gymsLoaded.value = true
    } catch (err) {
        error.value = err.message;
        console.error("Error loading gym data:", error.value);
    }
};
const filterSessionsByDay = () => {
    if (!gymSessions.value) return;

    // Clear existing sessions for each day
    Object.keys(daySessions.value).forEach(day => {
        daySessions.value[day] = [];
    });

    gymSessions.value.forEach(session => {
        const sessionDay = session.sessionDay;
        if (daySessions.value[sessionDay]) {
            // Insert each session in the correct position based on start and end times
            let index = daySessions.value[sessionDay].findIndex(currentSession => {
                return (session.sessionStartHour < currentSession.sessionStartHour) ||
                    (session.sessionStartHour === currentSession.sessionStartHour && session.sessionStartMinutes < currentSession.sessionStartMinutes);
            });
            if (index === -1) {
                daySessions.value[sessionDay].push(session); // Push to end if no earlier session
            } else {
                daySessions.value[sessionDay].splice(index, 0, session); // Insert at correct position
            }
        }
    });
};

// Call this function once the gymSession data is available or updated
watch(() => gymSessions.value, (newSessions) => {
    if (newSessions) {
        filterSessionsByDay();
    }
});

onMounted(async () => {
    if (selected.value === '0') {
        reloadNuxtApp({
            path: '/dashboard',
            ttl: 1000, // default 10000
        })
        return
    }
    await nextTick()
    await loadGym()
})

// 2) watch handles all the updates when `selected` changes
watch(
    selected,
    (newValue) => {
        gymsLoaded.value = false

        // bail early on the special cases
        if (newValue === 'a' || newValue === 0) {
            return
        }

        // for any real gym index…
        if (gyms.value) {
            selectedGym.value = gyms.value.find(g => g.gymId == newValue)
            gymsLoaded.value = true

            // pull in related data
            gymPrograms.value = programs.value.programsWithImageUrls.filter(
                p => p.gymId == newValue
            )
            gymInstructors.value = instructors.value.instructors.filter(
                i => i.gymId == newValue
            )
            gymSessions.value =
                sessions.value && sessions.value.sessions
                    ? sessions.value.sessions.filter(s => s.gymId == newValue)
                    : []

            resetFilters()
        }
    },
    { immediate: true }
)

const addSession = (day, index, startOfWeek) => {
    //console.log("dayn indx", day, index)
    showDeleteForSession.value = false
    //console.log("sesions",formatDate(addDaysToDate(startOfWeek, index)))
    //console.log("sesion2s",df.format(toDate(selectedSessionStartDate)))
    //selectedSessionStartDate.value = df.format((formatDate((startOfWeek))))
    //console.log("startOfWeek",formatDate(addDaysToDate(startOfWeek,index)))
    sessionDialogTitle.value = 'Create Session';
    sessionDialogSubtitle.value = 'Create a session slot on your timetable (You can drag to other days of the week to duplicate)';
    form.value = {
        sessionId: null,
        sessionName: '',
        sessionProgram: 'Please Select',
        sessionFrequency: 'weekly',
        sessionProgramId: '',
        sessionInstructor: 'Please Select',
        sessionInstructorIds: '',
        sessionColor: '#000000',
        sessionDay: '',
        sessionHours: '06',
        sessionMinutes: '00',
        sessionLength: '',
        sessionStartDate: formatDate(addDaysToDate(startOfWeek, index)),
        sessionEndHours: '',
        sessionEndMinutes: '',
        sessionDescription: '',
        sessionVisibility: 'members',
        sessionCapacityFlag: false,
        sessionCapacity: '0',
        sessionBookingTimeLimitFlag: false,
        sessionBookingTimeLimitMinutes: '0',
        sessionCancelBookingTimeLimitFlag: false,
        sessionCancelBookingTimeLimitMinutes: '0',
        sessionCheckInUnbookedFlag: false,
        sessionCheckInCodeFlag: false,
        gymId: null,
    };

    selectedInstructorsForSession.value = [];
    selectedRoomsForSession.value = [];
    sessionLength.value = [];
    sessionHour.value = '06',
        sessionMinutes.value = '00',
        selectedSessionProgram.value = 'Please Select';
    form.value.sessionDay = day;
    isOpen.value = true;

}
const setOpen = (value) => {
    isOpen.value = value;
};

const deleteIsOpen = (value) => {
    deleteOpen.value = value;
};
const roomIsOpen = (value) => {
    roomSettingsOpen.value = value;
};
const cancelChanges = async () => {
    // Logic for saving changes
    isOpen.value = false; // Close the dialog after saving
};

const toggleDropdown = () => {
    instructorOpen.value = !instructorOpen.value;
};

const toggleDropdownRoom = () => {
    roomOpen.value = !roomOpen.value;
};

const toggleRoomSettings = () => {
    roomSettingsOpen.value = !roomSettingsOpen.value;
};

const selectedNames = computed(() => {
    return selectedInstructorsForSession.value.map(id => {
        const instructor = gymInstructors.value.find(instr => instr.instructorId === id);
        return instructor ? instructor.instructorFirstName : '';
    });
});

const selectedRooms = computed(() => {
    return selectedRoomsForSession.value.map(id => {
        const room = gymRooms.value.find(room => room.roomId === id);
        return room ? room.roomName : '';
    });
});

const handleSessionProgram = (programId) => {
    form.value.programName = gymPrograms.value.find(prog => prog.programId == programId).programName
    if (form.value.sessionId == null) {
        form.value.sessionColor = gymPrograms.value.find(prog => prog.programId == programId).programColor
    } else if (form.value.sessionId != null) {

    }
    form.value.sessionProgramId = programId
    // console.log("seshco", form.value.sessionColor)
}

// Watch for changes in selectedProgram and trigger the function
watch(selectedSessionProgram, (newProgram) => {
    //console.log('selectedprog', selectedSessionProgram)
    programInstructors.value = selectedSessionProgram.value.instructors
    if (newProgram && newProgram.programId) {
        handleSessionProgram(newProgram.programId);
    }
});

watch(sessionLength, (newValue) => {
    form.value.sessionLength = newValue

    sessionEndHours.value = calculateEndHour(form.value.sessionHours, form.value.sessionMinutes, form.value.sessionLength);
    sessionEndMinutes.value = calculateEndMinutes(form.value.sessionHours, form.value.sessionMinutes, form.value.sessionLength);
});

watch(sessionHour, (newValue) => {
    form.value.sessionHours = newValue

    sessionEndHours.value = calculateEndHour(form.value.sessionHours, form.value.sessionMinutes, form.value.sessionLength);
    sessionEndMinutes.value = calculateEndMinutes(form.value.sessionHours, form.value.sessionMinutes, form.value.sessionLength);
    //console.log('endtimz', sessionEndHours.value , sessionEndMinutes.value)

});
watch(sessionMinutes, (newValue) => {
    form.value.sessionMinutes = newValue

    sessionEndHours.value = calculateEndHour(form.value.sessionHours, form.value.sessionMinutes, form.value.sessionLength);
    sessionEndMinutes.value = calculateEndMinutes(form.value.sessionHours, form.value.sessionMinutes, form.value.sessionLength);
    //console.log('endtimz', sessionEndHours.value , sessionEndMinutes.value)
});

watch(selectedInstructorsForSession, (newValues) => {
    form.sessionInstructorIds = newValues
    selectedSessionInstructors.value = gymInstructors.value.filter(instructor =>
        selectedInstructorsForSession.value.includes(instructor.instructorId)
    );
});


watch(selectedRoomsForSession, (newValues) => {

    form.sessionRoomIds = newValues
    selectedSessionRooms.value = gymRooms.value.filter(room =>
        selectedRoomsForSession.value.includes(room.roomId)
    );
});

function calculateEndHour(startHour, startMinutes, durationInMinutes) {
    // Convert start time to minutes

    let startTimeInMinutes = parseInt(startHour) * 60 + parseInt(startMinutes);

    // Calculate end time in minutes
    let endTimeInMinutes = startTimeInMinutes + durationInMinutes;

    // Calculate the hour and minutes for the end time
    let endHour = Math.floor(endTimeInMinutes / 60) % 24; // Use modulo 24 to handle day wrapping
    let endMinutes = endTimeInMinutes % 60;

    // Format hour and minutes to be two digits (e.g., "09:00")
    endHour = endHour.toString().padStart(2, '0');
    endMinutes = endMinutes.toString().padStart(2, '0');

    return endHour;
}

async function addRoom(newRoomName, newRoomColor) {
    // Convert start time to minutes
    //console.log('roominfos', newRoomName, newRoomColor)
    try {
        // Retrieve the token from localStorage
        const token = localStorage.getItem('token');
        if (!token) {
            // Redirect to login if not authenticated
            router.push('/login');
            return;
        }

        // Get the gymId from selectedGym
        const roomGymId = selectedGym.value?.gymId;
        if (!roomGymId) {
            error.value = 'No gym selected.';
            return;
        }

        // Prepare the data to send
        const requestData = {
            roomName: newRoomName,
            roomColor: newRoomColor,
            gymId: roomGymId,
        };

        // Send the POST request to the backend
        const response = await fetch(`${config.public.API_BASE_URL}/room/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(requestData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to create room.');
        }

        const responseData = await response.json();

        // Handle successful response
        // Add the new room to your rooms list
        //console.log('resproom', responseData)
        gymRooms.value = responseData.rooms;
        gymRooms.value = gymRooms.value.map((room) => ({
            ...room,
            isEditing: false,
            originalName: room.roomName,
            originalColor: room.roomColor,
        }));
        // Reset the form fields
        roomName.value = '';
        roomColor.value = '#000000'; // Reset to default color

        // Optionally, display a success message
        alert('Room created successfully.');
    } catch (err) {
        console.error('Error creating room:', err);
        error.value = err.message || 'An error occurred while creating the room.';
    }

}

function calculateEndMinutes(startHour, startMinutes, durationInMinutes) {
    // Convert start time to minutes

    let startTimeInMinutes = parseInt(startHour) * 60 + parseInt(startMinutes);

    // Calculate end time in minutes
    let endTimeInMinutes = startTimeInMinutes + durationInMinutes;

    // Calculate the hour and minutes for the end time
    let endHour = Math.floor(endTimeInMinutes / 60) % 24; // Use modulo 24 to handle day wrapping
    let endMinutes = endTimeInMinutes % 60;

    // Format hour and minutes to be two digits (e.g., "09:00")
    endHour = endHour.toString().padStart(2, '0');
    endMinutes = endMinutes.toString().padStart(2, '0');

    return endMinutes;
}

const capitalizeFirstLetter = (str) => {
    if (!str) return '';
    return str.charAt(0).toUpperCase();
}

const submitForm = async () => {

    if (!form.value.sessionProgramId || form.value.sessionProgramId === 'Please Select') {
        alertTitle.value = 'Please select a Program!'
        alertSubtitle.value = 'This is compulsory for a session!'
        alertButton.value = "Ok"
        openDialog();
        return;
    }

    // Validate if session length is provided
    if (!form.value.sessionLength || form.value.sessionLength == '') {

        alertTitle.value = 'Please provide a duration for the session'
        alertSubtitle.value = 'This is compulsory for a session!'
        alertButton.value = "Ok"
        openDialog();
        return;
    }
    try {
        // Add form validation logic here if needed

        // Call the function to handle form save logic
        //console.log("seshidt",form.value.sessionId)
        if (form.value.sessionId == null) {
            await createSession();
        } else if (form.value.sessionId != null) {
            //console.log('update nat kreate')
            await updateSession();
        }

        //console.log('Form submitted successfully', form.value);
    } catch (error) {
        console.error('Error submitting form:', error);
    }
};

const createSession = async () => {
    //console.log("submitted")
    error.value = '' // Reset error message

    try {
        const token = localStorage.getItem('token')
        if (!token) {
            router.push('/login')
            return
        }
        //console.log('cappasity',form.value.sessionCapacity)

        //console.log('ent hrz',sessionEndHours.value)
        const formData = new FormData()
        formData.append('sessionName', form.value.sessionName);
        formData.append('sessionProgramId', form.value.sessionProgramId);
        formData.append('sessionCapacity', form.value.sessionCapacity);
        formData.append('sessionColor', form.value.sessionColor);
        formData.append('sessionDay', form.value.sessionDay);
        formData.append('sessionStartHour', form.value.sessionHours);
        formData.append('sessionStartMinutes', form.value.sessionMinutes);
        formData.append('sessionStartDate', form.value.sessionStartDate);
        formData.append('sessionLength', form.value.sessionLength);
        formData.append('sessionFrequency', form.value.sessionFrequency);
        formData.append('sessionEndHour', sessionEndHours.value);
        formData.append('sessionEndMinutes', sessionEndMinutes.value);
        formData.append('sessionDescription', form.value.sessionDescription);
        formData.append('sessionVisibility', form.value.sessionVisibility);
        formData.append('sessionCapacityFlag', form.value.sessionCapacityFlag);
        formData.append('sessionBookingTimeLimitFlag', form.value.sessionBookingTimeLimitFlag);
        formData.append('sessionBookingTimeLimitMinutes', form.value.sessionBookingTimeLimitMinutes);
        formData.append('sessionCancelBookingTimeLimitFlag', form.value.sessionCancelBookingTimeLimitFlag);
        formData.append('sessionCancelBookingTimeLimitMinutes', form.value.sessionCancelBookingTimeLimitMinutes);
        formData.append('sessionCheckInUnbookedFlag', form.value.sessionCheckInUnbookedFlag);
        formData.append('sessionCheckInCodeFlag', form.value.sessionCheckInCodeFlag);




        formData.append('gymId', selectedGym.value.gymId);
        // console.log('sesh instuck',form.sessionInstructorIds)
        if (Array.isArray(form.sessionInstructorIds)) {
            formData.append('sessionInstructorIds', JSON.stringify(form.sessionInstructorIds))
            //console.log('isntructor ids in form',JSON.stringify(form.instructorIds))
        } else {
            console.log('error, instructors need to be in an array')
        }
        //console.log('sessionsrooms',form.sessionRoomIds)
        if (Array.isArray(form.sessionRoomIds)) {
            formData.append('sessionRoomIds', JSON.stringify(form.sessionRoomIds))
            //console.log('isntructor ids in form',JSON.stringify(form.instructorIds))
        } else {
            console.log('error, instructors need to be in an array')
        }
        //console.log("formData", formData)
        console.log('formData',formData)
        const response = await $fetch(`${config.public.API_BASE_URL}/session/create`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });
        //console.log(response);
        alertTitle.value = 'You just added a new session!'
        alertSubtitle.value = 'Congrats now continue making more!'
        alertButton.value = "Ok"
        openDialog();
        isOpen.value = false; // Close the dialog after saving
        const receivedSessions = await fetchSessions(token)
        sessions.value = receivedSessions.data
        gymSessions.value = sessions.value.sessions.filter(session => session.gymId == selected.value)
       
        filterSessions();
        form.value = {
            sessionId: null,
            sessionName: '',
            sessionProgram: 'Please Select',
            sessionProgramId: '',
            sessionInstructor: 'Please Select',
            sessionInstructorIds: '',
            sessionColor: '#000000',
            sessionStartDate: '',
            sessionDay: '',
            sessionFrequency: 'weekly',
            sessionHours: '06',
            sessionMinutes: '00',
            sessionLength: '',
            sessionEndHours: '',
            sessionEndMinutes: '',
            sessionDescription: '',
            sessionVisibility: 'members',
            sessionCapacityFlag: false,
            sessionBookingTimeLimitFlag: false,
            sessionBookingTimeLimitMinutes: '0',
            sessionCancelBookingTimeLimitFlag: false,
            sessionCancelBookingTimeLimitMinutes: '0',
            sessionCheckInUnbookedFlag: false,
            sessionCheckInCodeFlag: false,
            sessionCapacity: '0',
            gymId: null,
        };

        selectedInstructorsForSession.value = [];
        selectedRoomsForSession.value = [];
        sessionLength.value = [];
        //console.log('test seshs hou',sessionHour.value)
        sessionHour.value = '06';
        //console.log('test seshs hou2',sessionHour.value)
        sessionMinutes.value = '30';
        selectedSessionProgram.value = 'Please Select';
    } catch (err) {
        error.value = err.message
    }
}
const editSession = (sessionId) => {
    showDeleteForSession.value = true;
    sessionDialogTitle.value = 'Edit Session';
    sessionDialogSubtitle.value = 'Edit this session slot on your timetable (You can drag to other days of the week to duplicate)';

    const session = gymSessions.value.find((s) => s.sessionId === sessionId);


    // console.log("sesions raw",parseDate(session.sessionStartDate))
    // console.log("sesions",new CalendarDate(session.sessionStartDate))
    // console.log('editsessiosnnow',selectedSessionStartDate)
    // console.log("sesion2s",df.format(toDate(selectedSessionStartDate.value)))
    selectedSessionStartDate.value = parseDate(session.sessionStartDate)
    originalStartDayBeforeEdit.value = session.sessionDay;
    console.log('editsessiosnnow', session)
    if (session) {
        form.value.sessionId = session.sessionId;
        form.value.sessionName = session.sessionName;
        selectedSessionProgram.value = gymPrograms.value.find(prog => prog.programId == session.programId)

        form.value.sessionProgramId = session.programId;
        form.value.sessionColor = session.sessionColor;
        form.value.sessionDay = session.sessionDay;
        form.value.sessionFrequency = session.sessionFrequency;
        form.value.sessionStartDate = session.sessionStartDate;
        sessionLength.value = session.sessionLength;
        sessionHour.value = session.sessionStartHour;
        sessionMinutes.value = session.sessionStartMinutes;
        form.value.sessionCapacityFlag = session.sessionCapacityFlag;
        form.value.sessionBookingTimeLimitFlag = session.sessionBookingTimeLimitFlag;
        form.value.sessionBookingTimeLimitMinutes = session.sessionBookingTimeLimitMinutes;

        form.value.sessionCancelBookingTimeLimitFlag = session.sessionCancelBookingTimeLimitFlag;
        form.value.sessionCancelBookingTimeLimitMinutes = session.sessionCancelBookingTimeLimitMinutes;

        form.value.sessionCheckInUnbookedFlag = session.sessionCheckInUnbookedFlag;
        form.value.sessionCheckInCodeFlag = session.sessionCheckInCodeFlag;


        form.value.sessionDescription = session.sessionDescription;
        form.value.sessionVisibility = session.sessionVisibility;
        form.value.sessionCapacity = session.sessionCapacity;
        form.value.gymId = session.gymId;
        selectedInstructorsForSession.value = session.instructors.map(instr => instr.instructorId);
        selectedRoomsForSession.value = session.room.map(room => room.roomId);
        isOpen.value = true; // Open the edit dialog
    }
};

const deleteSession = (sessionId) => {
    deleteOpen.value = true
}

const deleteDayConfirm = async (day) => {
    const userConfirmed = confirm("Are you sure you want to delete all sessions on " + day);
    const token = localStorage.getItem('token')
    //selected.value)
    if (!token) {
        router.push('/login')
        return
    }
    if (userConfirmed) {
        // User clicked OK, proceed with deletion
        try {
            const response = await $fetch(`${config.public.API_BASE_URL}/session/day/${day}/${selected.value}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },

            });


            filterSessions();

        } catch (error) {
            console.error('Error deleting all sessions', error);
        }
    } else {
        // User clicked Cancel, abort deletion
        console.log("Action canceled.");
    }

}

const handleDeleteCancel = async (reason, sessionId, programId, sessionName) => {
    //console.log('prograMIDDd',sessionName)
    const token = localStorage.getItem('token')
    if (!token) {
        router.push('/login')
        return
    }
    if (reason == 'single') {
        try {
            const response = await $fetch(`${config.public.API_BASE_URL}/session/${sessionId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },

            });
            //console.log('Single session deleted:', response);
        } catch (error) {
            console.error('Error deleting single session:', error);
        }
    } else if (reason == 'program') {
        try {
            const response = await $fetch(`${config.public.API_BASE_URL}/session/program/${programId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },

            });
            //console.log('Program sessions deleted:', response);
        } catch (error) {
            console.error('Error deleting programs sessions:', error);
        }
    } else if (reason == 'sameName') {
        try {
            const response = await $fetch(`${config.public.API_BASE_URL}/session/name/${sessionName}/${selected.value}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },

            });
            //console.log('Program sessions deleted:', response);
        } catch (error) {
            console.error('Error deleting programs sessions:', error);
        }
    } else {

    }
    form.value = {
        sessionId: null,
        sessionName: '',
        sessionProgram: 'Please Select',
        sessionProgramId: '',
        sessionInstructor: 'Please Select',
        sessionInstructorIds: '',
        sessionColor: '#000000',
        sessionDay: '',
        sessionStartDate: '',
        sessionHours: '06',
        sessionMinutes: '00',
        sessionLength: '',
        sessionEndHours: '',
        sessionEndMinutes: '',
        sessionDescription: '',
        sessionVisibility: 'members',
        sessionCapacity: '0',
        sessionCapacityFlag: false,
        sessionBookingTimeLimitFlag: false,
        sessionBookingTimeLimitMinutes: '0',
        sessionCancelBookingTimeLimitFlag: false,
        sessionCancelBookingTimeLimitMinutes: '0',
        sessionCheckInUnbookedFlag: false,
        sessionCheckInCodeFlag: false,
        gymId: null,
    };

    selectedInstructorsForSession.value = [];
    selectedRoomsForSession.value = [];
    sessionLength.value = [];
    sessionHour.value = '06';
    sessionMinutes.value = '30';
    selectedSessionProgram.value = 'Please Select';
    //console.log(sessionId)
    deleteOpen.value = false
    isOpen.value = false
    try {
        const receivedSessions = await fetchSessions(token);

        if (receivedSessions.success && receivedSessions.data && Array.isArray(receivedSessions.data.sessions)) {
            // Data is present and sessions is an array, process it
            sessions.value = receivedSessions.data;
            gymSessions.value = sessions.value.sessions.filter(session => session.gymId == selected.value);
        } else if (receivedSessions.data.message === "No sessions found for the user's gyms") {
            // No sessions found, handle accordingly
            gymSessions.value = []; // Set gymSessions to an empty array
            console.log("No sessions found for this gym.");
        } else {
            // Handle any other unexpected cases
            console.error("Unexpected response:", receivedSessions.data);
        }
    } catch (error) {
        console.error("Error fetching sessions:", error.message);
        // Handle the error, for example, by showing a message to the user
        error.value = error.message || "An unexpected error occurred while fetching sessions.";
    }
}

const updateSession = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        router.push('/login');
        return;
    }
    //console.log('originalStartDayBeforeEdit.value', originalStartDayBeforeEdit.value)
    if (originalStartDayBeforeEdit.value != form.value.sessionDay) {
        const originalDayNumber = daysOfWeekNumber[originalStartDayBeforeEdit.value];
        const newDayNumber = daysOfWeekNumber[form.value.sessionDay];
        const dayDifference = newDayNumber - originalDayNumber;
        // Adjust the date
        selectedSessionStartDate.value = addDaysToDate(selectedSessionStartDate.value, dayDifference);
        //console.log('Adjusted the start date');
        //addDaysToDate(selectedSessionStartDate,)
        //console.log('adjust the startdate', selectedSessionStartDate.value)
    } else {

    }
    //console.log("sesion2s", fromDateToString(selectedSessionStartDate))
    //console.log('enthrz', form.value.sessionStartDate)
    const formData = new FormData();
    formData.append('sessionName', form.value.sessionName);
    formData.append('sessionProgramId', form.value.sessionProgramId);
    formData.append('sessionColor', form.value.sessionColor);
    formData.append('sessionDay', form.value.sessionDay);
    formData.append('sessionStartHour', form.value.sessionHours);
    formData.append('sessionStartMinutes', form.value.sessionMinutes);
    formData.append('sessionLength', form.value.sessionLength);
    formData.append('sessionFrequency', form.value.sessionFrequency);
    formData.append('sessionEndHour', sessionEndHours.value);
    formData.append('sessionStartDate', (selectedSessionStartDate.value));
    formData.append('sessionEndMinutes', sessionEndMinutes.value);
    formData.append('sessionDescription', form.value.sessionDescription);
    formData.append('sessionVisibility', form.value.sessionVisibility);
    formData.append('sessionCapacity', form.value.sessionCapacity);
    formData.append('sessionCapacityFlag', form.value.sessionCapacityFlag);
    formData.append('sessionBookingTimeLimitFlag', form.value.sessionBookingTimeLimitFlag);
    formData.append('sessionBookingTimeLimitMinutes', form.value.sessionBookingTimeLimitMinutes);
    formData.append('sessionCancelBookingTimeLimitFlag', form.value.sessionCancelBookingTimeLimitFlag);
    formData.append('sessionCancelBookingTimeLimitMinutes', form.value.sessionCancelBookingTimeLimitMinutes);
    formData.append('sessionCheckInUnbookedFlag', form.value.sessionCheckInUnbookedFlag);
    formData.append('sessionCheckInCodeFlag', form.value.sessionCheckInCodeFlag);
    sessionCheckInCodeFlag
    formData.append('gymId', form.value.gymId);

    if (Array.isArray(form.sessionInstructorIds)) {
        formData.append('sessionInstructorIds', JSON.stringify(form.sessionInstructorIds))
        //console.log('isntructor ids in form',JSON.stringify(form.instructorIds))
    } else {
        console.log('error, instructors need to be in an array')
    }

    if (Array.isArray(form.sessionRoomIds)) {
        formData.append('sessionRoomIds', JSON.stringify(form.sessionRoomIds))
        //console.log('isntructor ids in form',JSON.stringify(form.instructorIds))
    } else {
        console.log('error, instructors need to be in an array')
    }
    // Update session using PUT
    try {
        const response = await $fetch(`${config.public.API_BASE_URL}/session/${form.value.sessionId}`, {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });
        //console.log('Session updated:', response);
        isOpen.value = false;
        const receivedSessions = await fetchSessions(token);
        sessions.value = receivedSessions.data;
        //console.log('updated sesisons return',sessions.value)
        gymSessions.value = sessions.value.sessions.filter(session => session.gymId == selected.value);
        filterSessions();
    } catch (error) {
        // Handle the error
        console.error('Error updating session:', error);

        // You can access the error response data
        if (error.data) {
            // Display an error message to the user
            alert(`Failed to update session: ${error.data.error || error.message}`);
        } else {
            // Generic error message
            alert('An unexpected error occurred while updating the session.');
        }
    }
};
const draggedSession = ref(null);

const onDragStart = (session) => {
    draggedSession.value = session;
};

const onDrop = async (day, sessionStartDate) => {
    //console.log('sessionStartDate',sessionStartDate)
    if (draggedSession.value) {

        const newSession = { ...draggedSession.value, sessionDay: day };

        // Reset the dragged session
        draggedSession.value = null;
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }
        //console.log('enthrz',form.value.sessionEndHours)
        const formData = new FormData();
        formData.append('sessionName', newSession.sessionName);
        formData.append('sessionProgramId', newSession.programId);
        formData.append('sessionColor', newSession.sessionColor);
        formData.append('sessionDay', newSession.sessionDay);
        formData.append('sessionStartHour', newSession.sessionStartHour);
        formData.append('sessionStartMinutes', newSession.sessionStartMinutes);
        formData.append('sessionLength', newSession.sessionLength);
        formData.append('sessionEndHour', newSession.sessionEndHour);
        formData.append('sessionStartDate', formatDate(sessionStartDate));
        formData.append('sessionFrequency', newSession.sessionFrequency);
        formData.append('sessionEndMinutes', newSession.sessionEndMinutes);
        formData.append('sessionDescription', newSession.sessionDescription);
        formData.append('sessionVisibility', newSession.sessionVisibility);
        formData.append('sessionCapacity', newSession.sessionCapacity);
        formData.append('sessionCapacityFlag', newSession.sessionCapacityFlag);
        formData.append('sessionBookingTimeLimitFlag', newSession.sessionBookingTimeLimitFlag);
        formData.append('sessionBookingTimeLimitMinutes', newSession.sessionBookingTimeLimitMinutes);
        formData.append('sessionCancelBookingTimeLimitFlag', newSession.sessionCancelBookingTimeLimitFlag);
        formData.append('sessionCancelBookingTimeLimitMinutes', newSession.sessionCancelBookingTimeLimitMinutes);
        formData.append('sessionCheckInUnbookedFlag', newSession.sessionCheckInUnbookedFlag);
        formData.append('sessionCheckInCodeFlag', newSession.sessionCheckInCodeFlag);

        formData.append('gymId', newSession.gymId);

        if (Array.isArray(newSession.instructors)) {
            const instructorIds = newSession.instructors.map(instructor => instructor.instructorId);
            formData.append('sessionInstructorIds', JSON.stringify(instructorIds))
            //console.log('isntructor ids in form',JSON.stringify(form.instructorIds))
        } else {
            console.log('error, instructors need to be in an array')
        }
        if (Array.isArray(newSession.room
            .filter(room => room.roomId != null)
            .map(room => room.roomId))) {
            formData.append('sessionRoomIds', JSON.stringify(newSession.room
                .filter(room => room.roomId != null)
                .map(room => room.roomId)))
            //console.log('isntructor ids in form',JSON.stringify(form.instructorIds))
        } else {
            console.log('error, instructors need to be in an array')
        }
        //console.log("formData", formData)
        // Use $fetch instead of useFetch since the component is already mounted
        const response = await $fetch(`${config.public.API_BASE_URL}/session/create`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });
        //console.log('Session updated:', response);

        isOpen.value = false;
        filterSessions();
    }
};
watch([selectedProgram, selectedInstructors, selectedVisibility, selectedRoom], () => {

    filterSessions();
});

const resetFilters = () => {
    selectedProgram.value = 'all'
    selectedInstructors.value = 'all'
    selectedVisibility.value = 'all'
    selectedRoom.value = 'all'
}

const filterSessions = debounce(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        router.push('/login');
        return;
    }

    const receivedSessions = await fetchSessions(token);
    //console.log('police', receivedSessions)
    if (receivedSessions.success && receivedSessions.data.sessions) {
        // Data is present, process it
        sessions.value = receivedSessions.data;
        gymSessions.value = sessions.value.sessions.filter(session => session.gymId == selected.value);
    } else if (receivedSessions.data.message === "No sessions found for the user's gyms") {
        // No sessions found, handle accordingly
        gymSessions.value = []; // Set gymSessions to an empty array
        console.log("No sessions found for this gym.");
    } else {
        // Handle any other unexpected cases
        console.error("Unexpected response:", receivedSessions.data);
    }

    if (selectedProgram.value !== 'all') {
        gymSessions.value = gymSessions.value.filter(session => session.programId == selectedProgram.value.programId);
    }

    if (selectedInstructors.value !== 'all') {
        gymSessions.value = gymSessions.value.filter(session => session.instructors.some(instr => instr.instructorId === selectedInstructors.value.instructorId));
    }

    if (selectedVisibility.value !== 'all') {
        gymSessions.value = gymSessions.value.filter(session => session.sessionVisibility === selectedVisibility.value);
    }
    if (selectedRoom.value !== 'all') {
        //console.log('gyim seshs',gymSessions)
        //console.log('sir',selectedRoom)
        gymSessions.value = gymSessions.value.filter(session => session.room.some(room => room.roomId === selectedRoom.value.roomId));
    }


    filterSessionsByDay();
}); // Debounce with 300ms delay

const editRoom = (room) => {
    // Set isEditing to true for the selected room
    room.isEditing = true;
    // Store original values in case of cancellation
    room.originalName = room.roomName;
    room.originalColor = room.roomColor;
};

const cancelEdit = (room) => {
    // Revert to original values
    room.roomName = room.originalName;
    room.roomColor = room.originalColor;
    room.isEditing = false;
};

const deleteRoom = async (roomId) => {
    try {
        const confirmDelete = confirm('Are you sure you want to delete this room?');
        if (!confirmDelete) return;

        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const response = await fetch(
            `${config.public.API_BASE_URL}/room/${roomId}`,
            {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        );

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to delete room.');
        }

        const responseData = await response.json();

        // Update gymRooms after deletion
        gymRooms.value = responseData.rooms.map((r) => ({
            ...r,
            isEditing: false,
        }));

        alert('Room deleted successfully.');
    } catch (err) {
        console.error('Error deleting room:', err);
        error.value = err.message || 'An error occurred while deleting the room.';
    }
};

const updateRoom = async (room) => {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const requestData = {
            roomName: room.roomName,
            roomColor: room.roomColor,
        };

        const response = await fetch(
            `${config.public.API_BASE_URL}/room/${room.roomId}`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(requestData),
            }
        );

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to update room.');
        }

        const responseData = await response.json();

        // Update gymRooms with the response data
        gymRooms.value = responseData.rooms.map((r) => ({
            ...r,
            isEditing: false,
        }));

        alert('Room updated successfully.');
    } catch (err) {
        console.error('Error updating room:', err);
        error.value = err.message || 'An error occurred while updating the room.';
    }
};
const handleSessionCapacityChange = (checked) => {
    form.sessionCapacityFlag = checked
    //console.log("formenrolnmsn", form.sessionCapacityFlag)
}

const handleSessionBookingTimeChange = (checked) => {
    form.sessionBookingTimeLimitFlag = checked
    //console.log("formenrolnmsn", form.sessionCapacityFlag)
}
const handleCancelSessionBookingTimeChange = (checked) => {
    form.sessionCancelBookingTimeLimitFlag = checked
    //console.log("formenrolnmsn", form.sessionCapacityFlag)
}

const frequencies = [
    { label: "One Time", value: "one_time" },
    { label: "Weekly", value: "weekly" },
    { label: "Bi-Weekly", value: "bi_weekly" },
    { label: "Monthly", value: "monthly" },
];


</script>
<template>
    <div v-if="loadingOpen"
        class="z-50 fixed top-1 left-1 w-[100vw] h-[100vh] bg-gray-500 bg-opacity-70 flex items-center justify-center">
        <Icon class="z-50 cursor-pointer text-bottom text-white animate-spin" size="200"
            name="material-symbols:circles-ext-outline" />

    </div>

    <div v-if="gymsLoaded">
        <header class="pb-2 flex">
            <div class="content-end"> <img class="aspect-square max-w-[50px] rounded-full mr-3"
                    v-if="selectedGym.profilePictureUrl" :src="selectedGym.profilePictureUrl"
                    alt="Gym Profile Picture" />


                <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else
                    :src="'../_nuxt/assets/img/blank_dp.png'" alt="Gym Profile Picture" />
            </div>
            <div>
                <h1 class="font-bold font-bold text-3xl capitalize">Timetable for {{ selectedGym.name }}
                    <NuxtLink href="/editGym" class="relative group">
                        <Icon class="z-50 cursor-pointer text-bottom text-gray-500" size="20"
                            name="material-symbols:edit-note" />
                        <div class="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2
           hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap">
                            Edit Gym Information
                            <div class="absolute left-1/2 transform -translate-x-1/2 top-full
             w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                        </div>
                    </NuxtLink>

                </h1>
                <h5 class="text-gray-400 text-sm italic">{{ selectedGym.address + ", " + selectedGym.city + ", " +
                    selectedGym.state
                    + ", " + selectedGym.country }}</h5>
            </div>
        </header>
        <main>
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Filters</div>
            <div class="border rounded-md grid grid-cols-1 md:grid-cols-4">
                <div class="col-span-1 md:col-span-4 flex">
                    <Icon class="text-green-800 cursor-pointer text-green-800 ml-auto mr-1 mt-1" size="22"
                        name="material-symbols:sync" @click="resetFilters()" />
                </div>
                <div class="pb-4 pl-4 pr-4 ml-2 col-span-1">
                    <label for="programsDropdown" class="block text-sm font-medium text-gray-700">Program</label>
                    <select id="programsDropdown" v-model="selectedProgram"
                        class="block w-full p-2 mt-2 border border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm text-sm">
                        <option value="all">All Programs</option>
                        <option v-for="program in gymPrograms" :key="program.programId" :value="program">{{
                            program.programName }}</option>
                    </select>
                </div>
                <div class="pb-4 pl-4 pr-4 ml-2 col-span-1">
                    <label for="instructorsDropdown" class="block text-sm font-medium text-gray-700">Instructors</label>
                    <select id="instructorsDropdown" v-model="selectedInstructors"
                        class="block w-full p-2 mt-2 border border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm text-sm">
                        <option value="all">All Instructors</option>
                        <option v-for="instructor in gymInstructors" :key="instructor.instructorId" :value="instructor">
                            {{
                                instructor.instructorFirstName }} {{
                                instructor.instructorLastName }}</option>
                    </select>
                </div>
                <div class="pb-4 pl-4 pr-4 ml-2 col-span-1">
                    <label for="visibilityDropdown" class="block text-sm font-medium text-gray-700">Visibility</label>
                    <select id="visibilityDropdown" v-model="selectedVisibility"
                        class="block w-full p-2 mt-2 border border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm text-sm">
                        <option value="all">All</option>
                        <option value="members">See only for Members</option>
                        <option value="self">See only for Self</option>
                    </select>
                </div>
                <div class="pb-4 pl-4 pr-4 ml-2 col-span-1">
                    <label for="roomDropdown" class="block text-sm font-medium text-gray-700">Room</label>
                    <select id="roomDropdown" v-model="selectedRoom"
                        class="block w-full p-2 mt-2 border border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm text-sm">
                        <option value="all">All</option>
                        <option v-for="room in gymRooms" :key="room.roomId" :value="room"
                            :style="{ color: room.roomColor }">
                            &#11044; {{ room.roomName }}
                        </option>
                    </select>
                </div>

            </div>
            <div class="border rounded-md grid grid-cols-1 xs:grid-cols-4 md:grid-cols-7 mt-2 ">

                <div class="col-span-1 xs:col-span-4 md:col-span-7 text-sm text-gray-500 italic p-1">You can drag the
                    sessions to other days to duplicate</div>
                <div class="flex align-center justify-center col-span-1 xs:col-span-4 md:col-span-7 items-center">
                    <Icon @click="previousWeek" name="material-symbols:arrow-circle-left-rounded"
                        class="text-black cursor-pointer" size="30" />
                    <div class="date-range text-sm px-4 py-2 border m-1 rounded-full border-black font-semibold">
                        {{ formatDate(startOfWeek) }} - {{ formatDate(endOfWeek) }}
                    </div>
                    <Icon @click="nextWeek" name="material-symbols:arrow-circle-right-rounded"
                        class="text-black  cursor-pointer" size="30" />
                    <Icon @click="resetWeek" name="material-symbols:forward-circle-rounded"
                        class="text-black cursor-pointer" size="30" />
                </div>
                <div v-for="(day, index) in daysOfWeek" :key="index" class="col-span-1">
                    <div :class="[
                        'm-1 text-sm bg-black rounded-md text-white justify-center flex py-1 items-center font-semibold',
                        isToday(addDaysToDate(startOfWeek, index)) ? 'border-2 border-green-500 bg-green-800' : ''
                    ]">
                        {{ day }} <span class="text-xs italic ml-1 font-normal">{{
                            formatDate(addDaysToDate(startOfWeek, index)) }}</span>
                        <div class="self-center pl-5 flex">
                            <Icon class="text-white cursor-pointer ml-auto" size="15"
                                name="material-symbols:delete-forever" @click="deleteDayConfirm(day)" />
                        </div>
                    </div>
                    <div class="min-h-[50px]  flex border rounded-md m-1 text-xs " @dragover.prevent
                        @drop="onDrop(day, addDaysToDate(startOfWeek, index))">
                        <!-- Dynamically display sessions for each day -->
                        <div v-if="daySessions[day].length" class="w-full">
                            <div v-for="(session, sessionIndex) in daySessions[day]" :key="sessionIndex"
                                :style="{ backgroundColor: isBeforeNow(addDaysToDate(startOfWeek, index), session) ? 'gray' : '' }"
                                @click="editSession(session.sessionId)" class="w-full cursor-pointer" draggable="true"
                                @dragstart="onDragStart(session)">
                                <div v-if="sessionInWeekCheck(session, startOfWeek)" class="w-full h-2/3 flex border"
                                    :style="{ borderColor: session.sessionColor }">
                                    <div class="w-1/12  mr-1" :style="{ backgroundColor: session.sessionColor }">
                                        <div class="text-center font-bold text-white text-xs"
                                            :style="{ borderColor: session.sessionColor, backgroundColor: session.sessionColor }">
                                            <span class="relative group">
                                                <span>
                                                    {{ capitalizeFirstLetter(session.sessionVisibility) }}
                                                </span>
                                                <div class="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2
           hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-50">
                                                    Visible to {{ session.sessionVisibility }}
                                                    <div class="absolute left-1/2 transform -translate-x-1/2 top-full
             w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                                                </div>
                                            </span>

                                        </div>
                                    </div>
                                    <div class="w-11/12 text-sm whitespace-nowrap text-ellipsis text-xs">
                                        <div class="flex">
                                            <b class="mr-1 overflow-hidden">{{ session.program.programName }} </b>
                                            <div class="ml-auto">
                                                <div class="float-right flex relative justify-center group">
                                                    <!-- Room Color Dots -->
                                                    <div v-for="room in session.room" :key="room.roomId"
                                                        :style="{ backgroundColor: room.roomColor }"
                                                        class="w-3 h-3 rounded-full ml-[-10px]"></div>

                                                    <!-- Grouped Tooltip -->
                                                    <div class="absolute bottom-full mb-2 right-0 transform
           hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-50">
                                                        {{session.room.map(room => room.roomName).join(', ')}}
                                                        <div class="absolute right-0 transform top-full
             w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                                                    </div>
                                                </div>
                                            </div>

                                        </div>
                                        <div class="text-xs">{{ session.sessionName }}</div>
                                        {{ session.sessionStartHour }}:{{ session.sessionStartMinutes }}-{{
                                            session.sessionEndHour }}:{{
                                            session.sessionEndMinutes }}

                                        <div class="float-right flex relative justify-center group"
                                            aria-label="Instructors: {{ session.instructors.map(instr => instr.instructorFirstName).join(', ') }}"
                                            tabindex="0">
                                            <!-- Instructor Images -->
                                            <div v-for="instructor in session.instructors"
                                                :key="instructor.instructorId" class="flex">
                                                <img :src="instructor.instructorPhotoUrl ? instructor.instructorPhotoUrl : profile_picture"
                                                    alt="Instructor Photo"
                                                    class="max-w-[200%] w-5 h-5 rounded-full ml-[-10px]" />
                                            </div>

                                            <!-- Grouped Tooltip -->
                                            <div class="absolute bottom-full mb-2 right-0 transform
           hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-50">
                                                {{session.instructors.map(instr => instr.instructorFirstName).join(',')
                                                }}
                                                <div class="absolute right-0 transform top-full
             w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            </div>
                        </div>
                        <div v-else class="flex justify-center text-center items-center h-full w-full font-bold mt-1">

                        </div>
                    </div>
                    <div class="min-h-[50px] justify-center flex border rounded-md m-1 cursor-pointer text-xs font-bold mt-1"
                        v-if="isTodayOrFuture(index)" @click="addSession(day, index, startOfWeek)"
                        @drop="onDrop(day, addDaysToDate(startOfWeek, index))" @dragover.prevent>
                        Click to +
                    </div>
                </div>
            </div>
        </main>
        <Footer />
    </div>
    <Dialog :open="isOpen" @update:open="setOpen">
        <DialogScrollContent class="w-full max-w-[90vw] gap-0 ">
            <DialogHeader class="p-6 pb-0 ">
                <DialogTitle class="text-left"> {{ sessionDialogTitle }} for {{
                    form.sessionName }} (This event starts on {{ form.sessionStartDate }})

                </DialogTitle>
                <DialogDescription class="text-left flex">
                    {{ sessionDialogSubtitle }}
                    <Button v-if="showDeleteForSession" class="ml-auto bg-red-800 p-4 hover:bg-red-900" type="button"
                        @click="deleteSession(form.sessionId)">
                        <Icon class="text-white cursor-pointer mr-1" size="17" name="material-symbols:delete-forever" />
                        Delete
                    </Button>
                </DialogDescription>

            </DialogHeader>

            <div class="grid gap-4 py-1 overflow-y-auto px-2 ">
                <div class="flex flex-col justify-between ">
                    <div>
                        <form class="">
                            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Session
                                Information</div>
                            <div
                                class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border p-6 rounded-md border-gray-400 gap-4">
                                <div class="col-span-2">
                                    <Label for="sessionProgramsDropdown"
                                        class="block text-sm font-medium text-gray-700">Program<span
                                            class="text-red-500 ml-1" aria-hidden="true">*</span></Label>
                                    <select id="sessionProgramsDropdown" v-model="selectedSessionProgram"
                                        class="block w-full p-1.5 mt-1 border border-gray-200 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm text-sm">
                                        <option value="Please Select" disabled>Please Select</option>
                                        <option v-for="program in gymPrograms" :key="program.programId"
                                            :value="program">{{
                                                program.programName }}</option>
                                    </select>
                                </div>
                                <div class="col-span-2">

                                    <Label for="">Instructors</Label> <br>
                                    <div class="relative inline-block w-full h-[18px]">
                                        <button @click="toggleDropdown" type="button"
                                            class="text-sm w-full bg-white p-2 h-[36px] border rounded text-left overflow-hidden">
                                            {{ selectedNames.length > 0
                                                ? 'Selected ' + selectedNames.length + ' ' + (selectedNames.length === 1 ?
                                                    'Instructor' :
                                                    'Instructors')
                                                : 'Select Instructors' }}
                                            <Icon class=" float-right" size="15" name="carbon:chevron-sort" />
                                        </button>

                                        <div v-if="instructorOpen"
                                            class="absolute bg-white border rounded shadow mt-1 z-10 w-full dropdown-menu">
                                            <div v-for="instructor in gymInstructors" :key="instructor.instructorId"
                                                class="flex items-center p-2">
                                                <label class="flex items-center w-full cursor-pointer">
                                                    <input type="checkbox" :value="instructor.instructorId"
                                                        v-model="selectedInstructorsForSession" class="mr-2 " />
                                                    <!-- Instructor Image or Default Image -->
                                                    <img :src="instructor.instructorPhotoUrl ? instructor.instructorPhotoUrl : profile_picture"
                                                        alt="Instructor Photo" class="w-5 h-5 rounded-full mr-2" />

                                                    <span>{{ instructor.instructorFirstName }} {{
                                                        instructor.instructorLastName
                                                        }}</span>
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-span-2 ">
                                    <Label for="sessionName">Session Name</Label>
                                    <Input id="sessionName" v-model="form.sessionName" placeholder="name" required />
                                </div>

                                <div class="col-span-2 ">
                                    <Label for="sessionColor">Session Color</Label>
                                    <select v-model="form.sessionColor" id="sessionColor"
                                        class="font-large  w-full text-sm p-1 border rounded-md p-1.5"
                                        :style="{ color: form.sessionColor }">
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

                            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Session
                                Frequency & Time</div>

                            <div
                                class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border p-6 rounded-md border-gray-400 gap-4">
                                <div class="col-span-2 ">
                                    <label for="sessionDay" class="text-sm font-medium">Frequency</label>
                                    <select v-model="form.sessionFrequency" id="sessionFrequency"
                                        class="font-large w-full text-sm p-1 border rounded-md p-1.5">
                                        <option v-for="(frequency, index) in frequencies" :key="index"
                                            :value="frequency.value">
                                            {{ frequency.label }}
                                        </option>

                                    </select>
                                </div>
                                <div class="col-span-2 ">
                                    <label for="sessionDay" class="text-sm font-medium">Day of week</label>
                                    <select v-model="form.sessionDay" id="sessionDay"
                                        class="font-large  w-full text-sm p-1 border rounded-md p-1.5">
                                        <option v-for="(day, index) in daysOfWeek" :key="index" class="">
                                            {{ day }}
                                        </option>

                                    </select>
                                </div>
                                <div class="col-span-2 ">
                                    <label for="" class="text-sm font-medium">Time</label><br>
                                    <div class="flex justify-center">
                                        <select v-model="sessionHour" id="sessionHour" :style="{ direction: 'rtl' }"
                                            class="font-large text-sm p-1 border rounded-md p-1.5 text-right w-2/5">
                                            <option v-for="(hour, index) in hoursOfDay" :key="index" :value="hour">
                                                {{ hour }}
                                            </option>
                                        </select>
                                        <div class="p-1 "> : </div>

                                        <select v-model="sessionMinutes" id="sessionMinutes"
                                            class="font-large text-sm p-1 border rounded-md p-1.5 text-left w-2/5">
                                            <option v-for="(minute, index) in minutesOfHour" :key="index"
                                                :value="minute">
                                                {{ minute }}
                                            </option>
                                        </select>
                                    </div>
                                </div>
                                <div class="col-span-2 text-sm">
                                    <label for="" class="text-sm font-medium">Length of Session</label><span
                                        class="text-red-500 ml-1" aria-hidden="true">*</span><br>
                                    <input id="" type="number" v-model="sessionLength" min="1" max="1439"
                                        class=" border-b border-b-solid border-b-2 w-2/3 p-2 text-right mr-1 text-sm" />
                                    Mins
                                </div>


                            </div>

                            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Extra
                                Information</div>
                            <div
                                class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border p-6 rounded-md border-gray-400 gap-4">
                                <div class="space-y-2 col-span-2">
                                    <div class=" ">
                                        <Label for="">Room </Label>
                                        <div class="inline text-xs cursor-pointer italic text-green-800"
                                            @click="toggleRoomSettings">(Adjust Room Settings)</div>

                                    </div>

                                    <div class="relative inline-block w-full h-[18px]">
                                        <button @click="toggleDropdownRoom" type="button"
                                            class="text-sm w-full bg-white p-2 h-[36px] border rounded text-left overflow-hidden">
                                            {{ selectedRooms.length > 0
                                                ? 'Selected ' + selectedRooms.length + ' ' + (selectedRooms.length === 1 ?
                                                    'Room' :
                                                    'Rooms')
                                                : 'Select Rooms' }}
                                            <Icon class=" float-right" size="15" name="carbon:chevron-sort" />
                                        </button>

                                        <div v-if="roomOpen"
                                            class="absolute bg-white border rounded shadow mt-1 z-10 w-full dropdown-menu">
                                            <div v-for="room in gymRooms" :key="room.roomId"
                                                class="flex items-center p-2">
                                                <label class="flex items-center w-full cursor-pointer">
                                                    <input type="checkbox" :value="room.roomId"
                                                        v-model="selectedRoomsForSession" class="mr-2 " />
                                                    <!-- Instructor Image or Default Image -->

                                                    <span><span :style="{ color: room.roomColor }"> &#11044;</span> {{
                                                        room.roomName }} </span>
                                                </label>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                                <div class="space-y-2 col-span-2   ">
                                    <label for="sessionVisibility" class="text-sm font-medium">Visibility</label><br>
                                    <select v-model="form.sessionVisibility" id="sessionVisibility"
                                        class="block w-full p-1.5 mt-1 border border-gray-200 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm">
                                        <option value="all">Visible to all</option>
                                        <option value="members">Visible to members only (With membership)</option>

                                        <option value="self">Visible to self only</option>
                                    </select>
                                    <p class="text-gray-400 italic text-xs">Member only will show to members with a
                                        membership</p>
                                </div>
                                <div class="h-full col-span-2 space-y-2">
                                    <Label for="sessionCapacityAmount">
                                        Enable Session Capacity
                                    </Label>

                                    <!-- Wrap the entire div in a label -->
                                    <label class="flex p-2 border rounded-md cursor-pointer">
                                        <div class="text-sm font-medium">Toggle</div>
                                        <input type="checkbox" id="sessionCapacityAmount"
                                            v-model="form.sessionCapacityFlag" class="ml-auto mt-0"
                                            @change="handleSessionCapacityChange" aria-readonly />
                                    </label>

                                    <p class="text-gray-400 italic text-xs">
                                        Click the switch to toggle for capacity input
                                    </p>


                                </div>
                                <div v-if="form.sessionCapacityFlag" class="col-span-2 space-y-2 ">
                                    <Label for="sessionCapcityAmount">
                                        Enter Max Capacity</Label>
                                    <Input id="sessionCapcityAmount" type="number" v-model="form.sessionCapacity"
                                        placeholder="1" max='99999' />
                                    <p class="text-gray-400 italic text-xs">Maximum is 99999</p>
                                </div>
                                <div v-else class="md:col-span-2 col-span-2 space-y-2 ">

                                </div>
                            </div>
                            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Booking
                                Limitations</div>
                            <div
                                class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border p-6 rounded-md border-gray-400 gap-4">
                                <div class="h-full col-span-2 space-y-2">
                                    <Label for="sessionBookingTimeLimitFlag">
                                        Enable Booking Time Limit
                                    </Label>

                                    <!-- Wrap the entire div in a label -->
                                    <label class="flex p-2 border rounded-md cursor-pointer">
                                        <div class="text-sm font-medium">Toggle</div>
                                        <input type="checkbox" id="sessionBookingTimeLimitFlag"
                                            v-model="form.sessionBookingTimeLimitFlag" class="ml-auto mt-0"
                                            @change="handleSessionBookingTimeChange" aria-readonly />
                                    </label>

                                    <p class="text-gray-400 italic text-xs">
                                        Click the switch to toggle for booking time limit
                                    </p>


                                </div>
                                <div v-if="form.sessionBookingTimeLimitFlag" class="col-span-2 space-y-2 ">
                                    <Label for="sessionBookingTimitTime">
                                        Enter minutes before session start</Label>

                                    <input id="" type="number" v-model="form.sessionBookingTimeLimitMinutes" min="1"
                                        max="9999"
                                        class=" border-b border-b-solid border-b-2 w-2/3 p-2 text-right mr-1 text-sm" />
                                    Mins
                                    <p class="text-gray-400 italic text-xs">The session will be unbookable xx minutes
                                        before it starts</p>
                                </div>

                                <div class="h-full col-span-2 space-y-2">
                                    <Label for="sessionBookingTimeLimitFlag">
                                        Limit Cancel Booking Time
                                    </Label>

                                    <!-- Wrap the entire div in a label -->
                                    <label class="flex p-2 border rounded-md cursor-pointer">
                                        <div class="text-sm font-medium">Toggle</div>
                                        <input type="checkbox" id="sessionCancelBookingTimeLimitFlag"
                                            v-model="form.sessionCancelBookingTimeLimitFlag" class="ml-auto mt-0"
                                            @change="handleCancelSessionBookingTimeChange" aria-readonly />
                                    </label>

                                    <p class="text-gray-400 italic text-xs">
                                        Members can cancel their booking xx minutes before it starts. Maximum 2880
                                        Minutes (48 hours)
                                    </p>

                                </div>
                                <div v-if="form.sessionCancelBookingTimeLimitFlag" class="col-span-2 space-y-2 ">
                                    <Label for="sessionCancelBookingTimeLimitMinutes">
                                        Enter minutes before session start</Label>

                                    <input id="" type="number" v-model="form.sessionCancelBookingTimeLimitMinutes"
                                        min="1" max="2880"
                                        class=" border-b border-b-solid border-b-2 w-2/3 p-2 text-right mr-1 text-sm" />
                                    Mins
                                    <p class="text-gray-400 italic text-xs">The session will not be cancelable xx
                                        minutes before it starts</p>
                                </div>

                            </div>

                            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Check-in
                                Limitations</div>
                            <div
                                class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border p-6 rounded-md border-gray-400 gap-4">
                                <div class="h-full col-span-2 space-y-2">

                                    <Label for="sessionCheckInUnbookedFlag">
                                        No booking required
                                    </Label>

                                    <!-- Wrap the entire div in a label -->
                                    <label class="flex p-2 border rounded-md cursor-pointer">
                                        <div class="text-sm font-medium">Toggle</div>
                                        <input type="checkbox" id="sessionCheckInUnbookedFlag"
                                            v-model="form.sessionCheckInUnbookedFlag" class="ml-auto mt-0"
                                            aria-readonly />
                                    </label>

                                    <p class="text-gray-400 italic text-xs">
                                        This will allow the attendees to go over session capacity as well
                                    </p>
                                </div>
                                <div class="h-full col-span-2 space-y-2">

                                    <Label for="sessionCheckInCodeFlag">
                                        Require check-in code for users
                                    </Label>

                                    <!-- Wrap the entire div in a label -->
                                    <label class="flex p-2 border rounded-md cursor-pointer">
                                        <div class="text-sm font-medium">Toggle</div>
                                        <input type="checkbox" id="sessionCheckInCodeFlag"
                                            v-model="form.sessionCheckInCodeFlag" class="ml-auto mt-0" aria-readonly />
                                    </label>

                                    <p class="text-gray-400 italic text-xs">
                                        By default, they do not need to input code to check in to the class. Unchecked
                                        means they can just select their name to check in
                                    </p>
                                </div>

                            </div>
                            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Optional
                                Extra Notes</div>
                            <div class="grid col-span-2 md:grid-cols-8 gap-4">
                                <div
                                    class="space-y-2 row-span-1 md:col-span-6 col-span-2 border p-6 rounded-md border-gray-400 gap-4">

                                    <Textarea v-model="form.sessionDescription" class="resize-y h-[92px]"
                                        placeholder="Brief description of this session  eg. Yoga helps with body flexibility" />
                                </div>

                                <div class="col-span-2 text-sm space-y-2 border p-2 rounded-md border-gray-400">
                                    <label for="" class="text-sm font-bold">Display</label><br>
                                    <div class="w-full h-auto min-h-[50px] flex border"
                                        :style="{ borderColor: form.sessionColor }">
                                        <div class="w-1/12 h-auto mr-1" :style="{ backgroundColor: form.sessionColor }">
                                            <div class="text-xs h-4 text-center font-bold text-white"
                                                :style="{ borderColor: form.sessionColor, backgroundColor: form.sessionColor }">
                                                <TooltipProvider :delayDuration="100">
                                                    <Tooltip>
                                                        <TooltipTrigger>
                                                            {{ capitalizeFirstLetter(form.sessionVisibility) }}
                                                        </TooltipTrigger>
                                                        <TooltipContent>
                                                            Visible to {{ form.sessionVisibility }}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </div>
                                        </div>
                                        <div
                                            class="w-11/12 h-full text-xs whitespace-nowrap overflow-hidden text-ellipsis">
                                            <div class="flex">
                                                <b class="mr-1">{{ form.programName }} </b>
                                                <div class="ml-auto">
                                                    <div v-for="room in selectedSessionRooms" :key="room.roomId"
                                                        class="float-right flex relative justify-center ">
                                                        <!-- Instructor Image or Default Image -->
                                                        <TooltipProvider :delayDuration="100">
                                                            <Tooltip>
                                                                <TooltipTrigger>
                                                                    <div :style="{ backgroundColor: room.roomColor }"
                                                                        class=" w-3 h-3 rounded-full  ml-[-10px]">

                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    {{selectedSessionRooms.map(room =>
                                                                        room.roomName).join(', ')}}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    </div>
                                                </div>

                                            </div>
                                            <div> {{ form.sessionName }}</div>
                                            {{ form.sessionHours }}:{{ form.sessionMinutes }}
                                            <span v-if="form.sessionLength > 0"> - {{ sessionEndHours }}:{{
                                                sessionEndMinutes }}</span>


                                            <div v-for="instructor in selectedSessionInstructors"
                                                :key="instructor.instructorId"
                                                class="float-right flex relative justify-center">
                                                <!-- Instructor Image or Default Image -->
                                                <TooltipProvider :delayDuration="100">
                                                    <Tooltip>
                                                        <TooltipTrigger>

                                                            <img :src="instructor.instructorPhotoUrl ? instructor.instructorPhotoUrl : profile_picture"
                                                                alt="Instructor Photo"
                                                                class="max-w-[200%] w-5 h-5 rounded-full  ml-[-10px] " />
                                                        </TooltipTrigger>
                                                        <TooltipContent>
                                                            {{ selectedNames.join(', ') }}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </div>
                                        </div>
                                    </div>
                                    <p class="text-gray-400 italic text-xs">You can hover your mouse over the instructor
                                        and
                                        room icons to see their full names</p>
                                </div>
                            </div>
                        </form>

                    </div>
                </div>
            </div>

            <DialogFooter class="p-2 pt-0 mt-4 gap-4">
                <Button class="bg-white text-black border" @click="cancelChanges">Cancel</Button>
                <Button type="submit" @click="submitForm">Submit</Button>
            </DialogFooter>
            <div class="text-xs text-gray-200">
                SessionID: {{ form.sessionId }}
            </div>
        </DialogScrollContent>
    </Dialog>
    <AlertDialog :open="alertOpen">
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

    <Dialog :open="deleteOpen" @update:open="deleteIsOpen">
        <DialogTrigger></DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle class="mb-4">How would you like to delete</DialogTitle>
                <DialogDescription class="flex justify-end items-start flex-col">
                    <Button class="mb-2"
                        @click="handleDeleteCancel('sameName', form.sessionId, form.sessionProgramId, form.sessionName)">Delete
                        all with same
                        name: {{ form.sessionName }}</Button>
                    <Button class="mb-2"
                        @click="handleDeleteCancel('program', form.sessionId, form.sessionProgramId, form.sessionName)">Delete
                        all in the
                        program: {{ form.programName }}</Button>
                    <Button class="mb-2"
                        @click="handleDeleteCancel('single', form.sessionId, form.sessionProgramId, form.sessionName)">Delete
                        this
                        session only</Button>
                    <Button class="mb-2 ml-auto"
                        @click="handleDeleteCancel('cancel', form.sessionId, form.sessionProgramId, form.sessionName)">Cancel</Button>

                </DialogDescription>
            </DialogHeader>
            <DialogFooter>


            </DialogFooter>
        </DialogContent>
    </Dialog>
    <Dialog :open="roomSettingsOpen" @update:open="roomIsOpen">
        <DialogTrigger></DialogTrigger>
        <DialogScrollContent class="w-full max-w-[600px] gap-2 ">
            <DialogHeader>
                <DialogTitle class="mb-4">Adjust Rooms/Spaces</DialogTitle>
            </DialogHeader>
            <DialogDescription class="flex w-full flex-col space-y-2">

                <div class="w-full flex border rounded-md p-2 items-end gap-2">
                    <div class="flex flex-col w-1/3 ">
                        <Label for="roomName" class="text-left text-black">Room Name</Label>
                        <Input id="roomName" v-model="roomName" class="mt-2 w-full inline text-black" />
                    </div>
                    <div class="flex flex-col w-1/3 ">
                        <Label for="roomColor" class="text-left text-black">Room Color</Label>
                        <select v-model="roomColor" id="roomColor"
                            class="font-large w-full text-sm p-1 border rounded-md p-1.5 mt-2"
                            :style="{ color: roomColor }">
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
                    <Button class="inline ml-auto w-1/4 p-1 max-w-[100px] bg-black" @click="addRoom(roomName, roomColor)"
                        :disabled="!roomName.trim()">Add Room</Button>
                </div>
                <div v-for="room in gymRooms" :key="room.roomId"
                    class="w-full flex border rounded-md p-2 items-end gap-2 mt-2">
                    <!-- Room Name Display -->
                    <div class="flex flex-col w-1/3">
                        <Label class="text-left">Room Name</Label>
                        <Input class="mt-2 w-full inline text-black" v-model="room.roomName"
                            :disabled="!room.isEditing" />
                    </div>

                    <!-- Room Color Display -->
                    <div class="flex flex-col w-1/3">
                        <Label class="text-left">Room Color</Label>
                        <select v-model="room.roomColor" class="font-large w-full text-sm border rounded-md p-1.5 mt-2"
                            :style="{ color: room.roomColor }" :disabled="!room.isEditing">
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

                    <!-- Edit and Delete Icons -->
                    <div class="flex w-1/3 items-center ">

                        <!-- Save Button (Visible when editing) -->
                        <Button v-if="room.isEditing" @click="updateRoom(room)" class="mr-2 p-2">
                            Save
                        </Button>

                        <!-- Cancel Button (Visible when editing) -->
                        <Button v-if="room.isEditing" @click="cancelEdit(room)" class="mr-2 p-1">
                            Cancel
                        </Button>


                        <!-- Delete Button -->

                        <!-- Edit Button (Hidden when editing) -->
                        <Icon v-if="!room.isEditing" @click="editRoom(room)"
                            class="z-50 cursor-pointer text-bottom text-gray-600 hover:text-gray-800 mb-2 mr-2 ml-auto"
                            size="20" name="material-symbols:edit-note" />
                        <Icon v-if="!room.isEditing" @click="deleteRoom(room.roomId)"
                            class="z-50 cursor-pointer text-bottom text-red-700 hover:text-red-900 mb-2 " size="17"
                            name="ant-design:stop-outlined" />

                    </div>
                </div>
            </DialogDescription>

            <DialogFooter>


            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
</template>