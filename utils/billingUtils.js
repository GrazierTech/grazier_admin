export const fetchStripeHello = async (token, API_BASE_URL) => {
  try {
    const data = await $fetch(`${API_BASE_URL}/billing/hello`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return { success: true, data };
  } catch (err) {
    if (err.response?.status === 401) {
      return { success: false, message: "Token Unauthorized" };
    }
    return {
      success: false,
      message: err.message || "An unexpected error occurred",
    };
  }
};

export const fetchSetupIntent = async (token, API_BASE_URL) => {
  try {
    const { clientSecret } = await $fetch(
      `${API_BASE_URL}/billing/setupIntent`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return { success: true, clientSecret };
  } catch (err) {
    console.error("fetchSetupIntent error:", err);
    const message =
      err.response?.status === 401
        ? "Token Unauthorized"
        : err.data?.error || err.message;
    return { success: false, message };
  }
};

export const fetchPaymentMethods = async (token,API_BASE_URL) => {
    try {
      const data = await $fetch(`${API_BASE_URL}/billing/paymentMethods`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // data = { methods: [...], default: pmId }
      return { success: true, ...data };
    } catch (err) {
      console.error('fetchPaymentMethods error:', err);
      return { success: false, message: err.message };
    }
  };


export const detachPaymentMethod = async (token, pmId, API_BASE_URL) => {
  try {
    await $fetch(`${API_BASE_URL}/billing/paymentMethods/${pmId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true };
  } catch (err) {
    console.error("detachPaymentMethod error:", err);
    return { success: false, message: err.message };
  }
};

export const setDefaultPaymentMethod = async (token, pmId, API_BASE_URL) => {
  try {
    await $fetch(`${API_BASE_URL}/billing/paymentMethods/default`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: { paymentMethodId: pmId },
    });
    return { success: true };
  } catch (err) {
    console.error("setDefaultPaymentMethod error:", err);
    return { success: false, message: err.message };
  }
};

export async function fetchAllPlans(token,API_BASE_URL) {
    try {
      const plans = await $fetch(`${API_BASE_URL}/billing/plans`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` }
      });
      return { success: true, data: plans };
    } catch (err) {
      console.error('fetchAllPlans error:', err);
      return {
        success: false,
        message: err.response?.status === 401
          ? 'Unauthorized'
          : err.data?.error || err.message
      };
    }
  }

  
export async function purchaseUpgrade(token, API_BASE_URL, planId, memberPacks, locationPacks) {
    try {
      const payload = { planId, memberPacks, locationPacks };
      const data = await $fetch(`${API_BASE_URL}/billing/upgrade`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: payload
      });
      return { success: true, data };
    } catch (err) {
      console.error('purchaseUpgrade error:', err);
      return {
        success: false,
        message: err.data?.error || err.message || 'Upgrade failed'
      };
    }
  }

  export const fetchUserUpcomingBillingInfo = async (token, API_BASE_URL) => {
    try {
      const invoice = await $fetch(`${API_BASE_URL}/billing/upcomingInvoice`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` }
      });
      return {
        success: true,
        invoice
      };
    } catch (err) {
      if (err.response?.status === 401) {
        return { success: false, message: 'Token Unauthorized' };
      }
      console.error('Error fetching upcoming invoice:', err);
      return {
        success: false,
        message: err.message || 'An unexpected error occurred'
      };
    }
  };

  export const connectStripe = async (token, baseUrl) => {
    try {
      const { url } = await $fetch(
        `${baseUrl}/billing/stripe/onboard`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return { success: true, url };
    } catch (err) {
      if (err.response?.status === 401) {
        return { success: false, message: 'Token Unauthorized' };
      }
      console.error('Error connecting Stripe for user', userId, err);
      return { success: false, message: err.message || 'Failed to connect your Stripe account.' };
    }
  };

  export const reauthStripe = async (token, baseUrl) => {
    try {
      const { url } = await $fetch(
        `${baseUrl}/billing/stripe/reauth`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return { success: true, url };
    } catch (err) {
      if (err.response?.status === 401) {
        return { success: false, message: 'Token Unauthorized' };
      }
      console.error('Error re-authenticating Stripe for user', userId, err);
      return { success: false, message: err.message || 'Failed to update your Stripe onboarding.' };
    }
  };

  export async function fetchMemberPaymentMethodsByUser(
    token,
    memberId,
    baseUrl
  ) {
    const res = await fetch(`${baseUrl}/billing/paymentMethods`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ memberId }),
    });
  
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || "Failed to fetch payment methods");
    }
    const { data } = await res.json();
    return data; // { cards: [...], bank_accounts: [...] }
  }

  export const detachMemberPaymentMethodByUser = async (
    token,
    pmId,
    memberId,
    baseUrl
  ) => {
    try {
      await $fetch(`${baseUrl}/billing/member/paymentMethods/${pmId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        body: { memberId },
      });
      return { success: true };
    } catch (err) {
      console.error("detachPaymentMethod error:", err);
      return { success: false, message: err.message };
    }
  };
  
  // set a member’s default payment method
  export const setMemberDefaultPaymentMethodByUser = async (
    token,
    pmId,
    memberId,
    baseUrl
  ) => {
    try {
      await $fetch(`${baseUrl}/billing/member/paymentMethods/default`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: { memberId, paymentMethodId: pmId },
      });
      return { success: true };
    } catch (err) {
      console.error("setDefaultPaymentMethod error:", err);
      return { success: false, message: err.message };
    }
  };

  export async function fetchMemberPaymentHistoryByUser(token, memberId, baseUrl) {
    const res = await fetch(`${baseUrl}/billing/member/paymentHistory`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type":  "application/json"
      },
      body: JSON.stringify({ memberId })
    });
    if (!res.ok) {
      const err = await res.json().catch(()=>({ error: res.statusText }));
      throw new Error(err.error || "Failed to load payment history");
    }
    const { payments } = await res.json();
    return payments;
  }

  export async function fetchMemberNextInvoiceByUser(token, memberId, baseUrl) {
    const res = await fetch(`${baseUrl}/billing/member/nextInvoice`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type":  "application/json"
      },
      body: JSON.stringify({ memberId })
    });
    if (!res.ok) {
      const err = await res.json().catch(()=>({ error: res.statusText }));
      throw new Error(err.error || "Failed to load payment history");
    }
  
    return res.json();
  }

  export async function createInvoiceItemForMemberByUser(
    token,
    memberId,
    description,
    unit_amount,
    quantity,
    baseUrl
  ) {
    const res = await fetch(
      `${baseUrl}/billing/member/createInvoiceItem`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type":  "application/json"
        },
        body: JSON.stringify({
          memberId,
          description,
          unit_amount,
          quantity
        })
      }
    );
    if (!res.ok) {
      const body = await res.json().catch(()=>({ error: "Unknown" }));
      throw new Error(body.error || "Failed to add invoice item");
    }
    return await res.json();
  }

  export async function deleteInvoiceItemForMemberByUser(
    token,
    memberId,
    invoiceItemId,
    baseUrl
  ) {
    const res = await fetch(
      `${baseUrl}/billing/member/deleteInvoiceItem/${invoiceItemId}`,
      {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ memberId })
      }
    );
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "Unknown" }));
      throw new Error(body.error || "Failed to delete invoice item");
    }
    return true;
  }

  export async function fetchMemberBalanceByUser(token, memberId, baseUrl) {
    const res = await fetch(
      `${baseUrl}/billing/member/memberBalance`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type':  'application/json'
        },
        body: JSON.stringify({ memberId })
      }
    );
    if (!res.ok) {
      const body = await res.json().catch(()=>({ error: 'Unknown' }));
      throw new Error(body.error || 'Failed to fetch member balance');
    }
    return await res.json(); // { balance, currency, status }
  }

  export async function createMemberCreditByUser(token, memberId, amountCents, description, baseUrl) {
    const res = await fetch(`${baseUrl}/billing/member/credit`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ memberId, amountCents, description })
    });
    if (!res.ok) {
      const { error } = await res.json();
      throw new Error(error);
    }
    return res.json();
  }

  
