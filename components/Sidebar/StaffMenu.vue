<script setup>
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const userLevel = ref('')
const staffProfile = ref('')

const baseItems = [
  { title: "Dashboard", path: "/staff/staffDashboard", icon: "ri:dashboard-line" }
]


const items = computed(() => {
  const nav = [...baseItems]
  if (staffProfile.value?.staffAccessInstructors) {
    nav.push({
      title: "Instructors",
      path: "/staff/staffInstructors",
      icon: "fa6-solid:chess-knight"
    })
  }

  if (staffProfile.value?.staffAccessPrograms) {
    nav.push({
      title: "Programs",
      path: "/staff/staffPrograms",
      icon: "icon-park-solid:gold-medal"
    })
  }
  if (staffProfile.value?.staffAccessMemberships) {
    nav.push({
      title: "Memberships",
      path: "/staff/staffMemberships",
      icon: "material-symbols:diamond"
    })
  }

  if (staffProfile.value?.staffAccessMembersViewMembers) {
    nav.push({
      title: "Members",
      path: "/staff/staffMembers",
      icon: "material-symbols:emoji-people"
    })
  }


  if (staffProfile.value?.staffAccessDocuments) {
    nav.push({
      title: "Documents",
      path: "/staff/staffDocuments",
      icon: "material-symbols:document-scanner"
    })
  }

  if (staffProfile.value?.staffAccessMessages) {
    nav.push({
      title: "Messages",
      path: "/staff/staffMessages",
      icon: "material-symbols:mark-unread-chat-alt"
    })
  }

  if (staffProfile.value?.staffAccessMail) {
    nav.push({
      title: "Mail",
      path: "/staff/staffSendMail",
      icon: "material-symbols:attach-email"
    })
  }

  if (staffProfile.value?.staffAccessEditTimetable) {
    nav.push({
      title: "Timetable",
      path: "/staff/staffTimetable",
      icon: "mdi:timetable"
    })
  }

  
    nav.push({
      title: "Billing",
      path: "/staff/staffBilling",
      icon: "material-symbols:attach-money"
    })
  
  return nav
})


const allocateUser = (val) => {
  //console.log("gym value",val)
  userLevel.value = 'basic';
}
onMounted(async () => {
  await nextTick()
  const staffToken = localStorage.getItem('staffToken')
  //console.log(token);
  if (!staffToken) {
    reloadNuxtApp({
      path: "/",
      ttl: 1000, // default 10000
    });
  }


  if (!staffToken) {
    localStorage.removeItem('staffToken') // Clear the token from localStorage
    console.log('staff token missing at staffSide')
    navigateTo('/')
  } else {
    allocateUser(staffToken);
  }
  try {
    staffProfile.value = await getStaffProfile(staffToken, API_BASE_URL)
  } catch (err) {
    // if your fetch util throws an object with `response.status` on HTTP errors:
    const status = err.response?.status
    if (status === 401) {
      alert("Sorry, your staff session has expired. Please log in again.")
      // remove the bad token
      localStorage.removeItem('staffToken')
      // redirect to your login page
      router.push('/staff/login')
    } else {
      // generic fallback
      alert(err.message || "An unexpected error occurred.")
    }
  }
})
const router = useRouter()
const logout = () => {
  localStorage.removeItem('staffToken') // Clear the token from localStorage
  router.push('/') // Redirect to the home page
}
</script>

<template>
  <div>
    <header class="flex items-center gap-2 p-4 pb-6 hover:scale-[100%] transition cursor-pointer">
      <Logo />
      <p class="font-bold">Grazier</p>

    </header>
    <div class="px-4 grow">
      <div class="grid gap-2">
        <NuxtLink v-for="(item, i) in items" :key="i" :href="item.path"
          class="flex items-center gap-2 px-2 py-2 rounded hover:bg-green-100">
          <Icon :name="item.icon" size="20" color="green" />
          <span>{{ item.title }}</span>
        </NuxtLink>
      </div>

      <Button @click="logout" class="mt-2 w-full py-2">
        Logout
      </Button>
    </div>
  </div>
</template>