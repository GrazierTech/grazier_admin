
export const fetchUserInfo = async (token,baseUrl) => {
    try {
      const response = await $fetch(`${baseUrl}/user/me`, {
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
      } else {
        console.error('Error while fetching user info:', err.message);
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        };
      }
    }
  };
  

  export async function registerUser(baseUrl, payload) {
    try {
      // Using Nuxt’s built-in $fetch for automatic JSON parsing & HTTP-error throwing
      const response = await $fetch(`${baseUrl}/user/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload
      })
  
      // If we get here, HTTP status was 2xx (e.g. 201). Return { success: true, data: … }
      return {
        success: true,
        data: response
      }
    }
    catch (err) {
      // err.data is whatever JSON the server returned (e.g. { error: '…' })
      if (err.response && err.response.status >= 400 && err.response.status < 500) {
        // Client-side error (400–499). The server usually returned something like { error: '…' }.
        const msg = err.data?.error || err.data?.message || 'Registration failed'
        return {
          success: false,
          message: msg
        }
      } else {
        // Either a 5xx or network/parse error
        console.error('Unexpected error in registerUser():', err)
        return {
          success: false,
          message: err.message || 'An unexpected error occurred'
        }
      }
    }
  }

  export async function requestPasswordReset(baseUrl, email) {
    try {
      const response = await $fetch(`${baseUrl}/user/forgotPassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { email }
      });
      return { success: true, data: response };
    } catch (err) {
      // err.status / err.data might be available
      const msg =
        err?.data?.message ||
        err?.data?.error ||
        err.message ||
        'Unable to send reset email';
      return { success: false, message: msg };
    }
  }
  
  /**
   * 2) Actually reset the password given a valid token and new password
   */
  export async function performPasswordReset(baseUrl, token, newPassword) {
    try {
      const response = await $fetch(`${baseUrl}/user/resetPassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { token, newPassword }
      });
      return { success: true, data: response };
    } catch (err) {
      const msg =
        err?.data?.message ||
        err?.data?.error ||
        err.message ||
        'Unable to reset password';
      return { success: false, message: msg };
    }
  }