<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchCheckedInMembers, fetchMembers } from '@/utils/memberUtils'
import { fetchSessionsTodayByUser,fetchSessions } from '@/utils/sessionUtils'
import { bookSessionByUserAdmin } from '@/utils/bookingUtils'
import { ref, nextTick } from 'vue'
import moment from 'moment-timezone'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref(null)
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const selectedSessionId = ref(null)
const todaySessions = ref([])
const allSessionsOfUser = ref([])
const router = useRouter();
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const selectedSession = ref(null); // Store the entire session object here
const membersInThisGym = ref('')
const allMembersByUser = ref('');
const checkInCode = ref('')
const checkedInMembersToday = ref('')
const checkedInMembers = ref('')
const showDropdown = ref(false);
const showBookingDropdown = ref(false);
const occurrenceAttendees = ref(0);
const allBookingsToday = ref('')
const selectedGymBookingsToday = ref('')
const viewBookingListBookings = ref('')
const adminMode = ref(false)
const sessionDetailsOpen = ref(false)
const closeDialog = () => {
    isOpen.value = false
}

const sessionDetailsIsOpen = (value) => {
    sessionDetailsOpen.value = value;
};
const handleConfirm = () => {
    reloadNuxtApp({
        path: "/addGym",
        ttl: 1000, // default 10000
    });
    closeDialog()
}


// Function to find and select the session closest to the current hour
function selectClosestSession(sessions) {
    if (!sessions || sessions.length === 0) return;
    //console.log('selectedGym', selectedGym.value);
    // 1) Determine gym-local “now”
    const tz = selectedGym.value?.timezone || 'UTC';
    const nowGym = moment().tz(tz);
    const currentHour = nowGym.hour();

    // 2) Find the session whose startHour is nearest to currentHour
    let closestSession = null;
    let smallestDifference = Infinity;

    sessions.forEach((session) => {
        const startHour = parseInt(session.sessionStartHour, 10);
        if (!isNaN(startHour)) {
            const diff = Math.abs(startHour - currentHour);
            if (diff < smallestDifference) {
                smallestDifference = diff;
                closestSession = session;
            }
        }
    });

    // 3) If found, select it and update attendees
    if (closestSession) {

        console.log('closestSession',closestSession)
        selectedSession.value = closestSession;
        occurrenceAttendees.value = closestSession.occurrence.attendees;
    }

    // 4) Filter checked-in members for that session
    if (checkedInMembersToday.value.length > 0) {
        checkedInMembers.value = checkedInMembersToday.value.filter(
            (memb) => memb.sessionId === selectedSession.value.sessionId
        );
        //console.log('checkedInMembers1', checkedInMembers.value);
    }
}
watch(selectedSession, (newSession) => {
    if (newSession && checkedInMembersToday.value && checkedInMembersToday.value.length > 0) {
        checkedInMembers.value = checkedInMembersToday.value.filter(memb => memb.sessionId == newSession.sessionId)
        console.log('selectedSessionsa', newSession)
        occurrenceAttendees.value = newSession.occurrence.attendees
    } else {
        // If no session selected or no checked-in members today, clear or do nothing
        checkedInMembers.value = []
    }
    viewBookingListBookings.value = selectedGymBookingsToday.value.filter(s => s.occurrence.session.sessionId === selectedSession.sessionId);
});
const loadGym = async () => {
    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({ path: "/login", ttl: 1000 });
        }

        //console.log('selected.value',selected.value)
        const [received, receivedMembers, receivedTodaySessions, receivedCheckIns, receivedAllBookings] = await Promise.all([
            fetchGymsInfo(token),
            fetchMembers(token),
            fetchSessionsTodayByUser(token, API_BASE_URL),
            fetchCheckedInMembers(token, API_BASE_URL),
            fetchBookingsForTodayByUser(token, API_BASE_URL)
        ]);
        //console.log('receivedTodaySessions', receivedTodaySessions)




        if (receivedCheckIns.success) {
            checkedInMembersToday.value = receivedCheckIns.data
            //console.log('receivedCheckIns', receivedCheckIns.data)
        } else {
            //todaySessions.value = [];
        }

        if (!received.success) {
            localStorage.removeItem('token')
            router.push('/login')
        } else if (received.data === '') {
            navigateTo('/addGym')
        } else {
            gyms.value = received.data
            selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)
            gymsLoaded.value = true
        }


        if (receivedTodaySessions.success) {
            allSessionsOfUser.value = receivedTodaySessions.data;


            todaySessions.value = allSessionsOfUser.value.filter(sesh => sesh.gymId == selected.value)
            console.log('todaySessions after load:', todaySessions.value)
            todaySessions.value.sort((a, b) => {
                const aH = parseInt(a.sessionStartHour, 10);
                const aM = parseInt(a.sessionStartMinutes, 10);
                const bH = parseInt(b.sessionStartHour, 10);
                const bM = parseInt(b.sessionStartMinutes, 10);

                // first compare hours, then minutes
                if (aH !== bH) return aH - bH;
                return aM - bM;
            });
            selectClosestSession(todaySessions.value) // Attempt to select closest after load
        } else {
            //todaySessions.value = [];
        }
        if (receivedAllBookings.success) {
            allBookingsToday.value = receivedAllBookings.data
            selectedGymBookingsToday.value = allBookingsToday.value.filter(b => b.occurrence.session.gymId == selected.value)

            //console.log('All bookings for today:', receivedAllBookings.data)
            //console.log('selectedGymBookingsToday:', selectedGymBookingsToday.value)
            // you can assign it to a ref here if needed
        } else {
            console.log('Failed to load today’s bookings')
        }
        if (!receivedMembers.success) {
            console.log('getting members failed')
        } else if (receivedMembers.data === '') {
            console.log('no members for this gym')
            membersInThisGym.value = ''
        } else {
            allMembersByUser.value = receivedMembers.data
            membersInThisGym.value = allMembersByUser.value.filter(user => user.gymId == selected.value)
            //console.log(' membersInThisGym.value ', membersInThisGym.value)
        }

    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }
}

