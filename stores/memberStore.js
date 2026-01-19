// stores/memberStore.js
import { defineStore } from 'pinia';

export const useMemberStore = defineStore('member', {
  state: () => ({
    currentMember: null,
  }),
  actions: {
    setMember(member) {
      this.currentMember = member;
    },
  },
});