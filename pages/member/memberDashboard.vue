<script setup>
definePageMeta({
  layout: 'member',
});
import moment from 'moment-timezone'
import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import dayjs from 'dayjs'
import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { toDate } from 'radix-vue/date'
import { fetchMemberRankInAttendanceAtGymByMember, fetchWeeklyAttendanceByProgramByMember, fetchMemberRankRankingsByMember, fetchMemberRanksProgressByMember } from '@/utils/memberUtils'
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

import isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isoWeek);
dayjs.locale('en'); // 'en' uses Monday as the first day by ISO standards
ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend)
const df = new DateFormatter('en-AU', {
  dateStyle: 'short',
})
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const gymsLoaded = ref('')
const memberProfile = ref(null);
const error = ref(null);
const router = useRouter();
const todayPastBookings = ref('')
const latestBookingDaysDifference = ref('')
const member_profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const selectedMembership = ref('')
const selectedMemberRanks = ref('')
const memberAvgAttendanceTwelveWeeks = ref('')
const memberStandingRankInfo = ref('')
const memberAttendanceRankInfo = ref('')
const memberWeeklyAttendence = ref('')
const memberWeeklyAttendenceCount = ref('')
const memberTopPrograms = ref('')
const memberRankRankings = ref('')
const latestBooking = ref('')
const memberRanks = ref('')
const selectedGym = ref('')
const memberFavInstructor = ref('')
const memberFavDays = ref('')
const memberRanksProgress = ref('')
const memberOverallLeaderboards = ref('')
const membershipBalanceStatus = ref('')
const membershipPeriodicSessionLimit = ref('')
const membershipPeriodicSessionLimitPeriodType = ref('')
const simpleListMembers = ref('')
onMounted(async () => {
  const memberToken = localStorage.getItem('memberToken');
  if (!memberToken) {
    // Redirect to login if no token is found
    console.log('token issue: memberDashboard')
    navigateTo('/')
    return;
  }

  try {
    const data = await $fetch(`${API_BASE_URL}/member/profile`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${memberToken}`,
      },
    });

    memberProfile.value = data;
    selectedMembership.value = memberProfile.value.membership
    //console.log('selectedMembership',data)
    selectedMemberRanks.value = memberProfile.value.memberRanks

    if (memberProfile.value != null && memberProfile.value.photoUrl) {
      member_profile_picture.value = memberProfile.value.photoUrl
    } else {
      member_profile_picture.value = '../_nuxt/assets/img/blank_dp.png'
    }
    gymsLoaded.value = true
    loadGym(memberProfile);

  } catch (err) {
    console.log('Error fetching member profile:', err);
    error.value = err?.data?.message || err.message || 'An error occurred';
    // Handle error (e.g., show message, redirect to login)
  }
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

const memberRadarAttendanceValue = computed(() => {
  if (memberProfile.value.membershipId > 0) {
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

  if (memberProfile.value.membershipId > 0) {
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
  if (memberProfile.value.membershipId > 0) {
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

const loadGym = async (memberProfile) => {
  const now = dayjs();
  try {
    const memberToken = localStorage.getItem('memberToken');
    if (!memberToken) {
      // Redirect to login if no token is found
      console.log('token issue: memberDashboard')
      navigateTo('/')
      return;
    }

    //console.log('memberProfile',memberProfile.value)
    // Fetch various data concurrently
    const [
   gymResponse,
      bookingsResponse,
      standingRankResponse,
      attendanceRankResponse,
      avgAttendanceTwelveWeeksResponse,
      weeklyAttendanceResponse,
      rankRankingsResponse,
      topProgramsResponse,
      favInstructorResponse,
      favMemberDaysResponse,
      memberRanksProgressResponse,
      overallLeaderboardResponse,
      allSimpleMembersResponse,
    ] = await Promise.all([
      fetchGymInfoByMember(memberToken,memberProfile.value.gymId,API_BASE_URL),
      fetchMemberBookings(memberToken, API_BASE_URL),
      fetchMemberRankInTimeAtGymByMember(memberToken, API_BASE_URL),
      fetchMemberRankInAttendanceAtGymByMember(memberToken, API_BASE_URL),
      fetchMemberAvgAttendanceTwelveWeeksByMember(memberToken, API_BASE_URL),
      fetchWeeklyAttendanceByProgramByMember(memberToken, API_BASE_URL),
      fetchMemberRankRankingsByMember(memberToken, API_BASE_URL),
      fetchMemberTopProgramsByMember(memberToken, API_BASE_URL),
      fetchMemberFavInstructorByMember(memberToken, API_BASE_URL),
      fetchMemberFavDaysByMember(memberToken, API_BASE_URL),
      fetchMemberRanksProgressByMember(memberToken, API_BASE_URL),
      fetchOverallLeaderBoardByMember(memberToken, API_BASE_URL),
      fetchAllSimpleMembersByMember(memberToken, memberProfile.value.gymId, API_BASE_URL),
    ]);
  
    selectedGym.value = gymResponse.data
    simpleListMembers.value = allSimpleMembersResponse.data;
    memberFavInstructor.value = favInstructorResponse.data;
    memberFavDays.value = favMemberDaysResponse.data
    memberStandingRankInfo.value = standingRankResponse.data;
    memberAttendanceRankInfo.value = attendanceRankResponse.data;
    memberAvgAttendanceTwelveWeeks.value = avgAttendanceTwelveWeeksResponse.data;
    memberWeeklyAttendence.value = transformData(weeklyAttendanceResponse.data);
    memberRankRankings.value = rankRankingsResponse.data;
    memberTopPrograms.value = topProgramsResponse.data;
    memberRanksProgress.value = memberRanksProgressResponse.data;
    memberRanks.value = memberProfile.value.memberRanks
    memberOverallLeaderboards.value = overallLeaderboardResponse.data
    memberWeeklyAttendenceCount.value = weeklyAttendanceResponse.data.reduce(
      (sum, item) => sum + item.attendanceCount,
      0
    );
    //console.log('memberRankRankings', memberRankRankings.value)
    // console.log('overallLeaderboardResponse', overallLeaderboardResponse.data)
    todayPastBookings.value = bookingsResponse.data.allBookings.filter((booking) => {
      const occurrenceDate = dayjs(booking.occurrenceDate);
      return booking.checkedIn && !occurrenceDate.isAfter(now);
    });

    if (todayPastBookings.value.length > 0) {
      todayPastBookings.value.sort(
        (a, b) =>
          dayjs(b.occurrenceDate).valueOf() -
          dayjs(a.occurrenceDate).valueOf()
      );
      latestBooking.value = todayPastBookings.value[0];
      latestBookingDaysDifference.value = dayjs().diff(
        dayjs(latestBooking.value.occurrenceDate),
        "day"
      );


      let membership = selectedMembership.value;
      if (membership?.paymentStructureType === 'sub') {
        // For subscription memberships, if sessions are limited, check usage.
        if (membership.membershipAccessSessionsType === 'limited') {
          try {
            const tz = selectedGym?.value?.timezone || 'UTC'

            // Get “today” in that timezone
            const todayInGymTz = moment().tz(tz)
            const dayString = todayInGymTz.format('YYYY-MM-DD')

            const periodType = membership.membershipAccessSessionsPeriodType; // 'day' | 'week' | 'month' | 'year'
            const limit = parseInt(membership.membershipAccessSessionsAmount, 10) || 0;
            let bookingCount = 0;
            //console.log('gone to here')
            //console.log('gone to here', periodType)
            if (periodType === 'day') {
              const memberToken = localStorage.getItem('memberToken');
              if (!memberToken) {
                router.push('/login');
                return;
              }
              // Convert sessionDateObj to "YYYY-MM-DD"



              const result = await fetchMemberCheckedInForDay(
                memberToken,
                memberProfile.value.gymId,
                dayString,
                config.public.API_BASE_URL
              );
              if (!result.success) {
                throw new Error(result.message || 'Could not fetch day count');
              }
              bookingCount = result.dayCount;
            } else if (periodType === 'week') {
              const memberToken = localStorage.getItem('memberToken');
              if (!memberToken) {
                router.push('/login');
                return;
              }
              // Convert sessionDateObj to "YYYY-MM-DD"

              const weekResult = await fetchMemberCheckedInForWeek(
                memberToken,
                memberProfile.value.gymId,
                dayString,
                config.public.API_BASE_URL
              );
              if (!weekResult.success) {
                throw new Error(weekResult.message || 'Could not fetch week count');
              }
              console.log('result', weekResult)
              bookingCount = weekResult.weekCount;
            } else if (periodType === 'month') {
              const memberToken = localStorage.getItem('memberToken');
              if (!memberToken) {
                router.push('/login');
                return;
              }

              const monthResult = await fetchMemberCheckedInForMonth(
                memberToken,
                memberProfile.value.gymId,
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
                router.push('/login');
                return;
              }


              const yearResult = await fetchMemberCheckedInForYear(
                memberToken,
                memberProfile.value.gymId,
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
      } else if (membership?.paymentStructureType == 'one') {
        // For one-time payment memberships, check if credit-based.
        if (membership.membershipAccessSessionsCreditType == 'credit') {
          membershipBalanceStatus.value = selectedMember.value.creditBalance
          //console.log('membershipBalanceStatus.value',membershipBalanceStatus.value)
        }
        // If it's unlimited or credit balance is sufficient, continue.
      }

    } else {
      console.log("No checked-in bookings found for today or earlier.");
    }
    // console.log('allSimpleMembersResponse', allSimpleMembersResponse)
    //console.log('finalLeaderboardAll', finalLeaderboardAll)
    //console.log('finalLeaderboardMembership', finalLeaderboardMembership)
    //console.log('selectedFinalLeaderboard', selectedFinalLeaderboard.value)

  } catch (err) {
    error.value = err.message;
    console.error("Error in loadGym:", error.value);
  }
};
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
const generatePast12Weeks = () => {
  const weeks = [];
  // Set base to the end of the current week (Sunday)
  let base = dayjs().endOf('isoWeek'); // Using isoWeek so Monday is the first day; endOf('isoWeek') returns Sunday.
  for (let i = 0; i < 12; i++) {
    weeks.push(base.subtract(i, 'week').format('YYYY-MM-DD'));
  }

  return weeks.reverse();
};

const weekLabels = computed(() => generatePast12Weeks());
const chartData = computed(() => {
  if (!memberWeeklyAttendence.value) return [];
  return weekLabels.value.map(weekDate => {
    const record = memberWeeklyAttendence.value.find(item => item.weekEndingDate == weekDate);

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

const data = [
  { name: 'Jan', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
  { name: 'Feb', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
  { name: 'Mar', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
  { name: 'Apr', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
  { name: 'May', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
  { name: 'Jun', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
  { name: 'Jul', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
]
function getDateOnly(isoDateStr) {
  if (!isoDateStr) return "";
  return isoDateStr.split("T")[0];
}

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

const finalLeaderboardAll = computed(() => {
  // Check if memberOverallLeaderboards is defined and populated.
  if (!memberOverallLeaderboards || !memberOverallLeaderboards.value) {
    return [];
  }

  // Extract each leaderboard array for all members.
  const latest = memberOverallLeaderboards.value.latestDateLeaderboard.allMembers || [];
  const standing = memberOverallLeaderboards.value.standingLeaderboard.allMembers || [];
  const attendance = memberOverallLeaderboards.value.attendanceLeaderboard.allMembers || [];
  const avgAttendance = memberOverallLeaderboards.value.averageAttendanceLeaderboard.allMembers || [];
  const progRank = memberOverallLeaderboards.value.programRankLeaderboard.allMembers || [];

  // Use a map keyed by memberId to combine scores.
  const scoresByMember = {};

  // Helper function to add scores from one leaderboard.
  // The scoreKey corresponds to the field in each record.
  function addScores(list, scoreKey) {
    list.forEach(record => {
      const id = record.memberId;
      // Initialize if not present; we'll always average by 5 (one for each leaderboard).
      if (!scoresByMember[id]) {
        scoresByMember[id] = { memberId: id, total: 0, details: {} };
      }
      // Convert to a number (if not present, use 0).
      const score = Number(record[scoreKey]) || 0;
      scoresByMember[id].total += score;
      scoresByMember[id].details[scoreKey] = score;
    });
  }

  addScores(latest, 'score');
  addScores(standing, 'standingScore');
  addScores(attendance, 'attendanceScore');
  addScores(avgAttendance, 'averageAttendanceScore');
  addScores(progRank, 'percentile');

  // Compute the average score over 5 leaderboards and sort descending.
  return Object.values(scoresByMember)
    .map(member => ({
      memberId: member.memberId,
      averageScore: member.total / 5, // Dividing by 5 because we have 5 score types.
      details: member.details
    }))
    .sort((a, b) => b.averageScore - a.averageScore);
});
const finalLeaderboardMembership = computed(() => {
  // Check if memberOverallLeaderboards is defined and populated.
  if (!memberOverallLeaderboards || !memberOverallLeaderboards.value) {
    return [];
  }

  // Extract each leaderboard array for membership members.
  const latest = memberOverallLeaderboards.value.latestDateLeaderboard.membershipMembers || [];
  const standing = memberOverallLeaderboards.value.standingLeaderboard.membershipMembers || [];
  const attendance = memberOverallLeaderboards.value.attendanceLeaderboard.membershipMembers || [];
  const avgAttendance = memberOverallLeaderboards.value.averageAttendanceLeaderboard.membershipMembers || [];
  const progRank = memberOverallLeaderboards.value.programRankLeaderboard.membershipMembers || [];

  // Use a map keyed by memberId to combine scores.
  const scoresByMember = {};

  // Helper function to add scores from one leaderboard.
  function addScores(list, scoreKey) {
    list.forEach(record => {
      const id = record.memberId;
      if (!scoresByMember[id]) {
        scoresByMember[id] = { memberId: id, total: 0, details: {} };
      }
      const score = Number(record[scoreKey]) || 0;
      scoresByMember[id].total += score;
      scoresByMember[id].details[scoreKey] = score;
    });
  }

  addScores(latest, 'score');
  addScores(standing, 'standingScore');
  addScores(attendance, 'attendanceScore');
  addScores(avgAttendance, 'averageAttendanceScore');
  addScores(progRank, 'percentile');

  // Compute the average score over 5 leaderboards and sort descending.
  return Object.values(scoresByMember)
    .map(member => ({
      memberId: member.memberId,
      averageScore: member.total / 5,
      details: member.details
    }))
    .sort((a, b) => b.averageScore - a.averageScore);
});
const selectedFinalLeaderboard = computed(() => {
  // Choose the leaderboard based on membership status.
  //console.log('finalLeaderboardMembership',finalLeaderboardMembership)
  const leaderboard =
    memberProfile.value.membershipId > 0
      ? finalLeaderboardMembership.value
      : finalLeaderboardAll.value;

  // If the leaderboard hasn't loaded or is empty, return an empty array.
  if (!leaderboard || leaderboard.length === 0) {
    return [];
  }

  // Ensure the simple member list is available.
  const simpleMembers = simpleListMembers.value || [];

  // Helper function: Merge additional member info into the leaderboard item.
  const mergeMemberInfo = (leaderboardItem) => {
    // Find the corresponding member info by memberId.
    const info =
      simpleMembers.find((m) => m.memberId == leaderboardItem.memberId) || {};
    return {
      ...leaderboardItem,
      firstName: info.firstName || "",
      lastName: info.lastName || "",
      gender: info.gender || "",
      photoUrl: info.photoUrl || ""
    };
  };

  // Find the current member's index.
  const memberIndex = leaderboard.findIndex(
    (item) => item.memberId == memberProfile.value.memberId
  );

  // If the member is not found, return the entire leaderboard with overallRank and rating added.
  if (memberIndex === -1) {
    return leaderboard.map((item, idx) => ({
      ...mergeMemberInfo(item),
      overallRank: idx + 1,
      rating: getRating(item.averageScore)
    }));
  }

  const total = leaderboard.length;
  let sliceStart, sliceEnd;

  // If the member is in the top 3, return the top 6.
  if (memberIndex < 3) {
    sliceStart = 0;
    sliceEnd = Math.min(6, total);
  }
  // If the member is in the bottom 3, return the bottom 6.
  else if (memberIndex >= total - 3) {
    sliceStart = Math.max(0, total - 6);
    sliceEnd = total;
  }
  // Otherwise, return 3 entries above and 3 below the member (total 7).
  else {
    sliceStart = memberIndex - 3;
    sliceEnd = memberIndex + 4;
  }

  // Slice the leaderboard and add overallRank along with merged member info and rating.
  return leaderboard.slice(sliceStart, sliceEnd).map((item, idx) => ({
    ...mergeMemberInfo(item),
    overallRank: sliceStart + idx + 1,
    rating: getRating(item.averageScore)
  }));
});

const getRating = (score) => {
  // Iterate through the grade boundaries (assumed to be ordered from highest to lowest threshold)
  for (const boundary of gradeBoundaries) {
    if (score >= boundary.threshold) {
      return boundary.label;
    }
  }
  // If no boundary matched, return the lowest label.
  return gradeBoundaries[gradeBoundaries.length - 1].label;
};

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

const endMessage = computed(() => {
  let activeMembership = memberProfile.value?.memberMemberships.find(m => m.status === 'active')
  //console.log('activeMembership.endDate',activeMembership)
  const ed = activeMembership?.endDate
  if (!ed) {
    return 'This membership has no end date.'
  }
  const end = new Date(ed)
  const today = new Date()
  if (end < today) {
    return `This membership ended on ${getDateOnly(ed)}.`
  }
  return `This membership will finish on ${getDateOnly(ed)}.`
})
</script>

<template>

  <div v-if="gymsLoaded">
    <div>
      <header v-if="memberProfile" class="pb-4 flex w-full">
        <div class="content-end">
          <img class="aspect-square max-w-[50px] rounded-full mr-3" v-if="memberProfile.photoUrl"
            :src="memberProfile.photoUrl" alt="Gym Profile Picture" />
          <img class="aspect-square max-w-[50px] rounded-full mr-3" v-else :src="profile_picture"
            alt="Gym Profile Picture" />
        </div>
        <div class="">
          <h1 class="font-bold text-3xl capitalize flex ">
            {{ memberProfile.firstName }} {{ memberProfile.lastName }} <span class="text-xs text-muted-foreground">{{
              memberProfile.memberId }}</span>
          </h1>
          <h5 class="text-gray-400 text-sm italic">
            {{ memberProfile.email }} {{ memberProfile.phoneNumber }}
          </h5>
        </div>
      </header>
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
              Last date checked in was at {{ latestBooking?.occurrenceDate || 'N/A' }}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-xs font-medium">
              Longest standing member rank
            </CardTitle>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" class="h-4 w-4 text-muted-foreground">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">
              <span>
                {{ memberProfile?.membershipId > 0
                  ? memberStandingRankInfo.membershipRank
                  : memberStandingRankInfo.rankAll }}
              </span>
              <span class="font-normal text-sm text-gray-500"> /
                {{ memberProfile?.membershipId > 0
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
              strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" class="h-4 w-4 text-muted-foreground">
              <rect width="20" height="14" x="2" y="5" rx="2" />
              <path d="M2 10h20" />
            </svg>
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">
              <span v-if="memberProfile && memberProfile.membershipId > 0">
                {{ memberAttendanceRankInfo?.memberMembershipRank?.rank }}<span
                  class="font-normal text-sm text-gray-500"> / {{
                    memberAttendanceRankInfo?.totalMembershipMembers }} total</span>
              </span>
              <span v-else>
                {{ memberAttendanceRankInfo?.memberAllRank?.rank }}<span class="font-normal text-sm text-gray-500"> / {{
                  memberAttendanceRankInfo?.totalAllMembers }} total</span>
              </span>
            </div>
            <p class="text-xs text-muted-foreground">
              Total attendance in record:
              <span v-if="memberProfile && memberProfile.membershipId > 0">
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
              strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" class="h-4 w-4 text-muted-foreground">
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
            <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20" name="material-symbols:check-circle" />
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
            <div class="text-2xl font-bold flex items-center">
              <span class="w-2 h-2 rounded-full mr-2 flex animate-ping"
                :style="{ backgroundColor: selectedMembership?.membershipColor || '' }"></span>
              {{
                selectedMembership?.membershipName || 'N/A' }}
              <span v-if="selectedMembership" class="text-sm font-normal italic pl-2">

                <template
                  v-if="selectedMembership.paymentStructureType === 'sub' && selectedMembership.membershipAccessSessionsType === 'unlimited'">
                  (Unlimited)
                </template>
                <template
                  v-else-if="selectedMembership.paymentStructureType === 'one' && selectedMembership.membershipAccessSessionsType === 'limited'">
                  (Credit)
                </template>
                <template
                  v-else-if="selectedMembership.paymentStructureType === 'one' && selectedMembership.membershipAccessSessionsType === 'unlimited'">
                  (Unlimited)
                </template>
                <template
                  v-else-if="selectedMembership.paymentStructureType === 'sub' && selectedMembership.membershipAccessSessionsType === 'limited'">
                  (Limited)
                </template>

              </span>
              <span class="font-normal ml-auto">
                <span v-if="memberProfile?.membershipId > 0" class="items-center flex">
                  (
                  <Icon class="text-yellow-400 " name="material-symbols:electric-bolt" size="20" />
                  Active)
                </span>
                <span v-else class="items-center flex">
                  (
                  <Icon class="text-gray-400 mx-2" name="material-symbols:cancel" size="20" /> No
                  Membership Active)
                </span>
              </span>

            </div>
            <p v-if="selectedMembership" class="text-sm">
              <template v-if="selectedMembership.paymentStructureType === 'sub'">
                <template v-if="selectedMembership.membershipAccessSessionsType === 'limited'">
                  This member currently has used
                  <span class="font-bold text-lg"> {{ membershipBalanceStatus !== undefined ? membershipBalanceStatus :
                    0 }}</span>
                  out of <span class="font-bold text-lg">
                    {{ membershipPeriodicSessionLimit !== undefined ? membershipPeriodicSessionLimit :
                      'N/A' }} </span>
                  sessions this
                  {{ membershipPeriodicSessionLimitPeriodType !== undefined ?
                    membershipPeriodicSessionLimitPeriodType : '' }}.
                </template>
                <template v-else-if="selectedMembership.membershipAccessSessionsType === 'unlimited'">
                  This membership allows this member to attend unlimited amount of sessions.
                </template>
              </template>
              <template v-else-if="selectedMembership.paymentStructureType === 'one'">
                <template v-if="selectedMembership.membershipAccessSessionsCreditType === 'credit'">
                  This member currently has <span class="font-bold text-lg">
                    {{ (membershipBalanceStatus && membershipBalanceStatus != undefined) ?
                      membershipBalanceStatus : 0 }}</span>
                  sessions left to use.
                </template>
                <template v-else-if="selectedMembership.membershipAccessSessionsCreditType === 'unlimited'">
                  This membership allows this member to attend unlimited amount of sessions.
                </template>
              </template>
            </p>
            <p v-if="selectedMembership" class="mt-2 text-xs text-muted-foreground">

              This membership was started on: {{ memberProfile?.membershipStartDate ?
                getDateOnly(memberProfile?.membershipStartDate) : '' }}
              <br>
              {{ endMessage }}
            </p>
          </CardContent>

        </Card>
        <Card class="row-span-1">
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-xs font-medium">
              Overall Member Status & Rank
            </CardTitle>
            <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20" name="material-symbols:pentagon" />
          </CardHeader>
          <CardContent class="flex items-top flex-col">
            <!-- Ensure your BarChart component uses the options prop -->
            <div class="text-6xl font-bold text-gray-500" :class="{
              'text-red-700': memberRadarRankValue === 'S' || memberRadarRankValue === 'S+',
              'text-orange-700': memberRadarRankValue === 'A' || memberRadarRankValue === 'A+',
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
              <div v-if="memberFavInstructor && memberFavInstructor.instructorId" class="flex items-center space-x-2">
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
            <p v-if="memberFavInstructor && memberFavInstructor.instructorId" class=" text-xs text-muted-foreground">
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
            <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20" name="material-symbols:trophy" />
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
                <Icon v-if="rank.rank.program.automaticPromotion" class="ml-auto text-green-800" size="20"
                  name="material-symbols:astrophotography-auto" title="This program has automatic promotion enabled" />
              </div>
              <!-- Display rank name -->
              <div class="">

                <div class="col-span-1 w-full flex items-center flex-col">
                  <!-- Check if a rank object exists -->
                  {{ rank.rank.name }}
                  <div v-if="rank" class="col-span-1 h-full w-full flex items-center">
                    <!-- Case: secondaryColorPlacement 'none' or null -->
                    <div
                      v-if="!rank.rank.program.secondaryColorPlacement || rank.rank.program.secondaryColorPlacement === 'none'"
                      class="flex items-center w-full min-h-[20px] border-black border-solid border-2"
                      :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                      <div v-for="n in rank.rank.level" :key="n" class="w-1/12 max-w-[7px] min-h-[20px] ml-1"
                        :style="{ backgroundColor: rank.rank.levelColor }">
                      </div>
                    </div>

                    <!-- Case: secondaryColorPlacement 'bottom' -->
                    <div class="w-full self-center" v-if="rank.rank.program.secondaryColorPlacement === 'bottom'">
                      <div class="w-full h-[10px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                        :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                        <div v-for="n in rank.rank.level" :key="n" class="w-1/12 max-w-[7px] h-[9px] ml-1"
                          :style="{ backgroundColor: rank.rank.levelColor }">
                        </div>
                      </div>
                      <div
                        class="w-full h-[10px] self-center flex border-black border-solid border-l-2 border-r-2 border-b-2"
                        :style="{ backgroundColor: rank.rank.secondaryColor === 'noColor' ? rank.rank.color : rank.rank.secondaryColor }">
                        <div v-for="n in rank.rank.level" :key="n" class="w-1/12 max-w-[7px] h-[8px] ml-1"
                          :style="{ backgroundColor: rank.rank.levelColor }">
                        </div>
                      </div>
                    </div>

                    <!-- Case: secondaryColorPlacement 'middle' -->
                    <div class="w-full self-center" v-if="rank.rank.program.secondaryColorPlacement === 'middle'">
                      <div class="w-full h-[7px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                        :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                        <div v-for="n in rank.rank.level" :key="n" class="w-1/12 max-w-[7px] h-[6px] ml-1"
                          :style="{ backgroundColor: rank.rank.levelColor }">
                        </div>
                      </div>
                      <div class="w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2"
                        :style="{ backgroundColor: rank.rank.secondaryColor === 'noColor' ? rank.rank.color : rank.rank.secondaryColor }">
                        <div v-for="n in rank.rank.level" :key="n" class="w-1/12 max-w-[7px] h-[7px] ml-1"
                          :style="{ backgroundColor: rank.rank.levelColor }">
                        </div>
                      </div>
                      <div
                        class="w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2 border-b-2"
                        :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                        <div v-for="n in rank.rank.level" :key="n" class="w-1/12 max-w-[7px] h-[5px] ml-1"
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
                  <div v-if="rank.rank.program.daysInRankFlag">Days In Rank: <div class="w-full bg-gray-200 rounded"
                      style="height: 21px;">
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
                  <div v-if="rank.rank.program.totalDaysFlag">Total Days: <div class="w-full bg-gray-200 rounded"
                      style="height: 21px;">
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
              <Icon class="ml-auto text-green-800" size="20" name="material-symbols:astrophotography-auto" />
              icon means it has automatic promotion enabled.
            </p>
          </CardContent>
        </Card>

        <Card class="">
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-xs font-medium">
              <span>
                Overall Rank in Gym (Only display the closest 6)

              </span>


            </CardTitle>
            <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20" name="mdi:podium" />
          </CardHeader>

          <CardContent class="grid overflow-y-auto p-3">
            <div v-for="(member, index) in selectedFinalLeaderboard" :key="member.memberId"
              :class="member.memberId == memberProfile.memberId ? 'text-xl font-bold h-[100px]' : 'text-sm text-base'"
              class="py-1 border-b border-gray-200 items-center flex" :style="member.memberId == memberProfile.memberId ? {
                backgroundImage: `linear-gradient(to right, rgba(255,255,255,1)  0%, transparent 100%), url(${member.photoUrl ? member.photoUrl : profile_picture})`,
                backgroundPosition: 'right center, right center',
                backgroundRepeat: 'no-repeat, no-repeat',
                backgroundSize: '50%, 50%'
              } : {

                backgroundImage: `linear-gradient(to right, rgba(255,255,255,1) 0%, rgba(255,255,255,0.5) 100%), url(${member.photoUrl ? member.photoUrl : profile_picture})`,
                backgroundPosition: 'right center, right center',
                backgroundRepeat: 'no-repeat, no-repeat',
                backgroundSize: '50%, 50%'
              }">
              <span class="mr-2 flex items-center">
                <template v-if="member.overallRank === 1">
                  <!-- Crown icon for rank 1 -->
                  <Icon class="text-yellow-300" size="50" name="mdi:crown" />
                </template>
                <template v-else-if="member.overallRank === 2">
                  <!-- Trophy for rank 2 -->
                  <Icon class="text-gray-400" size="25" name="mdi:trophy" />
                </template>
                <template v-else-if="member.overallRank === 3">
                  <!-- Trophy for rank 3 -->
                  <Icon class="text-yellow-700" size="25" name="mdi:trophy" />
                </template>
                <template v-else>
                  <!-- Otherwise, display the rank number -->
                  <span v-if="member.memberId == memberProfile.memberId"
                    class="w-10 h-10 flex items-center justify-center rounded-full border-2 border-green-800 text-center animate-pulse">
                    {{ member.overallRank }}
                  </span>
                  <span v-else class="font-bold">
                    {{ member.overallRank }}
                  </span>
                </template>
              </span>

              <span class="mr-2">{{ member.firstName }} {{ member.lastName }}</span>
              <span class="font-normal text-sm">{{ member.averageScore }}</span>
              <span class="ml-auto mr-2" :class="{
                'text-red-700': member.rating === 'S' || member.rating === 'S+',
                'text-orange-500': member.rating === 'A' || member.rating === 'A+',
                'text-purple-700': member.rating === 'B' || member.rating === 'B+',
                'text-blue-700': member.rating === 'C' || member.rating === 'C+',
                'text-green-800': member.rating === 'D' || member.rating === 'D+',
                'text-black': member.rating === 'E' || member.rating === 'E+',
                'text-gray-700': member.rating === 'F+' || member.rating === 'F'
              }" style="-webkit-text-stroke: 1px black; text-stroke: 1px black;">
                {{ member.rating }}
              </span>
            </div>

          </CardContent>
        </Card>
      </div>
    </div>
    <div class="space-y-2 col-span-1 text-gray-500 text-sm">
      ID: {{ memberProfile.memberId }} / Code: {{ memberProfile.code }} / Joined Date:
      {{
        memberProfile.joinDate }}
    </div>

  </div>
</template>