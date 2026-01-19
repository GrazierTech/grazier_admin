<script setup>
definePageMeta({
  layout: 'custom',
});

import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { performPasswordReset } from '@/utils/userUtils';

const password = ref('');
const confirmPassword = ref('');
const error = ref('');
const successMessage = ref('');
const isLoading = ref(false);

const route = useRoute();
const router = useRouter();
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const showRules = ref(false);
// Extract token from URL (`?token=...`)
const token = ref(route.query.token || '');

const passwordsMatch = computed(
  () => password.value === confirmPassword.value
);
const passwordTooShort = computed(
  () => password.value.length > 0 && password.value.length < 9
);
const passwordHasNoUpper = computed(
  () => password.value.length > 0 && !/[A-Z]/.test(password.value)
);
const isPasswordValid = computed(() => {
  return (
    password.value.length >= 9 && /[A-Z]/.test(password.value)
  );
});

async function submitReset() {
  error.value = '';
  successMessage.value = '';

  if (!token.value) {
    error.value = 'Invalid or missing token.';
    return;
  }
  if (!isPasswordValid.value) {
    error.value =
      'Password must be at least 9 characters and contain at least one uppercase letter.';
    return;
  }
  if (!passwordsMatch.value) {
    error.value = 'Passwords do not match.';
    return;
  }

  isLoading.value = true;
  const result = await performPasswordReset(
    API_BASE_URL,
    token.value,
    password.value
  );
  isLoading.value = false;

  if (result.success) {
    successMessage.value = 'Your password has been reset! Redirecting…';
    setTimeout(() => {
      router.push('/login');
    }, 2000);
  } else {
    error.value = result.message;
  }
}
</script>

<template>
  <div class="flex items-center justify-center bg-white p-6">
    <Card class="max-w-md w-full">
      <CardHeader class="space-y-1">
        <CardTitle class="text-xl font-semibold">Reset Password</CardTitle>
        <CardDescription>
          Set a new password using the link you received by email.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div v-if="error" class="text-red-500 text-sm mb-2">{{ error }}</div>
        <div v-if="successMessage" class="text-green-600 text-sm mb-2">
          {{ successMessage }}
        </div>

        <form @submit.prevent="submitReset" class="space-y-4">
          <!-- New Password -->
          <div class="relative space-y-1">
            <Label for="new-password">New Password</Label>
            <Input
              id="new-password"
              type="password"
              v-model="password"
              placeholder="New password"
              required
              @focus="showRules = true"
              @blur="showRules = false"
            />
            <transition name="fade">
              <div
                v-if="showRules"
                class="absolute left-0 mt-1 w-full bg-white border border-gray-200 rounded shadow p-2 text-xs text-gray-700"
              >
                <ul class="list-disc list-inside space-y-1">
                  <li :class="{ 'text-red-600': passwordTooShort }">
                    Minimum 9 characters
                  </li>
                  <li :class="{ 'text-red-600': passwordHasNoUpper }">
                    At least one uppercase letter
                  </li>
                </ul>
              </div>
            </transition>
          </div>

          <!-- Confirm Password -->
          <div>
            <Label for="confirm-password">Confirm Password</Label>
            <Input
              id="confirm-password"
              type="password"
              v-model="confirmPassword"
              placeholder="Confirm new password"
              required
            />
          </div>

          <Button type="submit" class="w-full" :disabled="isLoading">
            <span v-if="!isLoading">Set New Password</span>
            <span v-else>Resetting…</span>
          </Button>
        </form>
      </CardContent>

      <CardFooter class="text-center text-xs text-gray-500">
        <NuxtLink to="/login" class="text-blue-600 hover:underline">
          Return to Login
        </NuxtLink>
      </CardFooter>
    </Card>
  </div>
</template>



<style scoped>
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
