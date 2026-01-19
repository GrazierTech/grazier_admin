<script setup>

import { ref, onMounted, nextTick, reactive } from 'vue'
import { topCountries, allCountries } from '~/assets/data/countries'
import { useDropzone } from "vue3-dropzone";
import { fetchUserInfo } from '@/utils/userUtils'
const router = useRouter();
const loading = ref(true)
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL
const error = ref('')
const gyms = ref('')
const userInfo = ref('')
const isOpen = ref(false)
error.value = '' // Reset error message
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const addedGymSucessful = ref(false)
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const state = reactive({
    file: null,
});
const { getRootProps, getInputProps, isDragActive, ...rest } = useDropzone({
    onDrop,
    maxSize: 11000000,
    accept: ['.jpg', '.png', '.jpeg', '.gif'],
    maxFiles: 1
});

watch(state, () => {
    console.log('state', state);
});

watch(isDragActive, () => {
    console.log('isDragActive', isDragActive.value, rest);
});

function onDrop(acceptFiles, rejectReasons) {
    if (rejectReasons.length > 0) {
        //console.log("rejected here",rejectReasons)
        alertTitle.value = 'There seems to be a problem uploading your image!'
        alertSubtitle.value = rejectReasons[0].errors[0].message;
        alertButton.value = "Re-upload"
        openDialog();
    } else {
        //console.log(acceptFiles);
        profile_picture.value = URL.createObjectURL(acceptFiles[0])
        state.file = acceptFiles[0];
        //console.log("state", state.file)
    }
}

function handleClickDeleteFile(index) {
    state.file.splice(index, 1);
}

const form = ref({
    name: '',
    contact_number: '',
    address: '',
    address2: '',
    city: '',
    state: '',
    country: 'Australia',
    postcode: '',
    timezone: '',
    description: '',

})

const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}

const handleConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)
    if (addedGymSucessful.value) {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000, // default 10000
        });
    }
    closeDialog()
}

const createGym = async () => {
    const baseLocationCapacity = userInfo.value.subscription?.plan?.maxLocations || 0
    const addonLocationCount = (userInfo.value.addOns || [])
        .filter(a => a.type === 'locations')
        .reduce((sum, a) => sum + a.quantity, 0)
        const totalLocationCapacity = baseLocationCapacity + addonLocationCount

    if (gyms.value.length < totalLocationCapacity) {

    } else {
        const msg = `You’re at ${gyms.value.length}/${totalLocationCapacity} lcoations.\n` +
            `You’ve reached your capacity. Would you like to upgrade your plan?`
        if (window.confirm(msg)) {
            navigateTo('/accountUpgrade')
            return
        } else {
            return
        }
    }
    error.value = '' // Reset error message

    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
        }
        const formData = new FormData()
        formData.append('name', form.value.name)
        formData.append('contact_number', form.value.contact_number)
        formData.append('address', form.value.address)
        formData.append('address2', form.value.address2)
        formData.append('city', form.value.city)
        formData.append('state', form.value.state)
        formData.append('country', form.value.country)
        formData.append('postcode', form.value.postcode)
        formData.append('description', form.value.description)
        formData.append('timezone', form.value.timezone)
        //console.log("formdata",formData.get("name"))
        if (state.file) {
            formData.append('profile_picture', state.file) // Ensure this matches the multer field
        }
        const { data, error: fetchError } = await useFetch(`${config.public.API_BASE_URL}/gym/create`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                // "Content-Type": "multipart/form-data"
            },
            body: formData
            ,

            onResponse({ response }) {
                if (!response.ok) {
                    throw new Error(response._data.error || 'Unknown error')
                }
            }
        })

        if (fetchError.value) {
            throw new Error(fetchError.value.message || 'Failed to update profile')
        }


        //console.log(data.value)
        addedGymSucessful.value = true;
        alertTitle.value = 'Congratulations!';
        alertSubtitle.value = 'You just added a new place to your portfolio!';
        alertButton.value = "Let's Go!"
        openDialog();

    } catch (err) {
        error.value = err.message
    }

}

async function loadUser() {
    const token = localStorage.getItem('token')
    if (!token) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000
        });


    }
    const receivedGym = await fetchGymsInfo(token)
    const res = await fetchUserInfo(token, API_BASE_URL)



    if (!res.success) {
        localStorage.removeItem('token')
        return router.push('/login')
    }
    userInfo.value = res.data
    gyms.value = receivedGym.data


    const baseLocationCapacity = userInfo.value.subscription?.plan?.maxLocations || 0
    const addonLocationCount = (userInfo.value.addOns || [])
        .filter(a => a.type === 'locations')
        .reduce((sum, a) => sum + a.quantity, 0)
    const totalLocationCapacity = baseLocationCapacity + addonLocationCount

    //console.log('totalLocationCapacity', totalLocationCapacity)
    //console.log('gyms.value.length ', gyms.value.length )
    if (res.data.timezone) {
        form.value.timezone = res.data.timezone;
    }
    if (gyms.value.length < totalLocationCapacity) {

    } else {
        const msg = `You’re at ${gyms.value.length}/${totalLocationCapacity} lcoations.\n` +
            `You’ve reached your capacity. Would you like to upgrade your plan?`
        if (window.confirm(msg)) {
            navigateTo('/accountUpgrade')
            return
        } else {
            return
        }
    }

}



onMounted(async () => {
    await loadUser()
    profile_picture.value = '../_nuxt/assets/img/blank_dp.png';

})
// Filter out top countries from all countries
const remainingCountries = computed(() => {
    return allCountries.filter(country => !topCountries.includes(country)).sort()
})

