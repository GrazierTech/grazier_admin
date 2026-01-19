<script setup>
definePageMeta({
  layout: 'custom',
});

import { reactive, ref } from 'vue';

const formData = reactive({
  email: '',
  password: ''
});

const error = ref('');

// Get runtime config
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL; // Use the correct reference for the API base URL
const router = useRouter();
const loadingOpen = ref(false)
const loading = async (state) => {
  loadingOpen.value = state

  if (state) {
    await new Promise(resolve => setTimeout(resolve, 20)); // Simulate loading delay
  }
}
const showPasswordRules = ref(false)
const passwordTooShort = computed(
  () => formData.password.length > 0 && formData.password.length < 9
);
const passwordHasNoUpper = computed(
  () => formData.password.length > 0 && !/[A-Z]/.test(formData.password)
);
const isPasswordValid = computed(() => {
  return formData.password.length >= 9 && /[A-Z]/.test(formData.password);
});
const passwordsMatch = computed(() => {
  return formData.confirmPassword === formData.password;
});
const submitForm = async () => {
  await loading(true);
  error.value = ''

    
if (emailInvalid.value) {
   error.value = 'Please enter a valid email address.'
   await loading(false)
   
 }
  try {
    // 1) Look up the user’s IP
    const ipRes = await fetch('https://api.ipify.org?format=json')
    if (!ipRes.ok) throw new Error('Could not detect IP address')
    const { ip } = await ipRes.json()

    // 2) Build your payload (merge your existing formData with the new ip)
    const payload = {
      ...formData,  // your other fields
      ip,           // add the detected IP here
    }
    if (!isPasswordValid.value) {
      error.value = 'Password must be at least 9 characters and contain at least one uppercase letter.';
      await loading(false);
      return;
    }
    if (!passwordsMatch.value) {
      error.value = 'Passwords do not match.';
      await loading(false);
      return;
    }
    // 3) Send it to your backend
    const result = await registerUser(API_BASE_URL, payload)

    if (result.success) {
      // Registration succeeded (HTTP 201 from server)
      await loading(false);
      alert(result.data.message || 'Registered successfully! Please check your email.')
      router.push('/login')
    } else {
      // Registration failed (server returned a 4xx/5xx or thrown error)
      await loading(false);
      error.value = result.message || 'Registration failed'
    }
  }
  catch (err) {
    console.error('Registration error:', err)
    error.value = err?.data?.message || err.message || 'An error occurred'
    await loading(false);
  }
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const emailInvalid = computed(() =>
 formData.email.length > 0 && !emailPattern.test(formData.email)
)

</script>

<template>
  <div v-if="loadingOpen"
    class="z-50 fixed top-1 left-1 w-[100vw] h-[100vh] bg-gray-500 bg-opacity-70 flex items-center justify-center">
    <Icon class="z-50 cursor-pointer text-bottom text-white animate-spin" size="200"
      name="material-symbols:circles-ext-outline" />

  </div>
  <div class="bg-white flex justify-center p-6">
    <Card class="mx-auto max-w-lg">
      <CardHeader class="space-y-1">
        <CardTitle class="text-2xl font-bold">Sign Up</CardTitle>
        <CardDescription>Sign up to trial with us today!</CardDescription>
      </CardHeader>
      <CardContent>
        <form @submit.prevent="submitForm" class="flex justify-center flex-col">
          <div class="gap-4 grid md:grid-cols-12 grid-cols-6">
            <!-- Error Message Displayed Once at the Top -->
            <div v-if="error" class="col-span-12 text-red-500 text-sm mb-2">{{ error }}</div>


            <!-- Name Field -->
            <div class="space-y-2 col-span-6">
              <Label for="name">Name</Label>
              <Input type="text" v-model="formData.name" id="name" placeholder="Your Name" required />
            </div>

            <!-- Email Field -->
            <div class="space-y-2 col-span-6">
              <Label for="email">Email</Label>
              <Input type="email" v-model="formData.email" id="email" placeholder="m@example.com" required />
              <p v-if="emailInvalid" class="text-red-600 text-xs">
                Invalid email format
               </p>
            </div>

            <!-- Password Field -->
            <div class="space-y-2 col-span-6">
              <Label for="password">Password</Label>
              <Input id="password" type="password" v-model="formData.password" placeholder="Enter Password" required
                @focus="showPasswordRules = true" @blur="showPasswordRules = false" />

            </div>

            <!-- Confirm Password Field -->
            <div class="space-y-2 col-span-6">
              <Label for="confirmPassword">Confirm Password</Label>
              <Input id="confirmPassword" v-model="formData.confirmPassword" type="password"
                placeholder="Confirm Password" required />
            </div>

            <!-- Submit Button -->

          </div>
          <transition name="fade">
            <div v-if="showPasswordRules"
              class="mt-1 w-full bg-white border border-gray-200 rounded shadow p-2 text-xs text-gray-700">
              <ul class="list-disc list-inside space-y-1">
                <li :class="{ 'text-red-600': passwordTooShort }">
                  Minimum 9 characters
                </li>
                <li :class="{ 'text-red-600': passwordHasNoUpper }">
                  At least one uppercase letter (A–Z)
                </li>
              </ul>
            </div>
          </transition>
          <Button type="submit" class="w-auto mt-6 ">
            Register
          </Button>

        </form>
        <div class="flex justify-center mt-6 mb-2 hover:animate-pulse">
          <Logo />
        </div>
      </CardContent>
    </Card>
  </div>
</template>

<style scoped>
/* Simple fade transition for the rules box */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
}
</style>