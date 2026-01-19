<script setup>

import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { fetchMemberDocumentsByUser, fetchMemberRanksProgress } from '@/utils/memberUtils'
import { fetchMemberPaymentMethodsByUser } from '@/utils/billingUtils'
import { freezeMembershipByUser, unfreezeMembershipByUser, cancelMembershipByUser, extendMembershipByUser, undoCancelMembershipByUser, fetchMemberships } from '@/utils/membershipUtils'
import { ref, nextTick } from 'vue'
import { useMemberStore } from '@/stores/memberStore';

import dayjs from 'dayjs'
import { Radar } from 'vue-chartjs'
import {
    Chart as ChartJS,
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend
} from 'chart.js'
import { computed, defineProps } from 'vue';
import { useDropzone } from "vue3-dropzone";
import { topCountries, allCountries } from '~/assets/data/countries'
import Members from './members.vue';
import moment from 'moment-timezone'
ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend)
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const rollbackEndDate = ref(false)
const messageOpen = ref(false)
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref([]);
const isOpen = ref(false)
const freezeOpen = ref(false)
const unfreezeOpen = ref(false)
const extendOpen = ref(false)
const cancelOpen = ref(false)
const editMemberOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const member_profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const selectedMember = ref('')
const memberStore = useMemberStore();
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const todayPastBookings = ref('')
const latestBooking = ref('')
const latestBookingDaysDifference = ref('')
const memberStandingRankInfo = ref('')
const memberAttendanceRankInfo = ref('')
const memberWeeklyAttendence = ref('')
const memberWeeklyAttendenceCount = ref('')
const memberAvgAttendanceTwelveWeeks = ref('')
const selectedGymMemberships = ref('')
const memberMembership = ref('')
const memberRankRankings = ref('')
const memberTopPrograms = ref('')
const memberFavInstructor = ref('')
const memberFavDays = ref('')
const memberRanks = ref('')
const memberRanksProgress = ref('')
const memberDocuments = ref('')
const viewDocumentTitle = ref('')
const viewDocumentContent = ref('')
const viewDocumentSignatureRequired = ref('')
const savedSignatures = ref([]);
const viewDocumentSignatureUrl = ref('')
const viewDocumentId = ref('')
const selectedRanks = ref({});
const formActivation = ref(true)
const memberships = ref('')
const selectedGymPrograms = ref('')
const programs = ref('')
const selectedDocuments = ref('')
const documents = ref('')
const memberSignedDocuments = ref('')
const gymsMembers = ref('')
const userInfo = ref('')
const signaturePad = ref(null);
const membershipBalanceStatus = ref('')
const membershipPeriodicSessionLimit = ref('')
const membershipPeriodicSessionLimitPeriodType = ref('')
const bookingsToShow = ref(20)
const freezeStartDate = ref(new Date().toISOString().slice(0, 10))  // yyyy-mm-dd
const freezeWeeks = ref(1)
const extendEndDate = ref(false)
const extendWeeks = ref(1)
const cancelWeeks = ref(1)
const sendEmail = ref(true)

const loadingOpen = ref(false)
const memberHavePaymentMethodFlag = ref(false);
const hasDefaultPaymentMethod = ref(false);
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
        member_profile_picture.value = URL.createObjectURL(acceptFiles[0])
        state.file = acceptFiles[0];
        formActivation.value = true;
        //console.log("state", state.file)
    }
}


const customColors = [
    '#166534', // green-800
    '#000000', // black
    '#6B7280', // gray (gray-500)
    '#15803d', // green-700
    '#16a34a', // green-600
    '#22c55e', // green-500
    '#9CA3AF', // gray-400
    '#D1D5DB', // gray-300
    '#E5E7EB', // gray-200
];
const memberRadarRankRanking = computed(() => {
    const rankings = memberRankRankings?.value;
    if (!rankings || !rankings.length) return 0;

    // Find the program with the best (lowest) rankPosition
    const bestProgram = rankings.reduce((best, current) => {
        const bestRank = best.rankPosition ? Number(best.rankPosition) : Infinity;
        const currentRank = current.rankPosition ? Number(current.rankPosition) : Infinity;
        return currentRank < bestRank ? current : best;
    });

    const bestRank = bestProgram.rankPosition ? Number(bestProgram.rankPosition) : 0;
    const totalMembers = bestProgram.totalMembersInProgram ? Number(bestProgram.totalMembersInProgram) : 0;
    if (!totalMembers) return 0;
    // If there's only one member, return 100% by default.
    if (totalMembers === 1) return 100;

    // Calculate percentile using the first formula:
    // ((totalMembers - bestRank + 1) / totalMembers) * 100
    return Math.round(((totalMembers - bestRank + 1) / totalMembers) * 100);
});

const remainingCountries = computed(() => {
    return allCountries.filter(country => !topCountries.includes(country)).sort()
})

const sortedCountries = computed(() => {
    return [...topCountries, ...remainingCountries.value]
})


const memberRadarAttendanceValue = computed(() => {
    if (selectedMember.value.membershipId > 0) {
        const rawRank = memberAttendanceRankInfo?.value.memberMembershipRank?.rank;
        const rankStr = rawRank ? rawRank.toString().replace(/(st|nd|rd|th)$/i, '') : '';
        const rank = parseInt(rankStr, 10);
        const total = memberAttendanceRankInfo?.value.totalMembershipMembers;
        if (!rank || !total) return 0;
        if (total === 1) return 100; // if there's only one member, they're 100%
        return Math.round(((total - rank) / (total - 1)) * 100);
    } else {
        const rawRank = memberAttendanceRankInfo?.value.memberAllRank?.rank;
        const rankStr = rawRank ? rawRank.toString().replace(/(st|nd|rd|th)$/i, '') : '';
        const rank = parseInt(rankStr, 10);
        const total = memberAttendanceRankInfo?.value.totalAllMembers;
        if (!rank || !total) return 0;
        if (total === 1) return 100;
        return Math.round(((total - rank) / (total - 1)) * 100);
    }
});

const memberRadarLatestValue = computed(() => {
    const rawDays = latestBookingDaysDifference.value;

    // If rawDays is null, undefined, or an empty string, treat it as 0.
    if (rawDays === null || rawDays === undefined || rawDays === '') {
        return 0;
    }

    const daysDifference = Number(rawDays);

    if (daysDifference <= 7) {
        return 100;
    } else {
        // Calculate additional weeks after the first week (round up)
        const weeksAfter = Math.ceil((daysDifference - 7) / 7);
        const value = 100 - 10 * weeksAfter;
        return value < 0 ? 0 : value;
    }
});

const memberRadarAvgAttendanceValue = computed(() => {
    // Ensure the rankings object exists
    const rankings = memberAvgAttendanceTwelveWeeks?.value?.rankings;
    if (!rankings) return 0;

    if (selectedMember.value.membershipId > 0) {
        const rank = rankings.memberMembershipRank;
        const total = rankings.memberMembershipCount;
        if (!rank || !total) return 0;
        if (total === 1) return 100;
        return Math.round(((total - rank) / (total - 1)) * 100);
    } else {
        const rank = rankings.allMemberRank;
        const total = rankings.allMembersCount;
        if (!rank || !total) return 0;
        if (total === 1) return 100;
        return Math.round(((total - rank) / (total - 1)) * 100);
    }
});

const memberRadarStandingValue = computed(() => {
    if (selectedMember.value.membershipId > 0) {
        // Use membershipRank and totalMembershipMembers when member has an active membership.
        const rawRank = memberStandingRankInfo?.value.membershipRank;
        const rankStr = rawRank ? rawRank.toString().replace(/(st|nd|rd|th)$/i, '') : '';
        const rank = parseInt(rankStr, 10);
        const total = memberStandingRankInfo?.value.totalMembershipMembers;
        if (!rank || !total) return 0;
        if (total === 1) return 100;
        return Math.round(((total - rank) / (total - 1)) * 100);
    } else {
        // Otherwise, use rankAll and totalAllMembers.
        const rawRank = memberStandingRankInfo?.value.rankAll;
        const rankStr = rawRank ? rawRank.toString().replace(/(st|nd|rd|th)$/i, '') : '';
        const rank = parseInt(rankStr, 10);
        const total = memberStandingRankInfo?.value.totalAllMembers;
        if (!rank || !total) return 0;
        if (total === 1) return 100;
        return Math.round(((total - rank) / (total - 1)) * 100);
    }
});

const activeMM = computed(() =>
    memberMembership.value?.memberMemberships.find(m => m.status === 'active')
)

const memberRadarRankValue = computed(() => {
    // Gather the five radar values.
    const values = [
        memberRadarAttendanceValue.value,
        memberRadarStandingValue.value,
        memberRadarAvgAttendanceValue.value,
        memberRadarLatestValue.value,
        memberRadarRankRanking.value
    ];

    // Calculate the average.
    const sum = values.reduce((acc, val) => acc + val, 0);
    const avg = sum / values.length;

    // Define the grade boundaries, ordered from highest to lowest.
    // For example:
    // avg in [95, 100] => "S+"
    // avg in [90, 95)  => "S"
    // avg in [85, 90)  => "A+"
    // ... and so forth.
    const gradeBoundaries = [
        { threshold: 95, label: "S+" },
        { threshold: 90, label: "S" },
        { threshold: 85, label: "A+" },
        { threshold: 80, label: "A" },
        { threshold: 75, label: "B+" },
        { threshold: 70, label: "B" },
        { threshold: 65, label: "C+" },
        { threshold: 60, label: "C" },
        { threshold: 55, label: "D+" },
        { threshold: 50, label: "D" },
        { threshold: 45, label: "E+" },
        { threshold: 40, label: "E" },
        { threshold: 35, label: "F+" },
        { threshold: 30, label: "F" },
        { threshold: 25, label: "G+" },
        { threshold: 20, label: "G" },
        { threshold: 15, label: "H+" },
        { threshold: 10, label: "H" },
        { threshold: 5, label: "I+" },
        { threshold: 0, label: "I" }
    ];

    // Iterate over the boundaries and return the first label where avg meets or exceeds the threshold.
    for (let i = 0; i < gradeBoundaries.length; i++) {
        if (avg >= gradeBoundaries[i].threshold) {
            return gradeBoundaries[i].label;
        }
    }

    // Fallback, though this should never happen since the last threshold is 0.
    return "I";
});

function setOpen(value) {
    isOpen.value = value;
}

const cancelChanges = async () => {

    isOpen.value = false; // Close the dialog after saving
};

function setFreezeOpen(value) {

    freezeOpen.value = value;
}

function setUnfreezeOpen(value) {
    unfreezeOpen.value = value;
}

function setExtendOpen(value) {
    extendOpen.value = value;
}

function setCancelOpen(value) {
    cancelOpen.value = value;
}


const cancelUnfreezeChanges = async () => {

    unfreezeOpen.value = false; // Close the dialog after saving
};

const cancelFreezeChanges = async () => {

    freezeOpen.value = false; // Close the dialog after saving
};

function setEditMemberOpen(value) {
    editMemberOpen.value = value;
}

const cancelMemberEditChanges = async () => {

    editMemberOpen.value = false; // Close the dialog after saving
};


const memberRadarPercentileAvg = computed(() => {
    const values = [
        memberRadarAttendanceValue.value,
        memberRadarStandingValue.value,
        memberRadarAvgAttendanceValue.value,
        memberRadarLatestValue.value,
        memberRadarRankRanking.value,
    ];
    const sum = values.reduce((acc, value) => acc + value, 0);
    return sum / values.length;
});
// --- Color mapping for program IDs ---
// Define a palette of color-blind friendly colors. Feel free to adjust the colors.


