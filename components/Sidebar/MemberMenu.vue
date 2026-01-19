<script setup>
const items = ref([
    {
        title: "Dashboard",
        path: "/member/memberDashboard",
        icon: "ri:dashboard-line"
    },
    {
        title: "Book Class",
        path: "/member/memberBooking",
        icon: "material-symbols:emoji-people"
    }
    ,{
       title: "My Bookings",
      path: "/member/memberBooked",
       icon: "material-symbols:diamond"
    },{
       title: "My Documents",
      path: "/member/memberDocuments",
       icon: "material-symbols:document-scanner"
    },
    {
        title: "Send Message",
        path: "/member/sendMessage",
        icon: "material-symbols:send-rounded"
    }
    //,{
    //     title: "Billing",
    //     path: "/billing",
    //     icon: "material-symbols:attach-money"
    //
     //}

])
const router = useRouter()
const logout = () => {
  localStorage.removeItem('memberToken') // Clear the token from localStorage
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
            <NuxtLink :href="item.path" v-for='(item,index) in items' :key='index' class="flex items-center gap-2 px-2 py-2 transtiion rounded cursor-pointer hover:bg-green-100">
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