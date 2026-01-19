<script setup>
definePageMeta({
    layout: 'member',
});
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { ref, onMounted, nextTick, reactive } from 'vue'
import { fetchPrograms } from '@/utils/getProgramsByUser'
import { fetchInstructors } from '@/utils/getInstructorsByUser'
import { fetchSessionsTodayByUser, fetchSessions } from '@/utils/sessionUtils'
import { debounce } from 'lodash'; // Install lodash if not installed
import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { sessionInWeekCheck } from '@/utils/sessionUtils'; // Adjust the path as necessary
import moment from 'moment-timezone'
const sessionInvalid = ref(true);
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
// To store the selected gym object
const gyms = ref('')
const sessions = ref('')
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
const instructors = ref('')
const gymInstructors = ref('')
const gymRooms = ref([])
const bookSessionOpen = ref(false)
const bookingSuccess = ref('');
const isBooking = ref(false);
const selectedInstructors = ref('all')
const selectedVisibility = ref('all')
const selectedRoom = ref('all')
const loadingOpen = ref(false)
const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const memberProfile = ref('');
const gymId = ref('')
const selectedSession = ref('')
const checkedInCountForUser = ref('')
const bookingError = ref('')
const bookedSessions = ref('')
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const daySessions = ref({
    Sun: [],
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
});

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
    //console.log('memberProfile',memberProfile)
    const tz = memberProfile.value.gym.timezone || 'UTC'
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

function getSessionCapacity() {

    const capacity = this.selectedSession.sessionCapacity;
    return (capacity === 0 || capacity === null) ? 'unlimited' : capacity;
}

const weekOffset = ref(0); // 0 for current week, -1 for previous week, +1 for next week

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
    const tz = memberProfile.value.gym.timezone || 'UTC'
    return calculateWeekDates(weekOffset.value, tz)
})

const startOfWeek = computed(() => weekDates.value.monday)
const endOfWeek = computed(() => weekDates.value.sunday)


const previousWeek = () => {
    weekOffset.value -= 1;
    const dates = calculateWeekDates(weekOffset.value);
    startOfWeek.value = dates.monday;
    endOfWeek.value = dates.sunday;
};

const nextWeek = () => {
    weekOffset.value += 1;
    const dates = calculateWeekDates(weekOffset.value);
    startOfWeek.value = dates.monday;
    endOfWeek.value = dates.sunday;
};

const updateWeekDates = () => {
    const dates = calculateWeekDates(weekOffset.value);
    startOfWeek.value = dates.monday;
    endOfWeek.value = dates.sunday;
};

const resetWeek = () => {
    weekOffset.value = 0;
    updateWeekDates();
};

