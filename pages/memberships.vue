<script setup>
const loading = ref(false)
import Topbar, { } from '@/components/Topbar';
import { fetchGymsInfo } from '~/utils/getGyms'
import { ref, nextTick } from 'vue'
import { fetchMemberships } from '@/utils/membershipUtils.js'
import draggable from 'vuedraggable'
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const error = ref('')
const selectedGym = ref(null) // To store the selected gym object
const selectedMemberships = ref(null)
const gyms = ref('')
const memberships = ref('')
const isOpen = ref(false)
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const router = useRouter();
const profile_picture = ref('../_nuxt/assets/img/blank_dp.png');
const programs = ref('')
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL
const setSelectedMembership = useState('selectedMembership');

const editMembership = (membership) => {
    setSelectedMembership.value = membership;
    navigateTo('/editMembership');
};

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

    reloadNuxtApp({
        path: "/addGym",
        ttl: 1000, // default 10000
    });

    closeDialog()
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
        //console.log("received", received)

        if (!received.success) {
            localStorage.removeItem('token') // Clear the token from localStorage
            router.push('/login')
        } else if (received.data == '') {
            router.push('/addGym')
        } else {
            gyms.value = received.data
            selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)
            //console.log("here", gyms.value)
        }
    } catch (err) {
        error.value = err.message
        console.log("err", error.value)
    }

}

onMounted(async () => {
    if (selected.value == '0') {
        reloadNuxtApp({
            path: "/dashboard",
            ttl: 1000, // default 10000
        });
    }
    const token = localStorage.getItem('token')
    if (!token) {
        reloadNuxtApp({
            path: "/login",
            ttl: 1000, // default 10000S
        });
    }
    const { success, data } = await fetchMemberships(token)
    await nextTick()
    await loadGym()
    watch(selected, (newValue) => {
        //console.log('selected',selected.value)
        //console.log("gyms value",gyms.value)
        if (selected.value == 'a') {
            gymsLoaded.value = false // Set the flag to true once gyms are loaded
        } else if (selected.value == 0) {
            gymsLoaded.value = false
        } else {
            if (gyms.value != null) {
                //console.log("here too",gyms.value )
                selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
                gymsLoaded.value = true
            }
            if (success) {
                //console.log('testa',data)


                selectedMemberships.value = data.memberships.filter(membership => membership.gym.gymId == selected.value)
                //console.log('teatsd', selectedMemberships)
                //console.log('d', selectedInstructors.value)
            } else {
                console.error('Failed to load instructors');
            }
        }
        // console.log('selectedGym', selectedGym.value)
    }, { immediate: true })

})

