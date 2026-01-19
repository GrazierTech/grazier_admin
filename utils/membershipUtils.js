export async function freezeMembershipByUser(
  token,
  baseUrl,
  { memberMembershipId, startDate, weeks, extendEndDate, sendEmailToMember }
) {
  const res = await fetch(`${baseUrl}/membership/freeze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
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

export async function unfreezeMembershipByUser(token, baseUrl, payload) {
  const res = await fetch(`${baseUrl}/membership/unfreeze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function extendMembershipByUser(token, baseUrl, payload) {
  const res = await fetch(`${baseUrl}/membership/extend`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function cancelMembershipByUser(token, baseUrl, payload) {
  const res = await fetch(`${baseUrl}/membership/cancel`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function undoCancelMembershipByUser(token, baseUrl, payload) {
  const res = await fetch(`${baseUrl}/membership/undoCancel`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export const fetchMemberships = async (token) => {
  try {
    const response = await $fetch("http://localhost:8080/membership/", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return {
      success: true,
      data: response,
    };
  } catch (err) {
    if (err.response && err.response.status === 401) {
      console.error("Token Unauthorized");
      return {
        success: false,
        message: "Token Unauthorized",
      };
    } else if (err.response && err.response.status === 404) {
      console.error("No memberships found");
      return {
        success: true,
        data: [],
      };
    } else {
      console.error("Error while fetching memberships:", err.message);
      return {
        success: false,
        message: err.message || "An unexpected error occurred",
      };
    }
  }
};

export async function saveMembershipOrderByUser(token, baseUrl, orderPayload) {
  try {
    await $fetch(`${baseUrl}/membership/order`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: { order: orderPayload },
    });
    return { success: true };
  } catch (err) {
    console.error("saveMembershipOrder error", err);
    const msg =
      err.data?.error || err.message || "Failed to save membership order";
    return { success: false, message: msg };
  }
}

export async function subscribeMemberByUser(memberId, membershipId, paymentMethodId, token, baseUrl) {
  const res = await fetch(
    `${baseUrl}/membership/subscribeMember`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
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
