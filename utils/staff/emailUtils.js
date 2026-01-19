export async function fetchSentEmailsByStaff(staffToken, API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/email/staff/sent`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`,
      }
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || 'Failed to fetch sent emails');
    }
    return res.json(); // { success: true, data: [ ... ] }
  }

  export const sendEmailByStaff = async (
    staffToken,
    API_BASE_URL,
    payload // { subject, bodyHtml, memberIds, UserId }
  ) => {
    try {
      const response = await $fetch(
        `${API_BASE_URL}/email/staff/sendEmailByStaff`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${staffToken}`,
          },
          body: payload,
        }
      );
  
      return response; // { success: true, emailId }
    } catch (err) {
      console.error('Error in sendEmailByUser:', err);
      return { success: false, message: err.message };
    }
  };