const deleteMembership = async (membershipId) => {
    const confirmed = confirm("Are you sure you want to delete this membership?");
    if (!confirmed) return;

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        const response = await fetch(`${config.public.API_BASE_URL}/membership/${membershipId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to delete the membership');
        }

        // Reload the programs after successful deletion
        selectedMemberships.value = selectedMemberships.value.filter(membership => membership.membershipId !== membershipId);
        alert('Membership deleted successfully!');
    } catch (err) {
        error.value = err.message;
        alert('Error deleting membership: ' + err.message);
    }
};

function capitalize(str) {
    if (typeof str !== 'string' || str.length === 0) {
        return '';
    }
    return str.charAt(0).toUpperCase() + str.slice(1);
}

const membershipGridDisplayMode = ref(false)
const membershipsList = ref([])

// initialize membershipsList from your fetched data...
watch(() => selectedMemberships.value, v => {
    membershipsList.value = Array.isArray(v) ? [...v] : []
}, { immediate: true })

async function onMembershipDragEnd() {
    const gymId = selected.value
    const orderPayload = membershipsList.value.map((m, idx) => ({
        gymId,
        membershipId: m.membershipId,
        sortOrder: idx
    }))
    const token = localStorage.getItem('token')
    const { success, message } = await saveMembershipOrderByUser(
        token,
        API_BASE_URL,
        orderPayload
    )
    if (!success) alert(`Failed to save order: ${message}`)
    else alert('Membership order saved!')
}

function handleDisplayMode(val) {
    membershipGridDisplayMode.value = val
}
</script>
<template>
    <div v-if="gymsLoaded">
        <header class=" pb-2 flex">

            <div>
                <h1 class="font-bold font-bold text-xl md:text-3xl capitalize">Memberships for {{ selectedGym.name }}


                </h1>
                <h5 class="text-gray-400 text-sm italic">Here are all the memberships under this place which can be
                    allocated to its members</h5>
            </div>
        </header>
        <main v-if="gymsLoaded">
            <!-- toggle + “Add Membership” action -->
            <header class="pb-2 flex flex-col gap-2">
                <div class="flex items-center gap-2">
                    <a href="/addMembership"
                        class="text-white bg-green-800 p-2 hover:bg-green-900 flex items-center rounded-lg">
                        <Icon name="material-symbols:add-circle-rounded" size="24" /> New Membership
                    </a>
                    <div class="rounded-lg border flex items-center gap-2 text-sm p-2 border-gray-300">
                        <Label for="display-mode">Toggle Display Mode</Label>
                        <Switch :checked="membershipGridDisplayMode" @update:checked="handleDisplayMode"
                            id="display-mode" />
                    </div>
                </div>
            </header>

            <!-- GRID CARD MODE -->
            <div v-if="membershipGridDisplayMode">
                <draggable v-model="membershipsList" @end="onMembershipDragEnd" item-key="membershipId"
                    class="sm:columns-2 lg:columns-3 2xl:columns-4 gap-4">
                    <template #item="{ element: m }">
                        <div class="mb-4 break-inside-avoid">
                            <Card class="relative flex flex-col bg-gray-100 shadow-none border-none">
                                <!-- 1) drag badge -->
                                <div
                                    class="absolute z-50 top-2 right-2 flex items-center space-x-1 bg-green-800 text-white text-xs font-semibold px-2 py-1 rounded cursor-move">
                                    <Icon name="material-symbols:drag-indicator" size="12" /> Drag Order
                                </div>

                                <!-- 2) picture + color ribbon -->
                                <div class="relative ">
                                    <img class="w-full object-cover h-36 rounded-t-lg"
                                        :src="m.membershipPictureUrl || profile_picture" alt="Membership" />
                                    <span class="block h-1 w-full"
                                        :style="{ background: m.membershipColor || 'transparent' }"></span>
                                </div>

                                <!-- 3) details -->
                                <div class="p-4 space-y-1 text-sm text-gray-700">
                                    <h2 class="font-semibold text-lg">{{ m.membershipName }}</h2>
                                    <p>Type: <strong>{{ capitalize(m.membershipType) }}</strong></p>
                                    <p>Structure: <strong>{{
                                        m.paymentStructureType === 'one' ? 'One off'
                                            : m.paymentStructureType === 'sub' ? 'Subscription'
                                                : m.paymentStructureType === 'per' ? 'Per session'
                                                    : m.paymentStructureType
                                    }}</strong></p>
                                    <h2 class="font-semibold text-lg ">Programs: </h2>
                                    <div class="mt-2 flex flex-wrap gap-2">
                                        <template v-for="program in m.programs" :key="program.programId">
                                            <span class="text-sm text-white p-1 rounded break-words"
                                                :style="{ backgroundColor: program.programColor || 'transparent' }">
                                                {{ program.programName }}
                                            </span>
                                        </template>
                                    </div>
                                    <h2 class="font-semibold text-lg ">Duration: <span
                                            class="text-gray-500 font-normal text-sm">{{
                                                capitalize(m.membershipDurationType) }}</span> </h2>
                                    <p>Total Members: <strong>{{ m.totalMembers }}</strong></p>
                                    <p>
                                        Max Capacity:
                                        <strong>
                                            {{ m.membershipDurationEnrolmentCapacity === 0
                                                ? 'No limit'
                                                : m.membershipDurationEnrolmentCapacity }}
                                        </strong>
                                    </p>


                                </div>

                                <!-- 4) action buttons -->
                                <div class="absolute bottom-2 right-2 flex space-x-2">
                                    <div class="rounded-full p-1 bg-green-800 flex items-center justify-center">
                                        <Icon @click="editMembership(m)" name="material-symbols:edit-note" size="17"
                                            class="text-white" />
                                    </div>
                                    <div class="rounded-full p-1 bg-red-800 flex items-center justify-center">
                                        <Icon @click="deleteMembership(m.membershipId)" name="material-symbols:delete"
                                            size="17" class="text-white" />
                                    </div>
                                </div>
                            </Card>
                        </div>
                    </template>
                </draggable>
            </div>

            <div v-else>
                <draggable v-model="membershipsList" @end="onMembershipDragEnd" item-key="membershipId"
                    class="mt-4 space-y-4">
                    <template #item="{ element: membership }">
                        <div class="p-2 border rounded-l-full  bg-white grid grid-cols-1 md:grid-cols-5 space-y-4 md:space-y-0 "
                            :style="{
                                background:
                                    (membership.membershipColor === 'noColor' || !membership.membershipColor)
                                        ? 'black'
                                        : membership.membershipColor
                            }">

                            <div class="col-span-1 flex justify-left md:justify-left items-center">
                                <div class="max-w-[140px] max-h-[140px] rounded-full aspect-square p-1 border-white ">
                                    <img class="aspect-square rounded-full p-0 object-cover"
                                        :src="membership.membershipPictureUrl || profile_picture"
                                        alt="Membership Picture" />
                                </div>
                            </div>

                            <!-- Membership Details -->
                            <div class="col-span-1 flex text-bottom flex-col">
                                <h2 class="font-semibold text-lg text-white ">{{ membership.membershipName }}
                                </h2>
                                <p class="text-sm text-gray-200 font-light">Type: <span
                                        class="text-gray-200 font-bold">{{
                                            capitalize(membership.membershipType) }}</span></p>
                                <p class="text-gray-200 text-sm font-light">Structure: <span
                                        class="text-gray-200 font-bold">
                                        {{
                                            membership.paymentStructureType === 'one' ? 'One off' :
                                                membership.paymentStructureType === 'sub' ? 'Subscription' :
                                                    membership.paymentStructureType === 'per' ? 'Per session' :
                                                        membership.paymentStructureType
                                        }}</span></p>
                                <p class="text-sm text-gray-200 font-light">Price: <span
                                        class="text-gray-200 font-bold">${{
                                            (membership.membershipPaymentAmount) }}</span><span class="font-semibold"
                                        v-if="membership.paymentStructureType === 'sub'">/{{
                                            membership.membershipPaymentPeriod
                                        }} {{ membership.membershipPaymentPeriodType }}</span></p>
                                <p class="text-sm text-gray-200 font-light">Sign-up Fee: <span
                                        class="text-gray-200 font-bold">${{
                                            (membership.membershipPaymentSignupFee) }}</span></p>
                                <p class="text-sm text-gray-200 font-light">Late Fee: <span
                                        class="text-gray-200 font-bold">${{
                                            (membership.membershipPaymentLateFee) }}</span></p>
                            </div>

                            <div class="col-span-1 flex text-bottom flex-col">
                                <h2 class="font-semibold text-lg text-white ">Duration: <span
                                        class="text-gray-200 font-normal text-sm">{{
                                            capitalize(membership.membershipDurationType) }}</span> </h2>

                                <div v-if="membership.membershipDurationType == 'duration'">
                                    <p class="text-sm text-gray-200 font-light">
                                        Period for: <span class="text-gray-200 font-bold">{{
                                            (membership.membershipDuration) }}</span> <span
                                            class="text-gray-200 font-bold">{{
                                                (membership.membershipDurationPeriod) }}</span>
                                    </p>
                                    <p class="text-sm text-gray-200 font-light">
                                        At end: <span class="text-gray-200 font-bold">{{
                                            capitalize(membership.membershipDurationEndOfTerm) }}</span>
                                    </p>
                                    <p class="text-sm text-gray-200 font-light">
                                        Cancellation Fee: <span class="text-gray-200 font-bold">${{
                                            (membership.membershipDurationCancellationFee) }}</span>
                                    </p>
                                </div>
                                <div v-else-if="membership.membershipDurationType == 'seasonal'">
                                    <p class="text-sm text-gray-200 font-light">
                                        Start Date: <span class="text-gray-200 font-bold">{{
                                            (membership.membershipDurationSeasonalStartDate) }}</span>
                                    </p>
                                    <p class="text-sm text-gray-200 font-light">
                                        End Date: <span class="text-gray-200 font-bold">{{
                                            (membership.membershipDurationSeasonalEndDate) }}</span>
                                    </p>
                                    <p v-if="membership.membershipDurationEnrolmentFlag == true"
                                        class="text-sm text-gray-200 font-light">
                                        Enrolment Start: <span class="text-gray-200 font-bold">{{
                                            (membership.membershipDurationSeasonalEnrolmentStartDate) }}</span>
                                    </p>
                                    <p v-else class="text-sm text-gray-200 font-light">
                                        No Enrolment Start Date
                                    </p>
                                    <p v-if="membership.membershipDurationEnrolmentFlag == true"
                                        class="text-sm text-gray-200 font-light">
                                        Enrolment End: <span class="text-gray-200 font-bold">{{
                                            (membership.membershipDurationSeasonalEnrolmentEndDate) }}</span>
                                    </p>
                                    <p v-else class="text-sm text-gray-200 font-light">
                                        No Enrolment End Date
                                    </p>
                                    <p class="text-sm text-gray-200 font-light">
                                        Cancellation Fee: <span class="text-gray-200 font-bold">${{
                                            (membership.membershipDurationCancellationFee) }}</span>
                                    </p>
                                </div>
                                <p v-else-if="membership.membershipDurationType == 'ongoing'"
                                    class="text-sm text-gray-200 font-light">
                                    This membership is ongoing and will not have an end
                                    date or period <span class="text-gray-200 font-bold"></span></p>
                            </div>

                            <div class="col-span-1 flex text-bottom flex-col">
                                <h2 class="font-semibold text-lg text-white ">Session</h2>
                                <p class="text-sm text-gray-200 font-light">Limit Days: <span
                                        class="text-gray-200 font-bold">{{

                                            membership.membershipAccessDaysType === 'noSat'
                                                ? 'Except Saturday'
                                                : capitalize(membership.membershipAccessDaysType)
                                        }}</span></p>
                                <p class="text-gray-200 text-sm font-light"
                                    v-if="membership.membershipAccessSessionsType == 'unlimited'">Limit Sessions: <span
                                        class="text-gray-200 font-bold">
                                        {{
                                            membership.membershipAccessSessionsType
                                        }}</span></p>
                                <p class="text-gray-200 text-sm font-light"
                                    v-else-if="membership.membershipAccessSessionsType == 'limited'">Limit Sessions:
                                    <span class="text-gray-200 font-bold">
                                        {{
                                            membership.membershipAccessSessionsAmount
                                        }}
                                        {{
                                            membership.membershipAccessSessionsPeriodType
                                        }}(s)</span>
                                </p>

                                <p class="text-gray-200 text-sm font-light"
                                    v-if="membership.membershipDurationEnrolmentCapacityFlag == true">Members Enrolled:
                                    <span class="text-gray-200 font-bold">
                                        {{ membership.totalMembers }}
                                    </span>
                                </p>
                                <p class="text-gray-200 text-sm font-light"
                                    v-if="membership.membershipDurationEnrolmentCapacityFlag == true">Max Capacity:
                                    <span class="text-gray-200 font-bold">
                                        {{
                                            membership.membershipDurationEnrolmentCapacity
                                        }}
                                    </span>
                                </p>

                            </div>

                            <!-- Associated Programs -->
                            <div class="col-span-1 overflow-hidden flex flex-col relative">
                                <h2 class="font-semibold text-lg text-white ">Programs</h2>

                                <div v-for="program in membership.programs" :key="program.programId"
                                    class="text-sm text-white  overflow-hidden">
                                    {{ program.programName }}
                                </div>

                                <div class="z-50 absolute top-1 right-1 flex items-center space-x-1 bg-white text-green-800 text-[10px] font-semibold px-2 py-1 rounded cursor-move"
                                    title="Drag to reorder">
                                    <Icon name="material-symbols:drag-indicator" size="12" />
                                    <span>Drag Order</span>
                                </div>

                                <div class="md:col-span-5 mt-auto col-span-1 justify-right  flex">
                                    <div class="ml-auto flex flex-row gap-2">
                                        <div class="rounded-full p-1 bg-white flex items-center justify-center">
                                            <Icon @click="editMembership(membership)"
                                                class="z-50 cursor-pointer text-bottom text-green-800 hover:bg-green-500"
                                                size="20" name="material-symbols:edit-note" />
                                        </div>
                                        <div class="rounded-full p-1 bg-white flex items-center justify-center">
                                            <Icon @click="deleteMembership(membership.membershipId)"
                                                class="z-50 cursor-pointer text-bottom hover:bg-red-600 bg-red-800"
                                                size="20" name="material-symbols:delete-forever" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Action Buttons -->
                        </div>
                    </template>
                </draggable>
            </div>

        </main>
        <Footer />
    </div>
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