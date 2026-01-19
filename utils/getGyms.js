//used in dashboard
//used in Topbar

import { useFetch } from '#app' // Nuxt 3 built-in useFetch
 // Import router for navigation

 export const fetchGymsInfo = async (token) => {
  try {
    const response = await $fetch('http://localhost:8080/gym/', {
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


export const fetchGymInfo = async (token, gymId) => {
  try {
    const response = await $fetch(`http://localhost:8080/gym/${gymId}`, {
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
      console.error('No gyms owned');
      return {
        success: true,
        message: data.value,
      };
    } else {
      console.error('Error while fetching gym:', err.message);
      return {
        success: false,
        message: err.message || 'An unexpected error occurred'
      };
    }
  }
};

export const fetchSimpleGymInfo = async (gymId) => {
  try {
    const response = await $fetch(`http://localhost:8080/gym/simple/${gymId}`, {
      method: 'GET',
      headers: {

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
      console.error('No gyms owned');
      return {
        success: false,
        message: 'No Gym Found',
      };
    } else {
      console.error('Error while fetching gym:', err.message);
      return {
        success: false,
        message: err.message || 'An unexpected error occurred'
      };
    }
  }
};