const generatePast12Weeks = () => {
    const weeks = [];
    // Set base to the end of the current week (Sunday)
    let base = dayjs().endOf('isoWeek'); // Using isoWeek so Monday is the first day; endOf('isoWeek') returns Sunday.
    for (let i = 0; i < 12; i++) {
        weeks.push(base.subtract(i, 'week').format('YYYY-MM-DD'));
    }

    // Reverse so that the oldest week comes first
    return weeks.reverse();
};

const weekLabels = computed(() => generatePast12Weeks());

const chartData = computed(() => {

    if (!memberWeeklyAttendence.value) return [];
    return weekLabels.value.map(weekDate => {

        const record = memberWeeklyAttendence.value.find(item => item.weekEndingDate === weekDate);
        // If no record exists for this week, default to an object with zero counts for each category

        if (record) {
            return record;
        } else {
            // Build a default record using the computed programCategories
            const defaultRecord = { weekEndingDate: weekDate };
            programCategories.value.forEach(cat => {
                defaultRecord[cat] = 0;
            });
            return defaultRecord;
        }
    });
});

const programCategories = computed(() => {
    let data = memberWeeklyAttendence.value;

    // Ensure data is an array
    if (!Array.isArray(data)) {
        data = Object.values(data);
    }

    const categories = new Set();
    data.forEach(item => {
        Object.keys(item).forEach(key => {
            if (key !== 'weekEndingDate') {
                categories.add(key);
            }
        });
    });

    // Using spread syntax to return an array (e.g., ["Boxings", "singinign", "all tings"])
    //console.log("programCategories", [...categories]);
    return [...categories];
});

function transformData(data) {
    // Group data by weekEndingDate
    const grouped = data.reduce((acc, item) => {
        const date = item.weekEndingDate;
        // If this week hasn't been added yet, add it as an object with the date key
        if (!acc[date]) {
            acc[date] = { weekEndingDate: date };
        }
        // Add or sum the attendanceCount for the program
        acc[date][item.programName] = (acc[date][item.programName] || 0) + item.attendanceCount;
        return acc;
    }, {});

    // Convert the object into an array
    return Object.values(grouped);
}


const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}

const openAlertDialog = () => {
    messageOpen.value = true
}

const closeAlertDialog = () => {
    messageOpen.value = false
}

const handleAlertConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)

    closeAlertDialog()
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
    try {
        const token = localStorage.getItem("token");
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000,
            });
            return;
        }

        const currentMember = memberStore.currentMember;

      
        //console.log('currentMember',currentMember)
        // Fetch various data concurrently
        const [
            gymsResponse,
            bookingsResponse,
            standingRankResponse,
            attendanceRankResponse,
            weeklyAttendanceResponse,
            membershipResponse,
            avgAttendanceTwelveWeeksResponse,
            rankRankingsResponse,
            topProgramsResponse,
            favInstructorResponse,
            favMemberDaysResponse,
            memberRanksProgressResponse,
            membershipsResponse,
            programsResponse,
            documentsResponse,
            memberDocumentsByUserResponse,
            docs,
            userInfoResponse,
            memberPaymentMethodsResponse,
        ] = await Promise.all([
            fetchGymsInfo(token),
            fetchMemberBookingsByUser(token, currentMember.memberId, API_BASE_URL),
            fetchMemberRankInTimeAtGym(token, currentMember.memberId, API_BASE_URL),
            fetchMemberRankInAttendanceAtGym(token, currentMember.memberId, API_BASE_URL),
            fetchWeeklyAttendanceByProgram(token, currentMember.memberId, API_BASE_URL),
            fetchMemberMembership(token, currentMember.memberId, API_BASE_URL),
            fetchMemberAvgAttendanceTwelveWeeks(token, currentMember.memberId, API_BASE_URL),
            fetchMemberRankRankings(token, currentMember.memberId, API_BASE_URL),
            fetchMemberTopPrograms(token, currentMember.memberId, API_BASE_URL),
            fetchMemberFavInstructor(token, currentMember.memberId, API_BASE_URL),
            fetchMemberFavDays(token, currentMember.memberId, API_BASE_URL),
            fetchMemberRanksProgress(token, currentMember.memberId, API_BASE_URL),
            fetchMemberships(token),
            fetchPrograms(token),
            fetchUserDocuments(token, API_BASE_URL),
            fetchMemberDocumentsByUser(token, currentMember.memberId, API_BASE_URL),
            fetchMemberDocuments(
                token,
                config.public.API_BASE_URL,
                currentMember.memberId,         // the memberId passed to editMember
                selected.value    // assuming this is your gymId
            ),
            fetchUserInfo(token, API_BASE_URL),
            fetchMemberPaymentMethodsByUser(token, currentMember.memberId, API_BASE_URL),
        ]);

        userInfo.value = userInfoResponse.data
        //console.log('userInfoResponse', userInfoResponse)
        //console.log('memberPaymentMethodsResponse', memberPaymentMethodsResponse)

        memberHavePaymentMethodFlag.value = memberPaymentMethodsResponse.memberHavePaymentMethodFlag
        hasDefaultPaymentMethod.value = memberPaymentMethodsResponse.hasDefaultPaymentMethod
        const now = dayjs();
        gyms.value = gymsResponse.data;
        selectedGym.value = gyms.value.find(
            (gym) => gym.gymId == selected.value
        );
        // Set reactive values from responses
        memberAttendanceRankInfo.value = attendanceRankResponse.data;
        memberWeeklyAttendence.value = transformData(weeklyAttendanceResponse.data);
        memberWeeklyAttendenceCount.value = weeklyAttendanceResponse.data.reduce(
            (sum, item) => sum + item.attendanceCount,
            0
        );
        memberDocuments.value = memberDocumentsByUserResponse.data
        memberFavInstructor.value = favInstructorResponse.data;
        memberFavDays.value = favMemberDaysResponse.data
        memberMembership.value = membershipResponse.data;

        //console.log('memberMembership.value;',memberMembership.value)

        //console.log('memberMembership.value ',memberMembership.value )
        memberAvgAttendanceTwelveWeeks.value = avgAttendanceTwelveWeeksResponse.data;
        memberRankRankings.value = rankRankingsResponse.data;
        memberTopPrograms.value = topProgramsResponse.data;
        memberStandingRankInfo.value = standingRankResponse.data;

        memberRanks.value = selectedMember.value.memberRanks
        memberRanksProgress.value = memberRanksProgressResponse.data;
        memberships.value = membershipsResponse.data;
        programs.value = programsResponse.data;
        documents.value = documentsResponse.data;

        // Process bookings: filter for checked-in and past/today occurrences
        todayPastBookings.value = bookingsResponse.data.filter((booking) => {
            const occurrenceDate = dayjs(booking.occurrence.occurrenceDate);
            return booking.checkedIn && !occurrenceDate.isAfter(now);
        });
        //console.log('todayPastBookings.value',todayPastBookings.value)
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

        selectedDocuments.value = documents.value.filter(doc => doc.gymId == selected.value);

        // Save the fetched signed documents to memberSignedDocuments.
        memberSignedDocuments.value = docs.data;
        //console.log('gymsResponse.value', gymsResponse);

        // Copy all documents from selectedDocuments into memberDocuments.
        // This makes a shallow copy so we can then modify memberDocuments.
        memberDocuments.value = [...selectedDocuments.value];

        // For each document in memberDocuments, if there is a matching document in memberSignedDocuments
        // (based on documentId), replace it with the signed version.
        memberDocuments.value = memberDocuments.value.map(doc => {
            const signedDoc = memberSignedDocuments.value.find(
                s => s.documentId === doc.documentId
            );
            return signedDoc ? signedDoc : doc;
        });
        //console.log('memberDocuments:', memberDocuments.value)
        if (todayPastBookings.value.length > 0) {
            todayPastBookings.value.sort(
                (a, b) =>
                    dayjs(b.occurrence.occurrenceDate).valueOf() -
                    dayjs(a.occurrence.occurrenceDate).valueOf()
            );
            latestBooking.value = todayPastBookings.value[0];
            latestBookingDaysDifference.value = dayjs().diff(
                dayjs(latestBooking.value.occurrence.occurrenceDate),
                "day"
            );
        } else {
            console.log("No checked-in bookings found for today or earlier.");
        }
        // console.log('memberMembership.value',memberMembership.value.membership.paymentStructureType)
        let membership = memberMembership.value.membership;
        if (memberMembership.value.membership && memberMembership.value.membership.paymentStructureType === 'sub') {
            // For subscription memberships, if sessions are limited, check usage.
            if (membership.membershipAccessSessionsType === 'limited') {
                try {
                    // Determine timezone (use UTC if none on the selected gym)
                    const tz = selectedGym.value?.timezone || 'UTC'

                    // Get “today” in that timezone
                    const todayInGymTz = moment().tz(tz)
                    const dayString = todayInGymTz.format('YYYY-MM-DD')

                    const periodType = membership.membershipAccessSessionsPeriodType; // 'day' | 'week' | 'month' | 'year'
                    const limit = parseInt(membership.membershipAccessSessionsAmount, 10) || 0;
                    let bookingCount = 0;
                    if (periodType === 'day') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }
                        // Convert sessionDateObj to "YYYY-MM-DD"

                        //console.log('going through cehkced in fr day')

                        const result = await fetchMemberCheckedInForDayByUser(
                            token,
                            selectedMember?.value?.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!result.success) {
                            throw new Error(result.message || 'Could not fetch day count');
                        }
                        bookingCount = result.dayCount;
                    } else if (periodType === 'week') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }
                        // Convert sessionDateObj to "YYYY-MM-DD"

                        const weekResult = await fetchMemberCheckedInForWeekByUser(
                            token,
                            selectedMember?.value?.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!weekResult.success) {
                            throw new Error(weekResult.message || 'Could not fetch week count');
                        }
                        console.log('result', weekResult)
                        bookingCount = weekResult.weekCount;
                    } else if (periodType === 'month') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }

                        const monthResult = await fetchMemberCheckedInForMonthByUser(
                            token,
                            selectedMember?.value?.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!monthResult.success) {
                            throw new Error(monthResult.message || 'Could not fetch month count');
                        }
                        bookingCount = monthResult.monthCount;
                    } else if (periodType === 'year') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }


                        const yearResult = await fetchMemberCheckedInForYearByUser(
                            token,
                            selectedMember?.value?.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!yearResult.success) {
                            throw new Error(yearResult.message || 'Could not fetch year count');
                        }
                        bookingCount = yearResult.yearCount;
                    }

                    membershipBalanceStatus.value = bookingCount
                    membershipPeriodicSessionLimit.value = limit
                    membershipPeriodicSessionLimitPeriodType.value = periodType

                } catch (err) {
                    console.error('Error checking booking limit:', err);
                    alert('Could not verify your booking limit at this time.');
                    return;
                }
            }
            // If subscription booking limit is not exceeded, continue.
        } else if (memberMembership.value.membership && memberMembership.value.membership.paymentStructureType === 'one') {
            // For one-time payment memberships, check if credit-based.
            if (membership.membershipAccessSessionsCreditType == 'credit') {
                membershipBalanceStatus.value = selectedMember.value.creditBalance
                //console.log('membershipBalanceStatus.value',membershipBalanceStatus.value)
            }
            // If it's unlimited or credit balance is sufficient, continue.
        }
        gymsLoaded.value = true;
    } catch (err) {
        error.value = err.message;
        console.error("Error in loadGym:", error.value);
        alert(error.value)
        navigateTo('/members')
    }
};

