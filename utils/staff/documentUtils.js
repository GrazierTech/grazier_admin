export const fetchDocumentsByStaff = async (staffToken, API_BASE_URL) => {
    try {
      // Perform the HTTP request using $fetch
      const response = await $fetch(`${API_BASE_URL}/document/staff/`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${staffToken}`,
        },
      });
      //console.log('response.success',response)
      // Handle response format
      if (response.success) {
        return {
          success: true,
          data: response.data, // List of documents
        };
      } else {
        // Response format unexpected or success flag is false
        return {
          success: false,
          message: response.message || 'Unexpected response format.',
        };
      }
    } catch (err) {
      // Default error message
      let message = 'An unexpected error occurred while fetching documents.';
  
      // Check for specific error messages or server responses
      if (err?.data?.error) {
        message = err.data.error;
      } else if (err.message) {
        message = err.message;
      }
  
      // Handle specific HTTP status codes (e.g., 401 Unauthorized)
      if (err.response && err.response.status === 401) {
        console.error('staffToken unauthorized');
        message = 'staffToken unauthorized';
      }
  
      return {
        success: false,
        message,
      };
    }
  };

  export const deleteUserDocumentByStaff = async (staffToken, API_BASE_URL, documentId) => {
    try {
        const response = await $fetch(`${API_BASE_URL}/document/staff/delete/${documentId}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${staffToken}`,
            },
        });

        if (response.success) {
            return {
                success: true,
                message: 'Document deleted successfully.',
            };
        } else {
            return {
                success: false,
                message: response.message || 'Failed to delete document.',
            };
        }
    } catch (err) {
        let message = 'An unexpected error occurred while deleting the document.';
        
        if (err?.data?.error) {
            message = err.data.error;
        } else if (err.message) {
            message = err.message;
        }

        return {
            success: false,
            message,
        };
    }
};

export async function createDocumentByStaff(staffToken, baseUrl, payload) {
  try {
    const data = await $fetch(`${baseUrl}/document/staff/add`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: payload,   // { gymId, documentTitle, documentContent, signature_required }
    });
    return { success: true, data };
  } catch (err) {
    console.error('createDocumentByStaff error', err);
    const message = err.data?.error || err.message || 'Failed to create document';
    return { success: false, message };
  }
}

export const fetchDocumentByIdByStaff = async (staffToken,API_BASE_URL, documentId) => {
  try {
      const response = await $fetch(`${API_BASE_URL}/document/staff/${documentId}`, {
          method: 'GET',
          headers: {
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
              message: response.message || 'Failed to fetch document.',
          };
      }
  } catch (err) {
      return {
          success: false,
          message: err.message || 'An error occurred while fetching the document.',
      };
  }
};

export const updateDocumentByStaff = async (staffToken,API_BASE_URL, updatedDocument) => {
  try {
      const response = await $fetch(`${API_BASE_URL}/document/staff/update`, {
          method: 'PUT',
          headers: {
              Authorization: `Bearer ${staffToken}`,
          },
          body: updatedDocument,
      });

      if (response.success) {
          return {
              success: true,
              message: 'Document updated successfully.',
          };
      } else {
          return {
              success: false,
              message: response.message || 'Failed to update document.',
          };
      }
  } catch (err) {
      return {
          success: false,
          message: err.message || 'An error occurred while updating the document.',
      };
  }
};