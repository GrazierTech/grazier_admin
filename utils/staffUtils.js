export async function addStaffByUser(token, baseUrl, payload) {
  try {
    const response = await fetch(`${baseUrl}/staff/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to add staff");
    }
    return { success: true, data };
  } catch (error) {
    console.error("addStaffByUser error:", error);
    return { success: false, message: error.message };
  }
}

export async function editStaffByUser(token, baseUrl, payload) {
 
  try {
    const response = await fetch(`${baseUrl}/staff/edit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to add staff");
    }
    return { success: true, data };
  } catch (error) {
    console.error("editStaff error:", error);
    return { success: false, message: error.message };
  }
}

export async function fetchStaffByUser(token, baseUrl) {
  try {
    const response = await fetch(`${baseUrl}/staff/all`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch staff list");
    }

    return { success: true, data };
  } catch (error) {
    console.error("fetchStaffByUser error:", error);
    return { success: false, message: error.message };
  }
}

export async function fetchStaffEmailByUser(token, baseUrl) {
  try {
    const response = await fetch(`${baseUrl}/staff/emails`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch staff emails");
    }

    return { success: true, data };
  } catch (error) {
    console.error("fetchStaffEmailByUser error:", error);
    return { success: false, message: error.message };
  }
}

export async function deleteStaffByUser(token, baseUrl, staffId) {
  try {
    const response = await fetch(`${baseUrl}/staff/${staffId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete staff");
    }

    return { success: true, data };
  } catch (error) {
    console.error("deleteStaffByUser error:", error);
    return { success: false, message: error.message };
  }
}

// utils/staffutils.js
export async function fetchStaffByIdByUser(token, baseUrl, staffId) {
  try {
    //console.log('ran staff id')
    const response = await fetch(`${baseUrl}/staff/${staffId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to fetch staff");
    return { success: true, data: data.data };
  } catch (error) {
    console.error("fetchStaffById error:", error);
    return { success: false, message: error.message };
  }
}

export async function sendStaffReminderByUser(token, baseUrl, staffId) {
  try {
    const response = await fetch(`${baseUrl}/staff/${staffId}/remind`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Failed to send reminder");
    return { success: true, message: data.message };
  } catch (error) {
    console.error("sendStaffReminderByUser error:", error);
    return { success: false, message: error.message };
  }
}

export async function getStaffProfile(token, API_BASE_URL) {
  try {
    //console.log('token',token)
    const resp = await $fetch(`${API_BASE_URL}/staff/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    // resp === { success: true, data: { …staff fields… } }

    if (!resp.success) {
      throw new Error(resp.message || 'Failed to fetch profile')
    }

    return resp.data   // <-- just return the inner profile object
  } catch (err) {
    console.error('Error fetching staff profile:', err)
    // You can either rethrow or return a standardized error shape:
    throw new Error(err.message || 'An error occurred loading your profile')
  }
}
