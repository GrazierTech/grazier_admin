export const bookSessionByUser = async (
  token,
  sessionId,
  memberId,
  date,
  API_BASE_URL
) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/booking/bookSessionByUser`, {
      method: "POST",
      body: {
        sessionId,
        memberId,
        selectedDate: formatDate(date),
      },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    // if we got here, status was 2xx
    return { success: true, data: response };
  } catch (err) {
    // `$fetch` for a 400 will land here
    const message =
      // err.data is the JSON we sent, so err.data.error is your string
      err.data?.error ||
      // fallback to the error message
      err.message ||
      "An unexpected error occurred";
    return { success: false, message };
  }
};

const formatDate = (date) => {
  const dateObj = new Date(date);
  const day = dateObj.getDate();
  const month = dateObj.toLocaleString("en-US", { month: "short" });
  const year = dateObj.getFullYear();
  return `${month} ${day}, ${year}`;
};

export const fetchBookingsForTodayByUser = async (token, API_BASE_URL) => {
  try {
    const response = await $fetch(
      `${API_BASE_URL}/booking/getAllTodayBookingsByUser`,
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
        message: response.message || "Failed to fetch bookings by user.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message: err.message || "Failed to fetch bookings by user.",
    };
  }
};

export const reverseCheckInByUser = async (
  memberId,
  sessionId,
  date,
  token,
  API_BASE_URL
) => {
  try {
    const response = await $fetch(
      `${API_BASE_URL}/booking/reverseCheckInByUser`,
      {
        method: "POST",
        body: {
          sessionId,
          memberId,
          date: formatDate(date),
        },
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    // if we got here, status was 2xx
    return { success: true, data: response };
  } catch (err) {
    // `$fetch` for a 400 will land here
    const message =
      // err.data is the JSON we sent, so err.data.error is your string
      err.data?.error ||
      // fallback to the error message
      err.message ||
      "An unexpected error occurred";
    return { success: false, message };
  }
};

export const cancelBookingByUser = async (
  memberId,
  sessionId,
  date,
  token,
  API_BASE_URL
) => {
  try {
    const response = await $fetch(
      `${API_BASE_URL}/booking/cancelBookingByUser`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: {
          sessionId,
          memberId,
          date: formatDate(date),
        },
      }
    );
    return { success: true, data: response };
  } catch (err) {
    // Pick up whichever field your backend actually sets
    const message =
      err.data?.message || // <-- prefer `message`
      err.data?.error || // fallback to `error`
      err.message || // network/unexpected
      "An unexpected error occurred";
    return { success: false, message };
  }
};

export const bookSessionByUserAdmin = async (
  token,
  sessionId,
  memberId,
  date,
  API_BASE_URL
) => {
  try {
    const response = await $fetch(
      `${API_BASE_URL}/booking/bookSessionByUserAdmin`,
      {
        method: "POST",
        body: {
          sessionId,
          memberId,
          selectedDate: formatDate(date),
        },
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    // if we got here, status was 2xx
    return { success: true, data: response };
  } catch (err) {
    // `$fetch` for a 400 will land here
    const message =
      // err.data is the JSON we sent, so err.data.error is your string
      err.data?.error ||
      // fallback to the error message
      err.message ||
      "An unexpected error occurred";
    return { success: false, message };
  }
};
