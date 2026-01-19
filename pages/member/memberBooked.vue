<script setup>
definePageMeta({
  layout: 'member',
});

import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { toDate } from 'radix-vue/date'
import moment from 'moment-timezone'
const df = new DateFormatter('en-AU', {
  dateStyle: 'short',
})
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const placeholder = ref()
const value = ref()
const allbookings = ref('')
const dataLoaded = ref(false)
const memberProfile = ref(null);
const error = ref(null);
const router = useRouter();
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');


onMounted(async () => {
  const memberToken = localStorage.getItem('memberToken');
  if (!memberToken) {
    console.log('token issue: memberDashboard');
    navigateTo('/');
    return;
  }

  const { success, data, message } = await fetchMemberBookings(memberToken, API_BASE_URL);
  memberProfile.value = await getMemberProfile(memberToken, API_BASE_URL);
  if (!success) {
    console.log('Error fetching member profile:', message);
    error.value = message || 'An error occurred';
    return;
  }

  allbookings.value = data; // data contains { pastBookings, upcomingBookings }
  console.log('memberprofile', memberProfile.value);
  dataLoaded.value = true;
});

// Computed property to group upcoming bookings by date
const upcomingBookingsByDate = computed(() => {
  if (!allbookings.value || !allbookings.value.upcomingBookings) return {};

  const grouped = {};
  allbookings.value.upcomingBookings.forEach((occ) => {
    const date = occ.occurrenceDate; // 'YYYY-MM-DD'
    if (!grouped[date]) {
      grouped[date] = [];
    }
    grouped[date].push(occ);
  });

  // Sort occurrences within each date by start time
  for (const date in grouped) {
    grouped[date].sort((a, b) => {
      const aDate = new Date(a.occurrenceDate);
      aDate.setHours(a.startHour, a.startMinutes, 0, 0);
      const bDate = new Date(b.occurrenceDate);
      bDate.setHours(b.startHour, b.startMinutes, 0, 0);
      return aDate - bDate;
    });
  }

  return grouped;
});

