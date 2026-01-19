<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card' 
// ^ Adjust imports to your actual UI library
import { fetchUserNotificationsByStaff } from '@/utils/staff/dashboardUtils' 
// ^ If you have these. Otherwise, adapt accordingly.

const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const allNotifications = ref([])
const selectedGymNotifications = ref([])
const allNotificationTypes = ref([]) // To store the distinct notification types for the selected gym
const selectedNotificationType = ref('') // "" means "All Types"

// Additional placeholders, if needed
const gyms = ref(null)
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;

// -------------
// 1) Fetch notifications
// -------------
const loadNotifications = async () => {
  try {
    const staffToken = localStorage.getItem('staffToken')
    if (!staffToken) {

//    a) …and no gym selected → send back to /
if (!selectedGym.value) {
    alert('Please login again from your link (802)')
    reloadNuxtApp({
        path: '/',
        ttl: 1000
    })
}
//    b) …but gym is selected → send to staff login for that gym
else {
    alert('Please login again from your link (803)')
    reloadNuxtApp({
        path: `/loginStaff/${selectedGym.value.gymId}`,
        ttl: 1000
    })
}
return  // stop further execution
}

    const receivedNotifications = await fetchUserNotificationsByStaff(staffToken, API_BASE_URL)
    if (!receivedNotifications.success) {
      alert('Server has issue please check with Admin [Error at:notification Pull]')
      return;
    }
    console.log('receivedNotifications',receivedNotifications)
    // Usually if "receivedNotifications.data" is an array or something else
    // In your case, it's presumably an array with objects like { gymId, notificationsByType: {...} }.
    allNotifications.value = receivedNotifications.data || []

    // Filter by gym
    selectedGymNotifications.value = allNotifications.value
    //console.log('allNotifications',selectedGymNotifications.value)

    // Build up the set of notification types from the selected gym
    const typeSet = new Set()
    const notificationsByType = selectedGymNotifications.value;

   
    if (notificationsByType && typeof notificationsByType === 'object') {
  Object.keys(notificationsByType).forEach(type => {
    typeSet.add(type);
  });
}

allNotificationTypes.value = Array.from(typeSet);
console.log('allNotificationTypes',allNotificationTypes.value)
  } catch (err) {
    error.value = err.message
    console.error("Error loading notifications:", err)
  }
}



// -------------

// -------------
// 3) A computed that merges all notifications from selectedGymNotifications 
//    but only the ones that match selectedNotificationType 
//    (or all if selectedNotificationType === "")
// -------------
const filteredNotifications = computed(() => {
  // selectedGymNotifications.value is now { promotion: [...], membership: [...], … }
  const byType = selectedGymNotifications.value
  if (!byType || typeof byType !== 'object') {
    return []
  }

  // If no type is selected, flatten all arrays into one list
  if (!selectedNotificationType.value) {
    return Object.values(byType).flat()
  }

  // Otherwise, return just the array for the selected type
  return byType[selectedNotificationType.value] || []
})

// 4) Conditionally choose the icon name 
function iconNameForNotification(notification) {
  return notification.notificationChecked
    ? 'material-symbols:check-box'            // or your "read" icon 
    : 'material-symbols:check-box-outline-blank-sharp' // your "unread" icon
}

onMounted(async () => {
  await loadNotifications()
})
</script>

<template>
  <Card>
    <CardHeader class="pb-3">
      <CardTitle class="flex items-center">
        <span>
          Notifications <br>
          <span class="text-gray-600 font-normal text-sm">Choose the type on the right</span>
        </span>
        <select
          id="notificationTypeSelect"
          v-model="selectedNotificationType"
          class="border p-2 rounded ml-auto"
        >
          <option value="">All Types</option>
          <option
            v-for="type in allNotificationTypes"
            :key="type"
            :value="type"
          >
            {{ type }}
          </option>
        </select>
      </CardTitle>
    </CardHeader>

    <CardContent class="grid gap-1  max-h-[400px] overflow-y-auto">
      <div v-if="filteredNotifications.length === 0" class="italic text-gray-500">
        No notifications found for this type.
      </div>
      
      <!-- Otherwise, show them -->
      <div v-else>
        <div
          v-for="(notification, idx) in filteredNotifications"
          :key="notification.notificationId"
          :class="{ 'bg-gray-400 text-gray-300': notification.notificationChecked }"
          class="
    p-2 mb-2 border rounded flex justify-between items-center gap-4 
    transition-colors duration-500
  "
        >
          <div class="text-xs"
          v-html="notification.notificationMessage">
           
          </div>
          <!-- Mark as read button -->
           <span>
          <Icon
          :name="iconNameForNotification(notification)" size="15" class="w-[20px] "
            @click=""
          />
           </span>
          
        </div>
      </div>
    </CardContent>
  </Card>
</template>
