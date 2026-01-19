<script setup>
const loading = ref(false)
import Topbar from '@/components/Topbar/publicTopbar.vue';

</script>
<template>
        <Topbar/>
    <div class="content ">
        <slot/>
    </div>
</template>

<style scoped>
.content {
  padding-top: 60px; /* Adjust padding to ensure content doesn't go under the topbar */
}
</style>