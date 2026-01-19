export const fetchMembershipsByStaff = async (staffToken, baseUrl) => {
    try {
      const response = await $fetch(`${baseUrl}/membership/staff`, {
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
      if (err.response?.status === 401) {
        console.error('staffToken Unauthorized');
        return {
          success: false,
          message: 'Unauthorized – please log in again'
        };
      } else if (err.response?.status === 404) {
        console.error('No memberships found for this staff');
        return {
          success: true,
          data: []
        };
      } else {
        console.error('Error while fetching memberships for staff:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  }

  export async function saveMembershipOrderByStaff(staffToken, baseUrl, orderPayload) {
    try {
      await $fetch(`${baseUrl}/membership/staff/order`, {
        method: 'PUT',
        headers: { 
          Authorization: `Bearer ${staffToken}` 
        },
        body: { order: orderPayload }
      });
      return { success: true };
    } catch (err) {
      console.error('saveMembershipOrderByStaff error', err);
      const msg = err.data?.error || err.message || 'Failed to save membership order';
      return { success: false, message: msg };
    }
  }

  export async function deleteMembershipByStaff(staffToken, baseUrl, membershipId) {
    try {
      await $fetch(`${baseUrl}/membership/staff/${membershipId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${staffToken}`
        }
      });
      return { success: true };
    } catch (err) {
      console.error('deleteMembershipByStaff error', err);
      const msg = err.data?.error || err.message || 'Failed to delete membership';
      return { success: false, message: msg };
    }
  }

  export async function updateMembershipByStaff(
    staffToken,
    baseUrl,
    membershipId,
    formData
  ) {
    try {
      const updated = await $fetch(
        `${baseUrl}/membership/staff/${membershipId}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${staffToken}`
          },
          // DO NOT set Content-Type; $fetch will do it for FormData
          body: formData
        }
      );
      return { success: true, data: updated };
    } catch (err) {
      console.error('updateMembershipByStaff error', err);
      // handle common HTTP errors
      if (err.response?.status === 401) {
        return { success: false, message: 'Unauthorized' };
      } else if (err.response?.status === 404) {
        return { success: false, message: 'Membership not found' };
      }
      const msg = err.data?.error || err.message || 'Failed to update membership';
      return { success: false, message: msg };
    }
  }

  export async function createMembershipByStaff(staffToken, baseUrl, formData) {
    try {
      const membership = await $fetch(`${baseUrl}/membership/staff/create`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${staffToken}` },
        body: formData
      });
      return { success: true, data: membership };
    } catch (err) {
      console.error('createMembershipByStaff error', err);
      const message = err.data?.error || err.message || 'Failed to create membership';
      return { success: false, message };
    }
  }

  export const fetchMemberMembershipByStaff = async (staffToken, memberId, API_BASE_URL) => {
    try {
      //console.log(", memberIsd,", memberId);
      const response = await $fetch(
        `${API_BASE_URL}/member/staff/membership/${memberId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${staffToken}`,
          },
        }
      );
  
      if (response.success) {
        return {
          success: true,
          data: response.data,
        };
      } else {
        return {
          success: false,
          message: response.message || "Failed to fetch member bookings.",
        };
      }
    } catch (err) {
      return {
        success: false,
        message:
          err.message || "An error occurred while fetching member bookings.",
      };
    }
  };

  export async function freezeMembershipByStaff(
    staffToken,
    baseUrl,
    { memberMembershipId, startDate, weeks, extendEndDate, sendEmailToMember }
  ) {
    const res = await fetch(`${baseUrl}/membership/staff/freeze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        memberMembershipId,
        startDate,
        weeks,
        extendEndDate,
        sendEmailToMember,
      }),
    });
    return res.json();
  }

  export async function unfreezeMembershipByStaff(staffToken, baseUrl, payload) {
    const res = await fetch(`${baseUrl}/membership/staff/unfreeze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  export async function extendMembershipByStaff(staffToken, baseUrl, payload) {
    const res = await fetch(`${baseUrl}/membership/staff/extend`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify(payload),
    });
    return res.json();
  }
  

  export async function cancelMembershipByStaff(staffToken, baseUrl, payload) {
    const res = await fetch(`${baseUrl}/membership/staff/cancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  export async function undoCancelMembershipByStaff(staffToken, baseUrl, payload) {
    const res = await fetch(`${baseUrl}/membership/staff/undoCancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify(payload),
    });
    return res.json();
  }
  

  export async function subscribeMemberByStaff(memberId, membershipId, paymentMethodId, staffToken, baseUrl) {
    const res = await fetch(
      `${baseUrl}/membership/staff/subscribeMember`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${staffToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ memberId, membershipId, paymentMethodId })
      }
    );
  
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || json.message || 'Subscription failed');
    }
    return json;
  }
  