watch(selected, async (newValue) => {
    if (typeof window === 'undefined') return;

    const token = localStorage.getItem('token');
    if (!token) {
        reloadNuxtApp({ path: "/login", ttl: 1000 });
    }

    if (selected.value === 'a' || selected.value === 0) {
        gymsLoaded.value = false;
    } else {
        if (gyms.value != null) {
            selectedSession.value = ''

            selectedGym.value = gyms.value.find(gym => gym.gymId == newValue);
            gymsLoaded.value = true;
            membersInThisGym.value = allMembersByUser.value.filter(user => user.gymId == selected.value)
            //console.log('membersInThisGym:', membersInThisGym, selected.value)
            todaySessions.value = allSessionsOfUser.value.filter(sesh => sesh.gymId == selected.value)
            selectedGymBookingsToday.value = allBookingsToday.value.filter(b => b.occurrence.session.gymId == selected.value)
            //console.log('todaySessions.valuet',todaySessions.value)
            selectClosestSession(todaySessions.value); // Select closest session after change

        }
    }
}, { immediate: true });

onMounted(async () => {
    if (selected.value === '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000,
        });
    }

    await loadGym();
});

const searchTerm = ref('');
const bookingSearchTerm = ref('');
const selectedMember = ref(null); // Will store the selected member object if needed

// Compute filtered members based on searchTerm
const filteredMembers = computed(() => {
    const term = searchTerm.value.trim().toLowerCase();

    // Exclude checked-in members first
    const notCheckedInMembers = membersInThisGym.value.filter(member => {
        // Check if this member is not in checkedInMembers
        return !checkedInMembers.value.some(checked => checked.memberId === member.memberId);
    });

    if (!term) {
        // Return random 10 members if no search term
        if (notCheckedInMembers.length <= 10) return notCheckedInMembers;
        return [...notCheckedInMembers].sort(() => Math.random() - 0.5).slice(0, 10);
    }

    return notCheckedInMembers.filter(member => {
        const fullName = `${member.firstName} ${member.lastName}`.toLowerCase();
        return fullName.includes(term);
    });
});

// Compute filtered members based on searchTerm
const bookingFilteredMembers = computed(() => {
    const term = bookingSearchTerm.value.trim().toLowerCase();

    // Exclude checked-in members first
    const notCheckedInMembers = membersInThisGym.value.filter(member => {
        // Check if this member is not in checkedInMembers
        return !checkedInMembers.value.some(checked => checked.memberId === member.memberId);
    });

    if (!term) {
        // Return random 10 members if no search term
        if (notCheckedInMembers.length <= 10) return notCheckedInMembers;
        return [...notCheckedInMembers].sort(() => Math.random() - 0.5).slice(0, 10);
    }

    return notCheckedInMembers.filter(member => {
        const fullName = `${member.firstName} ${member.lastName}`.toLowerCase();
        return fullName.includes(term);
    });
});
// Function to handle selection of a member from the dropdown
function selectMember(member) {
    // Set the input to the member's full name
    if (!selectedSession.value) {
        alert('Please select a session first.');
        return;
    }
    //console.log('selected ', selectedSession)
    showDropdown.value = false;
    selectedMember.value = member;
    checkInChecker(selectedMember)
}

function selectBookingMember(member) {
    // Set the input to the member's full name
    if (!selectedSession.value) {
        alert('Please select a session first.');
        return;
    }
    //console.log('selected ', selectedSession)
    showBookingDropdown.value = false;
    selectedMember.value = member;
    bookingChecker(selectedMember)

}
function onFocus() {
    showDropdown.value = true;
}
function onBookingFocus() {
    showBookingDropdown.value = true;
}
function onBlur() {
    // Delay to allow click event to select member before hiding
    setTimeout(() => { showDropdown.value = false; }, 200);
}

