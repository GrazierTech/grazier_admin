<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { fetchUserInfo } from '@/utils/userUtils'
import { useFetch } from '#imports'
import { topCountries, allCountries } from '~/assets/data/countries'
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const router = useRouter()
const error = ref('')
const form = ref({
  name: '',
  mobile: '',
  address: '',
  address2: '',
  city: '',
  state: '',
  country: '',
  postcode: '',
  password: '',
  timezone: ''    // <-- added
})

// build country lists
const remainingCountries = computed(() =>
  allCountries.filter(c => !topCountries.includes(c)).sort()
)
const sortedCountries = computed(() =>
  [...topCountries, ...remainingCountries.value]
)

// prepare empty tz list
const timezones = ref([])

onMounted(async () => {
  await nextTick()

  // 1) fetch the user’s existing profile
  const token = localStorage.getItem('token')
  if (!token) {
    reloadNuxtApp({
      path: "/login",
      ttl: 1000, // default 10000
    });
  }
  const res = await fetchUserInfo(token,API_BASE_URL)
  if (!res.success) {
    localStorage.removeItem('token')
    return router.push('/login')
  }

  // 2) spread it into the form (including their saved timezone)
  form.value = { ...form.value, ...res.data }

  // 3) build the IANA timezone dropdown
  if (typeof Intl.supportedValuesOf === 'function') {
    timezones.value = Intl.supportedValuesOf('timeZone')
  } else {
    timezones.value = ['UTC']
  }
})

const updateProfile = async () => {
  try {
    const token = localStorage.getItem('token')
    if (!token) {
      return { success: false, message: 'Not authenticated.' }
    }

    const response = await $fetch(`${API_BASE_URL}/user/update`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: { ...form.value }, // name, mobile, address…, timezone
    })

    if (response.success) {
      alert('Your changes were saved successfully.')
      router.push('/dashboard')
      return { success: true, data: response.data }
    } else {
      return {
        success: false,
        message: response.message || 'Failed to update profile.',
      }
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.message || 'An error occurred while updating your profile.',
    }
  }
}

// build the timezone list with offsets

const timezonesWithOffset = computed(() => {
  if (typeof Intl.supportedValuesOf !== 'function') {
    return [{ label: 'UTC', value: 'UTC' }]
  }

  const now = new Date()

  // build list with a numeric `offset` (in minutes)
  const zones = Intl.supportedValuesOf('timeZone')
    .map((tz) => {
      const dtf = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        timeZoneName: 'short',
      })
      const parts = dtf.formatToParts(now)
      const off = parts.find((p) => p.type === 'timeZoneName')?.value || 'GMT+0'

      // parse strings like "GMT+2", "GMT+05:30" into minutes
      const m = off.match(/^GMT([+-]\d{1,2})(?::(\d{2}))?$/)
      let offset = 0
      if (m) {
        const sign = m[1].startsWith('-') ? -1 : 1
        const hrs = Math.abs(parseInt(m[1], 10))
        const mins = m[2] ? parseInt(m[2], 10) : 0
        offset = sign * (hrs * 60 + mins)
      }

      return {
        label: `${tz} ${off}`,
        value: tz,
        offset,
      }
    })

  // sort by numeric offset, then strip the helper field
  return zones
    .sort((a, b) => a.offset - b.offset)
    .map(({ label, value }) => ({ label, value }))
})
</script>
<template>
  <div class=" pb-5">
    <h3 class="font-bold font-bold text-3xl capitalize">
      Account
    </h3>
    <h5 class="text-gray-400 text-sm italic">Update your account settings</h5>
    <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
  </div>

  <form class="grid gap-4" @submit.prevent="updateProfile">
    <div class=" grid sm:grid-cols-2 grid-cols-1 gap-4">
      <div class="space-y-2">
        <Label for="name">Name</Label>
        <Input id="name" v-model="form.name" placeholder="John Doe" required />
      </div>
      <div class="space-y-2">
        <Label for="mobile">Mobile</Label>
        <Input id="mobile" v-model="form.mobile" placeholder="123456789" required />
      </div>
    </div>
    <div class="space-y-2">
      <Label for="address-line-1">Address Line 1</Label>
      <Input id="address-line-1" v-model="form.address" placeholder="Apartment, suite, etc." required />
    </div>
    <div class="space-y-2">
      <Label for="address-line-2">Address Line 2</Label>
      <Input id="address-line-2" v-model="form.address2" placeholder="123 Main St" />
    </div>
    <div class=" grid sm:grid-cols-3 grid-cols-1 gap-4">
      <div class="space-y-2">
        <Label for="city">City</Label>
        <Input id="city" v-model="form.city" placeholder="San Francisco" required />
      </div>
      <div class="space-y-2">
        <Label for="state">State</Label>
        <Input id="state" v-model="form.state" placeholder="CA" required />
      </div>
      <div class="space-y-2">
        <Label for="postcode">Post Code</Label>
        <Input id="postcode" v-model="form.postcode" placeholder="94101" required />
      </div>
    </div>
    <div class=" grid sm:grid-cols-2 grid-cols-1 gap-4">
      <div class="space-y-2">
        <label class="block text-sm font-medium">Country</label>
        <select class="mt-1 block w-full border rounded p-2" v-model="form.country">
          <option v-for="country in sortedCountries" :key="country" :value="country">
            {{ country }}
          </option>
        </select>

      </div>
      <!-- ← New Timezone dropdown just below Country -->
      <div class="space-y-2">
        <label for="timezone" class="block text-sm font-medium">Timezone</label>
        <select id="timezone" v-model="form.timezone" class="mt-1 block w-full border rounded p-2">
          <option v-for="zone in timezonesWithOffset" :key="zone.value" :value="zone.value">
            {{ zone.label }}
          </option>
        </select>
      </div>
    </div>
    <div class="flex justify-end mt-6 space-x-5">
      <Button class="sm:w-[100px] w-1/2" asChild>
        <NuxtLink href="/dashboard">Cancel</NuxtLink>
      </Button>

      <Button type="submit" class="bg-darkgreen text-primary-foreground hover:bg-primary/90  sm:w-[100px] w-1/2">
        Submit
      </Button>
    </div>
  </form>
</template>