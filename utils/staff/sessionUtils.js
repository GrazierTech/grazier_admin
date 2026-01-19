
export const fetchSessionsTodayByStaff = async (staffToken, API_BASE_URL) => {
    //console.log('info here',token, API_BASE_URL, gymId)
    try {
      const response = await $fetch(`${API_BASE_URL}/session/staff/today`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${staffToken}`,
        },
      });
  
      // Check if sessions are present in the response
      if (response.sessions && Array.isArray(response.sessions)) {
        return {
          success: true,
          data: response.sessions,
        };
      } else {
        // If no sessions occur today or response doesn't have sessions, handle gracefully
        return {
          success: true,
          data: [],
          message: response.message || "No sessions occur today",
        };
      }
    } catch (err) {
      let message = "An unexpected error occurred";
  
      // If the server returns a detailed error message
      if (err?.data?.error) {
        message = err.data.error;
      } else if (err.message) {
        message = err.message;
      }
  
      // If it's an unauthorized error
      if (err.response && err.response.status === 401) {
        console.error("Token Unauthorized");
        message = "Token Unauthorized";
      }
  
      // If no sessions found
      if (err.response && err.response.status === 404) {
        return {
          success: true,
          data: [],
          message: "No sessions occur today for this gym",
        };
      }
  
      console.error("Error fetching sessions today for gym:", message);
      return {
        success: false,
        message,
      };
    }
  };

  
export const fetchSessionsByStaff = async (staffToken) => {
  try {
    const response = await $fetch('http://localhost:8080/session/staff/', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${staffToken}`,
      },
    });

    return {
      success: true,
      data: response,
    };
  } catch (err) {
    if (err.response && err.response.status === 401) {
      console.error('staffToken Unauthorized');
      return {
        success: false,
        message: 'staffToken Unauthorized',
      };
    } else if (err.response && err.response.status === 404) {
      console.log('No sessions found');
      return {
        success: true,
        data: [],
      };
    } else {
      console.error('Error while fetching sessions:', err.message);
      return {
        success: false,
        message: err.message || 'An unexpected error occurred',
      };
    }
  }
};

export async function createSessionByStaff(staffToken, baseUrl, formData) {
  try {
    const session = await $fetch(`${baseUrl}/session/staff/create`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${staffToken}`,
        // DON'T set 'Content-Type' here: let the browser / $fetch
        // auto-detect multipart boundaries for FormData
      },
      body: formData
    });
    return { success: true, data: session };
  } catch (err) {
    console.error('createSessionByStaff error', err);
    const message = err.data?.error || err.message || 'Failed to create session';
    return { success: false, message };
  }
}

export async function deleteSessionsByDayByStaff(staffToken, baseUrl, day) {
  try {
    await $fetch(`${baseUrl}/session/staff/day/${day}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${staffToken}` }
    });
    return { success: true };
  } catch (err) {
    console.error('deleteSessionsByDayByStaff error', err);
    const message = err.data?.error || err.message || 'Failed to delete sessions';
    return { success: false, message };
  }
}


/**
 * Delete a single session by its ID (staff)
 */
export async function deleteSessionByIdByStaff(staffToken, baseUrl, sessionId) {
  try {
    await $fetch(`${baseUrl}/session/staff/${sessionId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${staffToken}` }
    });
    return { success: true };
  } catch (err) {
    console.error('deleteSessionByIdByStaff error', err);
    return { success: false, message: err.data?.error || err.message };
  }
}

/**
 * Delete all sessions under a given programId (staff)
 */
export async function deleteSessionsByProgramByStaff(staffToken, baseUrl, programId) {
  try {
    await $fetch(`${baseUrl}/session/staff/program/${programId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${staffToken}` }
    });
    return { success: true };
  } catch (err) {
    console.error('deleteSessionsByProgramByStaff error', err);
    return { success: false, message: err.data?.error || err.message };
  }
}

/**
 * Delete all sessions with a given name in this staff’s gym
 */
export async function deleteSessionsByNameByStaff(staffToken, baseUrl, sessionName) {
  try {
    await $fetch(`${baseUrl}/session/staff/name/${encodeURIComponent(sessionName)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${staffToken}` }
    });
    return { success: true };
  } catch (err) {
    console.error('deleteSessionsByNameByStaff error', err);
    return { success: false, message: err.data?.error || err.message };
  }
}

export async function updateSessionByStaff(staffToken, baseUrl, sessionId, formData) {
  try {
    await $fetch(`${baseUrl}/session/staff/${sessionId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: formData,
    });
    return { success: true };
  } catch (err) {
    console.error('updateSessionByStaff error', err);
    const message = err.data?.error || err.message || 'Failed to update session';
    return { success: false, message };
  }
}