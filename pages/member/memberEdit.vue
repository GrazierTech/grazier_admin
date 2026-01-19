<script setup>
definePageMeta({
    layout: 'member',
});
import { topCountries, allCountries } from '~/assets/data/countries'
import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useDropzone } from "vue3-dropzone";
import { CalendarDate, DateFormatter, getLocalTimeZone, parseDate, today } from '@internationalized/date'
const state = reactive({
    file: null,
});

const df = new DateFormatter('en-AU', {
    dateStyle: 'short',
})
const config = useRuntimeConfig();
const API_BASE_URL = config.public.API_BASE_URL;
const memberProfile = ref(null);
const error = ref(null);
const router = useRouter();
const member = ref('')
const selectedMembership = ref('')
const selectedMemberRanks = ref('')
const selectedGymPrograms = ref('')
const alertSubtitle = ref("")
const alertButton = ref("")
const messageOpen = ref(false)
const alertTitle = ref("")
const remainingCountries = computed(() => {
    return allCountries.filter(country => !topCountries.includes(country)).sort()
})
const member_profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const { getRootProps, getInputProps, isDragActive, ...rest } = useDropzone({
    onDrop,
    maxSize: 11000000,
    accept: ['.jpg', '.png', '.jpeg', '.gif'],
    maxFiles: 1
});
const membershipBackgroundColor = computed(() => {
    const color = selectedMembership.value.membershipColor;
    if (!color || color === 'noColor') {
        return '#333333'; // Dark gray color
    }
    return color;
});
function formatPaymentStructureType(type) {
    if (type === 'sub') return 'Subscription';
    else if (type === 'per') return 'Per Session';
    else if (type === 'one') return 'One-Off';
    else return '';
}
watch(state, () => {
    console.log('state', state);
});

const openDialog = () => {
    messageOpen.value = true
}

const closeDialog = () => {
    messageOpen.value = false
}

const handleConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)

    closeDialog()
}

watch(isDragActive, () => {
    console.log('isDragActive', isDragActive.value, rest);
});
const membershipDurationText = computed(() => {
    const type = selectedMembership.value.membershipDurationType;
    if (type === 'ongoing') {
        return 'Ongoing';
    } else if (type === 'seasonal') {
        const startDate = formatDate(selectedMembership.value.membershipDurationSeasonalStartDate);
        const endDate = formatDate(selectedMembership.value.membershipDurationSeasonalEndDate);
        return `${startDate} to ${endDate}`;
    } else if (type === 'duration') {
        const duration = selectedMembership.value.membershipDuration;
        const unit = selectedMembership.value.membershipDurationUnit || 'months';
        return `${duration} ${unit}`;
    } else {
        return '';
    }
});
function formatDate(dateString) {
    if (!dateString) return '';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, options);
}
function onDrop(acceptFiles, rejectReasons) {
    if (rejectReasons.length > 0) {
        //console.log("rejected here",rejectReasons)
        alertTitle.value = 'There seems to be a problem uploading your image!'
        alertSubtitle.value = rejectReasons[0].errors[0].message;
        alertButton.value = "Re-upload"
        openDialog();
    } else {
        //console.log(acceptFiles);
        member_profile_picture.value = URL.createObjectURL(acceptFiles[0])
        state.file = acceptFiles[0];

        //console.log("state", state.file)
    }
}

const sortedCountries = computed(() => {
    return [...topCountries, ...remainingCountries.value]
})

const form = ref({
    firstName: '',
    lastName: '',
    gender: '',
    phoneNumber: '',
    secondaryPhoneNumber: '',
    email: '',
    secondaryEmail: '',
    dateOfBirth: '',
    code: '',
    joinDate: '',
    weightClass: '',
    clothingSize: '',
    address: '',
    address2: '',
    city: '',
    postcode: '',
    state: '',
    country: '',
    photoUrl: '',
    levelType: '',
    level: '',
    notes: '',
    membershipId: null,
    gymId: null,
})

