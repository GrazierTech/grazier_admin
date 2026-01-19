
export const fetchMemberCheckedInForDayByStaff= async (
    staffToken,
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
        `${API_BASE_URL}/booking/staff/getMemberCheckedInForDayByStaff`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${staffToken}` },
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
  
  export const fetchMemberCheckedInForWeekByStaff= async (
    staffToken,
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
        `${API_BASE_URL}/booking/staff/getMemberCheckedInForWeekByStaff`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${staffToken}` },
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
  
  export const fetchMemberCheckedInForMonthByStaff= async (
    staffToken,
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
        `${API_BASE_URL}/booking/staff/getMemberCheckedInForMonthByStaff`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${staffToken}` },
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
  
  export const fetchMemberCheckedInForYearByStaff = async (
    staffToken,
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
        `${API_BASE_URL}/booking/staff/getMemberCheckedInForYearByStaff`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${staffToken}` },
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
  