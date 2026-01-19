<script setup>
const items = ref([
    {
        title: "Dashboard",
        path: "/dashboard",
        icon: "ri:dashboard-line"
    },{
        title: "Instructors",
        path: "/instructors",
        icon: "fa6-solid:chess-knight"
    },{
        title: "Programs",
        path: "/programs",
        icon: "icon-park-solid:gold-medal"
    },{
        title: "Memberships",
        path: "/memberships",
        icon: "material-symbols:diamond"
    },{
        title: "Members",
        path: "/members",
        icon: "material-symbols:emoji-people"
    },{
        title: "Documents",
        path: "/documents",
        icon: "material-symbols:document-scanner"
    },{
        title: "Messages",
        path: "/messages",
        icon: "material-symbols:mark-unread-chat-alt"
    },{
        title: "Mail",
        path: "/sendMail",
        icon: "material-symbols:attach-email"
    },{
        title: "Staff",
        path: "/staffs",
        icon: "material-symbols:local-pizza"
    },{
        title: "Billing",
        path: "/billing",
        icon: "material-symbols:attach-money"
    },{
        title: "Timetable",
        path: "/timetable",
        icon: "mdi:timetable"
    },{
        title: "Check In Mode",
        path: "/checkIn",
        icon: "material-symbols:luggage"
    }


])
const router = useRouter()
const logout = () => {
  localStorage.removeItem('token') // Clear the token from localStorage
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
            <NuxtLink :href="item.path" v-for='(item,index) in items' :key='index' class="flex items-center gap-2 px-1 py-1 sm:py-2 transtiion rounded cursor-pointer hover:bg-green-100">
                <Icon size="20" :name="item.icon" color="green" />
                <span> {{ item.title }}</span>
            </NuxtLink>
        </div>
        <Button @click="logout()" type="submit" class="black text-primary-foreground hover:gray-600 w-full py-2 px-2 mt-2">
          Logout
        </Button>
    </div>
</div>
</template>