function onBookingBlur() {
    // Delay to allow click event to select member before hiding
    setTimeout(() => { showBookingDropdown.value = false; }, 200);
}
function addNumber(num) {
    error.value = "";

    if (num === "clear") {
        // Clear the entire input
        checkInCode.value = "";
    } else if (num === "delete") {
        // Remove the last character if there is any
        if (checkInCode.value.length > 0) {
            checkInCode.value = checkInCode.value.slice(0, -1);
        }
    } else {
        // Just append the number as a string
        checkInCode.value += num.toString();
    }
}
function getSessionCapacity(session) {

    const capacity = session.sessionCapacity;
    return (capacity === 0 || capacity === null) ? '∞' : capacity;
}

const checkInUsingKeypad = () => {
    if (!selectedSession.value) {
        alert('Please select a session first.');
        return;
    } else {
        const member = membersInThisGym.value.find(m => m.code === checkInCode.value);

        if (!member) {
            // No member found with this code
            alert('No member found with the entered code.');
            error.value = 'No member found with the entered code.'
            return;
        }
        console.log('Member found:', member);
        console.log('User wants to check in for session:', selectedSession.value);
        selectedMember.value = member;
        checkInChecker(selectedMember)
        // Proceed with check-in logic, for example:
        // - Validate if this member can check in to the session
        // - Add booking or attendance record
        // - Show a success message
        //alert(`Welcome, ${member.firstName}! You are now checked in.`);
    }
    console.log('User wants to check in for session:', selectedSession.value);

}

async function checkInChecker(selectedMember) {
    // Ensure a session is selected
    if (!selectedSession.value) {
        alert('Please select a session first.');
        return;
    }

    const session = selectedSession.value;
    const tz = session.gym?.timezone || 'UTC';
    const now = moment().tz(tz);
    const todayDayString = now.format('ddd'); // e.g., 'Mon', 'Tue'

    // Validate session day against gym-local date
    if (session.sessionDay !== todayDayString) {
        alert(
            `Session is set for ${session.sessionDay}, but today is ${todayDayString} in the gym's timezone.`
        );
        return;
    }

    // Capacity check if enabled
    if (session.sessionCapacityFlag) {
        const currentCount = checkedInMembers.value?.length || 0;
        const capacity = session.sessionCapacity;
        if (capacity > 0 && currentCount >= capacity) {
            alert('The session is at full capacity. No more check-ins allowed.');
            return;
        }
    }

    // Unbooked check-in allowed?
    if (session.sessionCheckInUnbookedFlag) {
        await bookThenCheckIn(selectedMember,session);
    } else {
        // Must verify an existing booking before check-in
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                router.push('/login');
                return;
            }

            const date = session.occurrence.occurrenceDate;
            const response = await fetch(
                `${API_BASE_URL}/booking/checkMemberBooking`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        memberId: selectedMember.value.memberId,
                        sessionId: session.sessionId,
                        date
                    }),
                }
            );

            if (!response.ok) {
                throw new Error('Booking verification failed');
            }

            const { booked } = await response.json();
            if (booked) {
                await performCheckIn(selectedMember, selectedSession);
                alert(`Welcome, ${selectedMember.value.firstName}! You are now checked in.`);
            } else {
                alert('You must have a valid booking to check in for this session.');
            }
        } catch (err) {
            console.error('Error during booking verification:', err);
            alert('An unexpected error occurred. Please try again.');
        }
    }
}

// Helper: book then check in
async function bookThenCheckIn(selectedMember,session) {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const date = session.occurrence.occurrenceDate;
        console.log('booked here')
        const { success, message } = await bookSessionByUser(
            token,
            session.sessionId,
            selectedMember.value.memberId,
            date,
            API_BASE_URL
        );
        console.log('success, message ',success, message )
        if (!success) {
            alert(message || 'Could not book session.');
            return;
        }

        // Optimistically update UI attendance
        const slot = todaySessions.value.find(
            s => s.sessionId === session.sessionId && s.occurrence.occurrenceDate === date
        );
        if (slot) {
            slot.occurrence.attendees = (slot.occurrence.attendees || 0) + 1;
        }
        console.log('booked here2')
        // Perform the actual check-in
        await performCheckIn(selectedMember, selectedSession);
    }


