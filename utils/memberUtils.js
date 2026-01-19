/**
 * ========================================
 * Member API Functions
 * ========================================
 *
 * This module provides a collection of functions for interacting
 * with the member API. Each function fetches or processes data related to a member,
 * such as their profile, programs, instructors, sessions, bookings, documents,
 * and various attendance and ranking statistics.
 *
 * Functions:
 *
 * 1. getMemberProfile(memberToken)
 *    - Fetches the profile data for a member.
 *
 * 2. fetchMemberPrograms(memberToken, gymId)
 *    - Retrieves the programs associated with a member for a given gym.
 *
 * 3. fetchMemberInstructors(memberToken, gymId)
 *    - Retrieves instructors for the member within a gym.
 *
 * 4. fetchMemberSessions(memberToken, gymId)
 *    - Fetches session data for a member in the specified gym.
 *
 * 5. fetchMemberBookings(memberToken, API_BASE_URL)
 *    - Retrieves bookings for a member and splits them into past and upcoming bookings.
 *
 * 6. fetchMemberCheckedInSessionsThisYear(memberToken, gymId, API_BASE_URL)
 *    - Retrieves check-in counts for the member for the current year.
 *
 * 7. fetchMemberCheckedInForDay(memberToken, gymId, dayString, API_BASE_URL)
 *    - Retrieves the check-in count for a specific day.
 *
 * 8. fetchMemberDocumentsFromMember(memberToken, API_BASE_URL)
 *    - Fetches documents for a member.
 *
 * 9. fetchMemberDocuments(token, API_BASE_URL, memberId, gymId)
 *    - Retrieves member documents filtered by member and gym.
 *
 * 10. fetchGymMemberAttendenceStats(token, API_BASE_URL)
 *     - Fetches attendance statistics for a member.
 *
 * 11. fetchAvgeMemberPerClass(token, API_BASE_URL)
 *     - Retrieves the average attendance per class for a member.
 *
 * 12. fetchTopMemberAttendence(token, API_BASE_URL)
 *     - Retrieves the top attendance data for a member.
 *
 * 13. fetchMemberBookingsByUser(token, memberId, API_BASE_URL)
 *     - Fetches bookings for a member based on the user.
 *
 * 14. fetchMemberRankInTimeAtGym(token, memberId, API_BASE_URL)
 *     - Retrieves the member's rank based on their time at the gym.
 *
 * 15. fetchMemberRankInAttendanceAtGym(token, memberId, API_BASE_URL)
 *     - Retrieves the member's rank based on their attendance at the gym.
 *
 * 16. fetchWeeklyAttendanceByProgram(token, memberId, API_BASE_URL)
 *     - Retrieves weekly attendance data by program for the member.
 *
 * 17. fetchMemberMembership(token, memberId, API_BASE_URL)
 *     - Retrieves the membership details for a member.
 *
 * 18. fetchMemberAvgAttendanceTwelveWeeks(token, memberId, API_BASE_URL)
 *     - Retrieves the average attendance for a member over the last 12 weeks.
 *
 * 19. fetchMemberRankRankings(token, memberId, API_BASE_URL)
 *     - Retrieves ranking data across different programs for the member.
 *
 * 20. fetchMemberTopPrograms(token, memberId, API_BASE_URL)
 *     - Retrieves the top 3 programs attended by the member.
 *
 * 21. fetchMemberFavInstructor(token, memberId, API_BASE_URL)
 *     - Retrieves the member's favorite instructor based on check-ins.
 *
 * 22. fetchMemberFavDays(token, memberId, API_BASE_URL)
 *     - Retrieves the member's favorite days based on check-in data.
 *
 * 23. fetchMemberDocumentsByUser(token, memberId, API_BASE_URL)
 *     - Retrieves documents associated with the member.
 *
 * Each function returns a promise that resolves to an object containing:
 *   - success: Boolean indicating success/failure.
 *   - data: The response data (if successful).
 *   - message: An error message (if an error occurs).
 *
 * ========================================
 */