const loadMember = async () => {

    //console.log("selected old",selected.value)
    try {
        const memberToken = localStorage.getItem('memberToken')
        if (!memberToken) {
            reloadNuxtApp({
                path: "/",
                ttl: 1000, // default 10000
            });
        }
        //console.log("gymsLoaded",gymsLoaded.value)
        const received = await getMemberProfile(memberToken,API_BASE_URL)

        //console.log("received",received.data)
        if (!received) {
            console.log('member token missing at MemberEdit1')
            localStorage.removeItem('memberToken') // Clear the token from localStorage
            navigateTo('/')
        } else if (received.value == '') {
            console.log('member token missing at MemberEdit1')
            localStorage.removeItem('memberToken') // Clear the token from localStorage
            navigateTo('/')
        } else {
            member.value = received // 
            
            selectedMembership.value = member.value.membership
            selectedMemberRanks.value = member.value.memberRanks
            console.log('received',selectedMemberRanks.value)
            if (member.value != null && member.value.photoUrl) {
                member_profile_picture.value = member.value.photoUrl
            } else {
                member_profile_picture.value = '../_nuxt/assets/img/blank_dp.png'
            }
            form.value = {
                ...form.value,
                ...member.value
            }
            //console.log("member value",  "/loginMember/"+ member.value.gymId)

        }
    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }
}

function revert() {
    form.value = {
        ...form.value,
        ...member.value
    }
}

onMounted(async () => {
    await nextTick();
    await loadMember();
});