const selectedMembership = computed(() => {
    // Look up the membership by comparing membershipId.

    const membership = memberships.value.memberships.find(
        (membership) => membership.membershipId === form.value.membershipId
    );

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
    if (membership?.membershipDurationType === 'seasonal') {
        const endDate = new Date(membership.membershipDurationSeasonalEndDate);
        const today = new Date();
        // compare only date portion if you want to ignore time:
        if (endDate < today) {
            alert(
                `Warning: This seasonal membership expired on ${endDate.toLocaleDateString()}.`
            );
        }
    }
    //console.log('membership',membership)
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


onMounted(async () => {

    // Set the current member from the store
    selectedMember.value = memberStore.currentMember;
    //console.log('selectedMember',selectedMember.value)
    // If no member is selected, alert and redirect
    if (!selectedMember.value) {
        alert("No member selected");
        router.push('/members');
        return
    } else {
        console.log('Current member from store:', selectedMember.value);
    }
    await loadGym();
});

// Separate watch() block for changes in `selected`
watch(selected, (newValue) => {
    // If selected value is 'a' or 0, flag gymsLoaded as false.
    //console.log('gyms', gyms)
    if (selected.value === 'a' || selected.value === 0) {
        gymsLoaded.value = false;
    } else if (gyms.value != null) {
        selectedGym.value = gyms.value.find(gym => gym.gymId === newValue);

    }
}, { immediate: true });



function getDateOnly(isoDateStr) {
    if (!isoDateStr) return "";
    return isoDateStr.split("T")[0];
}

const memberAvgAttendanceTwelveWeeksPercentageChange = computed(() => {
    // Check if attendanceData and its required properties exist

    if (
        !memberAvgAttendanceTwelveWeeks.value ||
        !memberAvgAttendanceTwelveWeeks.value.currentPeriod ||
        !memberAvgAttendanceTwelveWeeks.value.previousPeriod ||
        memberAvgAttendanceTwelveWeeks.value.currentPeriod.averageWeeklyAttendance == null ||
        memberAvgAttendanceTwelveWeeks.value.previousPeriod.averageWeeklyAttendance == null
    ) {
        return 0; // or any default value you prefer
    }

    const currentAvg = memberAvgAttendanceTwelveWeeks.value.currentPeriod.averageWeeklyAttendance;
    const previousAvg = memberAvgAttendanceTwelveWeeks.value.previousPeriod.averageWeeklyAttendance;

    // Avoid division by zero
    if (previousAvg === 0) {
        return currentAvg > 0 ? 100 : 0;
    }

    return ((currentAvg - previousAvg) / previousAvg) * 100;
});

const radarChartData = computed(() => ({
    labels: ['Attendance', 'Avg Attdnce', 'Standing', 'Latest', 'Experience'],
    datasets: [{
        label: 'Activity',
        data: [memberRadarAttendanceValue.value, memberRadarAvgAttendanceValue.value, memberRadarStandingValue.value, memberRadarLatestValue.value, memberRadarRankRanking.value],
        fill: true,
        backgroundColor: '#166534', // Fully opaque green-800
        borderColor: '#166534',
        pointBackgroundColor: '#166534',
        pointRadius: 0,
        pointHoverRadius: 0
    }]
}));

const radarChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: {
            display: false // Hide the legend
        }
    },
    scales: {
        r: {
            min: 0,  // set the minimum value to 0
            max: 100, // set the maximum value to 100
            ticks: {
                display: false // Hide the scale numbers if desired
            }
        }
    }
};
const favoriteDays = computed(() => {
    if (!memberFavDays.value || memberFavDays.value.length === 0) {
        return 'N/A';
    }
    return memberFavDays.value.map(item => item.dayOfWeek).join(' & ');
});

const totalBookings = computed(() => {
    if (!memberFavDays.value || memberFavDays.value.length === 0) {
        return 0;
    }
    return memberFavDays.value.reduce((sum, item) => sum + (item.totalBookings || 0), 0);
});

// Compute the average bookings with null checks
const averageBookings = computed(() => {
    if (!memberFavDays.value || memberFavDays.value.length === 0) {
        return 0;
    }
    return totalBookings.value / memberFavDays.value.length;
});

function viewDocument(document) {
    // Build default placeholders if no membership is selected,
    // otherwise build placeholders based on membership data.


    let placeholders = {};
    if (!memberMembership.value.membership || !memberMembership.value.membership.membershipDurationType) {
        placeholders = {
            gym_name: selectedGym.value.name,
            member_first_name: selectedMember.value.firstName,
            member_last_name: selectedMember.value.lastName,
            dob: selectedMember.value.dayOfBirth + '/' + selectedMember.value.monthOfBirth + '/' + selectedMember.value.yearOfBirth,
            address:
                selectedMember.value.address + ' ' + selectedMember.value.address2 + ', ' +
                selectedMember.value.city + ', ' + selectedMember.value.state + ' ' +
                selectedMember.value.postcode + ', ' + selectedMember.value.country,
            phone: selectedMember.value.phoneNumber,
            email: selectedMember.value.email,
            today_date: new Date(),
            contact_name: selectedMember.value.emergencyName,
            contact_phone: selectedMember.value.emergencyPhoneNumber,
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
        const membershipType = memberMembership.value.membership.membershipDurationType;
        let membershipDurationPlaceholder = '';
        let startDatePlaceholder = '';
        let endDatePlaceholder = '';

        if (membershipType === 'duration') {
            membershipDurationPlaceholder =
                memberMembership.value.membership.membershipDuration + ' ' +
                memberMembership.value.membership.membershipDurationPeriod;
            startDatePlaceholder = 'N/A';
            endDatePlaceholder = 'N/A';
        } else if (membershipType === 'seasonal') {
            membershipDurationPlaceholder = 'Seasonal';
            startDatePlaceholder = memberMembership.value.membership.membershipDurationSeasonalStartDate;
            endDatePlaceholder = memberMembership.value.membership.membershipDurationSeasonalEndDate;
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
            member_first_name: selectedMember.value.firstName,
            member_last_name: selectedMember.value.lastName,
            dob: selectedMember.value.dayOfBirth + '/' + selectedMember.value.monthOfBirth + '/' + selectedMember.value.yearOfBirth,
            address:
                selectedMember.value.address + ' ' +
                selectedMember.value.address2 + ', ' +
                selectedMember.value.city + ', ' +
                selectedMember.value.state + ' ' +
                selectedMember.value.postcode + ', ' +
                selectedMember.value.country,
            phone: selectedMember.value.phoneNumber,
            email: selectedMember.value.email,
            today_date: new Date(),
            contact_name: selectedMember.value.emergencyName,
            contact_phone: selectedMember.value.emergencyPhoneNumber,
            // Derived membership placeholders based on the membership data
            membership_duration: membershipDurationPlaceholder,
            start_date: startDatePlaceholder,
            end_date: endDatePlaceholder,
            signup_fee: memberMembership.value.membership.membershipPaymentSignupFee,
            cancel_fee: memberMembership.value.membership.membershipDurationCancellationFee,
            membership_title: memberMembership.value.membership.membershipName,
            membership_fees: memberMembership.value.membership.membershipPaymentAmount,
            membership_recurrence: memberMembership.value.membership.membershipPaymentPeriodType,
            membership_late_fee: memberMembership.value.membership.membershipPaymentLateFee,
            membership_access_days: getAccessDaysLabel(memberMembership.value.membership.membershipAccessDaysType),
            membership_limit_sessions:
                memberMembership.value.membership.signaturePad +
                ' per ' +
                memberMembership.value.membership.membershipAccessSessionsPeriodType,
        };
    }
    viewDocumentId.value = document.documentId;
    viewDocumentTitle.value = document.documentTitle
    viewDocumentContent.value = document.documentContent
    viewDocumentSignatureRequired.value = document.signature_required
    viewDocumentSignatureUrl.value = document.signed_url;
    viewDocumentContent.value = replacePlaceholders(document.documentContent, placeholders);

    // We can set any data we want to show in the dialog here


    // Actually open the dialog
    isOpen.value = true;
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
async function memberBilling() {
    memberStore.setMember(selectedMember.value)
    navigateTo("/memberBilling")
    //console.log('selectedMember', selectedMember.value)
}

// Define the edit and delete actions
const editMember = async () => {
    //console.log('chartData',chartData)
    //console.log('selectedMember', selectedMember.value)
    editMemberOpen.value = true;
    savedSignatures.value = [];
    state.file = null;
    // Navigate to the edit page (assuming you're using Vue Router)
    //router.push(`/edit-member/${memberId}`);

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

        //console.log('Merged memberDocuments.value', memberDocuments.value);
    } catch (err) {
        console.error("Error fetching member documents:", err);
    }

};

const resetRank = (programId) => {
    const memberRank = selectedMember.value.memberRanks.find(
        (rankObj) => rankObj.programId === programId
    );
    if (memberRank) {
        selectedRanks.value[programId] = memberRank.rankId;
    } else {
        selectedRanks.value[programId] = null;
    }
};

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

const saveChanges = async () => {
    // Logic for saving changes
    await updateMember();

    editMemberOpen.value = false; // Close the dialog after saving
};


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
        let response = null
        try {
            response = await $fetch(
                `${config.public.API_BASE_URL}/member/${selectedMember.value.memberId}`,
                {
                    method: "PUT",
                    headers: { Authorization: `Bearer ${token}` },
                    body: formData,
                }
            );
            // …success path…
        } catch (err) {
            // If it’s our special NO_PAYMENT_METHOD error
            if (err?.data?.code === "NO_PAYMENT_METHOD") {
                alert(err.data.message);
                // Redirect to billing page
                router.push("/memberBilling");
            } else {
                // Fallback for other errors
                alert(err.message || "An unexpected error occurred");
            }
        }
        //console.log('response',response)
        const [

            standingRankResponse,
            attendanceRankResponse,
            weeklyAttendanceResponse,
            membershipResponse,
            avgAttendanceTwelveWeeksResponse,
            rankRankingsResponse,
            memberRanksProgressResponse,
            documentsResponse,
            memberDocumentsByUserResponse,
            docs,
        ] = await Promise.all([
            fetchMemberRankInTimeAtGym(token, selectedMember.value.memberId, API_BASE_URL),
            fetchMemberRankInAttendanceAtGym(token, selectedMember.value.memberId, API_BASE_URL),
            fetchWeeklyAttendanceByProgram(token, selectedMember.value.memberId, API_BASE_URL),
            fetchMemberMembership(token, selectedMember.value.memberId, API_BASE_URL),
            fetchMemberAvgAttendanceTwelveWeeks(token, selectedMember.value.memberId, API_BASE_URL),
            fetchMemberRankRankings(token, selectedMember.value.memberId, API_BASE_URL),
            fetchMemberRanksProgress(token, selectedMember.value.memberId, API_BASE_URL),
            fetchUserDocuments(token, API_BASE_URL),
            fetchMemberDocumentsByUser(token, selectedMember.value.memberId, API_BASE_URL),
            fetchMemberDocuments(
                token,
                config.public.API_BASE_URL,
                selectedMember.value.memberId,         // the memberId passed to editMember
                selected.value    // assuming this is your gymId
            )
        ]);
        memberStandingRankInfo.value = standingRankResponse.data;
        memberAttendanceRankInfo.value = attendanceRankResponse.data;
        memberDocuments.value = memberDocumentsByUserResponse.data
        memberMembership.value = membershipResponse.data;


        documents.value = documentsResponse.data;
        selectedDocuments.value = documents.value.filter(doc => doc.gymId == selected.value);
        memberWeeklyAttendence.value = transformData(weeklyAttendanceResponse.data);
        memberWeeklyAttendenceCount.value = weeklyAttendanceResponse.data.reduce(
            (sum, item) => sum + item.attendanceCount,
            0
        );
        memberRanksProgress.value = memberRanksProgressResponse.data;
        memberAvgAttendanceTwelveWeeks.value = avgAttendanceTwelveWeeksResponse.data;
        memberRankRankings.value = rankRankingsResponse.data;
        // Save the fetched signed documents to memberSignedDocuments.
        memberSignedDocuments.value = docs.data;


        // Copy all documents from selectedDocuments into memberDocuments.
        // This makes a shallow copy so we can then modify memberDocuments.
        memberDocuments.value = [...selectedDocuments.value];

        // For each document in memberDocuments, if there is a matching document in memberSignedDocuments
        // (based on documentId), replace it with the signed version.
        memberDocuments.value = memberDocuments.value.map(doc => {
            const signedDoc = memberSignedDocuments.value.find(
                s => s.documentId === doc.documentId
            );
            return signedDoc ? signedDoc : doc;
        });
        // Update the gymsMembers array with the response data
        //console.log('response',response)
        gymsMembers.value = response;

        selectedMember.value = gymsMembers.value.find(member => (member.memberId == selectedMember.value.memberId))
        //console.log('memberDocuments:', memberDocuments.value)
        memberRanks.value = selectedMember.value.memberRanks
        let membership = memberMembership.value.membership;

        if (memberMembership.value.membership && memberMembership.value.membership.paymentStructureType === 'sub') {
            // For subscription memberships, if sessions are limited, check usage.
            if (membership.membershipAccessSessionsType === 'limited') {
                try {
                    const today = new Date();
                    const yyyy = today.getFullYear();
                    const mm = String(today.getMonth() + 1).padStart(2, '0');
                    const dd = String(today.getDate()).padStart(2, '0');
                    const dayString = `${yyyy}-${mm}-${dd}`;
                    const periodType = membership.membershipAccessSessionsPeriodType; // 'day' | 'week' | 'month' | 'year'
                    const limit = parseInt(membership.membershipAccessSessionsAmount, 10) || 0;
                    let bookingCount = 0;
                    if (periodType === 'day') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }
                        // Convert sessionDateObj to "YYYY-MM-DD"



                        const result = await fetchMemberCheckedInForDayByUser(
                            token,
                            selectedMember.value.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!result.success) {
                            throw new Error(result.message || 'Could not fetch day count');
                        }
                        bookingCount = result.dayCount;
                    } else if (periodType === 'week') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }
                        // Convert sessionDateObj to "YYYY-MM-DD"

                        const weekResult = await fetchMemberCheckedInForWeekByUser(
                            token,
                            selectedMember.value.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!weekResult.success) {
                            throw new Error(weekResult.message || 'Could not fetch week count');
                        }
                        console.log('result', weekResult)
                        bookingCount = weekResult.weekCount;
                    } else if (periodType === 'month') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }

                        const monthResult = await fetchMemberCheckedInForMonthByUser(
                            token,
                            selectedMember.value.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!monthResult.success) {
                            throw new Error(monthResult.message || 'Could not fetch month count');
                        }
                        bookingCount = monthResult.monthCount;
                    } else if (periodType === 'year') {
                        const token = localStorage.getItem('token');
                        if (!token) {
                            router.push('/login');
                            return;
                        }


                        const yearResult = await fetchMemberCheckedInForYearByUser(
                            token,
                            selectedMember.value.memberId,
                            selectedMember.value.gymId,
                            dayString,
                            config.public.API_BASE_URL
                        );
                        if (!yearResult.success) {
                            throw new Error(yearResult.message || 'Could not fetch year count');
                        }
                        bookingCount = yearResult.yearCount;
                    }

                    membershipBalanceStatus.value = bookingCount
                    membershipPeriodicSessionLimit.value = limit
                    membershipPeriodicSessionLimitPeriodType.value = periodType

                } catch (err) {
                    console.error('Error checking booking limit:', err);
                    alert('Could not verify your booking limit at this time.');
                    return;
                }
            }
            // If subscription booking limit is not exceeded, continue.
        } else if (memberMembership.value.membership && memberMembership.value.membership.paymentStructureType === 'one') {
            // For one-time payment memberships, check if credit-based.
            if (membership.membershipAccessSessionsCreditType == 'credit') {
                membershipBalanceStatus.value = selectedMember.value.creditBalance
                //console.log('membershipBalanceStatus.value',membershipBalanceStatus.value)
            }
            // If it's unlimited or credit balance is sufficient, continue.
        }
        alertTitle.value = 'Member details updated successfully';
        alertSubtitle.value = 'The member details have been successfully updated.';
        alertButton.value = "Great!";
        openAlertDialog();
        //console.log('memberStore?.currentMember?.membershipId', memberStore)
    } catch (err) {
        console.log('Error updating member', err);
        error.value = err.message;
    }
}
const cancelDocumentChanges = async () => {

    isOpen.value = false; // Close the dialog after saving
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

    //console.log('savedSignatures', savedSignatures);
    isOpen.value = false;
    // Handle the success response here, e.g., show a success message or redirect
    alertTitle.value = 'Document signed successfully';
    alertSubtitle.value = 'Please click on Save changes to upload the signed docuement to the cloud';
    alertButton.value = "Sure";
    openAlertDialog();
};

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
const displayedBookings = computed(() => {
    return todayPastBookings.value.slice(0, bookingsToShow.value)
})

