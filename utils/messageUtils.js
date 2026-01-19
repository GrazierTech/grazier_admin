export const fetchMessagesByUser = async (token, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/message/getAllUnreadMessagesByUser`,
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
        message: response.message || "Failed to fetch member messages.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member messages.",
    };
  }
};

export const markMessageReadByUser = async (token, API_BASE_URL, messageId) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/message/markMessageRead`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        messageId: messageId, // pass the message ID here
      }),
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to mark message as read.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while marking message as read.",
    };
  }
};

export const getAllMessagesByMember = async (memberToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/message/getAllMessagesByMember`,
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

export const fetchAllMessagesByUser = async (token, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/message/getAllMessagesByUser`,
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
