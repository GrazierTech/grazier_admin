<template>
    <div>
      <!-- Simple button to manually trigger loadGym (optional) -->
      <button @click="loadGym">Load Gym Data</button>
  
      <!-- Error display -->
      <div v-if="error">
        Error: {{ error }}
      </div>
  
      <!-- Display some info once gyms are loaded -->
      <div v-if="gymsLoaded">
        <h3>Selected Gym: {{ selectedGym?.name }}</h3>
        <p>Gym ID: {{ selectedGym?.gymId }}</p>
        <p v-if="thisGymMembers">
          Number of Members: {{ thisGymMembers.length }}
        </p>
      </div>
    </div>
  </template>
  
  <script setup>
  // 1) IMPORT what you need
  import { ref, watch, onMounted, nextTick } from 'vue'
  import { useRouter } from 'vue-router'
  import { useState } from '#app'     // or your environment's composition API
  import { fetchGymsInfo } from '~/utils/getGyms'
  import { fetchMembers } from '@/utils/getMembersByGym'
  
  // 2) DECLARE REFS
  const error = ref('')
  const gymsLoaded = ref(false)
  const selectedGym = ref(null)
  const gyms = ref('')
  const thisGymMembers = ref('')
  
  // If you're using pinia or nuxt, or some global store, this might be how you track the selected gym ID:
  const selected = useState('selected')
  
  // 3) Basic router usage if needed
  const router = useRouter()
  
  // 4) The load function (fetch data, set references, handle errors)
  async function loadGym() {
    error.value = '' // clear any previous error
  
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        // handle token missing logic, e.g. redirect to login
        // router.push('/login')
        return
      }
  
      // fetch the gyms
      const received = await fetchGymsInfo(token)
      // fetch the members
      const receivedMembers = await fetchMembers(token)
  
      if (!received.success) {
        // handle error, e.g. clear token, redirect
        localStorage.removeItem('token')
        router.push('/login')
        return
      }
  
      // If successful, store in refs
      gyms.value = received.data
      thisGymMembers.value = receivedMembers.data
      gymsLoaded.value = true
  
      // For demonstration, find the selected gym
      // (assuming selected.value is a gymId, e.g. number/string)
      selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)
  
    } catch (err) {
      error.value = err.message || 'An error occurred'
      console.error('Error loading gyms:', err)
    }
  }
  
  // 5) On mounted, load data once
  onMounted(async () => {
    await nextTick()
    await loadGym()
  })
  
  // 6) Watch for changes in selected; re-find the gym or re-load if needed
  watch(selected, (newValue) => {
    // If you only need to re-find from existing gyms:
    if (gyms.value) {
      selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
    }
    // If you want to fully re-fetch:
    // loadGym()
  })
  
  </script>
  
  <style scoped>
  /* Add minimal styling or none */
  </style>
  