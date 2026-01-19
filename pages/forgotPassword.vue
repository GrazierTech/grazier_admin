<script setup>
definePageMeta({
  layout: 'custom',
});

import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { requestPasswordReset } from '@/utils/userUtils';

const email = ref('');
const error = ref('');
const successMessage = ref('');
const isLoading = ref(false);

const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const router = useRouter();
const loadingOpen = ref(false)
const loading = async (state) => {
  loadingOpen.value = state

  if (state) {
    await new Promise(resolve => setTimeout(resolve, 20)); // Simulate loading delay
  }
}
async function submitForgot() {
  await loading(true);
  error.value = '';
  successMessage.value = '';

  if (!email.value) {
    error.value = 'Please enter your email.';
    return;
  }

  isLoading.value = true;
  const result = await requestPasswordReset(API_BASE_URL, email.value);
  isLoading.value = false;

  if (result.success) {
    successMessage.value =
      'If that email exists, we have sent a password reset link.';
    // Optionally, you could auto-redirect to login after a few seconds:
    // setTimeout(() => router.push('/login'), 5000);
    await loading(false);
  } else {
    error.value = result.message;
    await loading(false);
  }
}
</script>

<template>
  <div class=" flex items-center justify-center bg-WHITE p-6">
    <Card class="max-w-md w-full">
      <CardHeader class="space-y-1">
        <CardTitle class="text-xl font-semibold">Forgot Password</CardTitle>
        <CardDescription>
          Enter your email, and we’ll send a reset link if it’s valid.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div v-if="error" class="text-red-500 text-sm mb-2">{{ error }}</div>
        <div v-if="successMessage" class="text-green-600 text-sm mb-2">
          {{ successMessage }}
        </div>

        <form @submit.prevent="submitForgot" class="space-y-4">
          <div>
            <Label for="email">Email</Label>
            <Input
              id="email"
              type="email"
              v-model="email"
              placeholder="m@example.com"
              required
            />
          </div>

          <Button type="submit" class="w-full" :disabled="isLoading">
            <span v-if="!isLoading">Send Reset Link</span>
            <span v-else>Sending…</span>
          </Button>
        </form>
      </CardContent>

      <CardFooter class="text-center text-xs text-gray-500">
        Remembered your password? 
        <NuxtLink to="/login" class="text-blue-600 hover:underline ml-1">
          Log in
        </NuxtLink>
      </CardFooter>
    </Card>
  </div>
  <div v-if="loadingOpen"
    class="z-50 fixed top-1 left-1 w-[100vw] h-[100vh] bg-gray-500 bg-opacity-70 flex items-center justify-center">
    <Icon class="z-50 cursor-pointer text-bottom text-white animate-spin" size="200"
      name="material-symbols:circles-ext-outline" />

  </div>
</template>