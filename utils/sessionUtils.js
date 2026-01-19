import moment from "moment-timezone";
export function sessionInWeekCheck(session, startOfWeek) {
  // Ensure startOfWeek is a Date object and normalize to midnight
  //console.log('sesison id', session.sessionId)
  //console.log('sesison', session)

  startOfWeek = new Date(startOfWeek);
  startOfWeek.setHours(0, 0, 0, 0);

  // Calculate endOfWeek (Sunday)
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  // Parse the session's start date and normalize to midnight
  const createdDate = new Date(session.sessionStartDate);
  createdDate.setHours(0, 0, 0, 0);
  const sessionStartDate = new Date(session.sessionStartDate);
  sessionStartDate.setHours(0, 0, 0, 0);
  // Map session day names to numerical representation (0 - Sunday, 6 - Saturday)
  const daysOfWeekNumber = {
    sun: 0,
    mon: 1,
    tue: 2,
    wed: 3,
    thu: 4,
    fri: 5,
    sat: 6,
  };

  // Get the numerical representation of the session day
  const sessionDayNumber = daysOfWeekNumber[session.sessionDay.toLowerCase()];
  //console.log('sessionDayNumber', session.sessionDay.toLowerCase())
  if (sessionDayNumber === undefined) {
    // Invalid session day
    return false;
  }

  const sessionFrequency = session.sessionFrequency.toLowerCase();

  if (sessionFrequency === "one_time") {
    // The session occurs only on the creation date
    return createdDate >= startOfWeek && createdDate <= endOfWeek;
  }

  if (sessionFrequency === "weekly") {
    // Calculate the date of the session in this week
    const sessionDateInWeek = new Date(startOfWeek);
    const daysToAdd = (sessionDayNumber - startOfWeek.getDay() + 7) % 7;
    sessionDateInWeek.setDate(sessionDateInWeek.getDate() + daysToAdd);

    // Check if the session date in this week is on or after the session start date
    if (sessionDateInWeek < sessionStartDate) {
      // Session hasn't started yet
      return false;
    }

    // Session occurs this week
    return true;
  }

  if (sessionFrequency === "bi_weekly") {
    
    // Calculate the first session date on or after the creation date that falls on the session day
    let firstSessionDate = new Date(createdDate);
    firstSessionDate.setDate(
      createdDate.getDate() +
        ((sessionDayNumber - createdDate.getDay() + 7) % 7)
    );

    // Ensure the first session date is not before the creation date
    if (firstSessionDate < createdDate) {
      firstSessionDate.setDate(firstSessionDate.getDate() + 7);
    }

    // Calculate the session date in the current week
    const sessionDateThisWeek = new Date(startOfWeek);
    sessionDateThisWeek.setDate(
      startOfWeek.getDate() +
        ((sessionDayNumber - startOfWeek.getDay() + 7) % 7)
    );

    // Calculate the difference in days between the first session date and the session date this week
    const diffInDays =
      (toUTCDateOnly(sessionDateThisWeek) - toUTCDateOnly(firstSessionDate)) / (24 * 60 * 60 * 1000);
    
    // If the difference is negative, the session hasn't started yet
    
    if (diffInDays < 0) {
      return false;
    }

    // Check if the difference in days is a multiple of 14 (bi-weekly interval)
    if (diffInDays % 14 === 0) {
      return true;
    } else {
      return false;
    }
  }

  if (sessionFrequency === "monthly") {
    // Calculate the occurrence number at creation date
    const occurrence = getWeekdayOccurrenceInMonth(createdDate);

    // Find the session date in this week
    const sessionDateThisWeek = new Date(startOfWeek);
    sessionDateThisWeek.setDate(
      startOfWeek.getDate() +
        ((sessionDayNumber - startOfWeek.getDay() + 7) % 7)
    );

    // Ensure the session date is not before the creation date
    if (sessionDateThisWeek < createdDate) {
      return false;
    }

    // Check if the session date falls within the week
    if (sessionDateThisWeek < startOfWeek || sessionDateThisWeek > endOfWeek) {
      return false;
    }

    // Calculate the occurrence number in this month
    const occurrenceThisWeek = getWeekdayOccurrenceInMonth(sessionDateThisWeek);
    const maxOccurrenceThisMonth = getMaxWeekdayOccurrenceInMonth(sessionDateThisWeek, sessionDayNumber);
    const targetOccurrence = Math.min(occurrence, maxOccurrenceThisMonth);
    // Check if occurrences match
    return occurrenceThisWeek === targetOccurrence;
  }
  // Unknown frequency
  return false;
}

function getMaxWeekdayOccurrenceInMonth(date, dayOfWeek) {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  // Get the last day of the month
  const lastDay = new Date(year, month + 1, 0).getDate();
  
  // Start from the last day and work backwards to find the last occurrence of this weekday
  for (let day = lastDay; day >= 1; day--) {
    const testDate = new Date(year, month, day);
    if (testDate.getDay() === dayOfWeek) {
      return getWeekdayOccurrenceInMonth(testDate);
    }
  }
  
  return 1; // Fallback, should never happen
}

