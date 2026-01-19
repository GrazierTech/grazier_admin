export async function fetchMemberPaymentMethodsByStaff(
    staffToken,
    memberId,
    baseUrl
  ) {
    const res = await fetch(`${baseUrl}/billing/staff/paymentMethods`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${staffToken}`,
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

  export const setMemberDefaultPaymentMethodByStaff = async (
    staffToken,
    pmId,
    memberId,
    baseUrl
  ) => {
    try {
      await $fetch(`${baseUrl}/billing/staff/member/paymentMethods/default`, {
        method: "POST",
        headers: { Authorization: `Bearer ${staffToken}` },
        body: { memberId, paymentMethodId: pmId },
      });
      return { success: true };
    } catch (err) {
      console.error("setDefaultPaymentMethod error:", err);
      return { success: false, message: err.message };
    }
  };


  export const detachMemberPaymentMethodByStaff = async (
    staffToken,
    pmId,
    memberId,
    baseUrl
  ) => {
    try {
      await $fetch(`${baseUrl}/billing/staff/member/paymentMethods/${pmId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${staffToken}` },
        body: { memberId },
      });
      return { success: true };
    } catch (err) {
      console.error("detachPaymentMethod error:", err);
      return { success: false, message: err.message };
    }
  };

  export async function fetchMemberPaymentHistoryByStaff(staffToken, memberId, baseUrl) {
    const res = await fetch(`${baseUrl}/billing/staff/member/paymentHistory`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${staffToken}`,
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

  export async function fetchMemberNextInvoiceByStaff(staffToken, memberId, baseUrl) {
    const res = await fetch(`${baseUrl}/billing/staff/member/nextInvoice`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${staffToken}`,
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

  
  export async function createInvoiceItemForMemberByStaff(
    staffToken,
    memberId,
    description,
    unit_amount,
    quantity,
    baseUrl
  ) {
    const res = await fetch(
      `${baseUrl}/billing/staff/member/createInvoiceItem`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${staffToken}`,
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

  export async function deleteInvoiceItemForMemberByStaff(
    staffToken,
    memberId,
    invoiceItemId,
    baseUrl
  ) {
    const res = await fetch(
      `${baseUrl}/billing/staff/member/deleteInvoiceItem/${invoiceItemId}`,
      {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${staffToken}`,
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

  export async function fetchMemberBalanceByStaff(staffToken, memberId, baseUrl) {
    const res = await fetch(
      `${baseUrl}/billing/staff/member/memberBalance`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${staffToken}`,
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

  export async function createMemberCreditByStaff(staffToken, memberId, amountCents, description, baseUrl) {
    const res = await fetch(`${baseUrl}/billing/staff/member/credit`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${staffToken}`,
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

  
  
export async function fetchMemberBalanceTransactionsByStaff(
  staffToken,
  memberId,
  baseUrl
) {
  const res = await fetch(`${baseUrl}/billing/staff/member/balance/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${staffToken}`,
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

export async function attemptSendMemberInvoiceByStaff(
  staffToken, memberId, invoiceId, baseUrl
) {
  const res = await fetch(`${baseUrl}/billing/staff/member/resendInvoice`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${staffToken}`,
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


export const staffConnectStripe = async (staffToken, baseUrl) => {
  try {
    const resp= await $fetch(
      `${baseUrl}/billing/staff/stripe/onboard`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${staffToken}` }
      }
    );
    const url = resp?.url || resp?.onboardingUrl || null;

    return {
      success: true,
      url,                          // Stripe hosted onboarding/update link (if KYC needed)
      status: resp?.status ?? null, // compact status snapshot if your backend returns it
      dashboardUrl: resp?.dashboardUrl ?? null
    };
  } catch (err) {
    const status = err?.response?.status || err?.statusCode || 0;
    const message =
      (err?.data && (err.data.error || err.data.message)) ||
      err?.message ||
      'Failed to connect staff Stripe account.';

    if (status === 401) {
      return { success: false, message: 'Staff token unauthorized' };
    }

    console.error('Error connecting Stripe for staff:', { status, message });
    return { success: false, message };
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