// --- Function implementations ---
import moment from 'moment-timezone'
export const getMemberProfile = async (memberToken, API_BASE_URL) => {
  const memberProfile = ref(null);
  const error = ref(null);
  const router = useRouter();
  try {
    const data = await $fetch(`${API_BASE_URL}/member/profile`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${memberToken}`,
      },
    });

    memberProfile.value = data;
    //console.log('memberprofile',memberProfile.value )
    return memberProfile.value;
  } catch (err) {
    console.log("Error fetching member profile:", err);
    error.value = err?.data?.message || err.message || "An error occurred";
    // Handle error (e.g., show message, redirect to login)
  }
};

export const fetchMemberPrograms = async (memberToken, gymId) => {
  const memberPrograms = ref(null);
  const error = ref(null);

  try {
    // Ensure gymId is provided
    if (!gymId) {
      throw new Error("Gym ID is required to fetch member programs.");
    }

    // Build the API URL with gymId
    const apiUrl = `http://localhost:8080/member/programs?gymId=${gymId}`;

    // Make the API request
    const data = await $fetch(apiUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${memberToken}`,
      },
    });

    // Assign the received programs to the ref variable
    memberPrograms.value = data.programs; // Adjust based on your API response structure
    return memberPrograms.value;
  } catch (err) {
    console.log("Error fetching member programs:", err);
    error.value = err?.data?.message || err.message || "An error occurred";
    return { success: false, error: err.message };
  }
};

export const fetchMemberInstructors = async (memberToken, gymId) => {
  const memberInstructors = ref(null);
  const error = ref(null);
  try {
    const apiUrl = `http://localhost:8080/member/instructors?gymId=${gymId}`;

    const data = await $fetch(apiUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${memberToken}`,
      },
    });
    memberInstructors.value = data.instructors; // Adjust based on your API response structure
    return memberInstructors.value;
  } catch (err) {
    console.log("Error fetching member instructors:", err);
    error.value = err?.data?.message || err.message || "An error occurred";

    return { success: false, error: err.message };
  }
};

export const fetchMemberSessions = async (memberToken, gymId) => {
  const memberSessions = ref(null);
  const error = ref(null);
  try {
    const apiUrl = `http://localhost:8080/member/sessions?gymId=${gymId}`;

    const data = await $fetch(apiUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${memberToken}`,
      },
    });

    if (data.success) {
      memberSessions.value = data.sessions;
      return memberSessions.value;
    } else {
      throw new Error(data.error || "Failed to fetch sessions");
    }
  } catch (err) {
    console.log("Error fetching member sessions:", err);
    error.value = err?.data?.message || err.message || "An error occurred";
    return { success: false, error: error.value };
  }
};
export const fetchMemberBookings = async (
  memberToken,
  API_BASE_URL
) => {
  try {
    const res = await $fetch(`${API_BASE_URL}/booking/getMemberBookings`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${memberToken}` },
    })
    const occurrences = res.data   // array of booking occurrences
   const timezone = res.gym?.timezone || "UTC"
    // Gym-local “now”
    const now = moment().tz(timezone)

    const pastBookings = []
    const upcomingBookings = []

    occurrences.forEach(occ => {
      // Build the booking’s start as a moment in the gym’s TZ
      const occMoment = moment.tz(
        `${occ.occurrenceDate} ${String(occ.startHour).padStart(2,'0')}:${String(occ.startMinutes).padStart(2,'0')}`,
        'YYYY-MM-DD HH:mm',
        timezone
      )

      // Split
      if (occMoment.isBefore(now)) {
        pastBookings.push(occ)
      } else {
        upcomingBookings.push(occ)
      }
    })

    // Sort upcoming ascending
    upcomingBookings.sort((a, b) => {
      const ma = moment.tz(
        `${a.occurrenceDate} ${String(a.startHour).padStart(2,'0')}:${String(a.startMinutes).padStart(2,'0')}`,
        'YYYY-MM-DD HH:mm',
        timezone
      ).valueOf()
      const mb = moment.tz(
        `${b.occurrenceDate} ${String(b.startHour).padStart(2,'0')}:${String(b.startMinutes).padStart(2,'0')}`,
        'YYYY-MM-DD HH:mm',
        timezone
      ).valueOf()
      return ma - mb
    })

    // Sort past descending
    pastBookings.sort((a, b) => {
      const ma = moment.tz(
        `${a.occurrenceDate} ${String(a.startHour).padStart(2,'0')}:${String(a.startMinutes).padStart(2,'0')}`,
        'YYYY-MM-DD HH:mm',
        timezone
      ).valueOf()
      const mb = moment.tz(
        `${b.occurrenceDate} ${String(b.startHour).padStart(2,'0')}:${String(b.startMinutes).padStart(2,'0')}`,
        'YYYY-MM-DD HH:mm',
        timezone
      ).valueOf()
      return mb - ma
    })

    return {
      success: true,
      data: {
        pastBookings,
        upcomingBookings,
        allBookings: [...pastBookings, ...upcomingBookings],
      },
    }
  } catch (err) {
    console.error('Error fetching member bookings:', err)
    let message = 'An unexpected error occurred'
    if (err?.data?.message) message = err.data.message
    else if (err.message) message = err.message

    return { success: false, message }
  }
}

export const fetchMemberCheckedInSessionsThisYear = async (
  memberToken,
  gymId,
  API_BASE_URL
) => {
  try {
    // If your endpoint expects a POST with gymId in the body, switch to 'POST' and pass a body instead of query params.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInThisYear`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${memberToken}`,
        },
        body: { gymId },
      }
    );

    // The server should return something like:
    // { success: true, data: { dayCount, weekCount, monthCount, yearCount } }
    // We just pass it through.
    return {
      success: true,
      data: response.data,
    };
  } catch (err) {
    console.error("Error fetching member checked-in counts:", err);

    let message = "An unexpected error occurred.";
    if (err?.data?.message) {
      message = err.data.message;
    } else if (err.message) {
      message = err.message;
    }

    return {
      success: false,
      message,
    };
  }
};

