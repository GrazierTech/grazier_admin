export const fetchGymsInfoByStaff = async (staffToken) => {
    try {
      const response = await $fetch('http://localhost:8080/gym/staff/', {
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
        console.error('staffToken Unauthorized');
        return {
          success: false,
          message: 'staffToken Unauthorized'
        };
      } else if (err.response && err.response.status === 404) {
        console.error('No gyms owned');
        return {
          success: true,
          message: data.value,
        };
      } else {
        console.error('Error while fetching gyms:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  };
  