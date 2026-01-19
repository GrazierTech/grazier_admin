
export const fetchMembersByStaff = async (staffToken) => {
    try {
      const response = await $fetch('http://localhost:8080/member/staff/', {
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
          data: data.value
        };
      } else {
        console.error('Error while fetching members:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  };
  
  

export const fetchAllSimpleMembersByStaff = async (staffToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/allSimpleMembersByStaff`,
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
        message: response.message || "Failed to fetch member simple .",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member simple.",
    };
  }
};

export const fetchOverallLeaderOfGymBoardByStaff = async (staffToken, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/membersLeaderboardByStaff`,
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
        message: response.message || "Failed to fetch member overall leaderboard.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member overall leaderboard.",
    };
  }
};


export const fetchGymMemberAttendenceStatsByStaff = async (staffToken, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/member/staff/attendence`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member attendences.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member attendences.",
    };
  }
};

export const fetchAvgeMemberPerClassByStaff = async (staffToken, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/member/staff/averageAttendence`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member attendences.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member attendences.",
    };
  }
};


export const fetchTopMemberAttendenceByStaff = async (staffToken, API_BASE_URL) => {
  try {
    const response = await $fetch(`${API_BASE_URL}/member/staff/topAttendence`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
    });

    if (response.success) {
      return {
        success: true,
        data: response.data,
      };
    } else {
      return {
        success: false,
        message: response.message || "Failed to fetch member attendences.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member attendences.",
    };
  }
};


export const fetchMemberDocumentsByStaff = async (
  staffToken,
  API_BASE_URL,
  memberId
) => {
  try {
    const response = await $fetch(
      `${API_BASE_URL}/document/staff/member?memberId=${memberId}`,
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
        message: response.message || "Failed to fetch member documents.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching member documents.",
    };
  }
};


export async function updateMemberByStaff(staffToken, baseUrl, memberId, formData) {
  try {
    const updated = await $fetch(`${baseUrl}/member/staff/${memberId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: formData
    });
    return { success: true, data: updated };
  } catch (err) {
    console.error('updateMemberByStaff error', err);
    const message = err.data?.error || err.message || 'Failed to update member';
    return { success: false, message };
  }
}


export const fetchMemberBookingsByStaff = async (
  staffToken,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/bookings/${memberId}`,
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

export async function deleteMemberByStaff(staffToken, baseUrl, memberId) {
  try {
    const response = await fetch(`${baseUrl}/member/staff/${memberId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${staffToken}`,
      },
    });

    if (!response.ok) {
      const err = await response.json();
      return { success: false, message: err.error || 'Failed to delete member.' };
    }

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message || 'Network error' };
  }
}


export const fetchMemberRankInTimeAtGymByStaff = async (
  staffToken,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(`${API_BASE_URL}/member/staff/rank/${memberId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
    });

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


export const fetchWeeklyAttendanceByProgramByStaff = async (
  staffToken,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/weeklyAttendance/${memberId}`,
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


export const fetchMemberRankInAttendanceAtGymByStaff = async (
  staffToken,
  memberId,
  API_BASE_URL
) => {
  try {
    //console.log(", memberId,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/attendanceRank/${memberId}`,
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

export const fetchMemberAvgAttendanceTwelveWeeksByStaff = async (staffToken, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/avgAttenanceTwelveWeeks/${memberId}`,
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


export const fetchMemberRankRankingsByStaff = async (staffToken, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/rankRankings/${memberId}`,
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
        message: response.message || "Failed to fetch rank rankings.",
      };
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || "An error occurred while fetching rank rankings.",
    };
  }
};



export const fetchMemberTopProgramsByStaff = async (staffToken, memberId, API_BASE_URL) => {
  try {
   // console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/topPrograms/${memberId}`,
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

export const fetchMemberFavInstructorByStaff = async (staffToken, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/favInstructor/${memberId}`,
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

export const fetchMemberFavDaysByStaff = async (staffToken, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/favDays/${memberId}`,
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

export const fetchMemberRanksProgressByStaff = async (staffToken, memberId, API_BASE_URL) => {
  try {
    //console.log(", memberIsd,", memberId);
    const response = await $fetch(
      `${API_BASE_URL}/member/staff/memberRanksProgress/${memberId}`,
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

export async function fetchMemberSetupIntentByStaff(staffToken, memberId, API_BASE_URL) {
  const res = await fetch(
    `${API_BASE_URL}/billing/staff/memberSetupIntent`,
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
    throw new Error(body.error || 'Failed to create setup intent');
  }
 
  return res.json();
}