// Combine top countries with alphabetically sorted remaining countries
const sortedCountries = computed(() => {
    return [...topCountries, ...remainingCountries.value]
})


// build the timezone list with offsets
const timezonesWithOffset = computed(() => {
    if (typeof Intl.supportedValuesOf !== 'function') {
        return [{ label: 'UTC', value: 'UTC' }]
    }
    const now = new Date()
    return Intl
        .supportedValuesOf('timeZone')
        .map(tz => {
            // formatToParts gives us a "timeZoneName" part like "GMT+2"
            const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' })
            const parts = dtf.formatToParts(now)
            const off = parts.find(p => p.type === 'timeZoneName')?.value || 'UTC'
            return {
                label: `${tz} ${off}`,
                value: tz
            }
        })
})
</script>
<template>
    <div class="mb-5 border-b pb-5">
        <h3 class="font-bold font-bold text-3xl capitalize">
            Add a new Place
        </h3>
        <h5 class="text-gray-400 text-sm italic ">
            <Icon class="cursor-pointer align-bottom" size="25" color="green"
                name="material-symbols:add-location-alt-outline" /> Add a new gym, studio or institution to manage
        </h5>
        <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
    </div>

    <form class="grid gap-4" @submit.prevent="createGym">
        <div class=" grid sm:grid-cols-2 grid-cols-1 gap-4">
            <div class="space-y-2">
                <Label for="name">Place Name</Label>
                <Input id="name" v-model="form.name" placeholder="One Studio" required />
                <p class="text-xs text-gray-400">The name of the new place you are managing</p>
            </div>
            <div class="space-y-2">
                <Label for="contact_number">Contact Number</Label>
                <Input id="contact_number" v-model="form.contact_number" placeholder="123456789" required />
                <p class="text-xs text-gray-400">The phone number which people can reach this place on</p>
            </div>
        </div>
        <div class="space-y-2">
            <Label for="address-line-1">Address Line 1</Label>
            <Input id="address-line-1" v-model="form.address" placeholder="Apartment, suite, etc." required />
            <p class="text-xs text-gray-400">Address line 1 for this new place</p>
        </div>
        <div class="space-y-2">
            <Label for="address-line-2">Address Line 2</Label>
            <Input id="address-line-2" v-model="form.address2" placeholder="123 Main St" required />
            <p class="text-xs text-gray-400">Address line 2 for this new place</p>
        </div>
        <div class=" grid sm:grid-cols-3 grid-cols-1 gap-4">
            <div class="space-y-2">
                <Label for="city">City</Label>
                <Input id="city" v-model="form.city" placeholder="San Francisco" required />
            </div>
            <div class="space-y-2">
                <Label for="state">State</Label>
                <Input id="state" v-model="form.state" placeholder="CA" required />
            </div>
            <div class="space-y-2">
                <Label for="postcode">Postcode</Label>
                <Input id="postcode" v-model="form.postcode" placeholder="94101" required />
            </div>
        </div>
        <div class=" grid sm:grid-cols-2 grid-cols-1 gap-4">
            <div class="space-y-2">
                <Label for="country" class="block text-sm font-medium">Country</Label>
                <select class="mt-1 block w-full border rounded p-2" v-model="form.country">
                    <option v-for="country in sortedCountries" :key="country" :value="country">
                        {{ country }}
                    </option>
                </select>

            </div>
            <div class="space-y-2">
                <label for="timezone" class="block text-sm font-medium">Timezone</label>
                <select id="timezone" v-model="form.timezone" class="mt-1 block w-full border rounded p-2">
                    <option v-for="zone in timezonesWithOffset" :key="zone.value" :value="zone.value">
                        {{ zone.label }}
                    </option>
                </select>
            </div>
        </div>
        <div class=" grid sm:grid-cols-3 grid-cols-1 gap-4 ">
            <div>
                <div class="space-y-3 cursor-pointer items-center">
                    <Label for="profile_picture">Logo/Profile Picture (click)</Label>
                    <div class='justify-center flex ' v-bind="getRootProps()">
                        <input v-bind="getInputProps()" />
                        <img class="rounded-full aspect-square max-w-[240px] " id="profile_picture"
                            :src=profile_picture />

                    </div>
                    <p class="text-xs text-gray-400 ">Click to upload a logo or profile picture (not required).
                        Max:10mbs & only images</p>
                </div>
            </div>


            <div class="space-y-3 col-span-2">
                <Label for="description">Description</Label>
                <Textarea v-model="form.description" class="resize-y h-[240px]"
                    placeholder="This new studio welcomes everyone!" />
                <p class="text-xs text-gray-400 ">A short description of the new place for people to get to know</p>
            </div>
        </div>
        <div class="flex justify-end mt-6 space-x-5">
            <Button class="sm:w-[100px] w-1/2" asChild>
                <NuxtLink href="/dashboard">Cancel</NuxtLink>
            </Button>

            <Button type="submit" class="bg-darkgreen text-primary-foreground hover:bg-primary/90  sm:w-[100px] w-1/2">
                Submit
            </Button>
        </div>
    </form>

    <AlertDialog :open="isOpen">
        <AlertDialogTrigger></AlertDialogTrigger>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ alertTitle }}</AlertDialogTitle>
                <AlertDialogDescription>
                    {{ alertSubtitle }}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel @click="handleConfirm">{{ alertButton }}</AlertDialogCancel>

            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>