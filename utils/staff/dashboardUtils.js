export const fetchUserNotificationsByStaff = async (staffToken, API_BASE_URL) => {
    try {
      // Perform the HTTP request using $fetch or fetch
      const response = await $fetch(`${API_BASE_URL}/user/staff/notifications`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${staffToken}`,
        },
      });
      //console.log('response data',Array.isArray(response.data))
      // Assume the response might return { success: boolean, data: [...] } or similar
      // Adjust based on your backend’s actual structure
      if (response.success) {
        return {
          success: true,
          data: response.data, // your array of notifications
        };
      } else {
        // Could happen if response.success is false or no data field
        return {
          success: false,
          message: response.message || 'Unexpected response format.',
        };
      }
    } catch (err) {
      // If the server returns specific error messages or codes, handle them:
      // e.g., Unauthorized, 404, etc.
      let message = 'An unexpected error occurred while fetching notifications.';
  
      if (err?.data?.error) {
        message = err.data.error;
      } else if (err.message) {
        message = err.message;
      }
  
      // If 401 Unauthorized
      if (err.response && err.response.status === 401) {
        console.error('staffToken unauthorized');
        message = 'staffToken unauthorized';
      }
  
      // Or 404 not found, etc.
  
      return {
        success: false,
        message,
      };
    }
  };

  
  export const fetchUserOldestStudentsByStaff = async (staffToken, API_BASE_URL) => {
    try {
      // Perform the HTTP request using $fetch or fetch
      const response = await $fetch(`${API_BASE_URL}/user/staff/oldestStudents`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${staffToken}`,
        },
      });
      //console.log('response data',Array.isArray(response.data))
      // Assume the response might return { success: boolean, data: [...] } or similar
      // Adjust based on your backend’s actual structure
      if (response.success) {
        return {
          success: true,
          data: response.data, // your array of oldest students
        };
      } else {
        // Could happen if response.success is false or no data field
        return {
          success: false,
          message: response.message || 'Unexpected response format.',
        };
      }
    } catch (err) {
      // If the server returns specific error messages or codes, handle them:
      // e.g., Unauthorized, 404, etc.
      let message = 'An unexpected error occurred while fetching oldest students.';
  
      if (err?.data?.error) {
        message = err.data.error;
      } else if (err.message) {
        message = err.message;
      }
  
      // If 401 Unauthorized
      if (err.response && err.response.status === 401) {
        console.error('staffToken unauthorized');
        message = 'staffToken unauthorized';
      }
  
      // Or 404 not found, etc.
  
      return {
        success: false,
        message,
      };
    }
  };
  
  
export const fetchBirthdaysByStaff = async (staffToken, API_BASE_URL) => {
    try {
      //console.log(", memberIsd,", memberId);
      const response = await $fetch(
        `${API_BASE_URL}/member/staff/birthdaysByStaff`,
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
          message: response.message || "Failed to fetch member birthdays.",
        };
      }
    } catch (err) {
      return {
        success: false,
        message:
          err.message || "An error occurred while fetching member birthdays.",
      };
    }
  };