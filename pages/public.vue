<script setup>
definePageMeta({
  layout: 'tenant',
});
import GymPublic from '@/components/GymPublic.vue' 
const publicTenant = useState('publicTenant') // { resolved, ok, data }

onMounted(() => {
  if (publicTenant.value?.ok && publicTenant.value.data) {
    console.log('✅ Tenant data loaded:', publicTenant.value.data)
  } else {
    console.log('⚠️ No valid tenant data found')
  }
})
</script>

<template>
  <main class="">
    <section v-if="!publicTenant?.resolved">
      <p>Loading…</p>
    </section>

    <section v-else-if="publicTenant.ok">
      <GymPublic :payload="publicTenant.data" />
    </section>

    <section v-else>
      <h1 class="text-2xl font-semibold">Grazier</h1>
      <p class="text-gray-600">Modern gym management platform.</p>
    </section>
  </main>
</template>