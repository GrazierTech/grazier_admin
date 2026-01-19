export const fetchMessagesByStaff = async (staffToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/message/staff/getAllUnreadMessagesByStaff`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${staffToken}`,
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

export const markMessageReadByStaff = async (
  staffToken,
  API_BASE_URL,
  messageId
) => {
  try {
    const response = await $fetch(
      `${API_BASE_URL}/message/staff/markMessageRead`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${staffToken}`,
        },
        body: JSON.stringify({
          messageId: messageId, // pass the message ID here
        }),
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

export const fetchAllMessagesByStaff = async (staffToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/message/staff/getAllMessagesByStaff`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${staffToken}`,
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
        message: response.message || "Failed to fetch messages all.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching all messages.",
    };
  }
};
