<script setup>
import { ref, onMounted, computed, reactive } from 'vue'
import { useDropzone } from "vue3-dropzone";
import { fetchPrograms } from '@/utils/getProgramsByUser'
import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
const router = useRouter();
const programs = ref('')
const error = ref('')
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const config = useRuntimeConfig()
const selectedGym = ref(null) // To store the selected gym object
const gyms = ref('')
error.value = '' // Reset error message
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const gymPrograms = ref([])
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const selectedMembership = useState('selectedMembership');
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



const loadGym = async () => {

    //console.log("selected old",selected.value)
    try {
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000
            });
        }
        //console.log("gymsLoaded",gymsLoaded.value)
        const received = await fetchGymsInfo(token) // Use the reusable fetchGyms function
        const receivedPrograms = await fetchPrograms(token)

        //console.log("received",received)
        if (!received.success) {
            localStorage.removeItem('token') // Clear the token from localStorage
            router.push('/login')
        } else {
            gyms.value = received.data
            programs.value = receivedPrograms.data.programsWithImageUrls.map(program => ({
                ...program,
                checked: true, // Set default to true
            }))
            //console.log('test', programs.value.programsWithImageUrls)
            gymPrograms.value = programs.value.filter(program => program.gymId == selected.value)

        }
    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}

const form = reactive({
    membershipName: '',
    membershipColor: '',
    membershipType: 'single',
    membershipDescription: '',

    paymentStructureType: 'sub',
    membershipPaymentAmount: '',
    membershipPaymentPeriod: '',
    membershipPaymentPeriodType: 'months',
    membershipPaymentSignupFee: '',
    membershipPaymentLateFee: '',

    membershipFamilyDiscountOne: '',
    membershipFamilyDiscountTwo: '',
    membershipFamilyDiscountThree: '',

    membershipFamilyDiscountOneType: '%',
    membershipFamilyDiscountTwoType: '%',
    membershipFamilyDiscountThreeType: '%',

    membershipDurationType: 'ongoing',
    membershipDuration: '',
    membershipDurationPeriod: 'months',
    membershipDurationEndOfTerm: 'cancel',
    membershipDurationCancellationFee: '',

    membershipDurationEnrolmentFlag: false,

    membershipDurationSeasonalStartDate: '',
    membershipDurationSeasonalEndDate: '',
    membershipDurationSeasonalEnrolmentStartDate: '',
    membershipDurationSeasonalEnrolmentEndDate: '',

    membershipAccessDaysType: 'unlimited',
    membershipAccessSessionsType: 'unlimited',
    membershipAccessSessionsPeriodType: 'day',
    membershipAccessSessionsAmount: '0',
    membershipDurationEnrolmentCapacityFlag: false,
    membershipDurationEnrolmentCapacity: '0',

    membershipAccessSessionsCreditType: 'unlimited',
    membershipAccessSessionsCreditAmount: '10',
    membershipAccessSessionsCreditPurchaseFlag: false,
    membershipAccessSessionsCreditPurchaseCost: '',



    membershipAccessProgramIds: [],

    gymId: null
})
// Create a new membership
const editMembership = async () => {
    error.value = ''; // Reset error message

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        // Build the FormData object
        const membershipData = new FormData();

        // Append form fields to FormData
        membershipData.append('membershipName', form.membershipName);
        membershipData.append('membershipColor', form.membershipColor);
        membershipData.append('membershipType', form.membershipType);
        membershipData.append('membershipDescription', form.membershipDescription);

        membershipData.append('paymentStructureType', form.paymentStructureType);
        membershipData.append('membershipPaymentAmount', form.membershipPaymentAmount);
        membershipData.append('membershipPaymentPeriod', form.membershipPaymentPeriod);
        membershipData.append('membershipPaymentPeriodType', form.membershipPaymentPeriodType);
        membershipData.append('membershipPaymentSignupFee', form.membershipPaymentSignupFee);
        membershipData.append('membershipPaymentLateFee', form.membershipPaymentLateFee);

        membershipData.append('membershipFamilyDiscountOne', form.membershipFamilyDiscountOne);
        membershipData.append('membershipFamilyDiscountTwo', form.membershipFamilyDiscountTwo);
        membershipData.append('membershipFamilyDiscountThree', form.membershipFamilyDiscountThree);
    
        membershipData.append('membershipFamilyDiscountOneType', form.membershipFamilyDiscountOneType);
        membershipData.append('membershipFamilyDiscountTwoType', form.membershipFamilyDiscountTwoType);
        membershipData.append('membershipFamilyDiscountThreeType', form.membershipFamilyDiscountThreeType);

        membershipData.append('membershipDurationType', form.membershipDurationType);
        membershipData.append('membershipDuration', form.membershipDuration);
        membershipData.append('membershipDurationPeriod', form.membershipDurationPeriod);
        membershipData.append('membershipDurationEndOfTerm', form.membershipDurationEndOfTerm);
        membershipData.append('membershipDurationCancellationFee', form.membershipDurationCancellationFee);

        membershipData.append('membershipDurationEnrolmentFlag', form.membershipDurationEnrolmentFlag);

        membershipData.append('membershipDurationSeasonalStartDate', form.membershipDurationSeasonalStartDate);
        membershipData.append('membershipDurationSeasonalEndDate', form.membershipDurationSeasonalEndDate);
        membershipData.append('membershipDurationSeasonalEnrolmentStartDate', form.membershipDurationSeasonalEnrolmentStartDate);
        membershipData.append('membershipDurationSeasonalEnrolmentEndDate', form.membershipDurationSeasonalEnrolmentEndDate);

        membershipData.append('membershipAccessDaysType', form.membershipAccessDaysType);
        membershipData.append('membershipAccessSessionsType', form.membershipAccessSessionsType);
        membershipData.append('membershipAccessSessionsPeriodType', form.membershipAccessSessionsPeriodType);
        membershipData.append('membershipAccessSessionsAmount', form.membershipAccessSessionsAmount);
        membershipData.append('membershipDurationEnrolmentCapacityFlag', form.membershipDurationEnrolmentCapacityFlag);
        membershipData.append('membershipDurationEnrolmentCapacity', form.membershipDurationEnrolmentCapacity);

        membershipData.append('membershipAccessSessionsCreditType', form.membershipAccessSessionsCreditType);
        membershipData.append('membershipAccessSessionsCreditAmount', form.membershipAccessSessionsCreditAmount);
        membershipData.append('membershipAccessSessionsCreditPurchaseFlag', form.membershipAccessSessionsCreditPurchaseFlag);
        membershipData.append('membershipAccessSessionsCreditPurchaseCost', form.membershipAccessSessionsCreditPurchaseCost);

        // Append gymId
        membershipData.append('gymId', form.gymId || selectedGym.value.gymId);

        // Append programIds if they exist
        //console.log('valueprogids',selectedProgramIds.value)
        if (selectedProgramIds.value && selectedProgramIds.value.length > 0) {
            selectedProgramIds.value.forEach((id) => {
                //console.log('sssa',id)
                membershipData.append('programIds[]', id);
            });
        } else {
            // If no programs are selected, ensure the field is still sent (depends on your API)
            membershipData.append('programIds', []);
        }

        // Append the file
        if (state.file) {
            membershipData.append('profile_picture', state.file) // Ensure this matches the multer field
        }
        const membershipId = selectedMembership.value.membershipId;

        // Send the data as FormData
        const response = await $fetch(`${config.public.API_BASE_URL}/membership/${membershipId}`, {
            method: 'PUT', // Use 'PUT' or 'PATCH' depending on your API
            headers: {
                'Authorization': `Bearer ${token}`,
                // 'Content-Type': 'multipart/form-data' // Do NOT set this header when sending FormData
            },
            body: membershipData,
        });

        // Handle the success response here
        //console.log(response);
        alert('You have successfully updated the membership!');
        // Optionally, navigate back to the memberships page
        navigateTo('/memberships');
    } catch (err) {
        console.error('Error updating membership:', err);
        error.value = err.message || 'An error occurred while updating the membership';
    }
};