export const fetchMemberCheckedInForDay = async (
  memberToken,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForDay`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${memberToken}` },
        body: { gymId, day: dayString },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      dayCount: response.data.dayCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInForDay:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};


export const fetchMemberCheckedInForWeek = async (
  memberToken,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForWeek`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${memberToken}` },
        body: { gymId, day: dayString },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      weekCount: response.data.weekCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInForWeek:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export const fetchMemberCheckedInForMonth = async (
  memberToken,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForMonth`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${memberToken}` },
        body: { gymId, day: dayString },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      monthCount: response.data.monthCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInForMonth:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export const fetchMemberCheckedInForYear = async (
  memberToken,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForYear`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${memberToken}` },
        body: { gymId, day: dayString },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      yearCount: response.data.yearCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInForYear:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export const fetchMemberCheckedInForDayByUser= async (
  token,
  memberId,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForDayByUser`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: { gymId, day: dayString, memberId },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      dayCount: response.data.dayCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInForDay:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export const fetchMemberCheckedInForWeekByUser= async (
  token,
  memberId,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForWeekByUser`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: { gymId, day: dayString, memberId },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      weekCount: response.data.weekCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInForWeek:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export const fetchMemberCheckedInForMonthByUser = async (
  token,
  memberId,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForMonthByUser`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: { gymId, day: dayString, memberId },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      monthCount: response.data.monthCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInForMonth:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export const fetchMemberCheckedInForYearByUser = async (
  token,
  memberId,
  gymId,
  dayString, // e.g. "2025-01-21" or an ISO date
  API_BASE_URL
) => {
  try {
    // We'll assume your backend provides an endpoint like:
    // GET /booking/getMemberCheckedInForDay?gymId=123&day=2025-01-21
    // Or if it's a POST, adjust accordingly.
    const response = await $fetch(
      `${API_BASE_URL}/booking/getMemberCheckedInForYearByUser`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: { gymId, day: dayString, memberId },
      }
    );

    // Expecting: { success: true, data: { dayCount: number } }
    if (!response.success) {
      return { success: false, message: response.error || "Unknown error" };
    }

    return {
      success: true,
      yearCount: response.data.yearCount || 0,
    };
  } catch (err) {
    console.error("Error in fetchMemberCheckedInFor:", err);
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export async function fetchMemberDocumentsFromMember(
  memberToken,
  API_BASE_URL
) {
  try {
    const response = await fetch(`${API_BASE_URL}/member/documents`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberToken}`,
      },
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to fetch member documents");
    }
    const result = await response.json();
    return { success: true, data: result.data };
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member documents.",
    };
  }
}

export const fetchMemberDocuments = async (
  token,
  API_BASE_URL,
  memberId,
  gymId
) => {
  try {
    const response = await $fetch(
      `${API_BASE_URL}/document/member?memberId=${memberId}&gymId=${gymId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member documents.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member documents.",
    };
  }
};

export const fetchGymMemberAttendenceStats = async (token, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/member/attendence`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member attendences.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member attendences.",
    };
  }
};

export const fetchAvgeMemberPerClass = async (token, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/member/averageAttendence`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member attendences.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member attendences.",
    };
  }
};

export const fetchTopMemberAttendence = async (token, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/member/topAttendence`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member attendences.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member attendences.",
    };
  }
};