export async function fetchMemberBalanceTransactionsByUser(
  token,
  memberId,
  baseUrl
) {
  const res = await fetch(`${baseUrl}/billing/member/balance/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ memberId }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Unknown" }));
    throw new Error(body.error || "Failed to load balance transactions");
  }
  const { data } = await res.json();
  return data; // array of Stripe.BalanceTransaction objects
}

export async function fetchScheduledPayoutsByUser(token, { startDate, endDate, gymId },baseUrl) {
  try {
    const data = await $fetch(`${baseUrl}/billing/scheduledPayouts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { startDate, endDate, gymId }
    })
    //console.log('data',data)
    // assume your backend returns { success: true, totalScheduled, currency }
    if (!data.success) {
      // backend signal that something went wrong
      throw new Error(data.message || 'Failed to load scheduled payouts')
    }
    return {
      data
    }
  } catch (err) {
    // handle both HTTP errors and thrown above
    console.error('fetchScheduledPayouts error:', err)
    // if it's a $fetch error, Nuxt may attach status/message differently
    const msg =
      err.data?.message ||
      err.message ||
      'An unexpected error occurred while fetching scheduled payouts'
    throw new Error(msg)
  }
}


export async function getAllUserOpenInvoicesByUser(
  token,
  baseUrl
) {
  const res = await fetch(`${baseUrl}/billing/getAllUserOpenInvoicesByUser`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Unknown" }));
    throw new Error(body.error || "Failed to load invoices");
  }

  // 🔑 Pull out `invoices` (not `data`)
  const { invoices } = await res.json();
  //console.log("got invoices:", invoices);
  return invoices;
}
export async function fetchPayoutByMonthByUser(
  token,
  baseUrl
) {
  const res = await fetch(`${baseUrl}/billing/getPayoutsByMonthsByUser`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Unknown" }));
    throw new Error(body.error || "Failed to load invoices");
  }

  // 🔑 Pull out `invoices` (not `data`)
  const { data } = await res.json();
  //console.log("got invoices:", invoices);
  return data;
}


export async function attemptSendMemberInvoiceByUser(
  token, memberId, invoiceId, baseUrl
) {
  const res = await fetch(`${baseUrl}/billing/member/resendInvoice`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ memberId,invoiceId }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Unknown" }));
    throw new Error(body.error || "Failed to load balance transactions");
  }
  const { data } = await res.json();
  return data; // array of Stripe.BalanceTransaction objects
}
