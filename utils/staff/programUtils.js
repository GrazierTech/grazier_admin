export async function saveProgramOrderByStaff(staffToken, baseUrl, orderPayload) {
    try {
      await $fetch(`${baseUrl}/program/staff/order`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${staffToken}` },
        body: { order: orderPayload }
      });
      return { success: true };
    } catch (err) {
      console.error('saveProgramOrder error', err);
      const msg = err.data?.error || err.message || 'Failed to save program order';
      return { success: false, message: msg };
    }
  }

  

  export const fetchProgramsByStaff = async (staffToken, baseUrl) => {
    try {
      const programs = await $fetch(`${baseUrl}/program/staff`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${staffToken}`
        }
      });
      return { success: true, data: programs };
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        console.error('Token Unauthorized');
        return { success: false, message: 'Token Unauthorized' };
      } else if (status === 404) {
        console.error('No programs found');
        return { success: true, data: [] };
      } else {
        console.error('Error while fetching programs:', err.message);
        return { success: false, message: err.message || 'An unexpected error occurred' };
      }
    }
  };

  export async function deleteProgramByStaff(staffToken, baseUrl, programId) {
    try {
      await $fetch(`${baseUrl}/program/staff/${programId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${staffToken}`
        }
      });
      return { success: true };
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        return { success: false, message: 'Unauthorized' };
      } else if (status === 403) {
        return { success: false, message: 'Forbidden' };
      } else if (status === 404) {
        return { success: false, message: 'Program not found' };
      } else {
        console.error('deleteProgramByStaff error', err);
        return {
          success: false,
          message: err.message || 'Failed to delete program'
        };
      }
    }
  }

  export async function updateProgramByStaff(staffToken, baseUrl, programId, formData) {
    try {
      const updated = await $fetch(
        `${baseUrl}/program/staff/${programId}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${staffToken}`
          },
          body: formData
        }
      );
      return { success: true, data: updated };
    } catch (err) {
      console.error('updateProgramByStaff error', err);
      // try to extract meaningful error message
      const msg = err.data?.error || err.message || 'Failed to update program';
      return { success: false, message: msg };
    }
  }

  export async function createProgramByStaff(staffToken, baseUrl, formData) {
    try {
      const program = await $fetch(`${baseUrl}/program/staff/create`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${staffToken}`,
        },
        body: formData,
      });
      return { success: true, data: program };
    } catch (err) {
      console.error('createProgramByStaff error', err);
      const msg = err.data?.error || err.message || 'Failed to create program';
      return { success: false, message: msg };
    }
  }