async function performCheckIn(selectedMember, selectedSession) {
    console.log('performing checkin', )
    const tz = selectedSession.value.gym?.timezone || 'UTC'
    // 2) “Today” in that timezone, formatted as YYYY-MM-DD
    const formattedDate = moment().tz(tz).format('YYYY-MM-DD')
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('You must be logged in.');
            return;
        }
        //console.log('selectedMember')
        let memberId = selectedMember.value.memberId
        let sessionId = selectedSession.value.sessionId
        // Make the POST request to /booking/checkInMember
        const response = await fetch(
            `${API_BASE_URL}/booking/checkInMember`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ memberId, sessionId, date: formattedDate }),
            }
        );

        const payload = await response.json();

        if (!response.ok) {
            // show the server-sent message (or fallback)
            alert(payload.message || 'An error occurred while checking in.');
            return;
        }

        if (payload.success) {
            viewBookingListBookings.value = ''
            checkedInMembers.value = payload.checkedInMembers;
            console.log('before checkedInMembersToday.value', checkedInMembersToday.value)
            checkedInMembersToday.value = combineArrays(checkedInMembers.value, checkedInMembersToday.value);
            console.log('after checkedInMembersToday.value', checkedInMembersToday.value)
            occurrenceAttendees.value = payload.occurrence.attendees;
            alert(`Welcome, ${selectedMember.value.firstName}! You are now checked in.`);
            console.log('checkedInMembers', checkedInMembers.value)

            const [receivedAllBookings] = await Promise.all([
                fetchBookingsForTodayByUser(token, API_BASE_URL)
            ]);
            if (receivedAllBookings.success) {
                allBookingsToday.value = receivedAllBookings.data
                selectedGymBookingsToday.value = allBookingsToday.value.filter(b => b.occurrence.session.gymId == selected.value)

                //console.log('All bookings for today:', receivedAllBookings.data)
                // you can assign it to a ref here if needed
            } else {
                console.log('Failed to load today’s bookings')
            }
        } else {
            // handle the case where you return 200 but success: false
            alert(payload.message || 'Could not check in.');
        }

    } catch (err) {
        console.error('Error occurred during member check-in:', err);
        alert('An unexpected error occurred. Please try again.');
    }
}

function combineArrays(arr1, arr2) {
    const map = new Map();

    // Add all items from the first array
    if (Array.isArray(arr1)) {
        arr1.forEach(item => {
            if (item.bookingId !== undefined) {
                map.set(item.bookingId, item);
            }
        });
    }

    // Add all items from the second array (this will override duplicates)
    if (Array.isArray(arr2)) {
        arr2.forEach(item => {
            if (item.bookingId !== undefined) {
                map.set(item.bookingId, item);
            }
        });
    }

    // Return the combined items as an array
    return Array.from(map.values());
}