const loadMoreBookings = () => {
    bookingsToShow.value += 20
}

function freezeMembership() {
    // 1) Find the “active” membership record

    freezeStartDate.value = minFreezeDate.value
    //console.log('freeze membermembership', memberMembership.value.memberMemberships)
    const active = memberMembership.value.memberMemberships.find(m => m.status === 'active')

    // 2) If there isn’t one
    if (!active) {
        alert('You have no active membership to freeze.')
        return
    }

    // 3) Check if its endDate is in the past
    if (active.endDate) {
        const today = new Date();
        const end = new Date(active.endDate);

        if (end < today) {
            alert(
                `Sorry, this membership expired on ${end.toLocaleDateString()} and cannot be frozen.`
            );
            return;
        }
    }


    // 4) Otherwise we’re good to open the freeze dialog
    //    (you can also stash `active` into a ref here if you need it)
    freezeOpen.value = true
    // e.g. selectedMembership.value = active
    console.log('freezing membership', active)
}

function unfreezeMembership() {
    //console.log('memberMembership',memberMembership)
    let activeMM = memberMembership.value?.memberMemberships?.find(m => m.status === 'active')
    if (!activeMM) {
        return alert('No active membership to unfreeze.')
    }
    // optional: status / date checks here...
    setUnfreezeOpen(true)
}
function extendMembership() {
    setExtendOpen(true)
}

function cancelMembership() {
    setCancelOpen(true)
}



const cancelDate = computed(() => {
    // if they explicitly chose 0 weeks, “today” in gym’s tz:
    if (cancelWeeks.value === 0) {
        return moment().tz(gymTz.value).format('YYYY-MM-DD')
    }
    // if invalid or negative, show nothing:
    if (!cancelWeeks.value || cancelWeeks.value < 0) {
        return ''
    }
    // otherwise: “today + cancelWeeks” in gym’s tz:
    return moment()
        .tz(gymTz.value)
        .add(cancelWeeks.value, 'weeks')
        .format('YYYY-MM-DD')
})


const endMessage = computed(() => {

    const active = memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active')

    // no active or no end date
    if (!active?.endDate) {
        return 'This membership has no end date.'
    }

    const ed = moment(active.endDate, 'YYYY-MM-DD')
    const today = moment().startOf('day')

    if (ed.isBefore(today, 'day')) {
        // ended already
        return `This membership ended on ${ed.format('LL')}.`
    }

    // still running
    return `This membership will finish on ${ed.format('LL')}.`
})
const endMessageExtended = computed(() => {
    if (!extendEndDate.value) return ''
    const active = memberMembership.value.memberMemberships.find(m => m.status === 'active')
    const ed = active?.endDate
    if (!ed) return ''
    // calculate the bumped end date
    const newEnd = new Date(ed)
    newEnd.setDate(newEnd.getDate() + freezeWeeks.value * 7)

    const localIsoDate = moment(newEnd).format('LL');
    return `With extension, this membership will finish on ${(localIsoDate)}.`
})

const endMessageReverseExtended = computed(() => {
    // only when rollback switch is on
    if (!rollbackEndDate.value) return ''
    // find the active membership
    const active = memberMembership.value?.memberMemberships?.find(m => m.status === 'active')
    if (!active) return ''

    const { endDate, frozenStartDate, frozenEndDate } = active
    // need all three dates to compute
    if (!endDate || !frozenStartDate || !frozenEndDate) return ''

    // diff in days between frozen range
    const diffDays = moment(frozenEndDate).diff(moment(frozenStartDate), 'days')
    // subtract that many days from the endDate
    const rollbackDate = moment(endDate).subtract(diffDays, 'days').format('LL')

    return `With rollback, this membership will finish on ${rollbackDate}.`
})
const startMessage = computed(() => {
    // 1) If memberMembership is missing or has no memberMemberships array:
    if (
        !memberMembership.value ||
        !Array.isArray(memberMembership.value.memberMemberships) ||
        memberMembership.value.memberMemberships.length === 0
    ) {
        return 'We did not find a membership start date'
    }

    // 2) Look for an “active” entry:
    const active = memberMembership.value.memberMemberships.find(
        (m) => m.status === 'active'
    )

    // 3) If there’s no active record or it has no startDate:
    if (!active || !active.startDate) {
        return 'We did not find a membership start date'
    }

    const tz = selectedGym.value?.timezone || 'UTC'
    const nowGym = moment.tz(tz).startOf('day')
    const startGym = moment.tz(active.startDate, tz).startOf('day')

    if (startGym.isAfter(nowGym)) {
        return `This membership will start on ${startGym.format('LL')}.`
    }
    // 4) Finally, format the startDate:
    return `This membership started on ${startGym.format('LL')}.`
})
const freezeEndDate = computed(() => {
    if (!freezeStartDate.value || !freezeWeeks.value) return null
    const d = new Date(freezeStartDate.value)
    d.setDate(d.getDate() + (freezeWeeks.value * 7))
    // format as yyyy-mm-dd
    return d.toISOString().slice(0, 10)
})

const currentActiveMembership = computed(() => {
    const list = memberMembership.value?.memberMemberships
    if (!Array.isArray(list)) return null
    return list.find(m => m.status === 'active') || null
})

