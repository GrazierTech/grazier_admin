export const fetchInstructors = async (token) => {
    try {
      const response = await $fetch('http://localhost:8080/instructor/', {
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
        console.error('No instructors found');
        return {
          success: true,
          data: []
        };
      } else {
        console.error('Error while fetching instructors:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  };

// utils/staffUtils.js
export async function saveInstructorOrderByUser(token, baseUrl, orderPayload) {
  try {
    await $fetch(
      `${baseUrl}/instructor/order`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: { order: orderPayload },
      }
    );
    return { success: true };
  } catch (err) {
    // Unauthorized
    if (err.response?.status === 401) {
      return { success: false, message: 'Unauthorized' };
    }
    // Forbidden
    if (err.response?.status === 403) {
      return { success: false, message: 'Forbidden' };
    }
    // Other errors
    return {
      success: false,
      message: err.message || 'Failed to update instructor order',
    };
  }
}