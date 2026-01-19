export async function createRoomByStaff(staffToken, baseUrl, { roomName, roomColor, gymId }) {
    try {
      const rooms = await $fetch(`${baseUrl}/room/staff/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${staffToken}`,
        },
        body: { roomName, roomColor, gymId },
      });
      return { success: true, data: rooms };
    } catch (err) {
      console.error('createRoomByStaff error', err);
      const message = err.data?.message || err.message || 'Failed to create room';
      return { success: false, message };
    }
  }

  export async function deleteRoomByStaff(staffToken, baseUrl, roomId) {
    try {
      const rooms = await $fetch(`${baseUrl}/room/staff/${roomId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${staffToken}`,
        },
      });
      // returns the updated list of rooms
      return { success: true, data: rooms };
    } catch (err) {
      console.error('deleteRoomByStaff error', err);
      const message = err.data?.message || err.message || 'Failed to delete room';
      return { success: false, message };
    }
  }

  export async function updateRoomByStaff(staffToken, baseUrl, roomId, payload) {
    try {
      const response = await $fetch(`${baseUrl}/room/staff/${roomId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${staffToken}`
        },
        body: payload
      });
      // Expecting `{ success: true, rooms: [...] }`
      return { success: true, rooms: response.rooms };
    } catch (err) {
      console.error('updateRoomByStaff error', err);
      const message = err.data?.message || err.message || 'Failed to update room';
      return { success: false, message };
    }
  }