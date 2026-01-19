// stores/member.js
import { defineStore } from 'pinia'

// A simple Pinia store to hold selected member IDs
export const useSendMailMemberStore = defineStore('memberIds', {
  state: () => ({
    selectedIds: []
  }),
  actions: {
    setSelected(ids) {
      this.selectedIds = ids
    },
    clearSelected() {
      this.selectedIds = []
    }
  }
})