function getWeekdayOccurrenceInMonth(date) {
  const day = date.getDate();
  const dayOfWeek = date.getDay();

  const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const firstDayOfWeek = firstDayOfMonth.getDay();

  const offset = (dayOfWeek - firstDayOfWeek + 7) % 7;

  const occurrence = Math.floor((day - 1 - offset) / 7) + 1;

  return occurrence;
}
export function isBeforeNow(sessionDate, session, minutes = 0) {
  // 1) Normalize the buffer
  if (typeof minutes !== 'number' || isNaN(minutes) || minutes < 0) {
    minutes = 0
  }

  // 2) Determine the gym’s timezone
  const tz = session.gym?.timezone || 'UTC'

  // 3) Parse the sessionDate and validate
  const mDate = moment(sessionDate)
  if (!mDate.isValid()) {
    throw new Error('Invalid sessionDate')
  }
  const datePart = mDate.format('YYYY-MM-DD')

  // 4) Parse the session’s start hour/minute
  const hour = parseInt(session.sessionStartHour, 10)
  const minute = parseInt(session.sessionStartMinutes, 10)
  if (
    isNaN(hour) || hour < 0 || hour > 23 ||
    isNaN(minute) || minute < 0 || minute > 59
  ) {
    throw new Error('Invalid session start time')
  }

  // 5) Build a moment in the gym’s local time, then subtract buffer
  const startString     = `${datePart} ${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`
  const sessionStart    = moment.tz(startString, 'YYYY-MM-DD HH:mm', tz)
  const adjustedMoment  = sessionStart.clone().subtract(minutes, 'minutes')

  // 6) “Now” in that timezone
  const nowMoment = moment().tz(tz)

  // // 7) Debug logs (optional)
  // console.log('tz:', tz)
  // console.log('sessionStart:',    sessionStart.format('YYYY-MM-DD HH:mm'))
  // console.log('adjustedStart:',   adjustedMoment.format('YYYY-MM-DD HH:mm'))
  // console.log('now:',             nowMoment.format('YYYY-MM-DD HH:mm'))
  // console.log('now > adjusted?',  nowMoment.isAfter(adjustedMoment))

  // 8) Return true if current gym-local time is after the adjusted start
  return nowMoment.isAfter(adjustedMoment)
}

export function sessionVisibilityCheck(member, session) {
  //console.log('member,sesh',member.membership)

  if (session.sessionVisibility == "all") {
    return true;
  } else if (session.sessionVisibility == "self") {
    return false;
  } else if (
    session.sessionVisibility == "visitors" &&
    member.membership == null
  ) {
    return true;
  } else if (
    session.sessionVisibility == "members" &&
    member.membership != null
  ) {
    return true;
  }
  //console.log('member,sesh',member,session.sessionVisibility)
}

export const fetchSessionsTodayByUser = async (token, API_BASE_URL) => {
  //console.log('info here',token, API_BASE_URL, gymId)
  try {
    const response = await $fetch(`${API_BASE_URL}/session/today`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Check if sessions are present in the response
    if (response.sessions && Array.isArray(response.sessions)) {
      return {
        success: true,
        data: response.sessions,
      };
    } else {
      // If no sessions occur today or response doesn't have sessions, handle gracefully
      return {
        success: true,
        data: [],
        message: response.message || "No sessions occur today",
      };
    }
  } catch (err) {
    let message = "An unexpected error occurred";

    // If the server returns a detailed error message
    if (err?.data?.error) {
      message = err.data.error;
    } else if (err.message) {
      message = err.message;
    }

    // If it's an unauthorized error
    if (err.response && err.response.status === 401) {
      console.error("Token Unauthorized");
      message = "Token Unauthorized";
    }

    // If no sessions found
    if (err.response && err.response.status === 404) {
      return {
        success: true,
        data: [],
        message: "No sessions occur today for this gym",
      };
    }

    console.error("Error fetching sessions today for gym:", message);
    return {
      success: false,
      message,
    };
  }
};

export const fetchSessions = async (token) => {
  try {
    const response = await $fetch('http://localhost:8080/session/', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    return {
      success: true,
      data: response,
    };
  } catch (err) {
    if (err.response && err.response.status === 401) {
      console.error('Token Unauthorized');
      return {
        success: false,
        message: 'Token Unauthorized',
      };
    } else if (err.response && err.response.status === 404) {
      console.log('No sessions found');
      return {
        success: true,
        data: [],
      };
    } else {
      console.error('Error while fetching sessions:', err.message);
      return {
        success: false,
        message: err.message || 'An unexpected error occurred',
      };
    }
  }
};

function toUTCDateOnly(d) {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}