onMounted(async () => {
    //console.log(selectedMembership.value)
    if (selectedMembership.value == null) {
        //console.log('No Membership is passed here from edit')
        alert('Please click from the membership page to edit')
        navigateTo('/memberships')
    } else {
        await nextTick()
        await loadGym()

        console.log('selectedMembership.valu',selectedMembership.value)
        Object.assign(form, selectedMembership.value)
        console.log('form.valu',form)
       // console.log('form.membershipAccessSessionsCreditPurchaseFlag', form.membershipAccessSessionsCreditPurchaseFlag)
        if (selectedMembership.value.membershipPictureUrl) {
            profile_picture.value = selectedMembership.value.membershipPictureUrl;
        } else {
            // Set a default image or handle as needed
            profile_picture.value = '../_nuxt/assets/img/blank_dp.png'; // Replace with your default image path
        }
        const token = localStorage.getItem('token')
        if (!token) {
            reloadNuxtApp({
                path: "/login",
                ttl: 1000, // default 10000S
            });
        }
        const selectedProgramIds = selectedMembership.value.programs.map(program => program.programId);
        const { success, data } = await fetchPrograms(token)
        watch(selected, (newValue) => {
            //console.log('selected',selected.value)
            if (selected.value == 'a') {
                gymsLoaded.value = false // Set the flag to true once gyms are loaded
            } else if (selected.value == 0) {

                gymsLoaded.value = false
            } else {
                //console.log('gymzv',gyms.value)

                selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
                gymsLoaded.value = true
                if (success) {
                    //console.log('testa',data)

                    programs.value = data.programsWithImageUrls.map(program => ({
                        ...program,
                        checked: selectedProgramIds.includes(program.programId),
                    }))
                    gymPrograms.value = programs.value.filter(program => program.gymId == selected.value)
                    //console.log('d', selectedInstructors.value)
                    if (router.currentRoute.value.fullPath == '/editMembership') {
                        if (selected.value != selectedMembership.value.gymId) {
                            navigateTo('/dashboard');
                        }
                    }
                } else {
                    console.error('Failed to load instructors');
                }
            }
            // console.log('selectedGym', selectedGym.value)
        }, { immediate: true })
    }
})


const handleEnrolmentChange = (checked) => {
    form.membershipDurationEnrolmentFlag = checked
    //console.log("formenrolnmsn", form.membershipDurationEnrolmentFlag)
}
const handleEnrolmentCapacityChange = (checked) => {
    form.membershipDurationEnrolmentCapacityFlag = checked
    //console.log("formenrolnmsn", form.membershipDurationEnrolmentFlag)
}

const handleCreditPurchaseFlagChange = (checked) => {
    form.membershipAccessSessionsCreditPurchaseFlag = checked
    //console.log("formenrolnmsn", form.membershipDurationEnrolmentFlag)
}

const selectedProgramIds = computed(() => {
    return gymPrograms.value
        .filter(program => program.checked)
        .map(program => program.programId)
})

const toggleProgram = (program) => {
    program.checked = !program.checked
}

