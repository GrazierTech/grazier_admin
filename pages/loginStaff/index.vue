<script setup>
definePageMeta({
  layout: 'custom',
});

import { reactive, ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

// Get the gymId from route parameters


// Reactive variable to control the display of the missing gymId message
const invalidGymIdError = ref(true);
const countdown = ref(7); // Initialize countdown to 5 seconds
let countdownInterval = null; // Variable to store the interval ID

const gymIdParam = route.params.gymId;

// Validate gymId to ensure it's a number
const gymId = parseInt(gymIdParam, 10);

if (!gymIdParam || isNaN(gymId)) {
  // Set the error message for invalid gymId
  invalidGymIdError.value = true;
}

onMounted(() => {
  if (invalidGymIdError.value) {
    // Start the countdown timer
    countdownInterval = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) {
        clearInterval(countdownInterval);
        router.push('/');
      }
    }, 1000); // Decrease countdown every 1 second
  }

});

onUnmounted(() => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
  }
});

const formData = reactive({
  email: '',
  password: '',
});

const error = ref('');

// Get runtime config
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;

const submitForm = async () => {
  error.value = ''; // Reset error message
  try {
    const data = await $fetch(`${API_BASE_URL}/staff/login`, {
      method: 'POST',
      body: {
        ...formData,
        gymId, // Include gymId in the login request
      },
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Store token and redirect (clear other-role tokens so a stale one can't take priority)
    localStorage.removeItem('token');
    localStorage.removeItem('memberToken');
    localStorage.setItem('staffToken', data.token);
    await router.push('/staff/staffDashboard'); // Redirect to the member dashboard
  } catch (err) {
    console.log('Error:', err);
    error.value = err?.data?.message || err.message || 'An error occurred';
  }
};
</script>

<template>
  <div class="bg-white flex justify-center p-6">
    <Card class="mx-auto max-w-sm">
      <CardHeader class="space-y-1">
        <CardTitle class="text-2xl font-bold">Staff Login</CardTitle>
        <CardDescription>
          Enter your email and password to login to your staff account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="invalidGymIdError" class="text-red-500 text-lg font-semibold">
            There is some problem with your link.  <br> <br>You are being redirected to the homepage. <br>  <br>Please contact your gym if this error persists <br> <br>
         <div class="text-center"> <span class="font-bold text-4xl">{{ countdown }}</span>
          second<span v-if="countdown !== 1">s</span>.</div>
        </div>
        <form v-else @submit.prevent="submitForm">
          <div class="space-y-4">
           
          </div>
        </form>
        <div class="flex justify-center mt-6 mb-2 hover:animate-pulse">
          <Logo />
        </div>
      </CardContent>
    </Card>
  </div>
</template>