const membershipStatus = computed(() => {

    if (memberMembership.value) {
        let activeMembership = memberMembership.value.memberMemberships.find(m => m.status == 'active')
        const m = activeMembership

        const today = new Date()

        if (!m) {
            return 'Not Active'
        }

        if (m.startDate && new Date(m.startDate) > today) {
            return 'Pending';
        }

        // 1) Cancelled?
        if (m.scheduledCancellationDate && new Date(m.scheduledCancellationDate) <= today) {
            return 'Cancelled'
        }
        // 2) Frozen?
        if (m.frozenStartDate && m.frozenEndDate) {
            const start = new Date(m.frozenStartDate)
            const end = new Date(m.frozenEndDate)
            if (today >= start && today <= end) {
                return 'Frozen'
            }
        }
        // 3) Expired?
        if (m.endDate && new Date(m.endDate) < today) {
            return 'Expired'
        }
        // 4) Otherwise it's still running
        return 'Active'
    } else { return }
})
async function submitFreeze() {
    // basic validation
    await loading(true);
    if (!freezeStartDate.value) {
        return alert('Please pick a start date.')
    }
    if (freezeWeeks.value < 1 || freezeWeeks.value > 52) {
        return alert('Duration must be between 1 and 52 weeks.')
    }
    const activeMM = memberMembership.value.memberMemberships.find(m => m.status === 'active');
    if (!activeMM) {
        return alert('No active membership to freeze.');
    }
    const payload = {
        // you’ll need to pass the memberMembershipId or memberId + membershipId
        memberMembershipId: memberMembership.value.memberMemberships.find(m => m.status === 'active').memberMembershipId,
        startDate: freezeStartDate.value,
        weeks: freezeWeeks.value,
        extendEndDate: extendEndDate.value,
        sendEmailToMember: sendEmail.value
    }

    try {
        const token = localStorage.getItem('token')
        const res = await freezeMembershipByUser(token, API_BASE_URL, payload)
        if (res.success) {

            const updated = res.data

            // overwrite your local ref/Pinia store
            memberMembership.value.membership = updated.membership
            memberMembership.value.memberMemberships = updated.memberMemberships

            alert('Membership frozen!')
            setFreezeOpen(false)
            // TODO: reload your member data
        }
        else alert('Failed: ' + res.message)

    } catch (err) {
        console.error(err)
        alert('Error freezing membership.')
    }
    await loading(false);
}
async function confirmUnfreeze() {
    await loading(true);
    const active = activeMM.value
    if (!active || !active.frozenStartDate) {
        return alert("Nothing to un-freeze.")
    }

    try {
        const token = localStorage.getItem("token")
        const payload = {
            memberMembershipId: active.memberMembershipId,
            rollback: rollbackEndDate.value
        }
        const res = await unfreezeMembershipByUser(token, API_BASE_URL, payload)
        if (!res.success) {
            return alert("Couldn’t cancel freeze: " + res.message)
        }

        // Overwrite local state:
        const updated = res.data
        memberMembership.value.membership = updated.membership
        memberMembership.value.memberMemberships = updated.memberMemberships

        alert("Freeze cancelled.")
        unfreezeOpen.value = false
    }
    catch (err) {
        console.error(err)
        alert("Error cancelling freeze.")
    }
    await loading(false);
}

const frozenWeeks = computed(() => {
    if (!memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenStartDate || !memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenEndDate)
        return 0
    const start = new Date(memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenStartDate)
    const end = new Date(memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenEndDate)
    return Math.round((end - start) / (1000 * 60 * 60 * 24 * 7))
})


const frozenStart = computed(() =>
    memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenStartDate
        ? getDateOnly(memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenStartDate)
        : '–'
)

const frozenEnd = computed(() =>
    memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenEndDate
        ? getDateOnly(memberMembership.value.memberMemberships.find(m => m.status == 'active').frozenEndDate)
        : '–'
)

const membershipFreezeStatus = computed(() => {
    const active = memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active')

    // no frozen dates → not frozen
    if (!active?.frozenStartDate || !active.frozenEndDate) {
        return 'NotFrozen'
    }
    //console.log('selectedGym',selectedGym.value)
    const gymTz = selectedGym.value?.timezone || 'UTC'
    // parse all dates in the same TZ
    const today = moment().tz(gymTz)
    const start = moment.tz(active.frozenStartDate, gymTz)
    const end = moment.tz(active.frozenEndDate, gymTz)

    // inclusive between?
    if (today.isBefore(end, 'day', '[]')) {
        return 'Frozen'
    }

    return 'NotFrozen'
})

const freezeMessage = computed(() => {
    const gymTz = selectedGym.value?.timezone || 'UTC'
    //console.log('memberMembership', memberMembership)
    const mm = memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active')
    if (!mm?.frozenStartDate || !mm.frozenEndDate) return 'No freeze upcoming'

    const start = moment.tz(mm.frozenStartDate, gymTz)
    const end = moment.tz(mm.frozenEndDate, gymTz)
    const now = moment().tz(gymTz)

    if (now.isBefore(start, 'day')) {
        const daysUntil = start.diff(now, 'days')
        return `The freeze will start on ${start.format('YYYY-MM-DD')} (in ${daysUntil} day${daysUntil === 1 ? '' : 's'}) and end on ${end.format('YYYY-MM-DD')}.`
    }
    else if (now.isBetween(start, end, 'day', '[]')) {
        const daysLeft = end.diff(now, 'days')
        return `The freeze started on ${start.format('YYYY-MM-DD')} and will end on ${end.format('YYYY-MM-DD')} (in ${daysLeft} day${daysLeft === 1 ? '' : 's'}).`
    }
    else {
        return `The account was frozen from ${start.format('YYYY-MM-DD')} to ${end.format('YYYY-MM-DD')}.`
    }
})

const durationTypes = ['duration', 'seasonal']
const canExtend = computed(() =>
    durationTypes.includes(memberMembership.value?.membership?.membershipDurationType)
)