function hexToRgba(hex, alpha = 0.2) {
    // strip “#”
    hex = hex.replace(/^#/, '')
    if (hex.length === 3) {
        hex = hex.split('').map(x => x + x).join('')
    }
    const num = parseInt(hex, 16)
    const r = (num >> 16) & 255
    const g = (num >> 8) & 255
    const b = num & 255
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const attendeeCountsBySession = computed(() => {
    const counts = {}
    checkedInMembersToday.value.forEach((booking) => {
        counts[booking.sessionId] = (counts[booking.sessionId] || 0) + 1
    })
    return counts
})
function viewBookingList(session) {
    if (!session) {
        alert('Please select a session first.')
        return
    }
    adminMode.value = false
    if (viewBookingListBookings.value == '' || viewBookingListBookings.value.length == 0) {
 
        viewBookingListBookings.value = selectedGymBookingsToday.value.filter(s => s.occurrence.session.sessionId === session.sessionId);
    }
    sessionDetailsOpen.value = true

    //console.log(' viewBookingListBookings.value.value', viewBookingListBookings.value)
}

function viewAdminBookingList(session) {
    if (!session) {
        alert('Please select a session first.')
        return
    }
    adminMode.value = true
    if (viewBookingListBookings.value == '' || viewBookingListBookings.value.length == 0) {

        viewBookingListBookings.value = selectedGymBookingsToday.value.filter(s => s.occurrence.session.sessionId === session.sessionId);
    }
    sessionDetailsOpen.value = true

    //console.log(' viewBookingListBookings.value.value', viewBookingListBookings.value)
}

async function cancelCheckIn(booking) {
    const token = localStorage.getItem('token')
    if (!token) {
        router.push('/login')
        return
    }

    try {
        const { success, message, data } = await reverseCheckInByUser(
            booking.member.memberId,
            booking.occurrence.sessionId,
            booking.occurrence.occurrenceDate,
            token,
            API_BASE_URL
        )

        if (!success) {
            // Show the server-sent error or fallback
            alert(message)
            return
        }

        // Success!
        alert('Check-in reversed successfully.')
        // checkedInMembers.value = checkedInMembers.filter(b => b.checkedIn)

        checkedInMembers.value = checkedInMembers.value.filter(
            member => member.memberId !== booking.member.memberId
        )


        // find it
        const target = viewBookingListBookings.value.find(
            b => b.member.memberId === booking.member.memberId
        )

        if (target) {
            target.checkedIn = false
            // if you display `checkedIn` in the template, Vue will react to this change
        }
        //console.log('checkedIn members', checkedInMembers)

    } catch (err) {
        console.error('Unexpected error reversing check-in:', err)
        alert('An unexpected error occurred. Please try again.')
    }
}


async function cancelBooking(booking) {
    const token = localStorage.getItem('token')
    if (!token) {
        router.push('/login')
        return
    }

    try {
        const { success, message } = await cancelBookingByUser(
            booking.member.memberId,
            booking.occurrence.sessionId,
            booking.occurrence.occurrenceDate,
            token,
            API_BASE_URL
        );

        if (!success) {
            alert(message);
            return;
        }

        // Success!
        alert('Cancel booking successfully.')
        // checkedInMembers.value = checkedInMembers.filter(b => b.checkedIn)
        viewBookingListBookings.value = viewBookingListBookings.value.filter(
            b => b.bookingId !== booking.bookingId
        )
        const slot = todaySessions.value.find(s =>
            s.sessionId === booking.occurrence.sessionId &&
            s.occurrence.occurrenceDate === booking.occurrence.occurrenceDate
        )
        if (slot) {
            slot.occurrence.attendees = (slot.occurrence.attendees || 0) - 1
        }
    } catch (err) {
        console.error('Unexpected error reversing check-in:', err)
        alert('An unexpected error occurred. Please try again.')
    }
}

async function bookingChecker(selectedMember) {
    if (!selectedSession.value) {
        alert('Please select a session first.')
        return
    }
    const sess = selectedSession.value
    const tz = sess.gym?.timezone || 'UTC'
    const nowInGym = moment().tz(tz)
    //console.log('selectedMember',selectedMember)
    // 1) Day‐of‐week must match
    const todayDayString = nowInGym.format('ddd')
    if (sess.sessionDay !== todayDayString) {
        alert(
            `This session is on ${sess.sessionDay}, ` +
            `but in the gym’s timezone today is ${todayDayString}.`
        )
        return
    }

    // 2) Booking-window check
    if (!adminMode.value) {
        const startMoment = moment.tz(
            `${sess.occurrence.occurrenceDate} ${sess.occurrence.startHour}:${sess.occurrence.startMinutes}`,
            'YYYY-MM-DD H:mm',
            tz
        )
        const limit = sess.sessionBookingTimeLimitFlag
            ? parseInt(sess.sessionBookingTimeLimitMinutes, 10) || 0
            : 0
        const bookingDeadline = startMoment.clone().subtract(limit, 'minutes')
        if (!nowInGym.isBefore(bookingDeadline)) {
            alert(
                limit > 0
                    ? `Bookings must be made at least ${limit} minutes before start.`
                    : 'Booking for this session is now closed.'
            )
            return
        }

        // 3) Capacity check
        if (sess.sessionCapacityFlag) {
            const slot = todaySessions.value.find(s =>
                s.sessionId === sess.sessionId &&
                s.occurrence.occurrenceDate === sess.occurrence.occurrenceDate
            )
            const currentCount = slot?.occurrence.attendees || 0
            const cap = sess.sessionCapacity
            if (cap > 0 && currentCount >= cap) {
                alert('This session is at full capacity.')
                return
            }
        }
    }
    // 4) Visibility → only ‘all’ or ‘members’ require booking
    if (!['all', 'members'].includes(sess.sessionVisibility)) {
        alert('No booking required for this session.')
        return
    }

    // 5) Perform the booking
    const token = localStorage.getItem('token')
    if (!token) {
        router.push('/login')
        return
    }
    const date = sess.occurrence.occurrenceDate
    //console.log(adminMode.value, adminMode.value)
    let result;
    if (adminMode.value) {
        // Admin booking
        const { success, message } = await bookSessionByUserAdmin(
            token,
            sess.sessionId,
            selectedMember.value.memberId,
            date,
            API_BASE_URL
        );
        result = { success, message };
    } else {
        // Regular member booking
        const { success, message } = await bookSessionByUser(
            token,
            sess.sessionId,
            selectedMember.value.memberId,
            date,
            API_BASE_URL
        );
        result = { success, message };
    }

    if (!result.success) {
        alert(result.message || 'Could not book session.');
        return;
    }

 
    // 6) Update UI count
    const slot = todaySessions.value.find(s =>
        s.sessionId === sess.sessionId &&
        s.occurrence.occurrenceDate === date
    )
    if (slot) {
        slot.occurrence.attendees = (slot.occurrence.attendees || 0) + 1
    }
    const [receivedAllBookings] = await Promise.all([
        fetchBookingsForTodayByUser(token, API_BASE_URL)
    ]);
    if (receivedAllBookings.success) {
        
        allBookingsToday.value = receivedAllBookings.data
        selectedGymBookingsToday.value = allBookingsToday.value.filter(b => b.occurrence.session.gymId == selected.value)
        viewBookingListBookings.value = selectedGymBookingsToday.value.filter(s => s.occurrence.session.sessionId === sess.sessionId);
        //console.log('All bookings for today:', receivedAllBookings.data)
        // you can assign it to a ref here if needed
    } else {
        console.log('Failed to load today’s bookings')
    }
    alert(`Booking confirmed for ${selectedMember.value.firstName}!`)
}
</script>

<template>
    <div v-if="gymsLoaded">
        <header class=" pb-2 flex">
            <div class="content-end">
                <img class="aspect-square max-w-[50px] rounded-full mr-3" v-if="selectedGym.profilePictureUrl"
                    :src="selectedGym.profilePictureUrl" alt="Gym Profile Picture" />
                <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else
                    :src="'../_nuxt/assets/img/blank_dp.png'" alt="Gym Profile Picture" />
            </div>
            <div>
                <h1 class="font-bold text-3xl capitalize">{{ selectedGym.name }}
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
                    selectedGym.state + ", " + selectedGym.country }} ({{ selectedGym.timezone }})</h5>
            </div>
        </header>
        <main>
            <section class="mt-4">
                <div v-if="todaySessions.length === 0" class="text-gray-500 italic col-span-1 md:col-span-3">
                    No sessions occur today for this gym.
                </div>

                <div v-else class="mt-2 text-black col-span-1 md:col-span-3">
                    <h2 class="font-bold text-lg mb-2">Select Session to Check In</h2>

                    <div class="grid md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-2 ">
                        <label v-for="session in todaySessions" :key="session.sessionId"
                            class="inline-flex items-center justify-center rounded cursor-pointer transition-shadow pr-8 pb-4 pt-2"
                            :class="{
                                // only add ring+glow when selected
                                'ring-2 ring-offset-1 ring-indigo-500 shadow-lg shadow-indigo-500/50':
                                    selectedSession?.occurrence.occurrenceId === session.occurrence.occurrenceId
                            }" :style="{
                                backgroundColor:
                                    selectedSession?.occurrence.occurrenceId === session.occurrence.occurrenceId
                                        ? session.sessionColor
                                        : hexToRgba(session.sessionColor || '#888', 0.3),
                                color: 'white'
                            }">
                            <span class="flex self-start p-2" :title="session.sessionCheckInUnbookedFlag
                                ? 'This session allows unbooked members to check in'
                                : 'This session does not allow unbooked members to check in'">
                                <span :class="[
                                    'w-4 h-4 rounded-full text-center items-center text-xs',
                                    session.sessionCheckInUnbookedFlag ? 'bg-green-500' : 'bg-orange-500'
                                ]">
                                    {{ session.sessionVisibility === 'all' ? 'A' : 'M' }}
                                </span>
                            </span>

                            <input type="radio" class="sr-only" name="todaySession" v-model="selectedSession"
                                :value="session" />

                            <span class="text-sm text-center">
                                <span class="font-bold text-lg">{{ session.program.programName }}</span>
                                {{ session.sessionName }}
                                <div>
                                    {{ session.sessionStartHour }}:
                                    {{ session.sessionStartMinutes }}-
                                    {{ session.sessionEndHour }}:
                                    {{ session.sessionEndMinutes }}
                                </div>
                                {{ session.occurrence.attendees || 0 }}/{{ getSessionCapacity(session) }}

                            </span>
                        </label>
                    </div>
                </div>

            </section>
            <section class="space-x-2">
                <Button class="bg-green-800 mt-4" @click="viewBookingList(selectedSession)">View Booking List</Button>
                <Button class="bg-green-800 mt-4" @click="viewAdminBookingList(selectedSession)">Admin Booking</Button>
            </section>
            <section class="mt-2 relative">
                <h2 class="font-bold text-lg">Find member to check in to {{ selectedSession?.sessionName }} {{
                    selectedSession?.program.programName }}</h2>
                <input v-model="searchTerm" type="text" placeholder="Search members..."
                    class="border p-2 rounded w-full" @focus="onFocus" @blur="onBlur">

                <ul v-if="showDropdown && filteredMembers.length > 0"
                    class="absolute z-10 bg-white border border-gray-300 rounded w-full mt-1 max-h-80 overflow-auto">
                    <li v-for="member in filteredMembers" :key="member.memberId"
                        class="p-2 hover:bg-gray-100 cursor-pointer" @click="selectMember(member)">
                        {{ member.firstName }} {{ member.lastName }}
                    </li>
                </ul>
            </section>
            <section class="grid grid-cols-4 md:grid-cols-12 gap-4">
                <!-- <div class="mt-4 border rounded-md p-2 col-span-4 order-2">
                    <h2 class="font-bold text-lg mb-2">Keypad</h2>
                    <div class="text-red-600"> {{ error }}</div>
                    <input v-model="checkInCode" type="number" placeholder="" class="border p-2 rounded w-full " />
                    <div class="flex justify-center t">
                        <button @click="addNumber(1)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">1</button>
                        <button @click="addNumber(2)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">2</button>
                        <button @click="addNumber(3)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">3</button>
                    </div>
                    <div class="flex justify-center ">
                        <button @click="addNumber(4)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">4</button>
                        <button @click="addNumber(5)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">5</button>
                        <button @click="addNumber(6)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">6</button>
                    </div>
                    <div class="flex justify-center">
                        <button @click="addNumber(7)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">7</button>
                        <button @click="addNumber(8)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">8</button>
                        <button @click="addNumber(9)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">9</button>
                    </div>

                    <div class="flex justify-center">
                        <button @click="addNumber('clear')" class=" text-black px-5 rounded-full aspect-square m-2 ">
                            <Icon size="32" name="material-symbols:change-circle" />
                        </button>
                        <button @click="addNumber(0)"
                            class="bg-black text-white px-8 rounded-full aspect-square m-2 font-bold">0</button>
                        <button @click="addNumber('delete')" class=" text-black px-5 rounded-full aspect-square m-2 ">
                            <Icon size="32" name="material-symbols:backspace" />
                        </button>
                    </div>

                    <Button class="mt-2 w-full justify-center" @click="checkInUsingKeypad">Check In Using
                        Keypad</Button>
                </div> -->
                <div class="col-span-4 md:col-span-12 mt-4 border rounded-md p-2 order-1">

                    <h2 class="font-bold text-lg mb-2">Checked-In Members for this Session</h2>

                    <div v-if="checkedInMembers && checkedInMembers.length > 0"
                        class=" grid xl:grid-cols-4 md:grid-cols-3 grid-cols-2 2xl:grid-cols-5 gap-4 ">
                        <div v-for="member in checkedInMembers" :key="member.memberId"
                            class="flex flex-col items-center text-center p-2 border rounded-md col-span-1 overflow-hidden">
                            <!-- Member Photo -->
                            <img v-if="member.photoUrl" :src="member.photoUrl" alt="Member Photo"
                                class="min-w-1/2 min-h-1/2 aspect-square rounded-full " />
                            <img v-else :src="profile_picture" alt="Member Photo"
                                class="min-w-1/2 min-h-1/2 aspect-square rounded-full " />

                            <!-- Member Details -->
                            <div class="flex flex-col w-full">
                                <span class="font-bold">
                                    {{ member.firstName }} {{ member.lastName }}
                                </span>
                                <!-- Display only the rank(s) for the current session's program -->
                                <div v-if="member.ranks && member.ranks.length > 0"
                                    class="text-sm text-gray-600 flex flex-wrap w-full">
                                    <div v-for="rank in member.ranks.filter(r => r.programId === selectedSession.programId)"
                                        :key="rank.rankId" class="flex items-center w-full">
                                        <div class="col-span-1  h-full w-full flex items-center">
                                            <div class="col-span-1 h-full w-full flex items-center">
                                                <div v-if="selectedSession.program.secondaryColorPlacement == 'none' || selectedSession.program.secondaryColorPlacement == null"
                                                    class=" flex items-center w-full min-h-[20px] border-black border-solid border-2"
                                                    :style="{ backgroundColor: rank.color === 'noColor' ? 'transparent' : rank.color }">
                                                    <div v-for="n in rank.level" :key="n"
                                                        class="w-1/12 max-w-[7px] min-h-[20px] ml-1"
                                                        :style="{ backgroundColor: rank.levelColor }">
                                                    </div>

                                                </div>
                                                <div class=" w-full self-center"
                                                    v-if="selectedSession.program.secondaryColorPlacement == 'bottom'">
                                                    <div class="  w-full h-[10px] flex  border-black  border-solid border-l-2 border-r-2 border-t-2 "
                                                        :style="{ backgroundColor: rank.color === 'noColor' ? 'transparent' : rank.color }">
                                                        <div v-for="n in rank.level" :key="n"
                                                            class="w-1/12 max-w-[7px] h-[9px] ml-1"
                                                            :style="{ backgroundColor: rank.levelColor }">
                                                        </div>

                                                    </div>
                                                    <div class="w-full h-[10px] self-center flex border-black border-black border-solid  border-l-2 border-r-2 border-b-2"
                                                        :style="{ backgroundColor: rank.secondaryColor === 'noColor' ? rank.color : rank.secondaryColor }">
                                                        <div v-for="n in rank.level" :key="n"
                                                            class="w-1/12 max-w-[7px] h-[8px] ml-1"
                                                            :style="{ backgroundColor: rank.levelColor }">
                                                        </div>

                                                    </div>
                                                </div>
                                                <div class="w-full self-center"
                                                    v-if="selectedSession.program.secondaryColorPlacement == 'middle'">
                                                    <div class="  w-full h-[7px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                                                        :style="{ backgroundColor: rank.color === 'noColor' ? 'transparent' : rank.color }">
                                                        <div v-for="n in rank.level" :key="n"
                                                            class="w-1/12 max-w-[7px] h-[6px] ml-1"
                                                            :style="{ backgroundColor: rank.levelColor }">
                                                        </div>

                                                    </div>
                                                    <div class="w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2"
                                                        :style="{ backgroundColor: rank.secondaryColor === 'noColor' ? rank.color : rank.secondaryColor }">
                                                        <div v-for="n in rank.level" :key="n"
                                                            class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                                            :style="{ backgroundColor: rank.levelColor }">
                                                        </div>

                                                    </div>
                                                    <div class="w-full h-[7px] self-center  flex border-black border-solid border-l-2 border-r-2 border-b-2"
                                                        :style="{ backgroundColor: rank.color === 'noColor' ? 'transparent' : rank.color }">
                                                        <div v-for="n in rank.level" :key="n"
                                                            class="w-1/12 max-w-[7px] h-[5px] ml-1"
                                                            :style="{ backgroundColor: rank.levelColor }">
                                                        </div>

                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>


                            </div>
                        </div>
                    </div>
                    <div v-else class="text-gray-500 italic">
                        No members checked in yet.
                    </div>
                </div>
            </section>
        </main>
        <Footer />
    </div>
    <AlertDialog :open="isOpen">
        <AlertDialogTrigger></AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ alertTitle }}</AlertDialogTitle>
                <AlertDialogDescription>{{ alertSubtitle }}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel @click="handleConfirm">{{ alertButton }}</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    <Dialog :open="sessionDetailsOpen" @update:open="sessionDetailsIsOpen">
        <DialogScrollContent class="w-[95vw] sm:w-[90vw] p-4 pt-6">
            <DialogHeader>
                <DialogTitle>Booking and Checked-In List</DialogTitle>
            </DialogHeader>

            <!-- hidden close button if you want somewhere to send focus -->
            <Button ref="closeBtnRef" variant="ghost" class="sr-only" @click="sessionDetailsIsOpen(false)">
                Close
            </Button>

            <input ref="searchInput" v-model="bookingSearchTerm" type="text" placeholder="Book a member in…"
                class="border p-2 rounded w-full" @focus="onBookingFocus" @blur="onBookingBlur" />

            <Transition name="fade">
                <ul v-if="showBookingDropdown && bookingFilteredMembers.length"
                    class="z-10 bg-white border border-gray-300 rounded w-full mt-1 max-h-80 overflow-auto">
                    <li v-for="member in bookingFilteredMembers" :key="member.memberId"
                        class="p-2 hover:bg-gray-100 cursor-pointer" @click="selectBookingMember(member)">
                        {{ member.firstName }} {{ member.lastName }}
                    </li>
                </ul>
            </Transition>

            <div v-if="!viewBookingListBookings.length" class="py-8 text-center text-gray-500">
                No one has checked in yet.
            </div>

            <div v-else class="overflow-y-auto text-sm">
                <table class="w-full table-fixed">
                    <thead class="bg-gray-100 text-xs">
                        <tr>
                            <th class="p-1 text-left">Member</th>
                            <th class="p-1 text-center">Checked-In?</th>
                            <th class="p-1 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="booking in viewBookingListBookings" :key="booking.bookingId"
                            class="border-b hover:bg-gray-50">
                            <td class="flex items-center p-2">
                                <img :src="booking.member.photoUrl || profile_picture" alt="avatar"
                                    class="w-8 h-8 rounded-full mr-2 object-cover" />
                                <span class="font-sm">
                                    {{ booking.member.firstName }} {{ booking.member.lastName }}
                                </span>
                            </td>
                            <td class="p-2 text-center">
                                <Icon v-if="booking.checkedIn" name="mdi:check-circle" class="text-green-500" size="20"
                                    title="Checked In" />
                                <Icon v-else name="mdi:close-circle" class="text-red-500" size="20"
                                    title="Not Checked In" />
                            </td>
                            <td class="p-1 text-center space-x-2">
                                <Button v-if="booking.checkedIn" size="sm" variant="outline" color="red"
                                    class="bg-red-800 text-white" @click="cancelCheckIn(booking)">
                                    Cancel Check-In
                                </Button>
                                <Button v-else size="sm" variant="outline" color="orange"
                                    class="bg-orange-500 text-white" @click="cancelBooking(booking)">
                                    Cancel Booking
                                </Button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <DialogFooter>
                <Button variant="ghost" @click="sessionDetailsIsOpen(false)">Close</Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
</template>