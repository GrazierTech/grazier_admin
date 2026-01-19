<!-- pages/verify-email.vue -->
<script setup>
definePageMeta({
    layout: 'custom',
});

import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useRuntimeConfig } from '#imports'

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL

const status            = ref('')
const message           = ref('')
const token             = ref(null)

onMounted(async () => {
  // 1) Read the "token" query param from the URL
  token.value = route.query.token?.toString() || null

  if (!token.value) {
    status.value  = 'error'
    message.value = 'No verification token found in the URL.'
    return
  }

  status.value = 'loading'

  try {
    // 2) Call your backend's /auth/verify-email?token=... endpoint
    const resp = await fetch(
      `${API_BASE_URL}/user/verify-email?token=${encodeURIComponent(token.value)}`,
      { method: 'GET' }
    )
    // Note: if your backend returns 4xx/5xx, fetch() does NOT throw; you must check resp.ok
    const data = await resp.json()

    if (resp.ok && data.success) {
      status.value  = 'success'
      message.value = 'Your email has been verified! You can now log in.'
    } else {
      status.value  = 'error'
      // Use either data.message or a generic
      message.value = data.message || 'Verification failed. The link may have expired.'
    }
  } catch (err) {
    console.error('Network error while verifying email:', err)
    status.value  = 'error'
    message.value = 'A network error occurred. Please try again later.'
  }
})

// Optional: If you want to auto-redirect after success:
const redirectToLogin = () => {
  router.push('/login')
}
</script>

<template>
  <div class="max-w-lg mx-auto py-12 text-center">
    <h1 class="text-2xl font-semibold mb-4">Email Verification</h1>

    <div v-if="status === 'idle'">
      <p>Checking your verification link…</p>
    </div>

    <div v-else-if="status === 'loading'">
      <p>Verifying your email…</p>
    </div>

    <div v-else-if="status === 'success'">
      <p class="text-green-600 font-medium">{{ message }}</p>
      <button
        @click="redirectToLogin"
        class="mt-6 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
      >
        Go to Login
      </button>
    </div>

    <div v-else-if="status === 'error'">
      <p class="text-red-600 font-medium">{{ message }}</p>
      <button
        @click="router.push('/register')"
        class="mt-6 bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
      >
        Back to Register
      </button>
    </div>
  </div>
</template>

<style scoped>
/* (optional) some minimal centering */
</style>