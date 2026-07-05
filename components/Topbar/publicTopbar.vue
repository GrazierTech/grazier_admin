<template>

<nav :class="{ 'scrolled': isScrolled }" class="topbar bg-opacity-50 ">
  <!-- Logo: internal route => NuxtLink -->
  <NuxtLink to="/" class="flex items-center justify-top">
    <Logo v-if="!menuOpen" class="max-w-[40px] ml-2" />
  </NuxtLink>

  <div class="container mr-0 flex items-center justify-between pt-2 pb-2 pl-0 pr-2">
    <ul class="hidden md:flex space-x-6 font-medium items-center ml-auto h-[40px]">
      <!-- Desktop nav: internal routes => NuxtLink -->
      <li><NuxtLink to="/" class="nav-link"  exact-active-class=""> Home</NuxtLink></li>
      <li><NuxtLink :to="sectionLink('about')" class="nav-link">About</NuxtLink></li>
      <li><NuxtLink :to="sectionLink('services')" class="nav-link">Services</NuxtLink></li>
      <li><NuxtLink :to="sectionLink('contact')" class="nav-link">Contact us</NuxtLink></li>

      <!-- Auth-dependent items: client-only to avoid SSR mismatch -->
      <ClientOnly>
        <li v-if="dashboardPath">
          <NuxtLink
            :to="dashboardPath"
            class="nav-link text-green-200 border rounded-md p-1.5 border-green-200"
            prefetch
          >
            Dashboard
          </NuxtLink>
        </li>
        <template v-else>
          <li>
            <NuxtLink to="/login" class="nav-link text-green-200" prefetch>Login</NuxtLink>
          </li>
          <li class="bg-green-800 text-white px-3 py-2 rounded-lg border-white border-2">
            <NuxtLink to="/register" class="nav-link" prefetch>Sign up</NuxtLink>
          </li>
        </template>
      </ClientOnly>
    </ul>

    <!-- Mobile Menu Button -->
    <button @click="toggleMenu" class="md:hidden ml-auto h-[40px]">
      <Icon
        v-if="!menuOpen"
        :class="{ 'scrolled': isScrolled }"
        class="burger md:hidden z-50 cursor-pointer left-0 top-0 align-text-top mr-0 min-w-7 mt-1"
        size="26"
        name="ci:hamburger"
      />
    </button>
  </div>

  <!-- Mobile Menu -->
  <div
    v-if="menuOpen"
    :class="{ 'scrolled': isScrolled }"
    class="md:hidden w-[100vw] h-[100vh] flex flex-col text-green-800"
  >
    <Icon
      :class="{ 'scrolled': isScrolled }"
      class="closeIcon ml-auto md:hidden z-50 cursor-pointer right-0 top-0 align-text-top mr-3 min-w-7 mt-5"
      size="26"
      name="material-symbols:close-rounded"
      @click="toggleMenu"
    />
    <ul class="flex flex-col space-y-4 mt-4 w-full text-right p-4 font-bold" :class="{ 'scrolled': isScrolled }">
      <!-- Mobile nav -->
      <li>
        <NuxtLink to="/" class="nav-link" @click="toggleMenu" >Home</NuxtLink>
      </li>
      <li><NuxtLink :to="sectionLink('about')" class="nav-link" @click="toggleMenu">About</NuxtLink></li>
      <li><NuxtLink :to="sectionLink('services')" class="nav-link" @click="toggleMenu">Services</NuxtLink></li>
      <li><NuxtLink :to="sectionLink('contact')" class="nav-link" @click="toggleMenu">Contact us</NuxtLink></li>

      <!-- Auth-dependent items (client-only) -->
      <ClientOnly>
        <li v-if="dashboardPath">
          <NuxtLink :to="dashboardPath" class="nav-link text-green-200" prefetch @click="toggleMenu">
            Dashboard
          </NuxtLink>
        </li>
        <template v-else>
          <li>
            <NuxtLink to="/login" class="nav-link text-green-200" prefetch @click="toggleMenu">
              Login
            </NuxtLink>
          </li>
          <li class="bg-green-800 text-white px-3 py-2 rounded-lg border-white border-2">
            <NuxtLink to="/register" class="nav-link" prefetch @click="toggleMenu">
              Sign up
            </NuxtLink>
          </li>
        </template>
      </ClientOnly>
    </ul>
  </div>
</nav>


</template>

<script setup>

import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
const menuOpen = ref(false);
// Reactive ref to track scroll state
const isScrolled = ref(false);
const dashboardPath = ref(null)
// Scroll handler to toggle the isScrolled value
const handleScroll = () => {
  isScrolled.value = window.scrollY > 50; // Adjust the value as per your scroll requirement
};

const toggleMenu = () => {
  menuOpen.value = !menuOpen.value;
};
const route = useRoute();
const isDashboard = computed(() => route.name === 'index' || route.path === '/index');

const sectionLink = (section) => ({
  path: '/',
  hash: `#${section}`,
});



// Add and remove scroll event listener
onMounted(() => {
  //console.log("token exist?:" + localStorage.getItem('token'))
  if (localStorage.getItem('token')) {
    dashboardPath.value = '/dashboard'
  } else if (localStorage.getItem('staffToken')) {
    dashboardPath.value = '/staff/staffDashboard'
  } else if (localStorage.getItem('memberToken')) {
    dashboardPath.value = '/member/memberDashboard'
  } else {
    dashboardPath.value = null
  }
  
  if (isDashboard.value) {

    // Only on Dashboard do we watch for scrolling
    window.addEventListener('scroll', handleScroll);
    handleScroll(); // initialize
  } else {
    // On any other page, always use the "scrolled" look
    isScrolled.value = true;
  }

  console.log('isScrolled.value', isScrolled.value)
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
});
</script>

<style scoped>
.topbar {
  color: white;
  position: fixed;
  width: 100%;
  top: 0;
  left: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0px 20px;
  background-color: white;
  transition: color 0.5s ease, background-color 0.5s ease;
  z-index: 999;
  padding: 0;
}

.topbar h1,
.topbar .nav-links a {
  color: white;
  text-decoration: none;
  transition: color 0.5s ease;
}

.topbar.scrolled ul {
  color: white;
  text-decoration: none;
  transition: color 0.5s ease;
}

.burger {
  color: rgb(22 101 52);
}


.closeIcon {
  color: rgb(22 101 52);
}

.closeIcon.scrolled {
  color: white;
}

.burger.scrolled {
  color: white
}

.topbar.scrolled h1,
.topbar.scrolled .nav-links a {
  color: white;
}

.topbar.scrolled {
  color: white;
  background-color: rgb(22 101 52);
  ;
}

.nav-links {
  display: flex;
  list-style: none;
}

.nav-links li {
  margin-left: 20px;
}

.nav-links a {
  font-size: 1rem;
}

.fade-in {
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.8s ease-out, transform 0.8s ease-out;
}

.fade-in.appear {
  opacity: 1;
  transform: translateY(0);
}


</style>