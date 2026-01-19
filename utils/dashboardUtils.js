export const fetchUserNotifications = async (token, API_BASE_URL) => {
    try {
      // Perform the HTTP request using $fetch or fetch
      const response = await $fetch(`${API_BASE_URL}/User/notifications`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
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
        console.error('Token unauthorized');
        message = 'Token unauthorized';
      }
  
      // Or 404 not found, etc.
  
      return {
        success: false,
        message,
      };
    }
  };
  
  export const markNotificationChecked = async (notificationId, token, API_BASE_URL) => {
    try {
      const response = await $fetch(`${API_BASE_URL}/User/notification/${notificationId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        // If your backend expects any body data, add it here. Some backends
        // may not need a request body if the endpoint just updates a row:
        // body: { checked: true },
      });
  
      // Adjust based on how your backend responds, e.g. { success: true, message: '...' }
      if (response.success) {
        return {
          success: true,
        };
      } else {
        return {
          success: false,
          message: response.message || 'Could not mark notification as checked.',
        };
      }
    } catch (err) {
      let message = 'An unexpected error occurred while marking notification as checked.';
  
      // Optional: handle known patterns from the backend
      if (err?.data?.error) {
        message = err.data.error;
      } else if (err.message) {
        message = err.message;
      }
  
      // If 401 Unauthorized, etc.
      if (err.response && err.response.status === 401) {
        console.error('Token unauthorized');
        message = 'Token unauthorized';
      }
  
      return {
        success: false,
        message,
      };
    }
  };

  export const fetchUserOldestStudents = async (token, API_BASE_URL) => {
    try {
      // Perform the HTTP request using $fetch or fetch
      const response = await $fetch(`${API_BASE_URL}/User/oldestStudents`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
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
        console.error('Token unauthorized');
        message = 'Token unauthorized';
      }
  
      // Or 404 not found, etc.
  
      return {
        success: false,
        message,
      };
    }
  };
  