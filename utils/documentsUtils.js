export const fetchUserDocuments = async (token, API_BASE_URL) => {
    try {
      // Perform the HTTP request using $fetch
      const response = await $fetch(`${API_BASE_URL}/document/`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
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
        console.error('Token unauthorized');
        message = 'Token unauthorized';
      }
  
      return {
        success: false,
        message,
      };
    }
  };

  export const deleteUserDocument = async (token, API_BASE_URL, documentId) => {
    try {
        const response = await $fetch(`${API_BASE_URL}/document/delete/${documentId}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${token}`,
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

export const updateDocument = async (token,API_BASE_URL, updatedDocument) => {
    try {
        const response = await $fetch(`${API_BASE_URL}/document/update`, {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${token}`,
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

export const fetchDocumentById = async (token,API_BASE_URL, documentId) => {
    try {
        const response = await $fetch(`${API_BASE_URL}/document/${documentId}`, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`,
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
