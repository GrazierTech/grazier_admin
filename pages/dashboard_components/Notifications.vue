<script setup>
import { ref, watch, computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card' 
// ^ Adjust imports to your actual UI library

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
    const token = localStorage.getItem('token')
    if (!token) {
      reloadNuxtApp({
        path: "/login",
        ttl: 1000, // default 10000
      });
      return;
    }

    const receivedNotifications = await fetchUserNotifications(token, API_BASE_URL)
    if (!receivedNotifications.success) {
      alert('Server has issue please check with Admin [Error at:notification Pull]')
      return;
    }
    console.log('receivedNotifications',receivedNotifications)
    // Usually if "receivedNotifications.data" is an array or something else
    // In your case, it's presumably an array with objects like { gymId, notificationsByType: {...} }.
    const data = receivedNotifications.data || []
    allNotifications.value = data

    // Filter by gym
    selectedGymNotifications.value = allNotifications.value
      .filter(item => item.gymId == selected.value)

    // Build up the set of notification types from the selected gym
    const typeSet = new Set()
    selectedGymNotifications.value.forEach(notificationObj => {
      if (notificationObj && notificationObj.notificationsByType) {
        const keys = Object.keys(notificationObj.notificationsByType)
        keys.forEach(t => typeSet.add(t))
      }
    })
    allNotificationTypes.value = Array.from(typeSet)

  } catch (err) {
    error.value = err.message
    console.error("Error loading notifications:", err)
  }
}



// -------------
// 2) Re-filter whenever the user selects a different gym
// -------------
watch(selected, (newValue) => {
  if (!allNotifications.value) return

  // Re-filter for the newly selected gym
  const filteredByGym = allNotifications.value.filter(
    item => item.gymId == newValue
  )
  selectedGymNotifications.value = filteredByGym

  // Re-collect possible notification types
  const typeSet = new Set()
  filteredByGym.forEach(notificationObj => {
    if (notificationObj && notificationObj.notificationsByType) {
      Object.keys(notificationObj.notificationsByType).forEach(t => typeSet.add(t))
    }
  })
  allNotificationTypes.value = [...typeSet]
}, { immediate: true })

// -------------
// 3) A computed that merges all notifications from selectedGymNotifications 
//    but only the ones that match selectedNotificationType 
//    (or all if selectedNotificationType === "")
// -------------
const filteredNotifications = computed(() => {
  // Example shape of selectedGymNotifications.value:
  // [ { gymId: 123, notificationsByType: { promotion: [...], reminder: [...] } } ]
  // Typically you'd have only ONE array element for the current gym if your data is shaped that way:
  const gymObj = selectedGymNotifications.value[0]
  if (!gymObj || !gymObj.notificationsByType) {
    return []
  }

  // If user hasn't selected a type or selected "" => show all notifications
  if (!selectedNotificationType.value) {
    // Flatten all arrays inside notificationsByType
    const allArrays = Object.values(gymObj.notificationsByType) // e.g. [ [...promotions], [...reminders] ]
    return allArrays.flat() // merges them into one array
  }

  // Otherwise, return just the array for the selectedNotificationType
  const matchingArray = gymObj.notificationsByType[selectedNotificationType.value]
  return matchingArray || []
})

// 4) Conditionally choose the icon name 
function iconNameForNotification(notification) {
  return notification.notificationChecked
    ? 'material-symbols:check-box'            // or your "read" icon 
    : 'material-symbols:check-box-outline-blank-sharp' // your "unread" icon
}

// 5) Mark as read
async function markAsRead(notification) {
  try {
    const token = localStorage.getItem('token')
    if (!token) {
      reloadNuxtApp({
        path: "/login",
        ttl: 1000, // default 10000
      });
      return;
    }
    const response = await markNotificationChecked(notification.notificationId,token,API_BASE_URL)
    if (response.success) {
      notification.notificationChecked = true
      // The UI will rerender, so iconNameForNotification(notification) will now pick the "read" icon
    } else {
      alert(response.message || 'Unable to mark this notification as read.')
    }
  } catch (err) {
    console.error('Error marking notification as read:', err)
    alert('An unexpected error occurred while marking the notification.')
  }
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
            @click="markAsRead(notification)"
          />
           </span>
          
        </div>
      </div>
    </CardContent>
  </Card>
</template>
