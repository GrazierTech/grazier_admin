export const fetchPrograms = async (token) => {
    try {
      const response = await $fetch('http://localhost:8080/program/', {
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
        console.error('No programs found');
        return {
          success: true,
          data: []
        };
      } else {
        console.error('Error while fetching programs:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  };

  export async function saveProgramOrderByUser(token, baseUrl, orderPayload) {
    try {
      await $fetch(`${baseUrl}/program/order`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: { order: orderPayload }
      });
      return { success: true };
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) return { success: false, message: 'Unauthorized' };
      if (status === 403) return { success: false, message: 'Forbidden' };
      return { success: false, message: err.message || 'Failed to save program order' };
    }
  }