const seasonalStartDateValue = computed({
    get: () => {
        if (!form.membershipDurationSeasonalStartDate) return undefined
        return parseDate(form.membershipDurationSeasonalStartDate)
    },
    set(val) {
        if (!val) {
            form.membershipDurationSeasonalStartDate = ''
        } else {
            form.membershipDurationSeasonalStartDate = val.toString()  // e.g. "2024-09-05"
        }
    },
})

const seasonalEndDateValue = computed({
    get: () => {
        if (!form.membershipDurationSeasonalEndDate) return undefined
        return parseDate(form.membershipDurationSeasonalEndDate)
    },
    set(val) {
        if (!val) {
            form.membershipDurationSeasonalEndDate = ''
        } else {
            form.membershipDurationSeasonalEndDate = val.toString()
        }
    },
})

const enrolmentStartDateValue = computed({
    get: () => {
        if (!form.membershipDurationSeasonalEnrolmentStartDate) return undefined
        return parseDate(form.membershipDurationSeasonalEnrolmentStartDate)
    },
    set(val) {
        if (!val) {
            form.membershipDurationSeasonalEnrolmentStartDate = ''
        } else {
            form.membershipDurationSeasonalEnrolmentStartDate = val.toString()
        }
    },
})

const enrolmentEndDateValue = computed({
    get: () => {
        if (!form.membershipDurationSeasonalEnrolmentEndDate) return undefined
        return parseDate(form.membershipDurationSeasonalEnrolmentEndDate)
    },
    set(val) {
        if (!val) {
            form.membershipDurationSeasonalEnrolmentEndDate = ''
        } else {
            form.membershipDurationSeasonalEnrolmentEndDate = val.toString()
        }
    },
})
</script>
<template>
    <div v-if="gymsLoaded">
        <div class="">
            <h3 class="font-bold font-bold text-3xl ">
                Edit {{ selectedMembership.membershipName }} Membership to {{ selectedGym.name }}
            </h3>
            <h5 class="text-gray-400 text-sm italic">
                <Icon class="align-bottom " style="color:green" size="25" name="material-symbols:id-card-rounded" />
                Edit this membership type so that your members can use them
            </h5>
            <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
        </div>

        <form class="grid " @submit.prevent="editMembership">
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Membership Information
            </div>

            <!-- Membership Information -->
            <div class="grid  sm:grid-cols-12 grid-cols-6 gap-4 border p-6 rounded-md border-gray-400">
                <div class="space-y-3 cursor-pointer items-center row-span-3 sm:col-span-4 col-span-6">
                    <Label for="profile_picture">Icon Selection </Label>
                    <div v-bind="getRootProps()" class="justify-center flex ">
                        <input v-bind="getInputProps()" />
                        <div class="rounded-full aspect-square max-w-[180px] p-2 "
                            :style="{ background: form.membershipColor }">
                            <img class="rounded-full aspect-square max-w-[140px] " id="profile_picture"
                                :src=profile_picture />
                        </div>
                    </div>
                    <p class="text-xs text-gray-400 ">Click to upload a logo or profile picture (not required).
                        Max:10mbs & only images</p>
                </div>

                <div class="space-y-2 col-span-6 sm:col-span-8">
                    <Label for="membershipName">Membership Name</Label>
                    <Input id="membershipName" v-model="form.membershipName" placeholder="eg. Diamond" required />
                </div>
                <div class="font-medium space-y-2 col-span-6 sm:col-span-4">
                    <Label for="color">Membership Color</Label>
                    <Select v-model="form.membershipColor">
                        <SelectTrigger class="">
                            <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent class="font-medium">
                            <SelectGroup>
                                <SelectItem value="black">
                                    <div class="items-center flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="black"
                                            name="material-symbols:dark-mode" />
                                        Midnight Black
                                    </div>

                                </SelectItem>
                                <SelectItem value="#1e40af">
                                    <div class="items-center text-blue-800 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="blue"
                                            name="material-symbols:water-drop" />
                                        Poseidon Blue
                                    </div>
                                </SelectItem>
                                <SelectItem value="#166534">
                                    <div class="items-center text-green-800 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="green"
                                            name="material-symbols:leaf-spark-sharp" />
                                        Deep Nagrand Green
                                    </div>
                                </SelectItem>
                                <SelectItem value="#eab308">
                                    <div class="items-center text-yellow-500 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="yellow"
                                            name="material-symbols:electric-bolt" />
                                        Enel Yellow
                                    </div>
                                </SelectItem>
                                <SelectItem value="#ea580c">
                                    <div class="items-center text-orange-600 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="orange"
                                            name="solar:sledgehammer-bold" />
                                        Sulfuras Orange
                                    </div>
                                </SelectItem>
                                <SelectItem value="#854d0e">
                                    <div class="items-center text-yellow-800 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="brown"
                                            name="material-symbols:nordic-walking-rounded" />
                                        Earthbender Brown
                                    </div>
                                </SelectItem>
                                <SelectItem value="#dc2626">
                                    <div class="items-center text-red-600 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="red"
                                            name="solar:fire-bold" />
                                        Ase Red
                                    </div>
                                </SelectItem>
                                <SelectItem value="#7e22ce">
                                    <div class="items-center text-purple-700 flex ">
                                        <Icon class="cursor-pointer mr-1" size="19" color="purple"
                                            name="streamline:octopus-solid" />
                                        Kraken Purple
                                    </div>
                                </SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div>
                <div class="space-y-2 col-span-6 sm:col-span-4 row-span-2 ">
                    <Label for="membershipType">Membership Type</Label>
                    <div class="border p-2 rounded-md">
                        <div class="flex items-center space-x-2">
                            <input type="radio" id="single" value="single" v-model="form.membershipType" />
                            <label for="single" class="text-sm font-medium">Single</label>
                        </div>
                        <p class="text-xs text-muted-foreground italic">
                            This will charge EACH member's accounts but can allocate members to get discounts
                        </p>
                        <br>
                        <div class="flex items-center space-x-2">
                            <input type="radio" id="family" value="family" v-model="form.membershipType" />
                            <label for="family" class="text-sm font-medium">Family</label>
                        </div>
                        <p class="text-xs text-muted-foreground italic">
                            This will only charge 1 person's account but can add additional members which will
                            automatically increment amount charged
                        </p>
                    </div>
                </div>
                <div class="space-y-2 col-span-6 sm:col-span-4 ">
                    <Label for="description">Short Description</Label>
                    <Input id="description" v-model="form.membershipDescription"
                        placeholder="eg. This is our premium membership for adults" />
                </div>
            </div>

            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Payment Structure</div>
            <div class="gap-4 border p-6 rounded-md border-gray-400">
                <Tabs default-value="sub" class="space-y-4 " v-model="form.paymentStructureType">
                    <TabsList>
                        <TabsTrigger value="sub">
                            Subscription
                        </TabsTrigger>
                        <TabsTrigger value="one">
                            One-Off
                        </TabsTrigger>
                        <TabsTrigger value="per">
                            Per Session
                        </TabsTrigger>
                        <!-- <TabsTrigger value="trial">
                            Trial
                        </TabsTrigger> -->
                    </TabsList>
                    <TabsContent value="sub" class="space-y-4">
                        <div class=" grid xl:grid-cols-5 md:grid-cols-2 grid-cols-1 gap-4">
                            <Card class="col-span-1  md:col-span-2  xl:col-span-1">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Subscription Model
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="ic:baseline-change-circle"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-sm font-medium">
                                        Payments are made on a recurring basis, which can be set to any interval of
                                        days,
                                        weeks, months, or years.
                                    </div>
                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1  xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        The Numbers
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="mingcute:pig-money-fill" :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full sm:w-1/3">
                                        <Label for="amount">Amount</Label>
                                        <Input id="amount" v-model="form.membershipPaymentAmount" type="number"
                                            step=".01" placeholder="$1" required />
                                    </div>
                                    <div class="space-y-2 w-full sm:w-1/3">
                                        <Label for="period">For each</Label>
                                        <Input id="period" v-model="form.membershipPaymentPeriod" type="number"
                                            placeholder="2" required />
                                    </div>
                                    <div class="space-y-2 w-full sm:w-1/3">
                                        <Label for="periodType">Period</Label>
                                        <Select v-model="form.membershipPaymentPeriodType" defaultValue='months'>
                                            <SelectTrigger class="">
                                                <SelectValue placeholder="Select" />
                                            </SelectTrigger>
                                            <SelectContent class="font-medium">
                                                <SelectGroup>
                                                    <SelectItem value="days">
                                                        <div class="items-center flex ">
                                                            Day(s)
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="weeks">
                                                        <div class="items-center flex ">
                                                            Week(s)
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="months">
                                                        <div class="items-center  flex ">
                                                            Month(s)
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="years">
                                                        <div class="items-center  flex ">
                                                            Year(s)
                                                        </div>
                                                    </SelectItem>
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1 xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Extras
                                    </CardTitle>
                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500" name="mingcute:fries-fill"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="signup">Signup Fee</Label>
                                        <Input id="signup" v-model="form.membershipPaymentSignupFee" type="number"
                                            step=".01" placeholder="$0" />
                                        <p class="text-xs text-muted-foreground italic">This is a once off fee (occur on
                                            first payment)</p>
                                    </div>
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="late">Late Fee</Label>
                                        <Input id="late" v-model="form.membershipPaymentLateFee" type="number"
                                            step=".01" placeholder="$0" />
                                        <p class="text-xs text-muted-foreground italic">This will occur after 7 calendar
                                            days</p>
                                    </div>
                                    <!-- <div class="space-y-2 w-full sm:w-1/3">
                                        <Label for="maxPayments">Max Payments</Label>
                                        <select id="maxPayments" v-model="form.maxPayments" class="text-sm border rounded-md p-1.5 w-full">
                                            <option disabled value="">Select</option>
                                            <option v-for="n in 20" :key="n" :value="n.toString()">
                                                {{ n }}
                                            </option>
                                        </select>
                                        <p class="text-xs text-muted-foreground">
                                            Maximum transactions for each payment
                                        </p>
                                    </div> -->

                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                    <!-- one time payment -->
                    <TabsContent value="one" class="space-y-4">
                        <div class=" grid xl:grid-cols-5 md:grid-cols-2 grid-cols-1 gap-4">
                            <Card class="col-span-1  md:col-span-2  xl:col-span-1">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        One Off Payment
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="material-symbols:looks-one"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-sm font-medium">
                                        Payment will occur once on payment day. (If the user does not have payment
                                        details set up, an invoice will be sent.)
                                    </div>
                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1  xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        The Numbers
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="mingcute:pig-money-fill" :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full ">
                                        <Label for="amount">Amount</Label>
                                        <Input id="amount" v-model="form.membershipPaymentAmount" placeholder="$1"
                                            step=".01" type="number" required />
                                    </div>

                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1 xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Extras
                                    </CardTitle>
                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500" name="mingcute:fries-fill"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="signup">Signup Fee</Label>
                                        <Input id="signup" v-model="form.membershipPaymentSignupFee" type="number"
                                            step=".01" placeholder="$0" />
                                        <p class="text-xs text-muted-foreground italic">This is a once off fee (occur on
                                            first payment)</p>
                                    </div>
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="late">Late Fee</Label>
                                        <Input id="late" v-model="form.membershipPaymentLateFee" type="number"
                                            step=".01" placeholder="$0" />
                                        <p class="text-xs text-muted-foreground italic">This will occur after 7 calendar
                                            days</p>
                                    </div>

                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                    <!-- per session payment -->
                    <TabsContent value="per" class="space-y-4">
                        <div class=" grid xl:grid-cols-5 md:grid-cols-2 grid-cols-1 gap-4">
                            <Card class="col-span-1  md:col-span-2  xl:col-span-1">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Per Session
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="ic:baseline-change-circle"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-sm font-medium">
                                        Payment will occur when member or visitor enroll into a session (Invoice will be
                                        sent through email if no payment details are found)
                                    </div>
                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1  xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        The Numbers
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="mingcute:pig-money-fill" :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full ">
                                        <Label for="amount">Amount</Label>
                                        <Input id="amount" v-model="form.membershipPaymentAmount" type="number"
                                            step=".01" placeholder="$1" required />
                                    </div>

                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1 xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Extras
                                    </CardTitle>
                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500" name="mingcute:fries-fill"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="signup">Signup Fee</Label>
                                        <Input id="signup" v-model="form.membershipPaymentSignupFee" type="number"
                                            step=".01" placeholder="$1" required />
                                        <p class="text-xs text-muted-foreground italic">This is a once off fee (occur on
                                            first payment)</p>
                                    </div>
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="late">Late Fee</Label>
                                        <Input id="late" v-model="form.membershipPaymentLateFee" type="number"
                                            step=".01" placeholder="$2" required />
                                        <p class="text-xs text-muted-foreground italic">This will occur after 7 calendar
                                            days</p>
                                    </div>

                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                    <!-- <TabsContent value="trial" class="space-y-4">
                        <div class="">
                            <Card class="">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-xs font-medium">
                                        Members Joined this D
                                    </CardTitle>

                                    <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                                        name="material-symbols:person-play-rounded" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-2xl font-bold">
                                        DASDASD
                                    </div>
                                    <p class="text-xs text-muted-foreground">
                                        from last year
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent> -->
                </Tabs>
            </div>
            <!-- <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Family Discount</div>

        
            <div v-if="form.membershipType == 'single'"
                class="grid sm:grid-cols-6 grid-cols-2 gap-4 border p-6 rounded-md border-gray-400">

                <div class="space-y-2 col-span-2 space-x-2">
                    <Label for="fam1">2nd Family Member</Label>
                    <div class="flex space-x-2">
                        <Input id="fam1" v-model="form.membershipFamilyDiscountOne" placeholder="" type="number"
                            step=".01" class="w-2/3" />
                        <select v-model="form.membershipFamilyDiscountOneType" class="w-1/3 border rounded-md">

                            <option value="%">%</option>
                            <option value="$">$</option>
                        </select>
                    </div>
                    <p class="text-xs text-muted-foreground italic">When you add a member in, we will ask you if they
                        are an additional family member</p>
                </div>

                <div class="space-y-2 col-span-2">
                    <div class="col-span-1"><Label for="fam2">3rd Family Member</Label></div>
                    <div class="flex space-x-2">
                        <Input id="fam2" v-model="form.membershipFamilyDiscountTwo" placeholder="" type="number"
                            step=".01" class="w-2/3" />
                        <select v-model="form.membershipFamilyDiscountTwoType" class="w-1/3 border rounded-md">

                            <option value="%">%</option>
                            <option value="$">$</option>
                        </select>
                    </div>
                    <p class="text-xs text-muted-foreground italic">This is the discount % or $ applied to the total
                        amount </p>
                </div>


                <div class="space-y-2 col-span-2">
                    <Label for="fam3">4th Family Member</Label>
                    <div class="flex space-x-2">
                        <Input id="fam3" v-model="form.membershipFamilyDiscountThree" placeholder="" type="number"
                            step=".01" class="w-2/3" />
                        <select v-model="form.membershipFamilyDiscountThreeType" class="w-1/3 border rounded-md">

                            <option value="%">%</option>
                            <option value="$">$</option>
                        </select>
                    </div>
                    <p class="text-xs text-muted-foreground italic">This is the discount % or $ applied to the total
                        amount </p>
                </div>
            </div>
            <div v-else class="grid sm:grid-cols-8 grid-cols-2 gap-4 border p-6 rounded-md border-gray-400">
                <div class="space-y-2 col-span-2 space-x-2">
                    <Label for="fam1">2 members enrolled in this membership</Label>
                    <div class="flex space-x-2 items-center">
                        <Input id="fam1" v-model="form.membershipFamilyDiscountOne" placeholder="" type="number"
                            step=".01" class="w-2/3 mr-1" />
                        $
                    </div>

                    <p class="text-xs text-muted-foreground italic">Total Amount for 2 members</p>
                </div>

                <div class="space-y-2 col-span-2 space-x-2">
                    <Label for="fam2">3 members enrolled in this membership</Label>
                    <div class="flex space-x-2 items-center">
                        <Input id="fam2" v-model="form.membershipFamilyDiscountTwo" placeholder="" type="number"
                            step=".01" class="w-2/3 mr-1" />
                        $
                    </div>

                    <p class="text-xs text-muted-foreground italic">Total Amount for 3 members</p>
                </div>


                <div class="space-y-2 col-span-2 space-x-2">
                    <Label for="fam3">4 members enrolled in this membership</Label>
                    <div class="flex space-x-2 items-center">
                        <Input id="fam3" v-model="form.membershipFamilyDiscountThree" placeholder="" type="number"
                            step=".01" class="w-2/3 mr-1" />
                        $
                    </div>

                    <p class="text-xs text-muted-foreground italic">Total Amount for 4 members</p>
                </div>
                <div class="space-y-2 col-span-2 space-x-2">
                    <Label for="fam4">5 members enrolled in this membership</Label>
                    <div class="flex space-x-2 items-center">
                        <Input id="fam4" v-model="form.familyDiscountFour" placeholder="" type="number" step=".01"
                            class="w-2/3 mr-1" />
                        $
                    </div>

                    <p class="text-xs text-muted-foreground italic">Total Amount for 5 members</p>
                </div>
            </div> -->
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Duration</div>
            <div class="gap-4 border p-6 rounded-md border-gray-400">
                <Tabs default-value="ongoing" class="space-y-4 " v-model="form.membershipDurationType">
                    <TabsList>
                        <TabsTrigger value="ongoing">
                            Ongoing
                        </TabsTrigger>
                        <TabsTrigger value="duration">
                            Duration
                        </TabsTrigger>
                        <TabsTrigger value="seasonal">
                            Seasonal
                        </TabsTrigger>
                        <!-- <TabsTrigger value="trial">
                            Trial
                        </TabsTrigger> -->
                    </TabsList>
                    <TabsContent value="ongoing" class="space-y-4">
                        <div class=" grid xl:grid-cols-5 md:grid-cols-2 grid-cols-1 gap-4">
                            <Card class="col-span-1  md:col-span-2  xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Ongoing
                                    </CardTitle>
                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="ic:baseline-change-circle"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-sm font-medium">
                                        This membership will be ongoing without an end date and will run until manually
                                        stopped
                                    </div>
                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>

                        </div>
                    </TabsContent>
                    <!-- one time payment -->
                    <TabsContent value="duration" class="space-y-4">
                        <div class=" grid xl:grid-cols-5 md:grid-cols-2 grid-cols-1 gap-4">
                            <Card class="col-span-1  md:col-span-2  xl:col-span-1">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Fixed Duration
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="material-symbols:alarm" :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-sm font-medium">
                                        This membership will run for the selected duration and will terminate with the
                                        method as selected
                                    </div>
                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1  xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        The Numbers
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="mingcute:pig-money-fill" :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-2">
                                    <div class="space-y-2 w-2/3 ">
                                        <Label for="duration">Duration</Label>
                                        <Input id="duration" v-model="form.membershipDuration" type="number"
                                            placeholder="1" required />
                                        <p class="text-xs text-muted-foreground italic">
                                            The duration will start when the member is allocated with the membership
                                        </p>
                                    </div>


                                    <div class="space-y-2 w-1/3">
                                        <Label for="periodType">Period</Label>
                                        <Select v-model="form.membershipDurationPeriod" defaultValue='months'>
                                            <SelectTrigger class="">
                                                <SelectValue placeholder="Select" />
                                            </SelectTrigger>
                                            <SelectContent class="font-medium">
                                                <SelectGroup>
                                                    <SelectItem value="days">
                                                        <div class="items-center flex ">
                                                            Day(s)
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="weeks">
                                                        <div class="items-center flex ">
                                                            Week(s)
                                                        </div>
                                                    </SelectItem>
                                                    <SelectItem value="months">
                                                        <div class="items-center flex ">
                                                            Month(s)
                                                        </div>
                                                    </SelectItem>

                                                    <SelectItem value="years">
                                                        <div class="items-center  flex ">
                                                            Year(s)
                                                        </div>
                                                    </SelectItem>
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                </CardContent>

                            </Card>
                            <Card class="col-span-1  md:col-span-1 xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Extras
                                    </CardTitle>
                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500" name="mingcute:fries-fill"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="endOfTerm">At the end</Label><br>
                                        <select v-model="form.membershipDurationEndOfTerm"
                                            class="w-full border rounded-md p-2 text-sm">
                                            <option value="cancel">Cancel Membership</option>
                                            <option value="autoDuration">Auto renew duration of membership</option>
                                            <option value="freeze">Freeze Membership</option>
                                        </select>
                                        <p class="text-xs text-muted-foreground italic">This is what happens
                                            automatically at the end of the membership. If you selected auto renew
                                            duration of memberhsip: {{ form.membershipDuration }} {{
                                                form.membershipDurationType }}</p>
                                    </div>
                                    <div class="space-y-2 w-full sm:w-1/2">
                                        <Label for="cancellationFee">Cancellation Fee</Label>
                                        <Input id="cancellationFee" type="number" step=".01"
                                            v-model="form.membershipDurationCancellationFee" placeholder="$0" />
                                        <p class="text-xs text-muted-foreground italic">This fee will charge
                                            automatically if the member is cancelled in the system before the end date
                                        </p>
                                    </div>

                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                    <!-- per session payment -->
                    <TabsContent value="seasonal" class="space-y-4">
                        <div class=" grid xl:grid-cols-5 md:grid-cols-2 grid-cols-1 gap-4">
                            <Card class="col-span-1  md:col-span-2  xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Seasonal/Period
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="ic:baseline-change-circle"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-sm font-medium">
                                        The membership will run between the two dates that you set. You can enable to
                                        have enrolment period so people can only sign-up during those dates.
                                        <div class="border rounded-md mt-3 p-2 flex"> Enable Enrolment Dates
                                            <Switch v-model:checked="form.membershipDurationEnrolmentFlag"
                                                @update:checked="handleEnrolmentChange" class="ml-auto" aria-readonly />
                                        </div>




                                    </div>

                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1  xl:col-span-2">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        The Numbers
                                    </CardTitle>

                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="mingcute:pig-money-fill" :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="">
                                    <div class=" flex w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <div class="col-span-1">
                                            <Label class="w-full" for="membershipDurationSeasonalStartDate">Membership
                                                Start Date</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline" id="membershipDurationSeasonalStartDate"
                                                        class="w-full justify-start text-left font-normal">
                                                        <span v-if="form.membershipDurationSeasonalStartDate">{{
                                                            form.membershipDurationSeasonalStartDate }}</span>
                                                        <span v-else class="text-muted-foreground">Pick a start
                                                            date</span>
                                                        <Icon class="ml-auto h-4 w-4 opacity-50"
                                                            name="material-symbols:calendar-month-rounded" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent class="w-auto p-0">
                                                    <Calendar v-model="seasonalStartDateValue" />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                        <div class="col-span-1">
                                            <Label class="w-full" for="membershipDurationSeasonalEndDate">Membership End
                                                Date</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline"
                                                        class="w-full justify-start text-left font-normal"
                                                        id="membershipDurationSeasonalEndDate">
                                                        <span v-if="form.membershipDurationSeasonalEndDate">{{
                                                            form.membershipDurationSeasonalEndDate }}</span>
                                                        <span v-else class="text-muted-foreground">Pick an end
                                                            date</span>
                                                        <Icon class="ml-auto h-4 w-4 opacity-50"
                                                            name="material-symbols:calendar-month-rounded" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent class="w-auto p-0">
                                                    <Calendar v-model="seasonalEndDateValue" />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                        <div v-if="form.membershipDurationEnrolmentFlag" class=" col-span-1">
                                            <Label for="membershipDurationSeasonalEnrolmentStartDate">Enrolment Start
                                                Date</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline"
                                                        class="w-full justify-start text-left font-normal">
                                                        <span
                                                            v-if="form.membershipDurationSeasonalEnrolmentStartDate">{{
                                                                form.membershipDurationSeasonalEnrolmentStartDate }}</span>
                                                        <span v-else class="text-muted-foreground">Pick a start
                                                            date</span>
                                                        <Icon class="ml-auto h-4 w-4 opacity-50"
                                                            name="material-symbols:calendar-month-rounded" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent class="w-auto p-0">
                                                    <Calendar v-model="enrolmentStartDateValue" />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                        <div v-if="form.membershipDurationEnrolmentFlag" class=" col-span-1">
                                            <Label for="membershipDurationSeasonalEnrolmentEndDate">Enrolment End
                                                Date</Label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline"
                                                        class="w-full justify-start text-left font-normal">
                                                        <span v-if="form.membershipDurationSeasonalEnrolmentEndDate">{{
                                                            form.membershipDurationSeasonalEnrolmentEndDate }}</span>
                                                        <span v-else class="text-muted-foreground">Pick an ened
                                                            date</span>
                                                        <Icon class="ml-auto h-4 w-4 opacity-50"
                                                            name="material-symbols:calendar-month-rounded" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent class="w-auto p-0">
                                                    <Calendar v-model="enrolmentEndDateValue" />
                                                </PopoverContent>
                                            </Popover>
                                        </div>

                                    </div>


                                    <p class="text-xs text-muted-foreground">

                                    </p>
                                </CardContent>
                            </Card>
                            <Card class="col-span-1  md:col-span-1 xl:col-span-1">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-sm font-bold">
                                        Extras
                                    </CardTitle>
                                    <Icon class="h-7 w-7 text-muted-foreground text-gray-500"
                                        name="material-symbols:fastfood-rounded"
                                        :style="{ background: form.membershipColor }" />
                                </CardHeader>
                                <CardContent class="flex gap-4">
                                    <div class="space-y-2 w-full">
                                        <Label for="cancellationFee">Cancellation Fee</Label>
                                        <Input id="cancellationFee" type="number" step=".01"
                                            v-model="form.membershipDurationCancellationFee" placeholder="$0" />
                                        <p class="text-xs text-muted-foreground italic">This fee will charge
                                            automatically if the member is cancelled in the system before the end date
                                        </p>
                                    </div>

                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                    <!-- <TabsContent value="trial" class="space-y-4">
                        <div class="">
                            <Card class="">
                                <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle class="text-xs font-medium">
                                        Members Joined this D
                                    </CardTitle>

                                    <Icon class="h-4 w-4 text-muted-foreground text-gray-500" size="20"
                                        name="material-symbols:person-play-rounded" />
                                </CardHeader>
                                <CardContent>
                                    <div class="text-2xl font-bold">
                                        DASDASD
                                    </div>
                                    <p class="text-xs text-muted-foreground">
                                        from last year
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent> -->
                </Tabs>
            </div>

            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Access to Sessions</div>
            <div class="grid md:grid-cols-12 grid-cols-3 gap-4 border py-6 px-6 rounded-md border-gray-400">

                <div class="space-y-2 col-span-3 md:col-span-3 space-x-2">
                    <Label for="fam1">Limit user access to days</Label>
                    <div class="flex space-x-2">
                        <select v-model="form.membershipAccessDaysType" class="w-full border rounded-md p-1.5 text-sm">

                            <option value="unlimited">Unlimited</option>
                            <option value="weekday">Weekdays Only</option>
                            <option value="weekend">Weekends Only</option>
                            <option value="noSat">All Days Except Saturday</option>

                        </select>
                    </div>
                    <p class="text-xs text-muted-foreground italic">This will limit members to only able to access in
                        these days</p>

                </div>

                <div class="space-y-2  col-span-3 md:col-span-3 p-2 text-sm">
                    <Label for="fam1">Max Capacity </Label>
                    <div class="flex pt-1 items-left text-left">
                        Limit Enrolment Capacity
                        <Switch v-model="form.membershipDurationEnrolmentCapacityFlag"
                            :checked="form.membershipDurationEnrolmentCapacityFlag" class="ml-auto"
                            @update:checked="handleEnrolmentCapacityChange" />
                    </div>
                </div>
                <div v-if="form.membershipDurationEnrolmentCapacityFlag" class="md:col-span-1 col-span-3 space-y-2">
                    <Label for="membershipDurationSeasonalEnrolmentCapacity">
                        Capacity</Label>
                    <Input id="membershipDurationSeasonalEnrolmentCapacity" type="number"
                        v-model="form.membershipDurationEnrolmentCapacity" placeholder="1" max='99999' />
                </div>
                <div v-else class="md:col-span-1 col-span-3 space-y-2">

                </div>
                <div class="space-y-2 col-span-3 md:col-span-5 space-x-2" v-if="form.paymentStructureType == 'sub'">
                    <Label for="fam1">Limit user access to sessions </Label>
                    <div class="flex space-x-2 items-center text-sm w-auto">
                        <select v-model="form.membershipAccessSessionsType" class=" border rounded-md p-1.5 text-sm">

                            <option value="unlimited">Unlimited</option>
                            <option value="limited">Limit</option>
                        </select>
                        <Input v-if="form.membershipAccessSessionsType != 'unlimited'"
                            id="membershipAccessSessionsAmount" type="number"
                            v-model="form.membershipAccessSessionsAmount" placeholder="1" max='99999' />
                        <p v-if="form.membershipAccessSessionsType != 'unlimited'"> Per </p>
                        <select v-if="form.membershipAccessSessionsType != 'unlimited'"
                            v-model="form.membershipAccessSessionsPeriodType" class=" border rounded-md p-1.5 text-sm">

                            <option value="day">Day</option>
                            <option value="week">Week</option>
                            <option value="month">Month</option>
                            <option value="year">Year</option>
                        </select>
                    </div>
                    <p class="text-xs text-muted-foreground italic">This will limit your members access to sessions for
                        the days you selected from the previous filter</p>

                </div>

                <div class="space-y-2 col-span-3 md:col-span-5 space-x-2" v-if="form.paymentStructureType == 'one'">
                    <Label for="fam1">Limit number of Sessions (Credits) </Label>
                    <div class="flex space-x-2 items-center text-sm w-auto">
                        <select v-model="form.membershipAccessSessionsCreditType"
                            class=" border rounded-md p-1.5 text-sm">

                            <option value="unlimited">Unlimited</option>
                            <option value="credit">Credit</option>
                        </select>
                        <Input v-if="form.membershipAccessSessionsCreditType != 'unlimited'"
                            id="membershipAccessSessionsCreditAmount" type="number"
                            v-model="form.membershipAccessSessionsCreditAmount" placeholder="0" max='99999' />
                        <div v-if="form.membershipAccessSessionsCreditType != 'unlimited'">Initial Credits</div>


                    </div>
                    <p class="text-xs text-muted-foreground italic">This the number of times the member can attend
                        sessions. Like default credits to use. This is for something like 10 pass etc.</p>
                </div>
                <div class="space-y-2 col-span-3 md:col-span-3 space-x-2"
                    v-if="form.paymentStructureType == 'one' && form.membershipAccessSessionsCreditType != 'unlimited'">
                    <Label for="fam1">Allow member to purchase more credits</Label>
                    <div class="flex space-x-2 items-center text-sm w-auto">
                        Purchase more credits
                        <Switch :checked="form.membershipAccessSessionsCreditPurchaseFlag"
                            v-model="form.membershipAccessSessionsCreditPurchaseFlag" class="ml-auto"
                            @update:checked="handleCreditPurchaseFlagChange" aria-readonly />

                    </div>

                </div>
                <div v-if="form.membershipAccessSessionsCreditPurchaseFlag && form.paymentStructureType == 'one' && form.membershipAccessSessionsCreditType != 'unlimited'" class="md:col-span-3 col-span-3 space-y-2">
                    <Label for="membershipAccessSessionsCreditPurchaseCost">
                        Price of each credit</Label>
                    <Input id="membershipAccessSessionsCreditPurchaseCost"
                        v-model="form.membershipAccessSessionsCreditPurchaseCost" type="number" step=".01"
                        placeholder="$0" />

                </div>
                <div v-else class="md:col-span-1 col-span-3 space-y-2">

                </div>

            </div>

            <!-- programs -->
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Access to Programs</div>
            <div class="gap-4 border py-6 px-6 rounded-md border-gray-400">
                <div>
                    <div v-for="program in gymPrograms" :key="program.programId" @click="toggleProgram(program)"
                        :class="['flex mb-2 p-2 cursor-pointer rounded border ', program.checked ? 'bg-gray-200' : 'bg-white']">

                        <label :for="'checkbox-' + program.programId" class="text-sm">
                            {{ program.programName }}
                        </label>
                        <input type="checkbox" :id="'checkbox-' + program.programId" v-model="program.checked"
                            class="h-5 w-5 ml-auto" @click.stop />
                    </div>
                    <!-- <button @click="getSelectedProgramIds" class="mt-4 px-4 py-2 bg-blue-500 text-white rounded">
                        Get Selected Program IDs
                    </button>
                    <p>Selected Program IDs: {{ selectedProgramIds.join(', ') }}</p> -->
                </div>
            </div>
            <div class="flex justify-end mt-6 space-x-5">
                <Button class="sm:w-[100px] w-1/2" asChild>
                    <NuxtLink href="/memberships">Cancel</NuxtLink>
                </Button>
                <Button type="submit"
                    class="bg-darkgreen text-primary-foreground hover:bg-primary/90 sm:w-[100px] w-1/2">
                    Submit
                </Button>
            </div>

        </form>
    </div>
</template>