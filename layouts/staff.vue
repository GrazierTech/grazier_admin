<script setup>
const loading = ref(false)

import Topbar from '@/components/Topbar/staffTopbar.vue';
const isActive = useState('isActive');
const selected = useState('selected');

const layoutData = ref('')


</script>

<template>
    <div class="grid lg:flex items-start ">
        <div>
            <SidebarStaffSide /> 
        </div>
        <div v-if="isActive" class="z-99 absolute w-screen h-screen overlay bg-black opacity-30" @click="isActive=false">

        </div>
                <div class="w-full">
            <Topbar/> 
            <div  class=" lg:ml-[200px] p-4">
                
                  <slot/>
            </div>
        </div>
    </div>
    
</template>