<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import Logo from '@/components/Logo.vue';
import { DonutChart } from '@/components/ui/chart-donut';

// Page Meta Configuration
definePageMeta({
    layout: 'custom',
});

// Reactive States
const menuOpen = ref(false);
const isScrolled = ref(false);




// Mounted Lifecycle Hook
onMounted(() => {

});

// Before Unmount Lifecycle Hook
onUnmounted(() => {

});
</script>

<template>
    <div>
        <!-- Hero / Pricing Header -->
        <section id="pricing" class="bg-gray-50 py-16">
            <div class="container mx-auto px-4 text-center">
                <Logo class="mx-auto mb-6" />
                <h3 class="text-2xl font-bold mb-4">Our Pricing Plans</h3>
                <h1 class="text-4xl font-bold mb-4">Transparent Pricing with no Hidden Costs</h1>
                <h2 class="text-2xl font-semibold mb-4"> No hidden fees • 7-day free trial (no credit card required) •
                    Zero setup cost
                </h2>
                <p class="text-gray-600 mb-12">Choose the plan that fits your gym's needs</p>

                <!-- Pricing Cards -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <!-- Basic Plan -->
                    <div class="border rounded-lg p-6 shadow-lg flex flex-col">
                        <img src="@/assets/img/rookie.jpeg" alt="Rookie plan illustration" class="mx-auto mb-4 w-40 h-40 rounded-full" />
                        <h2 class="text-2xl font-semibold mb-4">Rookie</h2>
                        <p class="text-4xl font-bold mb-4">$29<span class="text-lg">/mo</span></p>
                        <ul class="flex-1 text-gray-700 mb-6 space-y-2 text-left">
                            <li>✔️ No setup fees</li>
                            <li>✔️ No hidden fees</li>
                            <li>✔️ Online class scheduling</li>
                            <li>✔️ Basic analytics dashboard</li>
                        </ul>
                       
                    </div>

                    <!-- Standard Plan -->
                    <div class="border-2  rounded-lg p-6 shadow-xl flex flex-col">
                        <img src="@/assets/img/champion.jpeg" alt="Rookie plan illustration" class="mx-auto mb-4 w-40 h-40 rounded-full" />
                        <h2 class="text-2xl font-semibold mb-4">Champion</h2>
                        <p class="text-4xl font-bold mb-4">$59<span class="text-lg">/mo</span></p>
                        <ul class="flex-1 text-gray-700 mb-6 space-y-2 text-left">
                            <li>✔️ All Basic features</li>
                            <li>✔️ Priority 24/7 support</li>
                            <li>✔️ Automated member reminders</li>
                            <li>✔️ Custom branding options</li>
                            <li>✔️ Flexible cancellation</li>
                        </ul>
                       
                    </div>

                    <!-- Premium Plan -->
                    <div class="border rounded-lg p-6 shadow-lg flex flex-col">
                        <img src="@/assets/img/ultimate.jpeg" alt="Rookie plan illustration" class="mx-auto mb-4 w-40 h-40 rounded-full" />
                        <h2 class="text-2xl font-semibold mb-4">Ultimate</h2>
                        <p class="text-4xl font-bold mb-4">$99<span class="text-lg">/mo</span></p>
                        <ul class="flex-1 text-gray-700 mb-6 space-y-2 text-left">
                            <li>✔️ All Standard features</li>
                            <li>✔️ Dedicated account manager</li>
                            <li>✔️ Advanced reporting & insights</li>
                            <li>✔️ API access & integrations</li>
                            <li>✔️ Secure payment processing</li>
                        </ul>
                      
                    </div>
                </div>
            </div>
        </section>

        <!-- Footer -->
        <footer :style="{ backgroundColor: '#7fbadc' }" class="text-white py-8">
            <div class="container mx-auto text-center">
                <p>&copy; 2024 Grazier. All rights reserved.</p>
            </div>
        </footer>
    </div>
</template>

<style scoped>
/* Additional scoped styles if needed */
</style>