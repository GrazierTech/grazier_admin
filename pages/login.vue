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

const submitForm = async () => {
  error.value = ''; // Reset error message
  try {
    const data = await $fetch(`${API_BASE_URL}/user/login`, {
      method: 'POST',
      body: formData, // Use the reactive formData object
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Store token and redirect (clear other-role tokens so a stale one can't take priority)
    localStorage.removeItem('staffToken');
    localStorage.removeItem('memberToken');
    localStorage.setItem('token', data.token);
    await router.push('/dashboard'); // Use router for redirection
  } catch (err) {
    console.log('Error:', err);
    error.value = err?.data?.error || err?.data?.message || err.message || 'An error occurred';
  }
};
</script>

<template>
  <div class="bg-white flex justify-center p-6">
    <Card class="mx-auto max-w-sm">
      <CardHeader class="space-y-1">
        <CardTitle class="text-2xl font-bold">Login</CardTitle>
        <CardDescription>Enter your email and password to login to your account</CardDescription>
      </CardHeader>
      <CardContent>
        <form @submit.prevent="submitForm">
          <div class="space-y-4">
            <div class="space-y-2">
              <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
              <Label for="email">Email</Label>
              <Input type="email" v-model="formData.email" id="email" placeholder="m@example.com" required />
            </div>
            <div class="space-y-2">
              <Label for="password">Password</Label>
              <Input id="password" v-model="formData.password" type="password" required />
            </div>
            <NuxtLink to="/forgotPassword" class="text-sm text-blue-600 hover:underline">
              Forgot your password?
            </NuxtLink>
            <div class="text-xs ">Hint: Password requirement 9 characters with 1 Upper case</div>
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
