<script setup>
definePageMeta({
  layout: 'custom',
});

import { reactive, ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const route = useRoute();
const router = useRouter();
const gyms = ref({});
// Get the gymId from route parameters


// Reactive variable to control the display of the missing gymId message
const invalidGymIdError = ref(false);
const countdown = ref(7); // Initialize countdown to 5 seconds
let countdownInterval = null; // Variable to store the interval ID

const gymIdParam = route.params.gymId;

// Validate gymId to ensure it's a number
const gymId = parseInt(gymIdParam, 10);

if (!gymIdParam || isNaN(gymId)) {
  // Set the error message for invalid gymId
  invalidGymIdError.value = true;
}

onMounted(async () => {

  if (invalidGymIdError.value) {
    // Start the countdown timer
    countdownInterval = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) {
        clearInterval(countdownInterval);
        router.push('/');
      }
    }, 1000); // Decrease countdown every 1 second
  } else {
    await loadGym()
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
    const data = await $fetch(`${API_BASE_URL}/member/login`, {
      method: 'POST',
      body: {
        email: formData.email,
        password: formData.password,
        gymId, // Include gymId in the login request
      },
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Store token and redirect (clear other-role tokens so a stale one can't take priority)
    localStorage.removeItem('token');
    localStorage.removeItem('staffToken');
    localStorage.setItem('memberToken', data.token);
    //console.log('data.token',data.token)
    await router.push('/member/memberDashboard'); // Redirect to the member dashboard
  } catch (err) {
    console.log('Error:', err);
    error.value =
      err?.data?.error ||
      err?.response?._data?.error ||
      err?.response?.data?.error ||
      err.message ||
      'An error occurred';
  }
};

const loadGym = async () => {
  //console.log("selected old",selected.value)
  try {

    //console.log("gymsLoaded",gymsLoaded.value)
    const received = await fetchSimpleGymInfo(gymIdParam) // Use the reusable fetchGyms function
    if (!received.success) {

      if (received.message == 'No Gym Found') {
        invalidGymIdError.value = true
        error.value = 'Gym does not exist!'
        countdownInterval = setInterval(() => {
          countdown.value -= 1;
          if (countdown.value <= 0) {
            clearInterval(countdownInterval);
            router.push('/');
          }
        }, 1000); // Decrease countdown every 1 second
      } else {
        error.value = received.message;
        console.log('rec', received.message)
      }
    } else {
      gyms.value = received.data

      //console.log('memberships rec', selectedGymMemberships.value)
      //console.log('gyms.value', gyms.value.name)
    }
  } catch (err) {
    error.value = err.message
    console.log("err", error.value)
    // Start the countdown timer

  }

}
</script>

<template>
  <div class="bg-white flex justify-center p-6">
    <Card class="mx-auto max-w-sm">
      <CardHeader class="space-y-1">
        <CardTitle class="text-2xl font-bold flex flex-col">
          <div v-if="!invalidGymIdError" class="flex items-center justify-center mb-3 border-b pb-3">
            <img v-if="gyms.profilePictureUrl" :src="gyms.profilePictureUrl"
              class="rounded-full aspect-square max-w-[25px] max-h-[25px] mr-1" />
            <img v-else :src="profile_picture" class="rounded-full aspect-square max-w-[25px] max-h-[25px] mr-1" />

            {{ gyms.name }}
          
          </div>

          <div>
            Member Login
          </div>
        </CardTitle>
        <CardDescription>
          Enter your email and password to login to your member account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="invalidGymIdError" class="text-red-500 text-lg font-semibold">
          <div v-if="error" class="text-red-500 text-sm">{{ error }}</div><br>
          There is some problem with your link. <br> <br>You are being redirected to the homepage. <br> <br>Please
          contact your gym if this error persists <br> <br>
          <div class="text-center"> <span class="font-bold text-4xl">{{ countdown }}</span>
            second<span v-if="countdown !== 1">s</span>.</div>
        </div>
        <form v-else @submit.prevent="submitForm">
          <div class="space-y-4">
            <!-- Display other errors -->
            <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
            <div class="space-y-2">
              <Label for="email">Email</Label>
              <Input type="email" v-model="formData.email" id="email" placeholder="member@example.com" required />
            </div>
            <div class="space-y-2">
              <Label for="password">Password</Label>
              <Input id="password" v-model="formData.password" type="password" required />
            </div>
            <Button type="submit" class="w-full">
              Login
            </Button>
          </div>
        </form>
        <div class="flex justify-center mt-6 mb-2 hover:animate-pulse">
          <Logo />
        </div>
      </CardContent>
    </Card>
  </div>
</template>