const formatDate = (date) => {
    const dateObj = new Date(date);
    const day = dateObj.getDate();
    const month = dateObj.toLocaleString('en-US', { month: 'short' });
    const year = dateObj.getFullYear();
    return `${month} ${day}, ${year}`;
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
const loadGym = async () => {
    try {
        // Get the member token
        const memberToken = localStorage.getItem('memberToken');
        if (!memberToken) {
            router.push('/loginMember');
            return;
        }

        // Fetch the member profile to get gymId
        memberProfile.value = await getMemberProfile(memberToken, API_BASE_URL);
        //console.log('memberprogile', memberProfile)
        if (!memberProfile.value || !memberProfile.value.gymId) {
            localStorage.removeItem('memberToken');
            router.push('/loginMember');
            return;
        }

        gymId.value = memberProfile.value.gymId;
        // Now fetch sessions, programs, instructors, and gyms using memberToken
        const [receivedGyms, receivedPrograms, receivedInstructors, receivedSessions, receivedCheckedInCount, receivedMemberBookings] = await Promise.all([
            fetchSimpleGymInfo(gymId.value),
            fetchMemberPrograms(memberToken, gymId.value),
            fetchMemberInstructors(memberToken, gymId.value),
            fetchMemberSessions(memberToken, gymId.value),
            fetchMemberCheckedInSessionsThisYear(memberToken, gymId.value, API_BASE_URL),
            fetchMemberBookings(memberToken, API_BASE_URL)
        ]);

        //console.log('receivedCheckedInCount: ', receivedCheckedInCount)
        checkedInCountForUser.value = receivedCheckedInCount.data;
        if (!receivedMemberBookings) {
            console.log('Error fetching member bookings:', message);
            error.value = message || 'An error occurred';
            return;
        }

        bookedSessions.value = receivedMemberBookings.data; // data contains { pastBookings, upcomingBookings }
        console.log('bookedSessions', bookedSessions.value);


        if (!receivedGyms.success) {
            console.log('redirected 1')
            localStorage.removeItem('memberToken');
            router.push('/loginMember');
        } else if (!receivedGyms.data) {
            //console.log('redirected 2', receivedGyms.data.length)

            //router.push('/loginMember');
            //router.push('/addGym');
        } else {
            //console.log('receivedGyms',receivedGyms)
            //console.log('receivedPrograms',receivedPrograms)
            //console.log('receivedInstructors',receivedInstructors)
            //console.log('receivedSessions',receivedSessions)
            gyms.value = receivedGyms.data;
            programs.value = receivedPrograms;
            instructors.value = receivedInstructors;

            // Process sessions
            if (receivedSessions && Array.isArray(receivedSessions)) {
                sessions.value = receivedSessions;

                gymSessions.value = sessions.value

                filterSessionsByDay();
            } else {
                gymSessions.value = []; // Set gymSessions to an empty array
                console.log("No sessions found or sessions are not available.");
            }

            //console.log('receivedGyms',gyms.value)
            //console.log('receivedPrograms',programs.value)
            //console.log('receivedInstructors',instructors.value)
            // console.log('receivedSessions',gymSessions.value)

            gymPrograms.value = programs.value
            gymInstructors.value =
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
            instructors.value


            //console.log('gyms.value',gyms)
            if (!gyms.value) {
                console.log("Gym not found in gyms list.");
                gymsLoaded.value = false;
                return;
            }

            gymRooms.value = gyms.value.rooms.map((room) => ({
                ...room,
                isEditing: false,
                originalName: room.roomName,
                originalColor: room.roomColor,
            }));
            gymsLoaded.value = true;
        }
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
    if (selected.value == '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000, // default 10000
        });
    }
    await nextTick()
    await loadGym()

})


const bookSessionIsOpen = (value) => {
    bookSessionOpen.value = value;
};