const updateMember = async () => {
    error.value = ''; // Reset error message
    try {
        const memberToken = localStorage.getItem('memberToken'); // Use the member's token
        if (!memberToken) {
            reloadNuxtApp({
                path: "/loginMember/" + member.value.gymId,
                ttl: 1000, // default 10000
            });
            return;
        }

        const formData = new FormData();
       
        formData.append('gender', form.value.gender);
        formData.append('phoneNumber', form.value.phoneNumber);
        formData.append('secondaryPhoneNumber', form.value.secondaryPhoneNumber);
        formData.append('email', form.value.email);
        formData.append('secondaryEmail', form.value.secondaryEmail);
        formData.append('dateOfBirth', form.value.dateOfBirth);
        formData.append('clothingSize', form.value.clothingSize);
        formData.append('address', form.value.address);
        formData.append('address2', form.value.address2);
        formData.append('city', form.value.city);
        formData.append('state', form.value.state);
        formData.append('country', form.value.country);
        formData.append('postcode', form.value.postcode);
        formData.append('gymid', member.value.gymId);
        formData.append('notes', form.value.notes);

        if (state.file) {
            formData.append('profile_picture', state.file); // Ensure this matches the multer field
        }

        // Use $fetch instead of useFetch
        const response = await $fetch(`${config.public.API_BASE_URL}/member/update`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${memberToken}`,
            },
            body: formData,
        });

        // Handle the success response here, e.g., show a success message or update the member profile data
        alertTitle.value = 'Your details have been updated successfully';
        alertSubtitle.value = 'Your profile has been updated.';
        alertButton.value = "Great!";
        openDialog();

        // Optionally, update the local member profile data
        memberProfile.value = response.member;

    } catch (err) {
        alertTitle.value = 'Error updating member';
        alertSubtitle.value = err?.data?.error || err.message || 'An error occurred';
        alertButton.value = "Ok";
        openDialog();
        console.log('Error updating member', err);
        error.value = err?.data?.error || err.message || 'An error occurred';
    }
};

</script>
<template>

    <div class="grid gap-4 py-4 overflow-y-auto px-6">
        <div class="">
            <h3 class="font-bold font-bold text-3xl ">
                Profile for {{ member.firstName }} {{ member.lastName }}
            </h3>
            <h5 class="text-gray-400 text-sm italic">
               
                You can edit your information here
            </h5>
            <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
        </div>
        <div class="flex flex-col justify-between ">

            <form class="grid " @submit.prevent="updateMember">
                <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Personal Information
                </div>
                <div
                    class=" grid sm:grid-cols-12 grid-cols-1 lg:gap-6 md:gap-4 gap-2  pb-5 border p-6 rounded-md border-gray-400">
                    <div class="space-y-3 cursor-pointer items-center row-span-3 col-span-4 ">
                        <Label for="profile_picture">Logo/Profile Picture (click)</Label>
                        <div v-bind="getRootProps()" class="justify-center flex ">
                            <input id="profile_picture" v-bind="getInputProps()" />
                            <img class="rounded-full aspect-square max-w-[188px] " id="profile_picture"
                                :src=member_profile_picture />

                        </div>
                        <p class="text-xs text-gray-400 ">Click to upload a logo or profile picture (not
                            required).
                            Max:10mbs & only images</p>
                    </div>
                    <div class="space-y-2 col-span-6 sm:col-span-3">
                        <Label for="firstName">First Name</Label>
                        <Input id="firstName" disabled v-model="form.firstName" placeholder="" required />
                    </div>
                    <div class="space-y-2 col-span-6 sm:col-span-3">
                        <Label for="lastName">Last Name</Label>
                        <Input id="lastName" disabled v-model="form.lastName" placeholder="" required />
                    </div>
                    <div class="space-y-2 col-span-6 sm:col-span-2">
                        <Label for="gender">Gender</Label>

                        <Select v-model="form.gender">
                            <SelectTrigger class="">
                                <SelectValue placeholder="Select a gender" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>

                                    <SelectItem value="Male">
                                        <Icon class="cursor-pointer  align-middle" size="19" color="green"
                                            name="material-symbols:male" />
                                        Male
                                    </SelectItem>
                                    <SelectItem value="Female">
                                        <Icon class="cursor-pointer  align-middle" size="19" color="green"
                                            name="material-symbols:female" />
                                        Female
                                    </SelectItem>
                                    <SelectItem value="Other">
                                        Other
                                    </SelectItem>

                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <div class="space-y-2 col-span-6 sm:col-span-3">
                        <Label for="email">Email</Label>
                        <Input id="email" disabled v-model="form.email" placeholder="" required />
                    </div>
                    <div class="space-y-2 col-span-6 sm:col-span-3">
                        <Label for="secondaryEmail">Secondary Email</Label>
                        <Input id="secondaryEmail" v-model="form.secondaryEmail" placeholder="" />
                    </div>
                    <div class="space-y-2 col-span-6 sm:col-span-2">
                        <Label for="dateOfBirth">DOB</Label>
                        <Input id="dateOfBirth" v-model="form.dateOfBirth" placeholder="1990-01-01" required />

                    </div>
                    <div class="space-y-2 col-span-6 sm:col-span-3">
                        <Label for="phoneNumber">Phone Number</Label>
                        <Input id="phoneNumber" disabled v-model="form.phoneNumber" placeholder="" required />
                    </div>
                    <div class="space-y-2  col-span-6 sm:col-span-3">
                        <Label for="secondaryPhoneNumber">Secondary Number</Label>
                        <Input id="secondaryPhoneNumber" v-model="form.secondaryPhoneNumber" placeholder="" />
                    </div>


                    <div class="space-y-2 col-span-6 sm:col-span-2">
                        <Label for="clothingSize">Cloth Size</Label>
                        <Input id="clothingSize" v-model="form.clothingSize" placeholder="M" />
                    </div>
                </div>
                <div class="font-bold text-md top-[20px]  left-[15px] relative bg-white w-fit p-2">Address Information
                </div>
                <div class="mb-6  pb-5 border p-6 rounded-md border-gray-400">
                    <div class="grid sm:grid-cols-12 grid-cols-1  lg:gap-6 md:gap-4 gap-2   ">
                        <div class="space-y-2 col-span-1 sm:col-span-6">
                            <Label for="address">Address Line 1</Label>
                            <Input id="address" v-model="form.address" placeholder="" required />
                        </div>
                        <div class="space-y-2 col-span-1  sm:col-span-6">
                            <Label for="address2">Address Line 2</Label>
                            <Input id="address2" v-model="form.address2" placeholder="" />
                        </div>
                   
                        <div class="space-y-2 col-span-1 sm:col-span-3">
                            <Label for="city">City</Label>
                            <Input id="city" v-model="form.city" placeholder="" required />
                        </div>
                        <div class="space-y-2 col-span-1 sm:col-span-3">
                            <Label for="postcode">Postcode</Label>
                            <Input id="postcode" v-model="form.postcode" placeholder="" required />
                        </div>
                        <div class="space-y-2 row-span-2 col-span-1 sm:col-span-6 sm:order-1 order-2">
                            <Label for="post">Extra Notes</Label>
                            <Textarea v-model="form.notes" class="resize-y h-[128px]"
                                placeholder="Any notes for this member" />
                        </div>
                        <div class="space-y-2 col-span-1 sm:col-span-3 sm:order-2 order-1">
                            <Label for="state">State</Label>
                            <Input id="state" v-model="form.state" placeholder="" required />
                        </div>

                        <div class="space-y-2 col-span-1 sm:col-span-3 sm:order-2 order-1">
                            <Label for="country">Country</Label>
                            <select class="p-1 border rounded w-full" v-model="form.country">
                                <option v-for="country in sortedCountries" :key="country" :value="country">
                                    {{ country }}
                                </option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="grid sm:grid-cols-12 grid-cols-1 gap-6 ">
                    <div class="col-span-1 sm:col-span-12 flex w-full">
                        <Button class="ml-auto" type="submit">Save Changes</Button>
                        <Button class="ml-2" @click="revert()">
                            <Icon name="material-symbols:cycle-rounded" size="20" class="mr-2" /> Revert
                        </Button>
                    </div>

                    <div v-if="selectedMembership" class="col-span-1 sm:col-span-12 border p-2 rounded-lg border-4"
                        :style="{ borderColor: selectedMembership.membershipColor }">
                        <h3 class="text-lg font-bold p-2 w-auto rounded-md text-white flex items-center"
                            :style="{ backgroundColor: membershipBackgroundColor }">
                            <img v-if="selectedMembership.membershipPictureUrl"
                                :src="selectedMembership.membershipPictureUrl"
                                class="rounded-full aspect-square max-w-[28px] max-h-[28px] mr-2" />
                            <div>
                                {{ selectedMembership.membershipName }} <span class="text-sm font-normal italic "> {{
                                    formatPaymentStructureType(selectedMembership.paymentStructureType) }}
                                </span>
                            </div>
                        </h3>
                        <div class="grid md:grid-cols-8 grid-cols-4">
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:alarm-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium">Type <br>
                                    <span class="font-normal text-sm">{{
                                        selectedMembership.membershipDurationType }}
                                    </span>
                                </p>
                            </div>
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:calendar-month-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium">
                                    Duration <br />
                                    <span class="font-normal text-sm">{{ membershipDurationText }}</span>
                                </p>
                            </div>
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:attach-money-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium">
                                    Amount <br />
                                    <span class="font-normal text-sm">${{
                                        selectedMembership.membershipPaymentAmount
                                        }}</span>
                                </p>
                            </div>
                            <div class="col-span-4 md:col-span-2 p-2 flex items-center">
                                <Icon class="mr-2 min-w-6" size="25" name="material-symbols:local-drink-rounded"
                                    :style="{ color: selectedMembership.membershipColor }" />
                                <p class="font-medium text-xs">
                                    Sign-up fee <span class="font-normal text-sm">${{
                                        selectedMembership.membershipPaymentSignupFee }}</span> <br>
                                    Late fee <span class="font-normal text-sm">${{
                                        selectedMembership.membershipPaymentLateFee }}</span>
                                </p>
                            </div>
                            <div class="md:col-span-8 col-span-4 p-2 w-content items-center ">
                                <div v-for="program in selectedMembership.programs" :key="program.programId">
                                    <div class="font-normal text-sm text-white p-2 rounded-md float-left m-1" :style="{
                                        backgroundColor:
                                            program.programColor === '' ? '#333333' : program.programColor,
                                    }">{{ program.programName }}</div>
                                </div>
                            </div>
                        </div>
                        <!-- Display other membership details as needed -->
                    </div>
                    <div v-else class="col-span-1 sm:col-span-12 border p-2 rounded-lg border-4 font-semibold text-gray-700">
                        No Membership Yet
                    </div>

                    <div
                        class="gap-4 border p-1 md:p-6 rounded-md rounded-lg border-4 space-y-4 md:space-y-2 text-sm col-span-1 sm:col-span-12 md:bg-white bg-gray-200">
                        <!-- Header Row -->
                        <div class="md:grid-cols-6 grid-cols-4 gap-4 font-medium md:grid hidden">
                            <div class="col-span-1">Program</div>
                            <div class="col-span-1 md:col-span-2 ">Rank</div>
                            <div class="col-span-1 md:col-span-2">Display</div>

                        </div>

                        <!-- Program Rows -->
                        <div v-for="rank in selectedMemberRanks" :key="rank.rankId"
                            class="grid md:grid-cols-6 grid-cols-1 gap-4 items-center md:border-0 border p-2 rounded-md bg-white ">
                            <!-- Program Name -->

                            <div class="col-span-1 text-white p-2 rounded-md text-center" :style="{
                                backgroundColor:
                                    rank.rank.program?.programColor === '' ? '#333333' : rank.rank.program?.programColor,
                            }">{{ rank.rank.program?.programName }}</div>

                            <!-- Rank Dropdown -->
                            <div class="col-span-1 md:col-span-2  p-2 border rounded-md">

                                {{ rank.rank.name }}

                            </div>
                            <div class="col-span-1  h-full w-full flex items-center">
                                <div class="col-span-1 h-full w-full flex items-center">
                                    <div v-if="rank.rank.program?.secondaryColorPlacement == 'none' || rank.rank.program?.secondaryColorPlacement == null"
                                        class=" flex items-center w-full min-h-[20px] border-black border-solid border-2"
                                        :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                        <div v-for="n in rank.rank.level" :key="n"
                                            class="w-1/12 max-w-[7px] min-h-[20px] ml-1"
                                            :style="{ backgroundColor: rank.rank.levelColor }">
                                        </div>

                                    </div>
                                    <div class=" w-full self-center"
                                        v-if="rank.rank.program?.secondaryColorPlacement == 'bottom'">
                                        <div class="  w-full h-[10px] flex  border-black  border-solid border-l-2 border-r-2 border-t-2 "
                                            :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                            <div v-for="n in rank.rank.level" :key="n"
                                                class="w-1/12 max-w-[7px] h-[9px] ml-1"
                                                :style="{ backgroundColor: rank.rank.levelColor }">
                                            </div>

                                        </div>
                                        <div class="w-full h-[10px] self-center flex border-black border-black border-solid  border-l-2 border-r-2 border-b-2"
                                            :style="{ backgroundColor: rank.rank.secondaryColor === 'noColor' ? rank.rank.color : rank.rank.secondaryColor }">
                                            <div v-for="n in rank.rank.level" :key="n"
                                                class="w-1/12 max-w-[7px] h-[8px] ml-1"
                                                :style="{ backgroundColor: rank.rank.levelColor }">
                                            </div>

                                        </div>
                                    </div>
                                    <div class="w-full self-center"
                                        v-if="rank.rank.program?.secondaryColorPlacement == 'middle'">
                                        <div class="  w-full h-[7px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                                            :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                            <div v-for="n in rank.rank.level" :key="n"
                                                class="w-1/12 max-w-[7px] h-[6px] ml-1"
                                                :style="{ backgroundColor: rank.rank.levelColor }">
                                            </div>

                                        </div>
                                        <div class="w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2"
                                            :style="{ backgroundColor: rank.rank.secondaryColor === 'noColor' ? rank.rank.color : rank.rank.secondaryColor }">
                                            <div v-for="n in rank.rank.level" :key="n"
                                                class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                                :style="{ backgroundColor: rank.rank.levelColor }">
                                            </div>

                                        </div>
                                        <div class="w-full h-[7px] self-center  flex border-black border-solid border-l-2 border-r-2 border-b-2"
                                            :style="{ backgroundColor: rank.rank.color === 'noColor' ? 'transparent' : rank.rank.color }">
                                            <div v-for="n in rank.rank.level" :key="n"
                                                class="w-1/12 max-w-[7px] h-[5px] ml-1"
                                                :style="{ backgroundColor: rank.rank.levelColor }">
                                            </div>

                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Reset Button -->

                        </div>
                    </div>
                </div>
            </form>

        </div>
        <div class="space-y-2 col-span-1 text-gray-500 text-sm">
            ID: {{ member.memberId }} / Code: {{ member.code }} / Joined Date:
            {{
                member.joinDate }}
        </div>
    </div>
    <AlertDialog :open="messageOpen">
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