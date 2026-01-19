
export const fetchUserInfoByStaff = async (staffToken,baseUrl) => {
    try {
      const response = await $fetch(`${baseUrl}/user/staff/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${staffToken}`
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
      } else {
        console.error('Error while fetching user info:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  };