export const fetchMemberBookingsByUser = async (
  token,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/bookings/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberRankInTimeAtGym = async (
  token,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(`${API_BASE_URL}/member/rank/${memberId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberRankInAttendanceAtGym = async (
  token,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/attendanceRank/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchWeeklyAttendanceByProgram = async (
  token,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/weeklyAttendance/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};



export const fetchMemberMembership = async (token, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/membership/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberAvgAttendanceTwelveWeeks = async (token, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/avgAttenanceTwelveWeeks/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberRankRankings = async (token, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/rankRankings/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberTopPrograms = async (token, memberId, API_BASE_URL) => {
  try {
   // console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/topPrograms/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberFavInstructor = async (token, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/favInstructor/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberFavDays = async (token, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/favDays/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberDocumentsByUser = async (token, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/memberDocumentsByUser/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberRanksProgress = async (token, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/memberRanksProgress/${memberId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberRankInTimeAtGymByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(`${API_BASE_URL}/member/rankByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberRankInAttendanceAtGymByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(`${API_BASE_URL}/member/attendanceRankByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberAvgAttendanceTwelveWeeksByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/avgAttenanceTwelveWeeksByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
}; 

export const fetchWeeklyAttendanceByProgramByMember = async (
  memberToken,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/weeklyAttendanceByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberRankRankingsByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/rankRankingsByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberTopProgramsByMember = async (memberToken, API_BASE_URL) => {
  try {
   // console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/topProgramsByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberFavInstructorByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/favInstructorByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchMemberFavDaysByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/favDaysByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMemberRanksProgressByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/memberRanksProgressByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};



export const fetchOverallLeaderBoardByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/membersLeaderboardByMember`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchAllSimpleMembersByMember = async (memberToken, gymId, API_BASE_URL) => {
  try {
    //console.log(", gymId,", gymId);
    const response = await $fetch(
      `${API_BASE_URL}/member/allSimpleMembersByMember?gymId=${gymId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberToken}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};



export const fetchOverallLeaderOfGymBoardByUser = async (token, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/membersLeaderboardByUser`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchAllSimpleMembersByUser = async (token, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/allSimpleMembersByUser`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};

export const fetchCheckedInMembers = async (token, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/booking/checkedInMembersToday`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (response.success) {
      // Returns an array of checkedInMembers
      return {
        success: true,
        data: response.checkedInMembers || [],
      };
    } else {
      return {
        success: false,
        message: response.message || 'Failed to fetch checked-in members',
      };
    }
  } catch (err) {
    let message = 'An unexpected error occurred';

    if (err?.data?.error) {
      message = err.data.error;
    } else if (err.message) {
      message = err.message;
    }

    if (err.response && err.response.status === 401) {
      console.error('Token Unauthorized');
      message = 'Token Unauthorized';
    }

    console.error('Error fetching checked-in members:', message);
    return {
      success: false,
      message,
    };
  }
};


export const fetchBirthdaysByUser = async (token, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/birthdaysByUser`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member bookings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member bookings.",
    };
  }
};


export const fetchMembers = async (token) => {
  try {
    const response = await $fetch('http://localhost:8080/member/', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    return {
      success: true,
      data: response
    };
  } catch (err) {
    if (err.response && err.response.status === 401) {
      console.error('Token Unauthorized');
      return {
        success: false,
        message: 'Token Unauthorized'
      };
    } else if (err.response && err.response.status === 404) {
      console.error('No gyms owned');
      return {
        success: true,
        data: data.value
      };
    } else {
      console.error('Error while fetching members:', err.message);
      return {
        success: false,
        message: err.message || 'An unexpected error occurred'
      };
    }
  }
};



export const fetchGymInfoByMember = async (memberToken, gymId, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/gym/member/${gymId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${memberToken}`
      }
    });

    return {
      success: true,
      data: response
    };
  } catch (err) {
    if (err.response && err.response.status === 401) {
      console.error('Token Unauthorized');
      return {
        success: false,
        message: 'Token Unauthorized'
      };
    } else if (err.response && err.response.status === 404) {
      console.error('No gyms owned');
      return {
        success: true,
        message: data.value,
      };
    } else {
      console.error('Error while fetching gym:', err.message);
      return {
        success: false,
        message: err.message || 'An unexpected error occurred'
      };
    }
  }
};

export async function fetchMemberSetupIntentByUser(token, memberId, API_BASE_URL) {
  const res = await fetch(
    `${API_BASE_URL}/billing/memberSetupIntent`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type':  'application/json'
      },
      body: JSON.stringify({ memberId })
    }
  );
  if (!res.ok) {
    const body = await res.json().catch(()=>({ error: 'Unknown' }));
    throw new Error(body.error || 'Failed to create setup intent');
  }
 
  return res.json();
}