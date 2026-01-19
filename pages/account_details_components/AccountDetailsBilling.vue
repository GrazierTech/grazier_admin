<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
// ^ Adjust imports to your actual UI library
import dayjs from 'dayjs'
// ^ If you have these. Otherwise, adapt accordingly.
import { fetchBirthdaysByUser } from '@/utils/memberUtils'
import { useMemberStore } from '@/stores/memberStore';
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allBirthdays = ref([])
const selectedGymBirthdays = ref([])

const memberStore = useMemberStore();
// Additional placeholders, if needed
const gyms = ref(null)
const upcomingInvoice = ref('')
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const gymsMembers = ref('')
const userInfo = ref('')

// -------------
// 1) Fetch Oldest Students
// -------------
const loadAccountInfo = async () => {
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
        const gymResponse = await fetchGymsInfo(token)
        const upcomingBillingResponse = await fetchUserUpcomingBillingInfo(token, API_BASE_URL)
        userInfo.value = userResponse.data
        gymsMembers.value = membersResponse.data;
        gyms.value = gymResponse.data;
        upcomingInvoice.value = upcomingBillingResponse.invoice.upcomingInvoice
        //console.log('userInfo acct det', userInfo.value)
        //console.log('membersResponse acct det', gymsMembers.value)
        //.log('upcomingInvoice', upcomingInvoice)
        //console.log('selected.value', selected.value)
        // Filter by gym


        // Filter by gym
    } catch (err) {
        error.value = err.message
        console.error("Error loading oldest students:", err)
    }
}



// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {

}, { immediate: true })

onMounted(async () => {
    await loadAccountInfo()
})



function formatDate(ts) {
    return new Date(ts * 1000).toLocaleDateString()
}
function formatDateTime(ts) {
    const d = new Date(ts * 1000)
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`
}
function formatMoney(cents, currency) {
    return (cents / 100).toLocaleString(undefined, { style: 'currency', currency: currency.toUpperCase() })
}
</script>

<template>
    <Card>
        <CardHeader class="pb-3">
            <CardTitle class="flex items-center">
                <span>
                    Upcoming Invoice<br />
                    <span class="text-gray-600 font-normal text-sm">What’s coming next on your card</span>
                </span>
                <Icon class="ml-auto text-gray-400" size="20" name="mdi:calendar-clock" />
            </CardTitle>
        </CardHeader>
        <CardContent class="grid gap-4 max-h-[400px] overflow-y-auto text-sm">
            <div v-if="upcomingInvoice">
                <!-- Top‐level info -->
                <div class="space-y-1">
                    <div>
                        <strong>Period:</strong>
                        {{ formatDate(upcomingInvoice.period_start) }}
                        –
                        {{ formatDate(upcomingInvoice.period_end) }}
                    </div>
                    <div>
                        <strong>Total Due:</strong>
                        {{ formatMoney(upcomingInvoice.amount_due, upcomingInvoice.currency) }}
                    </div>
                    <div v-if="upcomingInvoice.next_payment_attempt">
                        <strong>Next Payment Attempt:</strong>
                        {{ formatDateTime(upcomingInvoice.next_payment_attempt) }}
                    </div>
                </div>

                <!-- Line items -->
                <div class="pt-4">
                    <div class="font-medium mb-2">Line Items:</div>
                    <ul class="divide-y">
                        <li v-for="item in upcomingInvoice.lines.data" :key="item.id"
                            class="py-2 flex justify-between items-start">
                            <div>
                                <div class="font-semibold">{{ item.description }}</div>
                                <div class="text-gray-500 text-xs">
                                    Qty: {{ item.quantity }} &middot;
                                    {{ formatMoney(item.amount, item.currency) }}
                                    {{ item.pricing?.price_details?.unit_amount_decimal
                                        ? `( $${(item.pricing.price_details.unit_amount_decimal / 100).toFixed(2)} each )`
                                    : '' }}
                                </div>
                            </div>
                            <div class="font-medium">
                                {{ formatMoney(item.amount, item.currency) }}
                            </div>
                        </li>
                    </ul>
                </div>

                <!-- Invoice URL -->
                <div v-if="upcomingInvoice.hosted_invoice_url" class="pt-4">
                    <a :href="upcomingInvoice.hosted_invoice_url" target="_blank"
                        class="text-green-600 hover:underline">
                        View full invoice
                    </a>
                </div>
            </div>
            <div v-else class="text-center text-gray-500">
                No upcoming invoice found.
            </div>
        </CardContent>
    </Card>
</template>