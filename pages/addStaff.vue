<script setup>
// 1) IMPORT what you need
import { ref, onMounted, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { addStaffByUser } from '~/utils/staffUtils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from '@/components/ui/select';
// 2) DECLARE REFS
const config = useRuntimeConfig()
const error = ref('')
const gymsLoaded = ref(false)
const selectedGym = ref(null)
const gyms = ref('')
const thisGymInstructors = ref('')
const API_BASE_URL = config.public.API_BASE_URL;
// If you're using pinia or nuxt, or some global store, this might be how you track the selected gym ID:
const selected = useState('selected')
const allStaffEmails = ref('')
const thisGymEmails = ref('')
const userInfo = ref('')
// 3) Basic router usage if needed
const router = useRouter()
const form = reactive({
  instructorId: '',
  staffType: '', staffName: '', staffEmail: '', staffPhone: '', invited: true, gymId: selected.value,
  staffAccessGymEdit: true, staffAccessPrograms: true, staffAccessMemberships: true, staffAccessInstructors: true,
  staffAccessDocuments: true, staffAccessMessages: true, staffAccessMail: true, staffAccessEditTimetable: true, staffAccessMemberDetails: true,
  staffAccessBillingPaymentList: true, staffAccessBillingEditPayments: true, staffAccessBillingSettings: true, staffAccessMemberFreezeMembership: true, staffAccessMemberExtendMembership: true, staffAccessMemberCancelMembership: true,
  staffAccessMembersViewMembers: true, staffAccessMembersEditMembers: true, staffAccessMembersCheckIn: true, staffAccessMembersBilling: true, staffAutomaticPaymentFlag: false, staffInstructorPayAutoCalculate: false,
  staffAccessStaff: true, staffCheckInCode: String(Math.floor(1000 + Math.random() * 9000)), staffPayrollRate: 0, staffPayrollPeriod: 'hourly', staffPayrollDefaultUnits: 20,
});

const handleGymEditChange = (checked) => { form.staffAccessGymEdit = checked }
const handleInstructorsChange = (checked) => { form.staffAccessInstructors = checked }
const handleProgramsChange = (checked) => { form.staffAccessPrograms = checked }
const handleMembershipsChange = (checked) => { form.staffAccessMemberships = checked }
const handleDocumentsChange = (checked) => { form.staffAccessDocuments = checked }
const handleMessagesChange = (checked) => { form.staffAccessMessages = checked }
const handleMailChange = (checked) => { form.staffAccessMail = checked }
const handleTimetableChange = (checked) => { form.staffAccessEditTimetable = checked }
const handleViewPaymentsChange = (checked) => { form.staffAccessBillingPaymentList = checked }
const handleEditPaymentsChange = (checked) => { form.staffAccessBillingEditPayments = checked }
const handleBillingSettingsChange = (checked) => { form.staffAccessBillingSettings = checked }
const handleViewMembersChange = (checked) => { form.staffAccessMembersViewMembers = checked }
const handleEditMembersChange = (checked) => { form.staffAccessMembersEditMembers = checked }
const handleSendEmailInvitation = (checked) => { form.invited = checked }
const handleCheckInChange = (checked) => { form.staffAccessMembersCheckIn = checked }
const handleViewInvoicesChange = (checked) => { form.staffAccessMembersBilling = checked }
const handleStaffMgmtChange = (checked) => { form.staffAccessStaff = checked }
const handleMemberDetailsChange = (checked) => { form.staffAccessMemberDetails = checked }
const handleFreezeMembershipChange = (checked) => { form.staffAccessMemberFreezeMembership = checked }
const handleExtendMembershipChange = (checked) => { form.staffAccessMemberExtendMembership = checked }
const handleCancelMembershipChange = (checked) => { form.staffAccessMemberCancelMembership = checked }
const handleStaffAutomaticPaymentChange = (checked) => { form.staffAutomaticPaymentFlag = checked }
const handleInstructorAutomaticCalculation = (checked) => { form.staffInstructorPayAutoCalculate = checked }

const instructors = ref([]);

const loadingOpen = ref(false)
const loading = async (state) => {
  loadingOpen.value = state

  if (state) {
    await new Promise(resolve => setTimeout(resolve, 20)); // Simulate loading delay
  }
}
// 4) The load function (fetch data, set references, handle errors)
async function loadGym() {
  error.value = '' // clear any previous error

  try {
    const token = localStorage.getItem('token')
    if (!token) {
      // handle token missing logic, e.g. redirect to login
      // router.push('/login')
      return
    }
    const [
      received,
      receivedStaffEmails,
      receivedInstructors,
      receivedUser
    ] = await Promise.all([
      fetchGymsInfo(token),
      fetchStaffEmailByUser(token, API_BASE_URL),
      fetchInstructors(token),
      fetchUserInfo(token, API_BASE_URL)
    ]);



    if (!received.success) {
      // handle error, e.g. clear token, redirect
      localStorage.removeItem('token')
      router.push('/login')
      return
    }

    // If successful, store in refs
    gyms.value = received.data
    allStaffEmails.value = receivedStaffEmails.data.emails
    userInfo.value = receivedUser.data
    instructors.value = receivedInstructors.data.instructors
    // For demonstration, find the selected gym
    // (assuming selected.value is a gymId, e.g. number/string)\
    //console.log('instructors', instructors)
    thisGymEmails.value = allStaffEmails.value.filter(email => email.gymId == selected.value)
    thisGymInstructors.value = instructors.value.filter(instructor => instructor.gymId == selected.value)
    selectedGym.value = gyms.value.find(gym => gym.gymId == selected.value)
    //console.log('selectedGym', selectedGym)
    gymsLoaded.value = true
  } catch (err) {
    error.value = err.message || 'An error occurred'
    console.error('Error loading gyms:', err)
  }
}

// 5) On mounted, load data once
onMounted(async () => {

  await loadGym()

})

// 6) Watch for changes in selected; re-find the gym or re-load if needed
watch(selected, (newValue) => {
  // If you only need to re-find from existing gyms:
  if (gyms.value) {
    selectedGym.value = gyms.value.find(gym => gym.gymId == newValue)
    thisGymInstructors.value = instructors.value.filter(instructor => instructor.gymId == selected.value)
    thisGymEmails.value = allStaffEmails.value.filter(email => email.gymId == selected.value)
  }
  // If you want to fully re-fetch:
  // loadGym()
})
watch(() => form.staffType, (newType) => {

  if (newType === 'instructor') {
    form.staffName = ''
  } else {
    form.instructorId = ''
    form.staffPayrollPeriod = 'hourly'
  }
  if (newType === 'instructor' && !instructors.value.length) {
    alert('Please create an instructor on the Instructors page first.');
    form.staffType = 'manager';
  }
});

async function submitForm() {
  // 1) Ensure a staffType is chosen
  if (userInfo.value?.subscription?.plan?.name === 'Fresh') {
    alert('Sorry, you don’t have permission to add staff members. Please upgrade your account.');
    router.push('/accountUpgrade');
    return;
  }


  await loading(true);
  if (!form.staffType) {
    error.value = 'Please select a Staff Type.';
    return;
  }

  // 2) If it’s an instructor, ensure one is selected
  if (form.staffType === 'instructor') {
    if (!form.instructorId) {
      error.value = 'Please select an instructor.';
      return;
    }
    const inst = thisGymInstructors.value.find(i => i.instructorId === form.instructorId);
    if (inst) {
      form.staffName = `${inst.instructorFirstName} ${inst.instructorLastName}`;
    }
  }

  // 3) Check for duplicate staffEmail in same gym
  const emailExists = thisGymEmails.value.some(e =>
    e.staffEmail.toLowerCase() === form.staffEmail.toLowerCase()
  );

  if (emailExists) {
    error.value = 'This email already exists in the selected gym.';
    await loading(false);
    return;
  }

  try {
    const token = localStorage.getItem('token');
    const payload = { ...form, gymId: selected.value };

    const res = await addStaffByUser(token, API_BASE_URL, payload);
    if (res.success) {
      alert('Staff created successfully!');
      navigateTo("/staffs");
    } else {
      throw new Error(res.message || 'Failed to create staff');
    }
    await loading(false);
  } catch (err) {

    error.value = err.message;
    alert(error.value )
    await loading(false);
  }
}

function cancelAddStaff() {
  navigateTo('/staffs')
}
</script>
<template>
  <div v-if="loadingOpen"
    class="z-50 fixed top-1 left-1 w-[100vw] h-[100vh] bg-gray-500 bg-opacity-70 flex items-center justify-center">
    <Icon class="z-50 cursor-pointer text-bottom text-white animate-spin" size="200"
      name="material-symbols:circles-ext-outline" />

  </div>

  <div v-if="gymsLoaded">

    <Card class="">
      <CardHeader class="pb-3 p-3">
        <CardTitle class="flex items-center">
          <span class="w-full bg-green-800 rounded-md p-2 text-white">
            Add Staff<br>
            <span class=" font-normal text-sm">Add a staff to {{ selectedGym?.name }}</span>
          </span>


        </CardTitle>
      </CardHeader>

      <CardContent>
        <form @submit.prevent="submitForm" class="">
          <!-- Staff Basic Info -->
          <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Staff Basic Info
          </div>
          <div
            class="grid sm:grid-cols-2 xl:grid-cols-4 xxl:grid-cols-8 grid-cols-1 gap-4 rounded-md border p-6 border-gray-400">

            <div>
              <Label for="staff-type">Type</Label>
              <select id="staff-type" v-model="form.staffType"
                class=" block w-full border border-gray-300 rounded-md text-sm p-2">
                <option disabled value="">Select type</option>
                <option value="manager">Manager</option>
                <option value="instructor">Instructor</option>
                <option value="member">Staff</option>
              </select>
            </div>
            <div>
              <Label for="staff-name">Name</Label>
              <!-- If instructor and instructors exist, show dropdown, else regular input -->
              <div v-if="form.staffType === 'instructor'">
                <div v-if="thisGymInstructors.length">
                  <select id="staff-name" v-model="form.instructorId"
                    class="block w-full border border-gray-300 text-sm rounded-md p-2">
                    <option disabled value="">Select instructor</option>
                    <option v-for="inst in thisGymInstructors" :key="inst.instructorId" :value="inst.instructorId">
                      {{ inst.instructorFirstName }} {{ inst.instructorLastName }}
                    </option>
                  </select>
                </div>
                <div v-else class="flex text-sm items-center  text-green-800 font-semibold">
                  <NuxtLink to="/addInstructor" class="flex items-center underline">Click to create instructor first
                  </NuxtLink>
                  <!-- No instructors available -->
                </div>
              </div>
              <div v-else>
                <Input id="staff-name" v-model="form.staffName" required />
              </div>
            </div>
            <div>
              <Label for="staff-email">Email</Label>
              <Input id="staff-email" type="email" v-model="form.staffEmail" required />
              <div class="flex items-center space-x-2 mt-1">
                <Switch :checked="form.invited" id="staff-invited" @update:checked="handleSendEmailInvitation"/>
                <Label for="staff-invited">send email invitation?</Label>
              </div>
            </div>
            <div>
              <Label for="staff-phone">Phone</Label>
              <Input id="staff-phone" v-model="form.staffPhone" />
            </div>

          </div>

          <!-- Link to Instructor if available -->
          <div v-if="instructors.length && form.type === 'instructor'" class="grid grid-cols-1 gap-4">
            <div class="flex items-center space-x-2">
              <Switch v-model="form.linkInstructor" id="link-instructor" />
              <Label for="link-instructor">Link to existing instructor?</Label>
            </div>
            <div v-if="form.linkInstructor">
              <Label for="instructor-select">Instructor</Label>
              <Select v-model="form.instructorId" id="instructor-select">
                <SelectTrigger>
                  <SelectValue placeholder="Select instructor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem v-for="inst in instructors" :key="inst.instructorId" :value="inst.instructorId">
                      {{ inst.name }}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <!-- Access Flags -->
          <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Category Access
          </div>
          <div
            class="grid sm:grid-cols-2 xl:grid-cols-4 xxl:grid-cols-8 grid-cols-1 gap-4 rounded-md border p-6 border-gray-400">



            <div class="flex items-left flex-col ">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="gym-edit">Edit Gym</Label>
                <Switch :checked="form.staffAccessGymEdit" @update:checked="handleGymEditChange" id="gym-edit"
                  class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">Allow the staff to edit gym information</p>
            </div>





            <div class="flex items-left flex-col">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="instructors">Instructors Page</Label>
                <Switch :checked="form.staffAccessInstructors" @update:checked="handleInstructorsChange"
                  id="instructors" class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Allow the staff to add, edit and delete instructors
              </p>
            </div>
            <div class="flex items-left flex-col ">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="programs">Programs Page</Label>
                <Switch :checked="form.staffAccessPrograms" @update:checked="handleProgramsChange" id="programs"
                  class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Allow the staff to add, edit and delete programs
              </p>
            </div>
            <div class="flex items-left flex-col">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="memberships">Memberships Page</Label>
                <Switch :checked="form.staffAccessMemberships" @update:checked="handleMembershipsChange"
                  id="memberships" class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Allow the staff to add, edit and delete memberships
              </p>
            </div>

            <!-- Documents Page -->
            <div class="flex items-left flex-col">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="documents">Documents Page</Label>
                <Switch :checked="form.staffAccessDocuments" @update:checked="handleDocumentsChange" id="documents"
                  class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Allow the staff to add, edit and delete documents
              </p>
            </div>

            <!-- Messages Page -->
            <div class="flex items-left flex-col">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="messages">Messages Page</Label>
                <Switch :checked="form.staffAccessMessages" @update:checked="handleMessagesChange" id="messages"
                  class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Allow the staff to read messages
              </p>
            </div>

            <!-- Mail Page -->
            <div class="flex items-left flex-col">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="mail">Mail Page</Label>
                <Switch :checked="form.staffAccessMail" @update:checked="handleMailChange" id="mail" class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Allow the staff to send and read sent mails
              </p>
            </div>

            <!-- Timetable Access -->
            <div class="flex items-left flex-col">
              <div class="flex items-center border p-2 rounded-md">
                <Label for="timetable">Timetable Access</Label>
                <Switch :checked="form.staffAccessEditTimetable" @update:checked="handleTimetableChange" id="timetable"
                  class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Allow the staff to modify the timetable
              </p>
            </div>
          </div>

          <!-- Billing Page Permissions -->
          <!-- Access Flags -->
          <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Billing Access
          </div>
          <div
            class="grid sm:grid-cols-2 xl:grid-cols-4 xxl:grid-cols-8 grid-cols-1 gap-4 rounded-md border p-6 border-gray-400">

            <div class="flex items-center border p-2 rounded-md">
              <Label for="view-payments">View Payments</Label>
              <Switch :checked="form.staffAccessBillingPaymentList" @update:checked="handleViewPaymentsChange"
                id="view-payments" class="ml-auto" />
            </div>
            <div class="flex items-center border p-2 rounded-md">
              <Label for="edit-payments">Edit Payments</Label>
              <Switch :checked="form.staffAccessBillingEditPayments" @update:checked="handleEditPaymentsChange"
                id="edit-payments" class="ml-auto" />
            </div>
            <div class="flex items-center border p-2 rounded-md">
              <Label for="billing-settings">Billing Settings</Label>
              <Switch :checked="form.staffAccessBillingSettings" @update:checked="handleBillingSettingsChange"
                id="billing-settings" class="ml-auto" />
            </div>

          </div>

          <!-- Member Page Permissions -->
          <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Member Management Access
          </div>
          <div
            class="grid sm:grid-cols-2 xl:grid-cols-4 xxl:grid-cols-8 grid-cols-1 gap-4 rounded-md border p-6 border-gray-400">
            <div class="flex items-center border p-2 rounded-md">
              <Label for="view-members">View Members</Label>
              <Switch :checked="form.staffAccessMembersViewMembers" @update:checked="handleViewMembersChange"
                id="view-members" class="ml-auto" />
            </div>
            <div class="flex items-center border p-2 rounded-md">
              <Label for="edit-members">Edit Members</Label>
              <Switch :checked="form.staffAccessMembersEditMembers" @update:checked="handleEditMembersChange"
                id="edit-members" class="ml-auto" />
            </div>
            <div class="flex items-center border p-2 rounded-md">
              <Label for="member-details">Member Details</Label>
              <Switch :checked="form.staffAccessMemberDetails" @update:checked="handleMemberDetailsChange"
                id="member-details" class="ml-auto" />
            </div>

            <div class="flex items-center border p-2 rounded-md">
              <Label for="member-invoices">View Member Invoices</Label>
              <Switch :checked="form.staffAccessMembersBilling" @update:checked="handleViewInvoicesChange"
                id="member-invoices" class="ml-auto" />
            </div>
            <div class="flex items-center border p-2 rounded-md">
              <Label for="freeze-membership">Freeze Membership</Label>
              <Switch :checked="form.staffAccessMemberFreezeMembership" @update:checked="handleFreezeMembershipChange"
                id="freeze-membership" class="ml-auto" />
            </div>
            <div class="flex items-center border p-2 rounded-md">
              <Label for="extend-membership">Extend Membership</Label>
              <Switch :checked="form.staffAccessMemberExtendMembership" @update:checked="handleExtendMembershipChange"
                id="extend-membership" class="ml-auto" />
            </div>
            <div class="flex items-center border p-2 rounded-md">
              <Label for="cancel-membership">Cancel Membership</Label>
              <Switch :checked="form.staffAccessMemberCancelMembership" @update:checked="handleCancelMembershipChange"
                id="cancel-membership" class="ml-auto" />
            </div>
          </div>


          <!-- Payroll & Code -->
          <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Login & Pay Information
          </div>
          <div
            class="grid sm:grid-cols-2 xl:grid-cols-4 xxl:grid-cols-8 grid-cols-1 gap-4 rounded-md border p-6 border-gray-400">
            <div>
              <Label for="staff-code">Check-in Code</Label>
              <Input id="staff-code" v-model="form.staffCheckInCode" readonly />
            </div>
            <div class="flex items-left flex-col ">
              <h1 class="text-sm font-medium leading-none py-1">Are we paying this staff automatically?</h1>
              <div class="flex items-center border p-2 rounded-md">
                <Label for="auto-pay">Automatic Payment (Monthly)</Label>
                <Switch :checked="form.staffAutomaticPaymentFlag" @update:checked="handleStaffAutomaticPaymentChange"
                  id="auto-pay" class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">This will enable to automatic paying from your account</p>
            </div>
            <div v-if="form.staffAutomaticPaymentFlag == true">
              <Label for="payroll-period">Are we paying this staff per hour or pay </Label>
              <Select v-model="form.staffPayrollPeriod" id="payroll-period">
                <SelectTrigger>
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <!-- only instructors can choose per‐session -->
                    <SelectItem v-if="form.staffType === 'instructor'" value="per_session">
                      Per Session
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <p class="text-xs text-gray-500 mt-1">How to calculate staff wages (Hourly will multiple by the hours
                input, session will be multipled by the session)</p>
            </div>
            <div v-if="form.staffAutomaticPaymentFlag == true">
              <Label v-if="form.staffPayrollPeriod === 'hourly'" for="payroll-rate">Hourly Rate</Label>
              <Label v-else for="payroll-rate">Session Rate</Label>
              <Input id="payroll-rate" type="number" step="0.01" placeholder="$1" v-model.number="form.staffPayrollRate"
                required />
              <p class="text-xs text-gray-500 mt-1" v-if="form.staffPayrollPeriod === 'hourly'">
                How much are we paying per hour?
              </p>
              <p class="text-xs text-gray-500 mt-1" v-else>
                How much are we paying per session?
              </p>
            </div>

            <div class="flex items-left flex-col "  v-if="form.staffType === 'instructor'&&form.staffAutomaticPaymentFlag == true">
              <h1 class="text-sm font-medium leading-none py-1">Auto-calculate instructor hours/sessions</h1>
              <div class="flex items-center border p-2 rounded-md">
                <Label for="auto-pay">Auto-calculate </Label>
                <Switch :checked="form.staffInstructorPayAutoCalculate"
                  @update:checked="handleInstructorAutomaticCalculation" id="auto-pay" class="ml-auto" />
              </div>
              <p class="text-xs text-gray-500 mt-1">Automatically retrieve the hours or sessions from the timetable to
                calculate</p>
            </div>
            <div v-if="
              form.staffAutomaticPaymentFlag
              && (
                form.staffType !== 'instructor'
                || !form.staffInstructorPayAutoCalculate
              )
            ">
              <Label v-if="form.staffPayrollPeriod === 'hourly'" for="payroll-default-units">Default Weekly
                Hours</Label>
              <Label v-else for="payroll-default-units">Default Weekly Sessions</Label>
              <Input id="payroll-default-units" type="number" v-model.number="form.staffPayrollDefaultUnits" :min="0"
                :max="168" placeholder="e.g. 38" required />
              <p v-if="form.staffPayrollPeriod === 'hourly'" class="text-xs text-gray-500 mt-1">Default hours per week
                worked</p>
              <p v-else class="text-xs text-gray-500 mt-1">Default sessions per week worked</p>
            </div>

          </div>
          <div class="text-red-600 mt-4 ">{{ error }}</div>
          <div class="flex gap-2">

            <Button @click="cancelAddStaff" class="mt-4 ml-auto">Cancel</Button>
            <Button type="submit" class="mt-4 mr-2 bg-green-800">Save Staff</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  </div>
</template>