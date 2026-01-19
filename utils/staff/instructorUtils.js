export const fetchInstructorsByStaff = async (staffToken) => {
    try {
      const response = await $fetch('http://localhost:8080/instructor/staff/', {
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

  export async function deleteInstructorByStaff(staffToken, baseUrl, instructorId) {
    try {
      await $fetch(`${baseUrl}/instructor/staff/${instructorId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${staffToken}`,
        },
      });
  
      return {
        success: true,
        message: 'Instructor deleted successfully'
      };
    } catch (err) {
      // Unauthorized
      if (err.response && err.response.status === 401) {
        console.error('staffToken Unauthorized');
        return {
          success: false,
          message: 'Unauthorized'
        };
      }
      // Forbidden (e.g. trying to delete an instructor in another gym)
      else if (err.response && err.response.status === 403) {
        console.error('Forbidden: cannot delete this instructor');
        return {
          success: false,
          message: 'Forbidden'
        };
      }
      // Not found
      else if (err.response && err.response.status === 404) {
        console.error('Instructor not found');
        return {
          success: false,
          message: 'Instructor not found'
        };
      }
      // Other errors
      else {
        console.error('Error while deleting instructor:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  }

  export async function updateInstructorByStaff(
    staffToken,
    baseUrl,
    instructorId,
    formData
  ) {
    try {
        
      const updated = await $fetch(
        `${baseUrl}/instructor/staff/${instructorId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${staffToken}`,
          },
          body: formData,     // FormData containing both text fields and files
        }
      );
      return { success: true, data: updated };
    } catch (err) {
      // Handle known statuses
      if (err.response?.status === 401) {
        return { success: false, message: "Unauthorized" };
      }
      if (err.response?.status === 403) {
        return { success: false, message: "Forbidden" };
      }
      if (err.response?.status === 404) {
        return { success: false, message: "Instructor not found" };
      }
      // Fallback
      return { success: false, message: err.message || "Update failed" };
    }
  }


  export async function saveInstructorOrderByStaff(staffToken, baseUrl, orderPayload) {
    try {
      await $fetch(
        `${baseUrl}/instructor/staff/order`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${staffToken}`,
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

  export async function createInstructorByStaff(staffToken, baseUrl, formData) {
    // 1) Param sanity checks
    if (!staffToken) {
      return { success: false, message: 'No staff auth token provided.' };
    }
    if (!baseUrl) {
      return { success: false, message: 'No API base URL provided.' };
    }
    
    // 2) Required fields check
    const required = ['instructorFirstName', 'instructorLastName', 'gymId'];
    for (const field of required) {
      const val = formData.get(field);
      if (!val || String(val).trim() === '') {
        return { success: false, message: `${field} is required.` };
      }
    }
  
    // 3) Attempt the request
    try {
      const instructor = await $fetch(`${baseUrl}/instructor/staff/create`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${staffToken}`
        },
        body: formData
      });
      return { success: true, data: instructor };
    } catch (err) {
      // 4) Error handling
      const status = err.response?.status ?? err.status;
      // Authentication / Authorization
      if (status === 401) {
        return { success: false, message: 'Unauthorized. Please log in again.' };
      }
      if (status === 403) {
        return { success: false, message: 'Forbidden. You do not have permission.' };
      }
      // Validation errors
      if (status >= 400 && status < 500) {
        const msg = err.data?.message || err.data?.error || err.message;
        return { success: false, message: msg };
      }
      // Server errors
      console.error('createInstructorByStaff error', err);
      return { success: false, message: 'Server error. Please try again later.' };
    }
  }