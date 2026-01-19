<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { loadStripe } from '@stripe/stripe-js';
import { useMemberStore } from '@/stores/memberStore';

import 'flag-icons/css/flag-icons.min.css';
import { getCode } from 'country-list'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')



// Reactive state
const clientSecret  = ref(null);
const stripe       = ref(null);
const elements     = ref(null);
const cardElement  = ref(null);
const loading      = ref(false);

const success      = ref(false);


// Additional placeholders, if needed
const gyms = ref(null)
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const config = useRuntimeConfig()
const PUBLISHABLE   = config.public.STRIPE_PUBLISHABLE_KEY; 
const API_BASE_URL = config.public.API_BASE_URL;
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const gymsMembers = ref('')
const userInfo = ref('')
const stripePromise = loadStripe(PUBLISHABLE);
// -------------
// 1) Fetch Oldest Students
// -------------
const loadAccountInfo = async () => {
    //console.log('PUBLISHABLE',config.public.STRIPE_PUBLISHABLE_KEY)
    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
            return;
        }
        const membersResponse = await fetchMembers(token)
        const userResponse = await fetchUserInfo(token,API_BASE_URL)
        const received = await fetchGymsInfo(token)
        userInfo.value = userResponse.data
        gymsMembers.value = membersResponse.data;
        gyms.value = received.data
        console.log('userInfo', userInfo.value)
        //console.log('selected.value', selected.value)
        // Filter by gym


        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}
const getToken = () => localStorage.getItem('token');
async function initStripe() {
  try {
    const token = getToken();
    // 1a) Create or reuse a Stripe Customer & SetupIntent on your backend
    const { success, clientSecret: cs, message } = await fetchSetupIntent(token,API_BASE_URL);
    if (!success) {
      throw new Error(message || 'Could not get SetupIntent');
    }
    console.log('cs',cs)
    clientSecret.value = cs;

    // 1b) Mount Stripe Elements
    stripe.value   = await stripePromise;
    elements.value = stripe.value.elements();
    cardElement.value = elements.value.create('card');
    cardElement.value.mount('#card-element');
  } catch (e) {
    error.value = e.message || 'Failed to initialize payment form.';
  }
}

async function saveCard() {
  if (!stripe.value || !clientSecret.value) return;
  loading.value = true;
  error.value   = '';
  try {
    const { error: stripeError } = await stripe.value.confirmCardSetup(
      clientSecret.value,
      { payment_method: { card: cardElement.value } }
    );
    if (stripeError) {
      error.value = stripeError.message;
    } else {
      success.value = true;
    }
  } catch (e) {
    error.value = e.message || 'An unexpected error occurred.';
  } finally {
    loading.value = false;
  }
}
// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {

}, { immediate: true })

onMounted(async () => {
    await loadAccountInfo()
    await initStripe()
})

</script>
<template>
    <div class="max-w-md mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Add a Payment Method</CardTitle>
          <p class="text-gray-600">Enter your card details below; no charges will be made now.</p>
        </CardHeader>
        <CardContent>
          <!-- Stripe Elements placeholder -->
          <div id="card-element" class="mb-4 p-3 border rounded"></div>
  
          <!-- Save Button -->
          <button
            @click="saveCard"
            :disabled="loading || !clientSecret"
            class="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 transition"
          >
            {{ loading ? 'Saving…' : 'Save Card' }}
          </button>
  
          <!-- Feedback -->
          <p v-if="error" class="text-red-600 mt-3">{{ error }}</p>
          <p v-if="success" class="text-green-600 mt-3">✅ Card saved successfully!</p>
        </CardContent>
      </Card>
    </div>
  </template>