const cancelBooking = async (occurrenceId) => {
  if (!window.confirm('Are you sure you want to cancel this booking?')) {
    return;
  }

  const memberToken = localStorage.getItem('memberToken');
  if (!memberToken) {
    console.log('Token issue: cancelBooking');
    navigateTo('/');
    return;
  }

  // Find the occurrence in allbookings
  const occurrence = allbookings.value.upcomingBookings.find(
    (occurrence) => occurrence.occurrenceId === occurrenceId
  );

  if (!occurrence) {
    console.log('Occurrence not found');
    alert('Booking not found.');
    return;
  }

  const session = occurrence.session;

  // Parse occurrence date
  const occurrenceDateParts = occurrence.occurrenceDate.split('-').map(Number);
  const occurrenceDate = new Date(occurrenceDateParts[0], occurrenceDateParts[1] - 1, occurrenceDateParts[2]);

  // grab your gym‐local TZ (fallback to UTC)
  const tz = memberProfile.value.gym.timezone || 'UTC';

  // “now” in that TZ, as a Moment
  const nowMoment = moment().tz(tz);

  // parse start hour & minute
  const sessionStartHour = parseInt(session.sessionStartHour, 10);
  const sessionStartMinutes = parseInt(session.sessionStartMinutes, 10);
  if (isNaN(sessionStartHour) || isNaN(sessionStartMinutes)) {
    console.error('Invalid session start time');
    alert('Invalid session data.');
    return;
  }

  // parse the occurrenceDateParts [ "YYYY", "MM", "DD" ]
  const [Y, M, D] = occurrenceDateParts.map((p) => parseInt(p, 10));

  // build a Moment for session start in the same TZ
  const sessionMoment = moment.tz({
    year: Y,
    month: M - 1,      // zero-based
    day: D,
    hour: sessionStartHour,
    minute: sessionStartMinutes,
    second: 0
  }, tz);

  // DEBUG logs:
  console.log('now:', nowMoment.format());
  console.log('session:', sessionMoment.format());
  console.log('diff ms:', nowMoment.diff(sessionMoment));
  console.log('started?', sessionMoment.isBefore(nowMoment));

  // 1️⃣ prevent cancelling past or already‐started sessions
  if (sessionMoment.isBefore(nowMoment)) {
    console.warn('Cannot cancel: session already started or in the past');
    alert('You cannot cancel this booking as the session has already started or occurred.');
    return;
  }

  // 2️⃣ if there’s a cancellation deadline buffer
  if (session.sessionCancelBookingTimeLimitFlag) {
    const limit = parseInt(session.sessionCancelBookingTimeLimitMinutes, 10) || 0;

    // compute deadline = sessionStart − limit minutes
    const cancelDeadline = sessionMoment.clone().subtract(limit, 'minutes');

    console.log('cancellationDeadline:', cancelDeadline.format());
    console.log('now:', nowMoment.format());

    if (nowMoment.isAfter(cancelDeadline)) {
      console.warn('Cannot cancel: past cancellation deadline');
      alert('You cannot cancel this booking as the cancellation deadline has passed.');
      return;
    }
  }


  try {
    const response = await $fetch(`${API_BASE_URL}/booking/cancelBooking`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${memberToken}`,
      },
      body: {
        occurrenceId,
      },
    });

    // Remove it from your local list on success
    allbookings.value.upcomingBookings =
      allbookings.value.upcomingBookings.filter(
        (o) => o.occurrenceId !== occurrenceId
      );

    console.log('Booking canceled successfully');
  } catch (err) {
    // Grab the server-sent message or fallback
    const msg = err.data?.message || err.message || 'An error occurred while canceling the booking';
    alert(msg);
  }
};
</script>

<template>
  <header class="pb-2 flex mb-6">
    <div>
      <h1 class="font-bold text-xl md:text-3xl capitalize">My existing bookings:</h1>
      <h5 class="text-gray-400 text-sm italic">Here are all the bookings you have</h5>
    </div>
  </header>
  <main v-if="dataLoaded">
    <div class="text-lg mb-4 text-white bg-green-800 p-2 rounded-md font-semibold">Upcoming Bookings</div>
    <div v-if="Object.keys(upcomingBookingsByDate).length">
      <div v-for="(occurrences, date) in upcomingBookingsByDate" :key="date" class="mb-6">
        <!-- Date Title -->
        <h2 class="text-lg font-bold mb-2 bg-gray-800 rounded-md p-2 text-white w-[130px]">{{ date }}</h2>
        <!-- Occurrences for this date -->
        <div class="grid gap-4 grid-cols-1">
          <div v-for="occurrence in occurrences" :key="occurrence.occurrenceId"
            class="text-sm text-black col-span-1 grid gap-2 grid-cols-1 md:grid-cols-7 rounded border border-black-800 rounded-md">
            <div class="p-2 col-span-2">
              <div class="text-lg font-bold rounded p-2" :style="{
                backgroundColor: (!occurrence.session.sessionColor || occurrence.session.sessionColor === 'noColor') ? 'white' : occurrence.session.sessionColor,
                color: (!occurrence.session.sessionColor || occurrence.session.program.programColor === 'noColor') ? 'black' : 'white'
              }">
                {{ occurrence.session.program.programName }}
                <span class="font-normal">{{ occurrence.session.sessionName }}</span>
              </div>
              <div class="text-lg font-normal p-1 flex">
                <span class="font-bold mr-1">{{ occurrence.session.sessionDay }}</span> {{ occurrence.occurrenceDate }}
                <span class="text-normal ml-auto">
                  {{ occurrence.session.sessionStartHour }}:{{ occurrence.session.sessionStartMinutes }} -
                  {{ occurrence.session.sessionEndHour }}:{{ occurrence.session.sessionEndMinutes }}
                </span>
              </div>
            </div>
            <div class="col-span-2 p-2 flex flex-col">
              <div v-if="occurrence.session.instructors.length" class="float-left flex relative group"
                aria-label="Instructors: {{ occurrence.session.instructors.map(instr => instr.instructorFirstName).join(', ') }}"
                tabindex="0">
                <!-- Instructor Images -->
                <div v-for="instructor in occurrence.session.instructors" :key="instructor.instructorId"
                  class="flex pl-[10px] mb-1">
                  <img :src="instructor.instructorPhotoUrl ? instructor.instructorPhotoUrl : profile_picture"
                    alt="Instructor Photo" class="max-w-[200%] w-12 h-12 rounded-full ml-[-10px]" />
                </div>
              </div>
              <div v-if="occurrence.session.instructors.length" class="text-lg">
                <span class="font-bold">Instructors:</span>
                {{occurrence.session.instructors.map(instr => instr.instructorFirstName).join(', ')}}
              </div>
              <div class="p-2 font-bold" v-else>
                No instructors allocated to this session yet
              </div>
            </div>
            <div class="col-span-2 p-2 flex flex-col">
              <div v-if="occurrence.session.room.length" class="float-left flex relative group ml-2">
                <!-- Room Color Dots -->
                <div v-for="room in occurrence.session.room" :key="room.roomId"
                  :style="{ backgroundColor: room.roomColor }" class="w-12 h-12 rounded-full ml-[-10px]"></div>
              </div>
              <div v-if="occurrence.session.room.length" class="text-lg">
                <span class="font-bold">Rooms:</span>
                {{occurrence.session.room.map(room => room.roomName).join(', ')}}
              </div>
              <div class="p-2 font-bold" v-else>
                No rooms allocated to this session yet
              </div>
            </div>
            <div class="col-span-2 md:col-span-1 flex flex-col">
              <div class="p-2 font-bold"> Capacity: {{ occurrence.attendees }} / {{
                occurrence.session.sessionCapacityFlag ?
                  occurrence.session.sessionCapacity : '∞' }}</div>
              <button class="rounded bg-black text-white m-1 px-1 py-2 text-center hover:bg-gray-600"
                @click="cancelBooking(occurrence.occurrenceId)">
                Cancel Booking
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-else>
      <p>You have no upcoming bookings.</p>
    </div>

    <div class="text-lg mt-6 mb-4 text-white bg-red-800 p-2 rounded-md font-semibold">Past Bookings</div>
    <div v-if="allbookings.pastBookings.length">
      <div class="grid gap-4 grid-cols-1">
        <div v-for="occurrence in allbookings.pastBookings" :key="occurrence.occurrenceId"
          class="bg-gray-400 text-sm text-black col-span-1 grid gap-2 grid-cols-1 md:grid-cols-7 rounded border border-black-800 rounded-md">
          <div class="p-2 col-span-2">
            <div class="text-lg font-bold rounded p-2 flex" :style="{
              backgroundColor: (!occurrence.session.sessionColor || occurrence.session.sessionColor === 'noColor') ? 'white' : occurrence.session.sessionColor,
              color: (!occurrence.session.sessionColor || occurrence.session.program.programColor === 'noColor') ? 'black' : 'white'
            }">
              {{ occurrence.session.program.programName }}
              <span class="font-normal">{{ occurrence.session.sessionName }}</span>
              <span v-if="occurrence.checkedIn" title="Checked In" class="text-green-500 ml-auto">
                <Icon name="material-symbols:check-circle-rounded" class="text-green-200" size="16" />
              </span>
              <span v-else title="Not Checked In" class="text-red-500 ml-auto">
                <Icon name="material-symbols:error-circle-rounded" class="text-red-200" size="16" />
              </span>

            </div>
            <div class="text-lg font-normal p-1 flex">
              <span class="font-bold mr-1">{{ occurrence.session.sessionDay }}</span> {{ occurrence.occurrenceDate }}
              <span class="text-normal ml-auto">
                {{ occurrence.session.sessionStartHour }}:{{ occurrence.session.sessionStartMinutes }} -
                {{ occurrence.session.sessionEndHour }}:{{ occurrence.session.sessionEndMinutes }}
              </span>
            </div>
          </div>
          <div class="col-span-2 p-2 flex flex-col">
            <div class="float-left flex relative group" v-if="occurrence.session.instructors.length"
              aria-label="Instructors: {{ occurrence.session.instructors.map(instr => instr.instructorFirstName).join(', ') }}"
              tabindex="0">
              <!-- Instructor Images -->
              <div v-for="instructor in occurrence.session.instructors" :key="instructor.instructorId"
                class="flex pl-[10px] mb-1">
                <img :src="instructor.instructorPhotoUrl ? instructor.instructorPhotoUrl : profile_picture"
                  alt="Instructor Photo" class="max-w-[200%] w-12 h-12 rounded-full ml-[-10px]" />
              </div>
            </div>
            <div v-if="occurrence.session.instructors.length" class="text-lg">
              <span class="font-bold">Instructors:</span>
              {{occurrence.session.instructors.map(instr => instr.instructorFirstName).join(', ')}}
            </div>
            <div class="p-2 font-bold" v-else>
              No instructors allocated to this session yet
            </div>
          </div>
          <div class="col-span-2 p-2 flex flex-col">
            <div v-if="occurrence.session.room.length" class="float-left flex relative group ml-2">
              <!-- Room Color Dots -->
              <div v-for="room in occurrence.session.room" :key="room.roomId"
                :style="{ backgroundColor: room.roomColor }" class="w-12 h-12 rounded-full ml-[-10px]"></div>
            </div>
            <div v-if="occurrence.session.room.length" class="text-lg">
              <span class="font-bold">Rooms:</span>
              {{occurrence.session.room.map(room => room.roomName).join(', ')}}
            </div>
            <div class="p-2 font-bold" v-else>
              No rooms allocated to this session yet
            </div>
          </div>
          <div class="col-span-2 md:col-span-1 flex flex-col">
            <div class="p-2 font-bold"> Capacity: {{ occurrence.attendees }} / {{ occurrence.session.sessionCapacityFlag
              ?
              occurrence.session.sessionCapacity : '∞' }}</div>
          </div>
        </div>
      </div>
    </div>
    <div v-else>
      <p>You have no past bookings.</p>
    </div>
  </main>
</template>