const originalExpiry = computed(() => {
    if (!memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active').endDate) return '— no end date —'
    return moment(memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active').endDate).format('YYYY-MM-DD')
})
const newExpiry = computed(() => {
    if (!memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active').endDate) return ''
    return moment(memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active').endDate)
        .add(extendWeeks.value, 'weeks')
        .format('YYYY-MM-DD')
})

async function confirmExtend() {
    // 1) Validate
    await loading(true);
    if (!extendWeeks.value || extendWeeks.value < 1 || extendWeeks.value > 52) {
        return alert('Please enter between 1 and 52 weeks.')
    }
    const mm = memberMembership.value
        ?.memberMemberships
        .find(m => m.status === 'active')
    if (!mm) return alert('No active membership!')

    // 2) Call API
    const payload = {
        memberMembershipId: mm.memberMembershipId,
        weeks: extendWeeks.value
    }
    const token = localStorage.getItem('token')
    const res = await extendMembershipByUser(token, API_BASE_URL, payload)

    // 3) On success, replace the local record
    if (res.success) {
        const updatedMM = res.data  // => { memberMembershipId, startDate, endDate, frozenStartDate, frozenEndDate, ... }
        const arr = memberMembership.value.memberMemberships
        const idx = arr.findIndex(x => x.memberMembershipId === updatedMM.memberMembershipId)
        if (idx >= 0) {
            // Vue 3: this is enough to trigger reactivity
            arr[idx] = updatedMM
        }

        alert(`Membership extended successfully!`)
        setExtendOpen(false)
    }
    else {
        alert('Extend failed: ' + res.message)
    }
    await loading(false);
}

const isCancellationScheduled = computed(() =>
    activeMM.value?.scheduledCancellationDate
)

// 3️⃣ Build a `gymTz` computed to pull out the gym’s timezone or default to 'UTC'.
const gymTz = computed(() => {
    return selectedGym.value?.timezone || "UTC"
})


async function confirmCancellation() {
    await loading(true);
    // Validate weeks (0–52)
    if (cancelWeeks.value < 0 || cancelWeeks.value > 52) {
        return alert("Please enter a number of weeks between 0 and 52.")
    }

    const mm = activeMM.value
    if (!mm) {
        return alert("No active membership to cancel.")
    }

    // We'll send exactly the number of weeks to the backend.
    // The backend (see membershipController) will recalc its own scheduledCancellationDate,
    // but for immediate UI feedback we also want to use our computed `cancelDate`.
    const token = localStorage.getItem("token")
    const payload = {
        memberMembershipId: mm.memberMembershipId,
        weeks: cancelWeeks.value,
    }

    // Call the API
    const res = await cancelMembershipByUser(token, API_BASE_URL, payload)
    if (!res.success) {
        await loading(false);
        return alert("Cancellation failed: " + res.message)
      
    }

    // 8️⃣ Update local model so UI immediately updates:
    mm.scheduledCancellationDate = cancelDate.value
    // We keep `cancellationEffectiveDate` = original endDate
    mm.cancellationEffectiveDate = mm.endDate

    alert(`Membership will be cancelled on ${cancelDate.value}.`)
    cancelOpen.value = false
    await loading(false);
}
async function undoCancelMembership() {

    const schedISO = activeMM.value.scheduledCancellationDate
    if (!schedISO) return alert('Nothing to undo.')

    const scheduledDate = new Date(schedISO)
    const today = new Date()
    const humanDate = getDateOnly(schedISO)   // e.g. “2025-06-06”

    let promptText
    if (scheduledDate < today) {
        // cancellation already took effect
        promptText = `This membership was cancelled on ${humanDate}.\n\n` +
            `Do you want to undo that cancellation?`
    } else {
        // cancellation is still in the future
        promptText = `This membership is scheduled to cancel on ${humanDate}.\n\n` +
            `Do you want to undo that cancellation?`
    }

    if (!window.confirm(promptText)) {
        return
    }
    await loading(true);
    try {
        const token = localStorage.getItem('token')
        const res = await undoCancelMembershipByUser(token, API_BASE_URL, {
            memberMembershipId: activeMM.value.memberMembershipId
        })
        if (!res.success) {
            await loading(false);
            return alert('Couldn’t undo cancellation: ' + res.message)

        }

        // clear locally so UI updates instantly
        activeMM.value.scheduledCancellationDate = null
        activeMM.value.cancellationEffectiveDate = null

        alert('Cancellation undone.')
    } catch (err) {
        console.error(err)
        alert('Error undoing cancellation.')
    }
    await loading(false);
}

const loading = async (state) => {
    loadingOpen.value = state

    if (state) {
        await new Promise(resolve => setTimeout(resolve, 20)); // Simulate loading delay
    }
}
const tomorrow = computed(() => {
  return moment().tz(selectedGym.value.timezone).add(1, 'day').format('YYYY-MM-DD')
})
const minFreezeDate = computed(() => {
  const start = currentActiveMembership.value?.startDate
  if (!start) return tomorrow.value
  // compare strings ISO-style
  return start > tomorrow.value ? start : tomorrow.value
})
</script>
<template>
    <div v-if="loadingOpen"
        class="z-50 fixed top-1 left-1 w-[100vw] h-[100vh] bg-gray-500 bg-opacity-70 flex items-center justify-center">
        <Icon class="z-50 cursor-pointer text-bottom text-white animate-spin" size="200"
            name="material-symbols:circles-ext-outline" />

    </div>
    <div v-if="gymsLoaded">
        <header v-if="selectedMember" class="pb-2 flex w-full gap-2 flex-col">
            <div class="flex ">
                <div class="content-end">
                    <img class="aspect-square max-w-[50px] rounded-full mr-3" v-if="selectedMember.photoUrl"
                        :src="selectedMember.photoUrl" alt="Gym Profile Picture" />
                    <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else :src="profile_picture"
                        alt="Gym Profile Picture" />
                </div>
                <div class="">
                    <h1 class="font-bold text-3xl capitalize flex ">
                        {{ selectedMember.firstName }} {{ selectedMember.lastName }} <span
                            class="text-xs text-muted-foreground">{{ selectedMember.memberId }}</span>
                    </h1>
                    <h5 class="text-gray-400 text-sm italic">
                        {{ selectedMember.email }} {{ selectedMember.phoneNumber }}
                    </h5>
                </div>
            </div>
            <div class="flex gap-2">
                <Button class="bg-green-800 " @click="editMember()">Edit Member</Button><Button class="bg-green-800 "
                    @click="memberBilling()">Member Billing</Button>
            </div>
        </header>
        <main>
            <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Member last checkedin
                        </CardTitle>

                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:checked-bag-outline" />
                    </CardHeader>
                    <CardContent>
                        <div class="text-2xl font-bold">
                            <p>
                                {{
                                    (latestBookingDaysDifference === '' ||
                                        latestBookingDaysDifference === null ||
                                        latestBookingDaysDifference === undefined)
                                        ? 'Never Checked In'
                                        : (Number(latestBookingDaysDifference) === 0
                                            ? 'Today'
                                            : latestBookingDaysDifference + ' days ago')
                                }}
                            </p>

                        </div>
                        <p class="text-xs text-muted-foreground">
                            Last date checked in was at {{ latestBooking?.occurrence?.occurrenceDate || 'N/A' }}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Longest standing member rank
                        </CardTitle>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                            class="h-4 w-4 text-muted-foreground">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                    </CardHeader>
                    <CardContent>
                        <div class="text-2xl font-bold">
                            <span>
                                {{ selectedMember?.membershipId > 0
                                    ? memberStandingRankInfo.membershipRank
                                    : memberStandingRankInfo.rankAll }}
                            </span>
                            <span class="font-normal text-sm text-gray-500"> /
                                {{ selectedMember?.membershipId > 0
                                    ? memberStandingRankInfo?.totalMembershipMembers
                                    : memberStandingRankInfo?.totalAllMembers }} Total
                            </span>
                        </div>
                        <p class="text-xs text-muted-foreground">

                            Total time since joining the gym: {{ memberStandingRankInfo.duration }}

                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Attendance rank in gym
                        </CardTitle>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                            class="h-4 w-4 text-muted-foreground">
                            <rect width="20" height="14" x="2" y="5" rx="2" />
                            <path d="M2 10h20" />
                        </svg>
                    </CardHeader>
                    <CardContent>
                        <div class="text-2xl font-bold">
                            <span v-if="selectedMember && selectedMember.membershipId > 0">
                                {{ memberAttendanceRankInfo?.memberMembershipRank?.rank }}<span
                                    class="font-normal text-sm text-gray-500"> / {{
                                        memberAttendanceRankInfo?.totalMembershipMembers }} total</span>
                            </span>
                            <span v-else>
                                {{ memberAttendanceRankInfo?.memberAllRank?.rank }}<span
                                    class="font-normal text-sm text-gray-500"> / {{
                                        memberAttendanceRankInfo?.totalAllMembers }} total</span>
                            </span>
                        </div>
                        <p class="text-xs text-muted-foreground">
                            Total attendance in record:
                            <span v-if="selectedMember && selectedMember.membershipId > 0">
                                {{ memberAttendanceRankInfo?.memberMembershipRank?.attendanceCount }}
                            </span>
                            <span v-else>
                                {{ memberAttendanceRankInfo?.memberAllRank?.attendanceCount }}
                            </span>
                            sessions
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Avg attendence in the last 12 weeks
                        </CardTitle>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                            class="h-4 w-4 text-muted-foreground">
                            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                        </svg>
                    </CardHeader>
                    <CardContent>
                        <div class="text-2xl font-bold">
                            {{ (memberAvgAttendanceTwelveWeeks?.currentPeriod?.averageWeeklyAttendance || 0).toFixed(1)
                            }} <span class="font-normal text-sm text-gray-500">session(s)/week</span>
                        </div>
                        <p class="text-xs text-muted-foreground">
                            <span :class="{
                                'text-green-800': memberAvgAttendanceTwelveWeeksPercentageChange > 0,
                                'text-red-700': memberAvgAttendanceTwelveWeeksPercentageChange <= 0
                            }" class="text-sm font-bold">
                                {{
                                    memberAvgAttendanceTwelveWeeksPercentageChange > 0
                                        ? '+' + memberAvgAttendanceTwelveWeeksPercentageChange.toFixed(2)
                                        : memberAvgAttendanceTwelveWeeksPercentageChange.toFixed(2)
                                }}%
                            </span>
                            from the previous period
                        </p>
                    </CardContent>


                </Card>
            </div>
            <div class="grid gap-4 md:grid-cols-1 lg:grid-cols-2 mt-4">
                <Card class="row-span-2">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Attendance in the past 12 weeks
                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:check-circle" />
                    </CardHeader>
                    <CardContent>
                        <!-- Ensure your BarChart component uses the options prop -->
                        <BarChart v-if="memberWeeklyAttendence && memberWeeklyAttendence.length" :data="chartData"
                            index="weekEndingDate" :categories='programCategories' :rounded-corners="4"
                            :y-formatter="(tick) => typeof tick === 'number' ? new Intl.NumberFormat('us').format(tick) : ''"
                            :show-grid-line="false" :type="'stacked'" :colors="customColors" />

                    </CardContent>
                    <CardFooter class="">
                        <p class="mt-2 text-xs text-muted-foreground">

                            This member has attended a total of <span class="font-bold text-lg text-black  "> {{
                                memberWeeklyAttendenceCount }}</span> sessions in the
                            past 12 weeks
                        </p>
                    </CardFooter>
                </Card>
                <Card class="row-span-1">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Current membership
                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:id-card-rounded" />
                    </CardHeader>
                    <CardContent>
                        <!-- Ensure your BarChart component uses the options prop -->
                        <div class="text-xl font-bold flex items-center pb-2">
                            <span class="w-2 h-2 rounded-full mr-2 flex animate-ping"
                                :style="{ backgroundColor: memberMembership?.membership?.membershipColor || '' }"></span>
                            {{ memberMembership?.membership?.membershipName || 'N/A' }}
                            <span v-if="memberMembership?.membership" class="text-sm font-normal italic pl-2">

                                <template
                                    v-if="memberMembership.membership.paymentStructureType === 'sub' && memberMembership.membership.membershipAccessSessionsType === 'unlimited'">
                                    (Unlimited)
                                </template>
                                <template
                                    v-else-if="memberMembership.membership.paymentStructureType === 'one' && memberMembership.membership.membershipAccessSessionsType === 'limited'">
                                    (Credit)
                                </template>
                                <template
                                    v-else-if="memberMembership.membership.paymentStructureType === 'one' && memberMembership.membership.membershipAccessSessionsType === 'unlimited'">
                                    (Unlimited)
                                </template>
                                <template
                                    v-else-if="memberMembership.membership.paymentStructureType === 'sub' && memberMembership.membership.membershipAccessSessionsType === 'limited'">
                                    (Limited)
                                </template>

                            </span>

                            <span class="font-normal ml-auto">
                                <span v-if="membershipStatus === 'Active'" class="items-center flex">
                                    <Icon class="text-yellow-400" name="material-symbols:electric-bolt" size="20" />
                                    Active
                                </span>
                                <span v-else-if="membershipStatus === 'Expired'" class="items-center flex">
                                    <Icon class="text-gray-500 mx-2" name="material-symbols:hourglass-empty"
                                        size="20" />
                                    Expired
                                </span>
                                <span v-else-if="membershipStatus === 'Frozen'" class="items-center flex">
                                    <Icon class="text-blue-400 mx-2" name="material-symbols:severe-cold" size="20" />
                                    Frozen
                                </span>
                                <span v-else-if="membershipStatus === 'Cancelled'" class="items-center flex">
                                    <Icon class="text-red-500 mx-2" name="material-symbols:cancel" size="20" />
                                    Cancelled
                                </span>
                                <span v-else-if="membershipStatus === 'Pending'" class="items-center flex">
                                    <Icon class="text-orange-500 mx-2" name="material-symbols:pending" size="20" />
                                    Pending
                                </span>
                                <span v-else class="items-center flex">
                                    <Icon class="text-gray-400 mx-2" name="material-symbols:cancel" size="20" />
                                    Not Active
                                </span>
                            </span>

                        </div>
                        <p v-if="memberMembership?.membership" class="text-sm mb-2">
                            <template v-if="memberMembership?.membership.paymentStructureType === 'sub'">
                                <template v-if="memberMembership.membership.membershipAccessSessionsType === 'limited'">
                                    This member currently has used
                                    <span class="font-bold text-lg"> {{ membershipBalanceStatus !== undefined ?
                                        membershipBalanceStatus : 0 }}</span>
                                    out of <span class="font-bold text-lg">
                                        {{ membershipPeriodicSessionLimit !== undefined ? membershipPeriodicSessionLimit
                                            :
                                            'N/A' }}</span>
                                    sessions this
                                    {{ membershipPeriodicSessionLimitPeriodType !== undefined ?
                                        membershipPeriodicSessionLimitPeriodType : '' }}.
                                </template>
                                <template
                                    v-else-if="memberMembership.membership.membershipAccessSessionsType === 'unlimited'">
                                    This membership allows this member to attend unlimited amount of sessions.
                                </template>
                            </template>
                            <template v-else-if="memberMembership.membership.paymentStructureType === 'one'">
                                <template
                                    v-if="memberMembership.membership.membershipAccessSessionsCreditType === 'credit'">
                                    This member currently has <span class="font-bold text-lg">
                                        {{ (membershipBalanceStatus && membershipBalanceStatus != undefined) ?
                                            membershipBalanceStatus : 0 }}</span>
                                    sessions left to use.
                                </template>
                                <template
                                    v-else-if="memberMembership.membership.membershipAccessSessionsCreditType === 'unlimited'">
                                    This membership allows this member to attend unlimited amount of sessions.
                                </template>
                            </template>
                        </p>
                        <p v-if="memberMembership.membership && membershipStatus != 'Cancelled' && !currentActiveMembership.scheduledCancellationDate"
                            class=" text-xs text-muted-foreground flex ">

                            {{ startMessage }}<br>
                            {{ endMessage }}<br><br>
                            <Button v-if="canExtend" @click="extendMembership()"
                                class="ml-auto  px-4 py-2 bg-green-800 text-white rounded">
                                Extend Membership
                            </Button>


                        </p>
                        <div class="space-y-3">
                            <div v-if="memberMembership?.membership && membershipStatus != 'Expired' && membershipStatus != 'Cancelled' && memberMembership?.membership?.paymentStructureType=='sub'"
                                class="flex gap-4">
                                <span class="rounded-md p-2 bg-blue-400 text-sm text-white">{{ freezeMessage }} </span>
                                <Button
                                    @click="membershipFreezeStatus === 'Frozen' ? unfreezeMembership() : freezeMembership()"
                                    class="ml-auto mt-auto px-4 py-2 bg-green-800 text-white rounded">
                                    {{ membershipFreezeStatus === 'Frozen' ? 'Cancel Freeze' : 'Freeze Membership' }}
                                </Button>
                            </div>
                            <div v-if="activeMM && membershipStatus != 'Expired'" class="flex gap-4 items-center">
                                <span class="text-sm ">
                                    <span v-if="isCancellationScheduled"
                                        class="rounded-md p-2 bg-red-800 text-sm text-white">
                                        Scheduled cancellation on {{ activeMM.scheduledCancellationDate?.split('T')[0]
                                        }}
                                    </span>
                                </span>

                                <Button @click="isCancellationScheduled ? undoCancelMembership() : cancelMembership()"
                                    class="px-4 py-2 bg-yellow-800 ml-auto text-white rounded">
                                    {{ isCancellationScheduled ? "Don't Cancel" : "Cancel Membership" }}
                                </Button>
                            </div>
                        </div>
                    </CardContent>

                </Card>
                <Card class="row-span-1">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Overall Member Status & Rank
                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:pentagon" />
                    </CardHeader>
                    <CardContent class="flex items-top flex-col">
                        <!-- Ensure your BarChart component uses the options prop -->
                        <div class="text-6xl font-bold text-gray-500" :class="{
                            'text-red-700': memberRadarRankValue === 'S' || memberRadarRankValue === 'S+',
                            'text-orange-500': memberRadarRankValue === 'A' || memberRadarRankValue === 'A+',
                            'text-purple-700': memberRadarRankValue === 'B' || memberRadarRankValue === 'B+',
                            'text-blue-700': memberRadarRankValue === 'C' || memberRadarRankValue === 'C+',
                            'text-green-800': memberRadarRankValue === 'D' || memberRadarRankValue === 'D+',
                            'text-black': memberRadarRankValue === 'E' || memberRadarRankValue === 'E+',
                            'text-gray-700': memberRadarRankValue === 'F+' || memberRadarRankValue === 'F'
                        }" style="-webkit-text-stroke: 1px black; text-stroke: 1px black;">
                            {{ memberRadarRankValue }}
                        </div>
                        <div class="w-full h-64">
                            <Radar :data="radarChartData" :options="radarChartOptions" />
                        </div>

                    </CardContent>
                    <CardFooter>
                        <p class="mt-2 text-xs text-muted-foreground">
                            This member has an average percentile of {{ memberRadarPercentileAvg }}
                        </p>
                    </CardFooter>
                </Card>

            </div>
            <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mt-4">
                <Card class="col-span-2 md:col-span-1">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">

                            Top Programs
                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:sports-gymnastics" />
                    </CardHeader>
                    <CardContent class="items-center ">
                        <div class="text-2xl font-bold">
                            <div v-if="memberTopPrograms?.length > 0" class="flex flex-row items-center">
                                <!-- Display the first program's name and totalCheckIns -->
                                <span class="w-2 h-2 rounded-full mr-2 flex animate-ping"
                                    :style="{ backgroundColor: memberTopPrograms[0]?.programColor || '' }"></span>
                                <p>{{ memberTopPrograms[0].programName }}</p>

                            </div>
                            <div v-else>
                                <p class="text-gray-500">No top program available</p>
                            </div>
                        </div>
                        <p v-if="memberTopPrograms?.length > 0" class=" text-xs text-muted-foreground">
                            This member has attended a total of <span class="font-bold text-lg text-black  "> {{
                                memberTopPrograms[0].totalCheckIns }}</span> sessions for
                            this program
                        </p>
                    </CardContent>

                </Card>
                <Card class="col-span-2 order-2 lg:order-1" :style="{
                    backgroundImage: `linear-gradient(to right, rgba(255,255,255,1), transparent), url(${memberFavInstructor && memberFavInstructor.instructorPhotoUrl ? memberFavInstructor.instructorPhotoUrl : profile_picture})`,
                    backgroundPosition: 'right center, right center',
                    backgroundRepeat: 'no-repeat, no-repeat',
                    backgroundSize: '50%, 50%'
                }">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Favourite Instructor
                        </CardTitle>

                    </CardHeader>
                    <CardContent class="items-center ">
                        <div class="text-2xl font-bold">
                            <div v-if="memberFavInstructor && memberFavInstructor.instructorId"
                                class="flex items-center space-x-2">
                                <!-- Avatar -->

                                <!-- Name -->
                                <div class="text-2xl font-bold">
                                    {{ memberFavInstructor.instructorFirstName || 'N/A' }} {{ memberFavInstructor.alias
                                        || '' }}
                                </div>

                            </div>
                            <!-- Fallback if no instructor found -->
                            <div v-else>
                                <p class="text-gray-500">No favorite instructor found.</p>
                            </div>
                        </div>
                        <p v-if="memberFavInstructor && memberFavInstructor.instructorId"
                            class=" text-xs text-muted-foreground">
                            This user has attended a total of <span class="font-bold text-lg text-black  "> {{
                                memberFavInstructor.totalCheckIns }} </span> sessions with this instructor
                        </p>

                    </CardContent>

                </Card>
                <Card class="order-1 lg:order-2 col-span-2 md:col-span-1">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            Favourite Days (Last 12 wks)
                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:calendar-month" />
                    </CardHeader>
                    <CardContent class=" items-top ">
                        <div class="text-2xl font-bold">
                            {{ favoriteDays }}
                        </div>
                        <p class="mt-2 text-xs text-muted-foreground">
                            On average, the member attended <span class="font-bold text-lg text-black  "> {{
                                averageBookings }} </span> sessions in the past 12 weeks on each of these days
                        </p>
                    </CardContent>

                </Card>
            </div>
            <div class="grid gap-4 md:grid-cols-1 lg:grid-cols-2 mt-4">

                <Card class="">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            <span>
                                Ranks

                            </span>


                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:trophy" />
                    </CardHeader>

                    <CardContent class="grid  overflow-y-auto p-3 ">
                        <!-- Heading row -->
                        <div class="grid grid-cols-4 font-bold text-xs bg-gray-100 p-2">
                            <div>Program</div>
                            <div>Rank</div>
                            <div class="pl-1">To the next rank</div>

                        </div>
                        <div v-for="(rank, index) in memberRanks" :key="index"
                            class="grid grid-cols-4 text-xs border-b p-1 gap-2 mb-1">
                            <!-- Display program name -->
                            <div class="my-1 flex items-center"> <span class="text-white rounded-sm p-2 "
                                    :style="{ backgroundColor: rank.rank.program.programColor }">
                                    {{ rank.rank.program.programName }}
                                </span>
                                <Icon v-if="rank.rank.program.automaticPromotion" class="ml-auto text-green-800"
                                    size="20" name="material-symbols:astrophotography-auto"
                                    title="This program has automatic promotion enabled" />
                            </div>
                            <!-- Display rank name -->
                            <div class="">

                                <div class="col-span-1 w-full flex items-center flex-col">
                                    <!-- Check if a rank object exists -->
                                    {{ rank.rank.name }}
                                    <div v-if="rank" class="col-span-1 h-full w-full flex items-center">
                                        <!-- Case: secondaryColorPlacement 'none' or null -->
                                        <div v-if="!rank.rank.program.secondaryColorPlacement || rank.rank.program.secondaryColorPlacement === 'none'"
                                            class="flex items-center w-full min-h-[20px] border-black border-solid border-2"
                                            :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                            <div v-for="n in rank.rank.level" :key="n"
                                                class="w-1/12 max-w-[7px] min-h-[20px] ml-1"
                                                :style="{ backgroundColor: rank.rank.levelColor }">
                                            </div>
                                        </div>

                                        <!-- Case: secondaryColorPlacement 'bottom' -->
                                        <div class="w-full self-center"
                                            v-if="rank.rank.program.secondaryColorPlacement === 'bottom'">
                                            <div class="w-full h-[10px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                                                :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                                <div v-for="n in rank.rank.level" :key="n"
                                                    class="w-1/12 max-w-[7px] h-[9px] ml-1"
                                                    :style="{ backgroundColor: rank.rank.levelColor }">
                                                </div>
                                            </div>
                                            <div class="w-full h-[10px] self-center flex border-black border-solid border-l-2 border-r-2 border-b-2"
                                                :style="{ backgroundColor: rank.rank.secondaryColor === 'noColor' ? rank.rank.color : rank.rank.secondaryColor }">
                                                <div v-for="n in rank.rank.level" :key="n"
                                                    class="w-1/12 max-w-[7px] h-[8px] ml-1"
                                                    :style="{ backgroundColor: rank.rank.levelColor }">
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Case: secondaryColorPlacement 'middle' -->
                                        <div class="w-full self-center"
                                            v-if="rank.rank.program.secondaryColorPlacement === 'middle'">
                                            <div class="w-full h-[7px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                                                :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                                <div v-for="n in rank.rank.level" :key="n"
                                                    class="w-1/12 max-w-[7px] h-[6px] ml-1"
                                                    :style="{ backgroundColor: rank.rank.levelColor }">
                                                </div>
                                            </div>
                                            <div class="w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2"
                                                :style="{ backgroundColor: rank.rank.secondaryColor === 'noColor' ? rank.rank.color : rank.rank.secondaryColor }">
                                                <div v-for="n in rank.rank.level" :key="n"
                                                    class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                                    :style="{ backgroundColor: rank.rank.levelColor }">
                                                </div>
                                            </div>
                                            <div class="w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2 border-b-2"
                                                :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                                <div v-for="n in rank.rank.level" :key="n"
                                                    class="w-1/12 max-w-[7px] h-[5px] ml-1"
                                                    :style="{ backgroundColor: rank.rank.levelColor }">
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>

                            <!-- Auto Promo: display Yes/No based on the automaticPromotion flag from program -->
                            <div v-if="rank.rank.program.automaticPromotion"
                                class="flex flex-col items-center col-span-2  relative group inline-block">

                                <div class="">Progress</div>
                                <div class="w-full bg-gray-200 rounded mx-2" style="height: 21px;">
                                    <!-- Progress fill with conditional text color -->
                                    <div class="bg-green-800 rounded flex items-center justify-center" :style="{
                                        width: (memberRanksProgress[index]?.progress?.totalAverage ?? 0) + '%',
                                        height: '21px',
                                        color: ((memberRanksProgress[index]?.progress?.totalAverage ?? 0) < 50 ? 'black' : 'white')
                                    }">
                                        {{ (memberRanksProgress[index]?.progress?.totalAverage ?? 0) >= 20
                                            ? (memberRanksProgress[index]?.progress?.totalAverage ?? 0) + '%'
                                            : '' }}
                                    </div>
                                </div>
                                <div
                                    class="absolute left-1/2 transform -translate-x-1/2 -bottom-full mb-2 z-50 hidden group-hover:block bg-white border border-gray-300 p-2 rounded shadow text-xs whitespace-nowrap">
                                    <div v-if="rank.rank.program.daysInRankFlag">Days In Rank: <div
                                            class="w-full bg-gray-200 rounded" style="height: 21px;">
                                            <!-- Progress fill with conditional text color -->
                                            <div class="bg-green-800 rounded flex items-center justify-center" :style="{
                                                width: (memberRanksProgress[index]?.progress?.daysInRank?.progressPercentage ?? 0) + '%',
                                                height: '21px',
                                                color: ((memberRanksProgress[index]?.progress?.daysInRank?.progressPercentage ?? 0) < 50 ? 'black' : 'white')
                                            }">
                                                {{ memberRanksProgress[index]?.progress?.daysInRank?.progressPercentage
                                                    ?? 0 }}%
                                            </div>
                                        </div>
                                    </div>
                                    <div v-if="rank.rank.program.sessionsInRankFlag">Sessions In Rank: <div
                                            class="w-full bg-gray-200 rounded" style="height: 21px;">
                                            <!-- Progress fill with conditional text color -->
                                            <div class="bg-green-800 rounded flex items-center justify-center" :style="{
                                                width: (memberRanksProgress[index]?.progress?.sessionsInRank?.progressPercentage ?? 0) + '%',
                                                height: '21px',
                                                color: ((memberRanksProgress[index]?.progress?.sessionsInRank?.progressPercentage ?? 0) < 50 ? 'black' : 'white')
                                            }">
                                                {{
                                                    memberRanksProgress[index]?.progress?.sessionsInRank?.progressPercentage
                                                    ?? 0 }}%
                                            </div>
                                        </div>
                                    </div>
                                    <div v-if="rank.rank.program.totalDaysFlag">Total Days: <div
                                            class="w-full bg-gray-200 rounded" style="height: 21px;">
                                            <!-- Progress fill with conditional text color -->
                                            <div class="bg-green-800 rounded flex items-center justify-center" :style="{
                                                width: (memberRanksProgress[index]?.progress?.totalDays?.progressPercentage ?? 0) + '%',
                                                height: '21px',
                                                color: ((memberRanksProgress[index]?.progress?.totalDays?.progressPercentage ?? 0) < 50 ? 'black' : 'white')
                                            }">
                                                {{
                                                    memberRanksProgress[index]?.progress?.totalDays?.progressPercentage
                                                    ?? 0 }}%
                                            </div>
                                        </div>
                                    </div>
                                    <div v-if="rank.rank.program.totalSessionsFlag">Total Sessions: <div
                                            class="w-full bg-gray-200 rounded" style="height: 21px;">
                                            <!-- Progress fill with conditional text color -->
                                            <div class="bg-green-800 rounded flex items-center justify-center" :style="{
                                                width: (memberRanksProgress[index]?.progress?.sessions?.progressPercentage ?? 0) + '%',
                                                height: '21px',
                                                color: ((memberRanksProgress[index]?.progress?.sessions?.progressPercentage ?? 0) < 50 ? 'black' : 'white')
                                            }">
                                                {{
                                                    memberRanksProgress[index]?.progress?.sessions?.progressPercentage
                                                    ?? 0 }}%
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>


                        </div>
                        <p class=" text-xs text-muted-foreground">
                            You can hover over the progress bars for a more detailed progression status. Programs with
                            <Icon class="ml-auto text-green-800" size="20"
                                name="material-symbols:astrophotography-auto" />
                            icon means it has automatic promotion enabled.
                        </p>
                    </CardContent>

                </Card>

                <Card class="">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            <span>
                                Member's Waivers & Contracts

                            </span>


                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="material-symbols:file-copy-outline" />
                    </CardHeader>

                    <CardContent class="grid  overflow-y-auto p-3">
                        <!-- Heading row -->
                        <div class="grid grid-cols-4 font-bold text-xs bg-gray-100 p-2 space-x-6 ">
                            <div>Name</div>
                            <div>Signed</div>
                            <div>Date</div>
                            <div class="flex justify-center space-x-2">
                                <span>Actions</span>
                            </div>
                        </div>

                        <!-- Document rows -->
                        <div v-for="document in memberDocuments" :key="document.documentId"
                            class="grid grid-cols-4 text-sm p-2 space-x-6 border-b">
                            <div>{{ document.documentTitle }}</div>
                            <div class="flex items-center justify-left">
                                <Icon v-if="document.signed || document.signature_required"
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
            </div>
            <div class="grid gap-4 md:grid-cols-1 lg:grid-cols-2 mt-4">
                <Card class="">
                    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle class="text-xs font-medium">
                            <span>
                                Bookings

                            </span>


                        </CardTitle>
                        <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                            name="mdi:calendar-arrow-right" />
                    </CardHeader>

                    <CardContent class="grid  overflow-y-auto p-3">
                        <!-- Heading row -->
                        <div class="grid  grid-cols-4 font-bold text-xs bg-gray-100 p-2 space-x-6">
                            <div>Past Sessions</div>
                            <div class="col-span-2">Occurrence Day & Time</div>

                            <div class="flex justify-center">Checked In</div>
                        </div>
                        <div>
                            <!-- Bookings rows (only show displayedBookings) -->
                            <div v-for="booking in displayedBookings" :key="booking.bookingId"
                                class="grid grid-cols-4 text-sm p-2 space-x-6 border-b">
                                <!-- Session: show sessionName and sessionId -->
                                <div>
                                    <div>
                                        {{ booking.occurrence.session.sessionName ||
                                            booking.occurrence.session.sessionId }}
                                        <small class="text-gray-500">({{ booking.occurrence.session.sessionId
                                            }})</small>
                                    </div>
                                </div>
                                <!-- Occurrence Day: use session.sessionDay if available, else compute from occurrenceDate -->
                                <div class="col-span-2">
                                    {{ new Date(booking.occurrence.occurrenceDate).toLocaleDateString() }}
                                    {{ booking.occurrence.startHour }}:{{
                                        booking.occurrence.startMinutes.toString().padStart(2,
                                            "0") }}
                                    <small>
                                        {{ booking.occurrence.session.sessionDay ||
                                            new Date(booking.occurrence.occurrenceDate).toLocaleDateString(undefined, {
                                                weekday: "short",
                                            }) }}
                                    </small>
                                </div>




                                <!-- Checked In: tick or cross -->
                                <div class="flex justify-center">
                                    <Icon v-if="booking.checkedIn" name="mdi:check-circle" class="text-green-500"
                                        size="20" />
                                    <Icon v-else name="mdi:close-circle" class="text-red-500" size="20" />
                                </div>
                            </div>

                            <!-- Load More button (only shows if there are more bookings than currently displayed) -->
                            <div v-if="todayPastBookings.length > bookingsToShow"
                                class="text-center mt-4 flex justify-right">
                                <button @click="loadMoreBookings"
                                    class="bg-green-800 text-white py-1 text-xs px-2 rounded ml-auto">
                                    Load More
                                </button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </main>
        <Footer />
    </div>
    <Dialog :open="editMemberOpen" @update:open="setEditMemberOpen">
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
                        <select id="membership" :disabled="!memberHavePaymentMethodFlag||!hasDefaultPaymentMethod" v-model="form.membershipId"
                            class="mt-1 block w-full pl-3 pr-10 py-2 text-base border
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
                    <div v-if="!memberHavePaymentMethodFlag||!hasDefaultPaymentMethod"
                        class="col-span-1 lg:col-span-9 sm:col-span-6 p-6 rounded-md border border-red-500 bg-red-50 text-red-700">
                        <p class="font-bold">No default payment methods found.</p>
                        <p>
                            Please <span @click="memberBilling()" class="underline cursor-pointer">click here</span>
                            to add a payment method before assigning a membership.
                        </p>
                    </div>
                    <div v-if="selectedMembership && memberHavePaymentMethodFlag && hasDefaultPaymentMethod"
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

                    <div v-else-if="!selectedMembership && !memberHavePaymentMethodFlag && !hasDefaultPaymentMethod"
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
                <Button class="bg-white text-black border mt-2" @click="cancelMemberEditChanges">Cancel</Button>
                <Button class="mt-2" :disabled=!formActivation @click="saveChanges">Save changes</Button><br>


            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
    <Dialog :open="isOpen" @update:open="setOpen">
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
    <Dialog :open="freezeOpen" @update:open="setFreezeOpen">
        <DialogScrollContent>
            <DialogHeader class="pb-0">
                <DialogTitle class="font-normal">
                    Freeze
                    <span class="font-bold">{{ memberMembership?.membership?.membershipName || 'N/A' }}</span>
                    for <span class="font-bold">{{ selectedMember.firstName }} {{ selectedMember.lastName }}</span>
                </DialogTitle>
            </DialogHeader>

            <div class="flex space-x-4 p-4">
                <div>
                    <Label for="freeze-date">Freeze start date</Label>
                    <Input id="freeze-date" :min="minFreezeDate" type="date"
                        v-model="freezeStartDate" class="mt-1 w-auto" />
                </div>
                <div>
                    <Label for="freeze-weeks">Duration (weeks)</Label>
                    <Input id="freeze-weeks" type="number" v-model.number="freezeWeeks" min="1" max="52"
                        class="mt-1 w-20" />
                </div>
                <div>
                    <Label>Freeze will end on</Label>
                    <p class="mt-1">{{ freezeEndDate || '— pick date & duration —' }}</p>
                </div>
            </div>

            <!-- only if not ongoing: -->
            <div v-if="memberMembership?.membership?.membershipDurationType != 'ongoing'"
                class="flex items-center space-x-2 px-4">
                <Switch v-model:checked="extendEndDate" id="extend-switch" />
                <Label for="extend-switch" class="!mb-0">
                    Extend membership end date by frozen period
                </Label>
            </div>

            <p class="text-sm px-4"> <!-- when extendEndDate is off, show the normal endMessage -->
                <span v-if="!extendEndDate">{{ endMessage }}</span>
                <!-- when extendEndDate is on, show the extended version -->
                <span v-else>{{ endMessageExtended }}</span>
            </p>
            <div class="flex items-center space-x-2 px-4 mt-1">
                <Switch v-model:checked="sendEmail" id="send-email-switch" />
                <Label for="send-email-switch" class="!mb-0">
                    Send email to member for this freeze
                </Label>
            </div>
            <DialogFooter class="pt-0">
                <Button variant="secondary" @click="setFreezeOpen(false)">
                    Cancel
                </Button>
                <Button @click="submitFreeze">
                    Confirm Freeze
                </Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>

    <Dialog :open="unfreezeOpen" @update:open="setUnfreezeOpen">
        <DialogScrollContent>
            <DialogHeader>
                <DialogTitle>
                    Unfreeze
                    <span class="font-bold">
                        {{ memberMembership?.membership?.membershipName || 'N/A' }}
                    </span>
                    for {{ selectedMember.firstName }} {{ selectedMember.lastName }}
                </DialogTitle>
            </DialogHeader>

            <div class="p-4 space-y-2">
                <div>
                    <strong>Frozen from:</strong> {{ frozenStart }}
                </div>
                <div>
                    <strong>Frozen until:</strong> {{ frozenEnd }}
                </div>
            </div>

            <div class="px-4 flex items-center space-x-2" v-if="!currentActiveMembership.scheduledCancellationDate">
                <Switch v-model:checked="rollbackEndDate" id="rollback-switch" />
                <Label for="rollback-switch" class="!mb-0">
                    Roll back membership end date by {{ frozenWeeks }} week(s)?
                </Label>
            </div>

            <div class="px-4 text-sm mt-1" v-if="rollbackEndDate">
                {{ endMessageReverseExtended }}
            </div>

            <div class="px-4 text-sm mt-1" v-else>
                {{ endMessage }}
            </div>

            <DialogFooter>
                <Button variant="secondary" @click="unfreezeOpen = false">
                    Cancel
                </Button>
                <Button @click="confirmUnfreeze">
                    Confirm Unfreeze
                </Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>

    <Dialog :open="extendOpen" @update:open="setExtendOpen">
        <DialogScrollContent class="w-full max-w-md p-4">
            <DialogHeader>
                <DialogTitle class="font-medium text-lg">
                    Extend
                    <span class="font-bold">
                        {{ memberMembership?.membership?.membershipName || 'Membership' }}
                    </span>
                    for {{ selectedMember.firstName }} {{ selectedMember.lastName }}
                </DialogTitle>
                <DialogDescription class="text-sm text-gray-600">
                    Original expiry: <strong>{{ originalExpiry }}</strong>
                </DialogDescription>
            </DialogHeader>

            <div class="mt-4 space-y-4">
                <div>
                    <Label for="extend-weeks">Extend by (weeks)</Label>
                    <Input id="extend-weeks" type="number" v-model.number="extendWeeks" min="1" max="52"
                        class="mt-1 w-24" />
                </div>

                <div class="text-sm">
                    New expiry will be: <strong>{{ newExpiry }}</strong>
                </div>
            </div>

            <DialogFooter class="mt-6">
                <Button variant="secondary" @click="setExtendOpen(false)">
                    Cancel
                </Button>
                <Button @click="confirmExtend">
                    Confirm Extend
                </Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
    <Dialog :open="cancelOpen" @update:open="setCancelOpen">
        <DialogScrollContent class="p-6 space-y-4">
            <DialogHeader>
                <DialogTitle>
                    Schedule Cancellation of
                    <span class="font-bold">{{ memberMembership?.membership?.membershipName }}</span>
                </DialogTitle>
            </DialogHeader>

            <div class="grid grid-cols-2 gap-4">
                <div>
                    <Label for="cancel-weeks">Delay (weeks)</Label>
                    <Input id="cancel-weeks" type="number" v-model.number="cancelWeeks" min="0" max="52"
                        class="mt-1 w-20" />
                </div>
                <div>
                    <Label>Will cancel on</Label>
                    <p class="mt-1 font-medium">
                        {{ cancelDate || '— pick a number of weeks —' }}
                    </p>
                </div>
            </div>

            <DialogFooter class="pt-4">
                <Button variant="secondary" @click="cancelOpen = false">
                    Back
                </Button>
                <Button @click="confirmCancellation">
                    Confirm Cancellation
                </Button>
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
                <AlertDialogCancel @click="handleAlertConfirm">{{ alertButton }}</AlertDialogCancel>

            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>

</template>