const capitalizeFirstLetter = (str) => {
    if (!str) return '';
    return str.charAt(0).toUpperCase();
}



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
    const memberToken = localStorage.getItem('memberToken');
    if (!memberToken) {
        router.push('/loginMember');
        return;
    }

    const receivedSessions = await fetchMemberSessions(memberToken, gymId.value)

    if (receivedSessions) {
        // Data is present, process it
        sessions.value = receivedSessions;
        gymSessions.value = sessions.value.filter(session => session.gymId == gymId.value);
        //console.log('gymId.value2', gymId.value)
    } else if (receivedSessions == null) {
        // No sessions found, handle accordingly
        gymSessions.value = []; // Set gymSessions to an empty array
        console.log("No sessions found for this gym.");
    } else {
        // Handle any other unexpected cases
        console.error("Unexpected response:", receivedSessions.data);
    }

    if (selectedProgram.value !== 'all') {
        console.log('selectedProgram.value', selectedProgram.value)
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




async function bookSession(sessionId, sessionDate) {
    // Reset error message and session invalid flag
    bookingError.value = '';
    sessionInvalid.value = false; // Assume session is valid initially

    // Find and set the selected session
    selectedSession.value = gymSessions.value.find(sesh => sesh.sessionId == sessionId);
    selectedSession.value.sessionDate = sessionDate;

    // Time-limit checks
    if (selectedSession.value.sessionBookingTimeLimitFlag) {
        sessionInvalid.value = isBeforeNow(
            sessionDate,
            selectedSession.value,
            selectedSession.value.sessionBookingTimeLimitMinutes
        );
    } else {
        sessionInvalid.value = isBeforeNow(sessionDate, selectedSession.value, 0);
    }

    if (sessionInvalid.value) {
        bookingError.value = 'Sorry, the time to book this session has expired.';
        bookSessionIsOpen(true);
        return; // stop
    }

    // Session is valid, proceed based on session visibility
    if (selectedSession.value.sessionVisibility === 'all') {
        bookSessionIsOpen(true);
        return;
    }

    if (selectedSession.value.sessionVisibility === 'members') {
        // 1) Check membership presence
        if (!memberProfile.value.membership) {
            bookingError.value = 'You need a valid membership to book this session.';
            sessionInvalid.value = true;
            bookSessionIsOpen(true);
            return;
        }

        // 2) Check membership type (seasonal/duration)

        const membership = memberProfile.value.membership;
        const sessionDateObj = new Date(sessionDate);
        sessionDateObj.setHours(0, 0, 0, 0)  // sets to 00:00:00.000

        //console.log("sessionDateObj", sessionDateObj)
        //console.log("memberProfile.value.memberMembership.startDate)", memberProfile.value.memberMemberships[0].startDate)
        if (membership.membershipDurationType === 'seasonal') {
            const seasonalStartDate = new Date(memberProfile.value.memberMemberships[0].startDate);
            const seasonalEndDate = new Date(memberProfile.value.memberMemberships[0].endDate);

            if (sessionDateObj < seasonalStartDate || sessionDateObj > seasonalEndDate) {
                bookingError.value = 'Your membership has expired at the time of this session.';
                sessionInvalid.value = true;
                bookSessionIsOpen(true);
                return;
            }
        } else if (membership.membershipDurationType === 'duration') {
            if (!memberProfile.value.memberMemberships[0].startDate) {
                bookingError.value = 'Membership start date is not set.';
                sessionInvalid.value = true;
                bookSessionIsOpen(true);
                return;
            }

            const membershipStartDate = new Date(memberProfile.value.memberMemberships[0].startDate);
            let membershipExpiryDate = new Date(memberProfile.value.memberMemberships[0].endDate);

            const duration = parseInt(membership.membershipDuration);
            const period = membership.membershipDurationPeriod; // 'days', 'months', 'years'

            if (isNaN(duration) || duration <= 0) {
                bookingError.value = 'Invalid membership duration.';
                sessionInvalid.value = true;
                bookSessionIsOpen(true);
                return;
            }

            //console.log('sessionDateObj',sessionDateObj)
            //console.log('membershipExpiryDate',membershipExpiryDate)
            if (sessionDateObj > membershipExpiryDate) {
                bookingError.value = 'Your membership has expired at the time of this session.';
                sessionInvalid.value = true;
                bookSessionIsOpen(true);
                return;
            }
        }

        // 3) Check membershipAccessDaysType
        const dayOfWeek = sessionDateObj.getDay(); // 0=Sun,1=Mon,...6=Sat
        switch (membership.membershipAccessDaysType) {
            case 'unlimited':
                break;
            case 'weekday':
                if (dayOfWeek === 0 || dayOfWeek === 6) {
                    bookingError.value = 'Your membership can only book on weekdays.';
                    sessionInvalid.value = true;
                    bookSessionIsOpen(true);
                    return;
                }
                break;
            case 'weekend':
                if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                    bookingError.value = 'Your membership can only book on weekends.';
                    sessionInvalid.value = true;
                    bookSessionIsOpen(true);
                    return;
                }
                break;
            case 'noSat':
                if (dayOfWeek === 6) {
                    bookingError.value = 'You cannot book on Saturdays with this membership.';
                    sessionInvalid.value = true;
                    bookSessionIsOpen(true);
                    return;
                }
                break;
            default:
                // do nothing or block
                break;
        }

        // 4) If sessions are limited, check usage
        if (membership.paymentStructureType === 'sub') {
            // For subscription memberships, check the booking limit.
            if (membership.membershipAccessSessionsType === 'limited') {
                try {
                    const periodType = membership.membershipAccessSessionsPeriodType; // 'day' | 'week' | 'month' | 'year'
                    const limit = parseInt(membership.membershipAccessSessionsAmount, 10) || 0;
                    let bookingCount = 0;

                    if (periodType === 'day') {
                        const memberToken = localStorage.getItem('memberToken');
                        if (!memberToken) {
                            router.push('/loginMember');
                            return;
                        }
                        // Convert sessionDateObj to a string in the format "YYYY-MM-DD"
                        const yyyy = sessionDateObj.getFullYear();
                        const mm = String(sessionDateObj.getMonth() + 1).padStart(2, '0');
                        const dd = String(sessionDateObj.getDate()).padStart(2, '0');
                        const dayString = `${yyyy}-${mm}-${dd}`;
                        //console.log('dayString', dayString);

                        const result = await fetchMemberCheckedInForDay(
                            memberToken,
                            gymId.value,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        //console.log('result',result)
                        if (!result.success) {
                            throw new Error(result.message || 'Could not fetch day count');
                        }
                        bookingCount = result.dayCount;
                    } else if (periodType === 'week') {
                        const memberToken = localStorage.getItem('memberToken');
                        if (!memberToken) {
                            router.push('/loginMember');
                            return;
                        }
                        const yyyy = sessionDateObj.getFullYear();
                        const mm = String(sessionDateObj.getMonth() + 1).padStart(2, '0');
                        const dd = String(sessionDateObj.getDate()).padStart(2, '0');
                        const dayString = `${yyyy}-${mm}-${dd}`;

                        const weekResult = await fetchMemberCheckedInForWeek(
                            memberToken,
                            gymId.value,
                            dayString,
                            config.public.API_BASE_URL
                        );

                        if (!weekResult.success) {
                            throw new Error(weekResult.message || 'Could not fetch week count');
                        }
                        bookingCount = weekResult.weekCount;
                    } else if (periodType === 'month') {
                        const memberToken = localStorage.getItem('memberToken');
                        if (!memberToken) {
                            router.push('/loginMember');
                            return;
                        }
                        const yyyy = sessionDateObj.getFullYear();
                        const mm = String(sessionDateObj.getMonth() + 1).padStart(2, '0');
                        const dd = String(sessionDateObj.getDate()).padStart(2, '0');
                        const dayString = `${yyyy}-${mm}-${dd}`;

                        const monthResult = await fetchMemberCheckedInForMonth(
                            memberToken,
                            gymId.value,
                            dayString,
                            config.public.API_BASE_URL
                        );

                        if (!monthResult.success) {
                            throw new Error(monthResult.message || 'Could not fetch month count');
                        }
                        bookingCount = monthResult.monthCount;
                    } else if (periodType === 'year') {
                        const memberToken = localStorage.getItem('memberToken');
                        if (!memberToken) {
                            router.push('/loginMember');
                            return;
                        }
                        const yyyy = sessionDateObj.getFullYear();
                        const mm = String(sessionDateObj.getMonth() + 1).padStart(2, '0');
                        const dd = String(sessionDateObj.getDate()).padStart(2, '0');
                        const dayString = `${yyyy}-${mm}-${dd}`;


                        const yearResult = await fetchMemberCheckedInForYear(
                            memberToken,
                            gymId.value,
                            dayString,
                            config.public.API_BASE_URL
                        );

                        if (!yearResult.success) {
                            throw new Error(yearResult.message || 'Could not fetch year count');
                        }
                        bookingCount = yearResult.yearCount;
                    } else {
                        // For week/month/year, use existing computed values.
                        switch (periodType) {


                            case 'year':
                                bookingCount = checkedInCountForUser.value.yearCount || 0;
                                break;
                            default:
                                bookingCount = 0;
                                break;
                        }
                    }

                    if (bookingCount >= limit) {
                        bookingError.value = `You have reached your member session booking limit (${limit}) for this ${periodType}. Attended ${bookingCount} sessions`;
                        sessionInvalid.value = true;
                        bookSessionIsOpen(true);
                        return;
                    }
                } catch (err) {
                    console.error('Error checking booking limit:', err);
                    bookingError.value = 'Could not verify your booking limit at this time.';
                    sessionInvalid.value = true;
                    bookSessionIsOpen(true);
                    return;
                }
            }
            // If subscription and booking limit is not exceeded, open the booking session.
            bookSessionIsOpen(true);
        } else if (membership.paymentStructureType === 'one') {

            // For one-time payment memberships,
            if (membership.membershipAccessSessionsCreditType === 'credit') {
                // Check if the member has credits.

                if (memberProfile.value.creditBalance <= 0) {
                    bookingError.value = "Sorry, you don't have enough credits left to book this session.";
                    sessionInvalid.value = true;
                    bookSessionIsOpen(true);
                    return;
                } else {
                    bookSessionIsOpen(true);
                }
            } else {
                // If not credit-based (i.e., it's unlimited), just open booking session.
                bookSessionIsOpen(true);
            }
        }

        // 5) Program access check
        const hasProgramAccess = isProgramInMemberMembership();
        if (hasProgramAccess) {
            bookSessionIsOpen(true);
        } else {
            bookingError.value = 'Sorry, you do not have access to this program for your membership.';
            sessionInvalid.value = true;
            bookSessionIsOpen(true);
        }

    } else if (selectedSession.value.sessionVisibility === 'visitors') {
        // Handle visitors logic
        bookSessionIsOpen(true);
    }
}

const isBookButtonDisabled = computed(() => {
    return (bookingError.value?.length || 0) > 0 || sessionInvalid.value;
});

const displaySessionFrequency = computed(() => {
    const frequencyMap = {
        'one_time': 'One Time',
        'weekly': 'Weekly',
        'bi_weekly': 'Bi Weekly',
        'monthly': 'Monthly',
        // Add more mappings if needed
    };

    return frequencyMap[selectedSession.value.sessionFrequency] || selectedSession.value.sessionFrequency;
});

function isProgramInMemberMembership() {
    //console.log('memberProfile', memberProfile)
    const sessionProgramId = selectedSession.value.programId;
    const memberPrograms = memberProfile.value.membership?.programs;

    // Check if memberPrograms exists and is an array
    if (!memberPrograms || !Array.isArray(memberPrograms)) {
        console.log('No programs found in member membership.');
        return false;
    }

    // Check if the session's programId exists in the member's programs
    const hasProgram = memberPrograms.some(program => program.programId === sessionProgramId);

    // console.log(`Does member have programId ${sessionProgramId}?`, hasProgram);
    return hasProgram;
}

async function bookThisSession(session) {
    // console.log('session booking', session.sessionDate)
    try {
        bookingError.value = '';
        bookingSuccess.value = '';
        isBooking.value = true;
        const memberToken = localStorage.getItem('memberToken');
        if (!memberToken) {
            router.push('/loginMember');
            return;
        }
        //console.log('url here',`${API_BASE_URL}/user/login`)s
        const response = await $fetch(`${API_BASE_URL}/booking/bookSession`, {
            method: 'POST',
            body: {
                sessionId: session.sessionId,
                selectedDate: formatDate(session.sessionDate),
            },
            headers: {
                'Authorization': `Bearer ${memberToken}`,
            },
        });
        bookedSessions.value.upcomingBookings.push({
            sessionId: session.sessionId,
            occurrenceDate: formatDateToISO(session.sessionDate),
            startHour: session.sessionStartHour,
            startMinutes: session.sessionStartMinutes,
            // ... other fields that are normally returned by the server
        });
        bookSessionIsOpen(false);
        alertTitle.value = 'Booking Confirmed';
        alertSubtitle.value = 'Your booking has been added into you booking list';
        alertButton.value = "Continue"
        openDialog();

        bookingSuccess.value = response.message || 'Booking successful!';
    } catch (error) {
        console.log('error', error)
        bookingError.value = error.data?.error || 'An error occurred while booking the session.';
    } finally {
        isBooking.value = false;
    }
}

function formatDateToISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function isSessionBooked(session, sessionDate) {
    // Check if we have upcomingBookings available
    if (!bookedSessions.value || !bookedSessions.value.upcomingBookings) return false;
    //console.log('bookedSessions.value.upcomingBookings', bookedSessions.value.upcomingBookings)
    // Convert sessionDate to 'YYYY-MM-DD'
    const occurrenceDateStr = formatDateToISO(sessionDate);
    //console.log('sessionDate', sessionDate)
    //console.log('occurrenceDateStr', occurrenceDateStr)
    // Parse session start time
    const startHour = parseInt(session.sessionStartHour, 10);
    const startMinutes = parseInt(session.sessionStartMinutes, 10);

    // Check if any upcoming booking matches this session's date/time
    return bookedSessions.value.upcomingBookings.some((occ) => {
        const occStartHour = parseInt(occ.startHour, 10);
        const occStartMinutes = parseInt(occ.startMinutes, 10);
        // console.log('session', session)
        // console.log('occ', occ)
        // console.log('occ.sessionId === session.sessionId', occ.sessionId === session.sessionId)
        // console.log('occ.occurrenceDate === occurrenceDateStr', occ.occurrenceDate === occurrenceDateStr)
        // console.log('occStartHour === startHour', parseInt(occ.startHour, 10) === startHour)
        // console.log('occStartMinutes === startMinutes', parseInt(occ.startMinutes, 10) === startMinutes)
        return (
            occ.sessionId === session.sessionId &&
            occ.occurrenceDate === occurrenceDateStr &&
            occStartHour === startHour &&
            occStartMinutes === startMinutes
        );
    });
}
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
                    v-if="gyms.profilePictureUrl" :src="gyms.profilePictureUrl" alt="Gym Profile Picture" />


                <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else
                    :src="'../_nuxt/assets/img/blank_dp.png'" alt="Gym Profile Picture" />
            </div>
            <div>
                <h1 class="font-bold font-bold text-3xl capitalize">Timetable for {{ gyms.name }}

                </h1>
                <h5 class="text-gray-400 text-sm italic">{{ gyms.address + ", " + gyms.city + ", " +
                    gyms.state
                    + ", " + gyms.country }} ({{ memberProfile.gym.timezone }})</h5>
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
                    <label for="roomDropdown" class="block text-sm font-medium text-gray-700">Room</label>
                    <select id="roomDropdown" v-model="selectedRoom"
                        class="block w-full p-2 mt-2 border border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm text-sm">
                        <option value="all">All</option>
                        <option v-for="room in gymRooms" :key="room.roomId" :value="room"
                            :style="{ color: room.roomColor }">
                            <span> &#11044; </span>{{ room.roomName }}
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
                        @drop="onDrop(day)">
                        <!-- Dynamically display sessions for each day -->
                        <div v-if="daySessions[day].length" class="w-full">
                            <div v-for="(session, sessionIndex) in daySessions[day]" :key="sessionIndex" :style="{
                                backgroundColor: isBeforeNow(addDaysToDate(startOfWeek, index), session)
                                    ? 'gray'
                                    : (isSessionBooked(session, addDaysToDate(startOfWeek, index))
                                        ? '#c6ecd7'
                                        : '')
                            }" @click="bookSession(session.sessionId, addDaysToDate(startOfWeek, index))"
                                class="w-full cursor-pointer" draggable="false" @dragstart="onDragStart(session)">
                                <div v-if="sessionInWeekCheck(session, startOfWeek) && sessionVisibilityCheck(memberProfile, session)"
                                    class="w-full h-2/3 flex border" :style="{ borderColor: session.sessionColor }">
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
                                            <b class="mr-1 ">{{ session.program.programName }} </b>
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

                </div>
                <div class="m-2 flex flex-col">
                    <span class="font-bold">References</span>
                    <div class="flex">
                        <Icon class="z-50 cursor-pointer font-normal text-gray-600 mr-2" size="25"
                            name="material-symbols:circle" /> Session in the past
                    </div>
                    <div class="flex">
                        <Icon class="z-50 cursor-pointer font-normal text-green-200 mr-2" size="25"
                            name="material-symbols:circle" /> My booked sessions
                    </div>
                </div>
            </div>

        </main>
        <Footer />
    </div>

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

    <Dialog :open="bookSessionOpen" @update:open="bookSessionIsOpen">
        <DialogTrigger></DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle class="mb-4"><span class="font-bold">Booking</span> <span class="rounded-md p-2" :style="{
                    backgroundColor: (!selectedSession.program.programColor || selectedSession.program.programColor === 'noColor') ? 'white' : selectedSession.program.programColor,
                    color: (!selectedSession.program.programColor || selectedSession.program.programColor === 'noColor') ? 'black' : 'white'
                }">
                        {{ selectedSession.program.programName }}
                    </span> <span class="font-normal">{{ selectedSession.sessionName }} </span>

                </DialogTitle>
                <DialogDescription class="flex justify-end items-start flex-col">

                    <span class="mb-2">{{ formatDate(selectedSession.sessionDate) }}</span>
                    <span class="text-normal text-xl text-black mb-4 text-center items-center flex"> {{
                        selectedSession.sessionStartHour }}:{{
                            selectedSession.sessionStartMinutes }} - {{ selectedSession.sessionEndHour }}:{{
                            selectedSession.sessionEndMinutes }}</span>
                    <div class="float-right flex relative justify-center group"
                        v-if="selectedSession.instructors.length"
                        aria-label="Instructors: {{ selectedSession.instructors.map(instr => instr.instructorFirstName).join(', ') }}"
                        tabindex="0">
                        <!-- Instructor Images -->
                        <div v-for="instructor in selectedSession.instructors" :key="instructor.instructorId"
                            class="flex pl-[10px] mb-1">
                            <img :src="instructor.instructorPhotoUrl ? instructor.instructorPhotoUrl : profile_picture"
                                alt="Instructor Photo" class="max-w-[200%] w-12 h-12 rounded-full ml-[-10px]" />
                        </div>

                        <!-- Grouped Tooltip -->
                        <div class="absolute bottom-full mb-2 right-0 transform
           hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-50">
                            {{selectedSession.instructors.map(instr => instr.instructorFirstName).join(', ')
                            }}
                            <div class="absolute right-0 transform top-full
             w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                        </div>
                    </div>
                    <span v-if="selectedSession.instructors.length" class="mb-6 ">Instructors: {{
                        selectedSession.instructors.map(instr => instr.instructorFirstName).join(', ')
                    }}
                    </span>
                    <div v-if="selectedSession.room.length"
                        class="float-right flex relative justify-center group ml-2 ">
                        <!-- Room Color Dots -->
                        <div v-for="room in selectedSession.room" :key="room.roomId"
                            :style="{ backgroundColor: room.roomColor }" class="w-12 h-12 rounded-full ml-[-10px] mb-2">
                        </div>

                        <!-- Grouped Tooltip -->
                        <div class="absolute bottom-full mb-2 right-0 transform
           hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-50">
                            {{selectedSession.room.map(room => room.roomName).join(', ')}}
                            <div class="absolute right-0 transform top-full
             w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                        </div>
                    </div>
                    <span v-if="selectedSession.room.length" class="mb-4">Rooms: {{selectedSession.room.map(room =>
                        room.roomName).join(', ')}} </span>
                    <span class="text-black text-lg">Session Max Capacity: <span class="font-bold"> {{
                        getSessionCapacity() }}</span></span>
                    <span class="text-black text-lg">Session Frequency: <span class="font-bold">
                            {{ displaySessionFrequency }} </span></span>
                    <span v-if="bookingError" class="text-red-600 font-semibold">{{ bookingError }}</span>

                </DialogDescription>
            </DialogHeader>

            <DialogFooter class="">

                <span class="italic text-gray-300 text-xs items-end "> ID- {{ selectedSession.sessionId }}</span>
                <Button :disabled="isBookButtonDisabled" @click="bookThisSession(selectedSession)"
                    class="ml-auto my-2 sm:order-1 order-2">Book now</Button>
                <Button @click="bookSessionIsOpen(false);" class="my-2 sm:order-2 order-1">Cancel</Button>

            </DialogFooter>

        </DialogContent>

    </Dialog>

</template>