<script setup>
import { ref, onMounted, computed, reactive } from 'vue'
import { topCountries, allCountries } from '~/assets/data/countries'
import { useDropzone } from "vue3-dropzone";
import { subscribeMemberByStaff,fetchMembershipsByStaff, fetchMemberMembershipByStaff,freezeMembershipByStaff,unfreezeMembershipByStaff,extendMembershipByStaff,cancelMembershipByStaff,undoCancelMembershipByStaff } from '@/utils/staff/membershipUtils'
import { fetchProgramsByStaff } from '@/utils/staff/programUtils'
import { fetchDocumentsByStaff } from '@/utils/staff/documentUtils'
import { fetchUserInfoByStaff } from '@/utils/staff/userUtils'
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
import { fetchMembersByStaff } from '@/utils/staff/memberUtils'
import { setMemberDefaultPaymentMethodByStaff  } from '@/utils/staff/billingUtils'


import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import moment from 'moment-timezone'

import { loadStripe } from '@stripe/stripe-js';

dayjs.extend(utc)
dayjs.extend(timezone)

const router = useRouter();
const error = ref('')
const selected = useState('selected');
const gymsLoaded = ref(false) // Flag to indicate if gyms have been loaded
const config = useRuntimeConfig()
const selectedGym = ref(null) // To store the selected gym object

const PUBLISHABLE = config.public.STRIPE_PUBLISHABLE_KEY;


const gyms = ref('')
const selectedGymMemberships = ref('')
const memberships = ref('')
const documents = ref('')
const selectedDocuments = ref('')

const stripe = ref(null);
const elements = ref(null);
const cardElement = ref(null);
const bankElement = ref(null);

const programs = ref('')
const clientSecret = ref('')
const stripeConnectAccount = ref('')
const returnedMember = ref('')
const userInfo = ref('')
const gymsMembers = ref('')
const selectedGymPrograms = ref('')
const isOpen = ref(false)
error.value = '' // Reset error message
const alertSubtitle = ref("Unknown Error")
const alertButton = ref("Re-upload")
const alertTitle = ref("Alert Title")
const addedMemberSuc = ref(false)
const familyDiscountFlag = ref(false)
const selectedRanks = ref({});
const savedSignatures = ref([]);
const signaturePad = ref(null);
const documentOpen = ref(false);  // Controls the visibility of the dialog
const membershipOpen = ref(false);  // Controls the visibility of the dialog
const viewDocumentId = ref('')
const viewDocumentTitle = ref('')
const viewDocumentContent = ref('')
const viewDocumentSignatureRequired = ref('')
const verifying = ref(false);
const paymentVerified = ref(false);
const submitting = ref(false)
const membershipAddingSubmitting = ref(false)
const API_BASE_URL = config.public.API_BASE_URL;
//Image Uploading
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

const openDialog = () => {
    isOpen.value = true
}

const closeDialog = () => {
    isOpen.value = false
}

const openMembershipDialog = () => {
    membershipOpen.value = true
}

const loadGym = async () => {

    try {
        const staffToken = localStorage.getItem('staffToken');
        if (!staffToken) {
            alert('Please login again from your link (31983)')
            reloadNuxtApp({
                path: "/",
                ttl: 1000,
            });
            return;
        }
        // Fetch all necessary data in parallel for efficiency
        const [gymsResponse, membershipsResponse, programsResponse, receivedDocuments, userInfoResponse, membersResponse,receivedStaff] = await Promise.all([
            fetchGymsInfoByStaff(staffToken),
            fetchMembershipsByStaff(staffToken, API_BASE_URL),
            fetchProgramsByStaff(staffToken, API_BASE_URL),
            fetchDocumentsByStaff(staffToken, API_BASE_URL),
            fetchUserInfoByStaff(staffToken, API_BASE_URL),
            fetchMembersByStaff(staffToken),
            getStaffProfile(staffToken, API_BASE_URL),
        ]);

        // Handle authentication failure
        if (!gymsResponse.success) {
            localStorage.removeItem('staffToken');
            alert('Please login again from your link (313)')
            reloadNuxtApp({
                path: "/",
                ttl: 1000,
            });
            return;
        }
        //console.log('receivedStaff.staffAccessMembersEditMembers',receivedStaff.staffAccessMembersEditMembers)
        if (!receivedStaff.staffAccessMembersEditMembers) {
            // pick the first gym's name (adjust if you show a list)
          
            alert(`Sorry, you don’t have permission to access member details at your Gym.`)
            return router.replace('/staff/staffDashboard')
        }

        // Assign fetched data
        userInfo.value = userInfoResponse.data
        gymsMembers.value = membersResponse.data;
        gyms.value = gymsResponse.data;
        memberships.value = membershipsResponse.data;
        programs.value = programsResponse.data;
        documents.value = receivedDocuments.data;
        // Filter memberships & programs for the selected gym
        selectedGym.value = gyms.value.data
        selectedDocuments.value = documents.value
        selectedGymMemberships.value = memberships.value.memberships
        selectedGymPrograms.value = programs.value.data

        // Initialize rank selection for each program
        selectedGymPrograms.value.forEach(program => {
            selectedRanks.value[program.programId] = null; // Default rankId
        });

        gymsLoaded.value = true
    } catch (err) {
        console.error("Error loading gym data:", err);
        error.value = err.message;
    }
};

const handleConfirm = () => {
    // Handle the confirmation action here
    //alert('Confirmed!')
    //console.log("added gym",addedGymSucessful.value)
    if (addedMemberSuc.value) {
        reloadNuxtApp({
            path: "/staff/staffMembers",
            ttl: 1000, // default 10000
        });
    }
    closeDialog()
}


//form
const form = ref({
    firstName: '',
    lastName: '',
    gender: '',
    phoneNumber: '',
    emergencyPhoneNumber: '',
    email: '',
    emergencyName: '',
    dateOfBirth: '',
    dayOfBirth: '',
    monthOfBirth: '',
    yearOfBirth: '',
    code: '',
    joinDate: '',
    weightClass: '',
    clothingSize: '',
    address: '',
    address2: '',
    city: '',
    postcode: '',
    state: '',
    country: 'Australia',
    photoUrl: '',
    levelType: '',
    level: '',
    notes: '',
    familyMemberCount: 0,
    membershipId: '',
    paymentType: 'card',
    paymentMethodId: '',
    gymId: null
})

const createMember = async () => {
    submitting.value = true

    if (currentMemberCount.value < totalMemberCapacity.value) {
        //console.log('selected Membership',selectedMembership.value)

        if (selectedMembership.value && !paymentVerified.value) {
            alert('Please verify the payment method first.');
            return;
        }
    } else {
        const msg = `You’re at ${currentMemberCount.value}/${totalMemberCapacity.value} members.\n` +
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
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            localStorage.removeItem('staffToken');
            alert('Please login again from your link (3913)')
            reloadNuxtApp({
                path: "/",
                ttl: 1000,
            });
            return;
            
        }
        const formData = new FormData()
        if (form.value.membershipId == null || form.value.membershipId == '') {

        } else {
            const tz = selectedGym?.value.timezone || 'UTC'
            const membershipStartDate = moment().tz(tz).format('YYYY-MM-DD')
            formData.append('membershipStartDate', membershipStartDate);
        }

        //console.log('form.value.membershipId', form.value.membershipId)

        formData.append('firstName', form.value.firstName)
        formData.append('lastName', form.value.lastName)
        formData.append('gender', form.value.gender)
        formData.append('phoneNumber', form.value.phoneNumber)
        formData.append('emergencyPhoneNumber', form.value.emergencyPhoneNumber)
        formData.append('email', form.value.email)
        formData.append('emergencyName', form.value.emergencyName)
        formData.append('dateOfBirth', form.value.dateOfBirth)
        formData.append('clothingSize', form.value.clothingSize)
        formData.append('address', form.value.address)
        formData.append('address2', form.value.address2)
        formData.append('city', form.value.city)
        formData.append('postcode', form.value.postcode)
        formData.append('state', form.value.state)
        formData.append('country', form.value.country)
        formData.append('gymId', selectedGym.value.gymId)
        formData.append('notes', form.value.notes)
        formData.append('familyMemberCount', form.value.familyMemberCount)
        formData.append('membershipId', form.value.membershipId)
        formData.append('paymentMethodId', form.value.paymentMethodId)
        formData.append('selectedRanks', JSON.stringify(selectedRanks.value))


        //console.log("selectedGym id",formData.get("gymId"))
        if (state.file) {
            formData.append('profile_picture', state.file) // Ensure this matches the multer field
        }


        // Append the signature JPEG blob.
        formData.append('signatures', JSON.stringify(savedSignatures.value));


        const { data, error: fetchError } = await useFetch(`${config.public.API_BASE_URL}/member/staff/create`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${staffToken}`
            },
            body: formData,
            onResponse({ response }) {
                if (!response.ok) {
                    throw new Error(response._data.error || 'Unknown error')
                }
            }
        })

        if (fetchError.value) {

            throw new Error(fetchError.value.message || 'Failed to add member')
        }

        // Handle the success response here, e.g., show a success message or redirect
        //console.log(data.value)
        clientSecret.value = data.value.setupClientSecret;
        stripeConnectAccount.value = data.value.stripeConnectAccount
        returnedMember.value = data.value.member;
    

        if (selectedGymMemberships.value.length > 0) {
            addedMemberSuc.value = true
            openMembershipDialog();
        } else {
            addedMemberSuc.value = true
            alert('New member added! No membership detected for this gym, please add to allocate to member')
            navigateTo('/staff/staffMembers')
        }

    } catch (err) {
        if (
            err.message.includes('A member with this email already exists in this gym') ||
            err.message.includes('A member with this phone number already exists in this gym')
        ) {
            // Set the popup message for duplicate member
            alertTitle.value = 'Duplicate Member';
            alertSubtitle.value = err.message;
            alertButton.value = 'OK';
            openDialog();
        } else {
            // Handle other errors (optional)
            alertTitle.value = 'Error';
            alertSubtitle.value = err.message;
            alertButton.value = 'OK';
            openDialog();
        }
        error.value = err.message
    }

}


// Filter out top countries from all countries
const remainingCountries = computed(() => {
    return allCountries.filter(country => !topCountries.includes(country)).sort()
})

// Combine top countries with alphabetically sorted remaining countries
const sortedCountries = computed(() => {
    return [...topCountries, ...remainingCountries.value]
})

watch([() => form.value.dayOfBirth, () => form.value.monthOfBirth, () => form.value.yearOfBirth], () => {
    if (form.value.dayOfBirth && form.value.monthOfBirth && form.value.yearOfBirth) {
        form.value.dateOfBirth = `${form.value.yearOfBirth}-${form.value.monthOfBirth.padStart(2, '0')}-${form.value.dayOfBirth.padStart(2, '0')}`;
    }
});
const resetRank = (programId) => {
    selectedRanks.value[programId] = null;
};



onMounted(async () => {
    await nextTick()
    await loadGym()

})

watch(membershipOpen, async (open) => {
    if (!open) return

    // on first open, initialize if needed
    if (!stripe.value) {
        await initStripe()
    }

    // wait until the dialog content is in the DOM
    await nextTick()

    // now mount
    cardElement.value.mount('#card-element')
    bankElement.value.mount('#bank-element')
})

async function initStripe() {
    try {
        console.log('stripeConnectAccount', stripeConnectAccount)
        stripe.value = await loadStripe(PUBLISHABLE, {
            stripeAccount: stripeConnectAccount.value
        })


        elements.value = stripe.value.elements();

        // Card
        cardElement.value = elements.value.create('card', { hidePostalCode: true });
        cardElement.value.mount('#card-element');

        // AU BECS Debit
        bankElement.value = elements.value.create('auBankAccount');
        bankElement.value.mount('#bank-element');
    } catch (e) {
        error.value = e.message || 'Failed to initialize payment form.';
    }
}


watch(() => form.value.membershipId, (newMembershipId) => {
    if (!newMembershipId) return;
    const membership = memberships.value.memberships.find(
        (m) => m.membershipId === newMembershipId
    );

    if (membership && membership.membershipDurationEnrolmentCapacityFlag) {
        if (membership.totalMembers >= membership.membershipDurationEnrolmentCapacity) {
            alert(
                `Warning: Enrolment capacity has been reached. Capacity: ${membership.membershipDurationEnrolmentCapacity}, Total members: ${membership.totalMembers}`
            );

        }
    }
    if (membership.membershipDurationType === 'seasonal') {
        const endDate = new Date(membership.membershipDurationSeasonalEndDate);
        const today = new Date();
        // compare only date portion if you want to ignore time:
        if (endDate < today) {
            alert(
                `Warning: This seasonal membership expired on ${endDate.toLocaleDateString()}.`
            );
        }
    }
});

const selectedMembership = computed(() => {
    if (!form.value.membershipId) return null;
    return memberships.value.memberships.find(
        (membership) => membership.membershipId === form.value.membershipId
    );
});

function formatPaymentStructureType(type) {
    if (type === 'sub') return 'Subscription';
    else if (type === 'per') return 'Per Session';
    else if (type === 'one') return 'One-Off';
    else return '';
}
const dayOptions = Array.from({ length: 31 }, (_, i) => (i + 1).toString());
const monthOptions = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const yearOptions = Array.from({ length: 100 }, (_, i) => (dayjs().year() - i).toString());

// Helper function to format dates
function formatDate(dateString) {
    if (!dateString) return '';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, options);
}

// Computed property to determine the duration text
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
const membershipBackgroundColor = computed(() => {
    if (!selectedMembership.value) {
        return '#333333';
    }
    const color = selectedMembership.value.membershipColor;
    if (!color || color === 'noColor') {
        return '#333333'; // Dark gray color
    }
    return color;
});

const selectedRankMap = computed(() => {
    const map = {};
    //console.log("selectedGymPrograms", selectedGymPrograms)
    selectedGymPrograms.value.forEach((program) => {

        const selectedRankId = selectedRanks.value[program.programId];
        //console.log('selectedRanks', selectedRanks[33])
        if (selectedRankId) {

            const rank = program.ranks.find((rank) => rank.rankId === selectedRankId);
            if (rank) {

                map[program.programId] = rank;
            }
        }
    });
    //console.log('mappu', map)
    return map;
});

function setOpen(value) {
    documentOpen.value = value;
}

function setMembershipOpen(newVal) {
    membershipOpen.value = newVal
    if (!newVal) {
        router.push('/staff/staffMembers')
    }
}


function viewDocument(document) {
    // If selectedMembership is missing or empty, set membership placeholders to a default string
    //console.log("form",form.value.emergencyName)
    console.log('docd', document)
    if (!selectedMembership.value || !selectedMembership.value.membershipDurationType) {
        const placeholders = {
            gym_name: selectedGym.value.name,
            member_first_name: form.value.firstName,
            member_last_name: form.value.lastName,
            dob: form.value.dayOfBirth + '/' + form.value.monthOfBirth + '/' + form.value.yearOfBirth,
            address: form.value.address + ' ' + form.value.address2 + ', ' +
                form.value.city + ', ' + form.value.state + ' ' +
                form.value.postcode + ', ' + form.value.country,
            phone: form.value.phoneNumber,
            email: form.value.email,
            today_date: new Date(),
            contact_name: form.value.emergencyName,
            contact_phone: form.value.emergencyPhoneNumber,
            // Membership placeholders all default to "Please select a membership first"
            membership_duration: 'Please select a membership first',
            start_date: 'Please select a membership first',
            end_date: 'Please select a membership first',
            signup_fee: 'Please select a membership first',
            cancel_fee: 'Please select a membership first',
            membership_title: 'Please select a membership first',
            membership_fees: 'Please select a membership first',
            membership_recurrence: 'Please select a membership first',
            membership_late_fee: 'Please select a membership first',
            membership_access_days: 'Please select a membership first',
            membership_limit_sessions: 'Please select a membership first',
        };
        viewDocumentId.value = document.documentId;
        viewDocumentTitle.value = document.documentTitle;
        viewDocumentContent.value = replacePlaceholders(document.documentContent, placeholders);
        viewDocumentSignatureRequired.value = document.signature_required;
        documentOpen.value = true;
        return;
    }

    // Otherwise, proceed with membership logic
    const membershipType = selectedMembership.value.membershipDurationType;

    let membershipDurationPlaceholder = '';
    let startDatePlaceholder = '';
    let endDatePlaceholder = '';

    if (membershipType === 'duration') {
        membershipDurationPlaceholder =
            selectedMembership.value.membershipDuration + ' ' +
            selectedMembership.value.membershipDurationPeriod;
        startDatePlaceholder = 'N/A';
        endDatePlaceholder = 'N/A';
    } else if (membershipType === 'seasonal') {
        membershipDurationPlaceholder = 'Seasonal';
        startDatePlaceholder = selectedMembership.value.membershipDurationSeasonalStartDate;
        endDatePlaceholder = selectedMembership.value.membershipDurationSeasonalEndDate;
    } else if (membershipType === 'ongoing') {
        membershipDurationPlaceholder = 'Unlimited';
        startDatePlaceholder = 'No start date';
        endDatePlaceholder = 'No end date';
    } else {
        membershipDurationPlaceholder = 'Unknown';
        startDatePlaceholder = 'N/A';
        endDatePlaceholder = 'N/A';
    }

    const placeholders = {
        gym_name: selectedGym.value.name,
        member_first_name: form.value.firstName,
        member_last_name: form.value.lastName,
        dob: form.value.dayOfBirth + '/' + form.value.monthOfBirth + '/' + form.value.yearOfBirth,
        address:
            form.value.address + ' ' +
            form.value.address2 + ', ' +
            form.value.city + ', ' +
            form.value.state + ' ' +
            form.value.postcode + ', ' +
            form.value.country,
        phone: form.value.phoneNumber,
        email: form.value.email,
        today_date: new Date(),
        contact_name: form.value.emergencyName,
        contact_phone: form.value.emergencyPhoneNumber,

        // Derived membership placeholders
        membership_duration: membershipDurationPlaceholder,
        start_date: startDatePlaceholder,
        end_date: endDatePlaceholder,

        signup_fee: selectedMembership.value.membershipPaymentSignupFee,
        cancel_fee: selectedMembership.value.membershipDurationCancellationFee,
        membership_title: selectedMembership.value.membershipName,
        membership_fees: selectedMembership.value.membershipPaymentAmount,
        membership_recurrence: selectedMembership.value.membershipPaymentPeriodType,
        membership_late_fee: selectedMembership.value.membershipPaymentLateFee,
        membership_access_days: getAccessDaysLabel(selectedMembership.value.membershipAccessDaysType),
        membership_limit_sessions:
            selectedMembership.value.membershipAccessSessionsAmount +
            ' per ' +
            selectedMembership.value.membershipAccessSessionsPeriodType,
    };
    viewDocumentId.value = document.documentId;
    viewDocumentTitle.value = document.documentTitle;
    viewDocumentContent.value = replacePlaceholders(document.documentContent, placeholders);
    viewDocumentSignatureRequired.value = document.signature_required;

    // Open the dialog
    documentOpen.value = true;
}

function getAccessDaysLabel(rawValue) {
    switch (rawValue) {
        case 'noSat':
            return 'No Saturdays';
        case 'weekend':
            return 'Weekend only';
        case 'weekday':
            return 'Weekdays only';
        case 'unlimited':
            return 'Unlimited';
        default:
            return 'Unknown';
    }
}

function replacePlaceholders(template, replacements) {
    let result = template;
    for (const [key, value] of Object.entries(replacements)) {
        // Regex: match {key} or { key } with optional whitespace
        const regex = new RegExp(`{\\s*${key}\\s*}`, 'g');
        // Replace with <strong>value</strong> for bold text
        result = result.replace(regex, `<strong>${value}</strong>`);
    }
    return result;
}

const cancelChanges = async () => {

    documentOpen.value = false; // Close the dialog after saving
};

const saveSignature = async () => {
    if (!viewDocumentSignatureRequired.value) {
        console.log("Signature not required for this document.");
        return;
    }
    if (!signaturePad.value) {
        console.error("Signature pad is not available.");
        return;
    }

    let dataUrl = '';

    if (typeof signaturePad.value.getDataUrl === 'function') {
        // If the component has its own getDataUrl method, we might need to draw a white background manually.
        // First, try to access the canvas.
        const canvas = signaturePad.value.$el.querySelector('canvas');
        if (!canvas) {
            console.error("Unable to locate canvas element inside signature pad component.");
            return;
        }
        const context = canvas.getContext('2d');
        // Save the current state.
        context.save();
        // Set the composite operation to draw behind existing content.
        context.globalCompositeOperation = 'destination-over';
        // Fill the entire canvas with white.
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        // Restore the state.
        context.restore();

        // Now use the component's method if it exists.
        dataUrl = signaturePad.value.getDataUrl("image/jpeg");
    } else {
        const canvas = signaturePad.value.$el.querySelector('canvas');
        if (!canvas) {
            console.error("Unable to locate canvas element inside signature pad component.");
            return;
        }
        const context = canvas.getContext('2d');
        context.save();
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.restore();
        dataUrl = canvas.toDataURL("image/jpeg");
    }

    // Convert the data URL into a Blob.
    const blob = dataURLtoBlob(dataUrl);
    // Convert the Blob to a Base64 string.
    const base64String = await blobToBase64(blob);
    //console.log('base64String', base64String);

    // Create a signature object with the Base64 code (and other metadata)
    const newSignature = {
        documentId: viewDocumentId.value,
        documentTitle: viewDocumentTitle.value,
        documentContent: viewDocumentContent.value,
        signatureBase64: base64String // This is now a string, not a file
    };

    // Save it (update or push)
    const existingIndex = savedSignatures.value.findIndex(sig => sig.documentId === viewDocumentId.value);
    if (existingIndex !== -1) {
        savedSignatures.value.splice(existingIndex, 1, newSignature);
    } else {
        savedSignatures.value.push(newSignature);
    }
    //console.log("Saved Signatures:", savedSignatures.value);

    if (signaturePad.value.clear) {
        signaturePad.value.clear();
    }
    documentOpen.value = false;
};

// Helper function to convert a data URL (base64) into a Blob.
function dataURLtoBlob(dataUrl) {
    const arr = dataUrl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : '';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
}

// Helper function to convert a Blob to a Base64 string.
function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

const totalMemberCapacity = computed(() => {
    const base = userInfo.value.subscription?.plan?.maxMembers || 0
    const addOnMembers = (userInfo.value.addOns || [])
        .filter((a) => a.type === 'members')
        .reduce((sum, a) => sum + (a.quantity * 100), 0)
    return base + addOnMembers
})

const currentMemberCount = computed(() =>

    gymsMembers?.value?.data?.length
)

async function verifyPaymentMethod() {
    const staffToken = localStorage.getItem('staffToken')
    verifying.value = true
    paymentVerified.value = false

    let result
    if (form.value.paymentType === 'card') {
        result = await stripe.value.confirmCardSetup(
            clientSecret.value,
            {
                payment_method: {
                    card: cardElement.value,
                    billing_details: {
                        name: `${form.value.firstName} ${form.value.lastName}`,
                        email: form.value.email
                    }
                }
            }
        )
    } else {
        result = await stripe.value.confirmAuBecsDebitSetup(
            clientSecret.value,
            {
                payment_method: {
                    au_becs_debit: bankElement.value,
                    billing_details: {
                        name: `${form.value.firstName} ${form.value.lastName}`,
                        email: form.value.email
                    }
                }
            }
        )
    }

    if (result.error) {
        alert(`Unverified: ${result.error.message}`)
    } else {
        const pmId = result.setupIntent.payment_method;
            // 2) immediately make it default
            //console.log('pmId',pmId)
            //console.log('token',token)
            
        const { success, message } = await setMemberDefaultPaymentMethodByStaff(staffToken, pmId, returnedMember.value.memberId, API_BASE_URL);
        if (success) {
           
        } else {
            alert('Set default failed: ' + message);
        }
        paymentVerified.value = true
        form.value.paymentMethodId = result.setupIntent.payment_method
        cardElement.value.update({ disabled: true })
        bankElement.value.update({ disabled: true })
        alert('✅ Payment method verified!')
    }
    verifying.value = false
}

async function saveMembership() {
    membershipAddingSubmitting.value = true
    if (!paymentVerified.value) {
        alert('Please verify a payment method first')
        return
    }
    try {
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            localStorage.removeItem('staffToken');
            alert('Please login again from your link (3103)')
            reloadNuxtApp({
                path: "/",
                ttl: 1000,
            });
            return;
            
        }

        await subscribeMemberByStaff(
            returnedMember.value.memberId,
            form.value.membershipId,
            form.value.paymentMethodId,
            staffToken,
            API_BASE_URL
        );
        // close & redirect
        membershipOpen.value = false
        router.push('/staff/staffMembers')
    } catch (err) {
        console.error(err)
        alert('Failed to subscribe: ' + err.message)
    }
}
function cancelMembershipAdd(){
    return reloadNuxtApp({ path: "/staff/staffMembers", ttl: 1000 });
}

</script>
<template>
    <div v-if="gymsLoaded">
        <div class="">
            <h3 class="font-bold font-bold text-3xl ">
                Add a new Member to {{ selectedGym.name }}
            </h3>
            <h5 class="text-gray-400 text-sm italic">
                <Icon class="cursor-pointer align-bottom text-red-800" size="25" name="material-symbols:heart-plus" />
                Add a new member to the team
            </h5>
            <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
        </div>

        <form class="grid " @submit.prevent="createMember">
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Personal Information</div>
            <div class="grid  sm:grid-cols-12 grid-cols-6 gap-4 border p-6 rounded-md border-gray-400">
                <div class="space-y-3 cursor-pointer items-center row-span-3 sm:col-span-4 col-span-6 ">
                    <Label for="profile_picture">Profile Picture (click)</Label>
                    <div v-bind="getRootProps()" class="justify-center flex ">
                        <input v-bind="getInputProps()" />
                        <img class="rounded-full aspect-square max-w-[200px] " id="profile_picture"
                            :src=profile_picture />

                    </div>
                    <p class="text-xs text-gray-400 ">Click to upload a logo or profile picture (not required).
                        Max:10mbs & only images</p>
                </div>

                <div class="space-y-2 col-span-6 sm:col-span-3">
                    <Label for="firstName">First Name</Label><span class="text-red-500 ml-1" aria-hidden="true">*</span>
                    <Input id="firstName" v-model="form.firstName" placeholder="John" required />
                </div>
                <div class="space-y-2 col-span-6 sm:col-span-3">
                    <Label for="lastName">Last Name</Label><span class="text-red-500 ml-1" aria-hidden="true">*</span>
                    <Input id="lastName" v-model="form.lastName" placeholder="Doe" required />
                </div>
                <div class="space-y-2 col-span-6 sm:col-span-2">
                    <Label for="gender">Gender</Label>

                    <Select v-model="form.gender">
                        <SelectTrigger class="">
                            <SelectValue placeholder="Gender" />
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
                <div class="space-y-2 col-span-2 sm:col-span-2">
                    <Label for="dateOfBirth">DOB Day</Label>

                    <Select v-model="form.dayOfBirth">
                        <SelectTrigger class="">
                            <SelectValue placeholder="Day" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem v-for="day in dayOptions" :key="day" :value="day">
                                {{ day }}
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <!-- Month Select -->
                <div class="space-y-2 col-span-2  sm:col-span-2">
                    <Label for="monthOfBirth">Month</Label>
                    <Select v-model="form.monthOfBirth">
                        <SelectTrigger class="">
                            <SelectValue placeholder="Month" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem v-for="(month, index) in monthOptions" :key="index"
                                :value="(index + 1).toString()">
                                {{ month }}
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <!-- Year Select -->
                <div class="space-y-2 col-span-2  sm:col-span-2">
                    <Label for="yearOfBirth">Year</Label>
                    <Select v-model="form.yearOfBirth">
                        <SelectTrigger class="">
                            <SelectValue placeholder="Year" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem v-for="year in yearOptions" :key="year" :value="year">
                                {{ year }}
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div class="space-y-2 col-span-6 sm:col-span-2">
                    <Label for="clothingSize">Cloth Size</Label>
                    <Input id="clothingSize" v-model="form.clothingSize" placeholder="M" />
                </div>
                <div class="space-y-2 row-span-1 col-span-6 sm:col-span-8">
                    <Label for="notes">Extra Notes</Label>
                    <Textarea v-model="form.notes" class="resize-y h-[64px]" placeholder="Any notes for this member" />
                </div>
                <div class="col-span-6 sm:col-span-3">
                    <Label for="email">Email</Label><span class="text-red-500 ml-1" aria-hidden="true">*</span>
                    <Input id="email" v-model="form.email" placeholder="john.doe@example.com" required />
                </div>

                <div class="col-span-6 sm:col-span-3">
                    <Label for="phoneNumber">Phone Number</Label><span class="text-red-500 ml-1"
                        aria-hidden="true">*</span>
                    <Input id="phoneNumber" v-model="form.phoneNumber" placeholder="1234567890" required />
                </div>


                <div class="col-span-6 sm:col-span-3">
                    <Label for="emergencyName">Emergency Contact Name</Label><span class="text-red-500 ml-1"
                        aria-hidden="true">*</span>
                    <Input id="emergencyName" v-model="form.emergencyName" placeholder="emergency bob" />
                </div>
                <div class="col-span-6 sm:col-span-3">
                    <Label for="emergencyPhoneNumber">Emergency Contact Number</Label><span class="text-red-500 ml-1"
                        aria-hidden="true">*</span>
                    <Input id="emergencyPhoneNumber" v-model="form.emergencyPhoneNumber" placeholder="" />
                </div>
            </div>




            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Address Information</div>
            <div class="grid sm:grid-cols-4 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">

                <div class="space-y-2 col-span-2">
                    <Label for="address">Address Line 1</Label>
                    <Input id="address" v-model="form.address" placeholder="Apartment, suite, etc." />
                </div>
                <div class="space-y-2 col-span-2">
                    <Label for="address2">Address Line 2</Label>
                    <Input id="address2" v-model="form.address2" placeholder="123 Main St" />
                </div>


                <div class="space-y-2 sm:col-span-1 col-span-2">
                    <Label for="city">City</Label>
                    <Input id="city" v-model="form.city" placeholder="Anytown" />
                </div>

                <div class="space-y-2 sm:col-span-1 col-span-2">
                    <Label for="postcode">Postcode</Label>
                    <Input id="postcode" v-model="form.postcode" placeholder="12345" />
                </div>

                <div class="space-y-2 sm:col-span-1 col-span-2 sm:order-1 order-99">
                    <Label for="state">State</Label>
                    <Input id="state" v-model="form.state" placeholder="CA" />
                </div>

                <div class="space-y-2 sm:col-span-1 col-span-2  sm:order-2">
                    <Label for="country">Country</Label>
                    <select class="p-1 border rounded w-full" v-model="form.country">
                        <option v-for="country in sortedCountries" :key="country" :value="country">
                            {{ country }}
                        </option>
                    </select>

                </div>

            </div>



            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Ranks Information</div>
            <div class="gap-4 border p-6 rounded-md border-gray-400 space-y-2 text-sm">
                <!-- Header Row -->
                <div class="grid sm:grid-cols-6 grid-cols-4 gap-4 font-medium">
                    <div class="col-span-1">Program</div>
                    <div class="col-span-1 sm:col-span-3">Rank</div>
                    <div class="col-span-1">Display</div>
                    <div class="col-span-1">Reset</div>
                </div>

                <!-- Program Rows -->
                <div v-for="program in selectedGymPrograms" :key="program.programId"
                    class="grid sm:grid-cols-6 grid-cols-4 gap-4 items-center">
                    <!-- Program Name -->

                    <div class="col-span-1 text-white p-2 rounded-md text-center" :style="{
                        backgroundColor:
                            program.programColor === '' ? '#333333' : program.programColor,
                    }">{{ program.programName }}</div>

                    <!-- Rank Dropdown -->
                    <div class="col-span-1 sm:col-span-3">
                        <select v-model="selectedRanks[program.programId]" class="border rounded-md p-2 w-full">
                            <option :value="null">Select Rank</option>
                            <option v-for="rank in program.ranks" :key="rank.rankId" :value="rank.rankId">
                                {{ rank.name }}
                            </option>
                        </select>
                    </div>
                    <div class="col-span-1  h-full w-full flex items-center">
                        <div v-if="selectedRankMap[program.programId]"
                            class="col-span-1 h-full w-full flex items-center">
                            <div v-if="program.secondaryColorPlacement == 'none' || program.secondaryColorPlacement == null"
                                class=" flex items-center w-full min-h-[20px] border-black border-solid border-2"
                                :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                    class="w-1/12 max-w-[7px] min-h-[20px] ml-1"
                                    :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }"></div>

                            </div>
                            <div class=" w-full self-center" v-if="program.secondaryColorPlacement == 'bottom'">
                                <div class="  w-full h-[10px] flex  border-black  border-solid border-l-2 border-r-2 border-t-2 "
                                    :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                    <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                        class="w-1/12 max-w-[7px] h-[9px] ml-1"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                    </div>

                                </div>
                                <div class="  w-full h-[10px] self-center flex border-black border-black border-solid  border-l-2 border-r-2 border-b-2"
                                    :style="{ backgroundColor: selectedRankMap[program.programId].secondaryColor === 'noColor' ? selectedRankMap[program.programId].color : selectedRankMap[program.programId].secondaryColor }">
                                    <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                        class="w-1/12 max-w-[7px] h-[9px] ml-1"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                    </div>

                                </div>
                            </div>
                            <div class=" w-full  self-center" v-if="program.secondaryColorPlacement == 'middle'">
                                <div class="  w-full h-[7px] flex border-black border-solid border-l-2 border-r-2 border-t-2"
                                    :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                    <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                        class="w-1/12 max-w-[7px] h-[5px] ml-1"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                    </div>

                                </div>
                                <div class="  w-full h-[7px] self-center flex border-black border-solid border-l-2 border-r-2"
                                    :style="{ backgroundColor: selectedRankMap[program.programId].secondaryColor === 'noColor' ? selectedRankMap[program.programId].color : selectedRankMap[program.programId].secondaryColor }">
                                    <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                        class="w-1/12 max-w-[7px] h-[7px] ml-1"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                    </div>

                                </div>
                                <div class="  w-full h-[7px] self-center  flex border-black border-solid border-l-2 border-r-2 border-b-2"
                                    :style="{ backgroundColor: selectedRankMap[program.programId].color === 'noColor' ? 'transparent' : selectedRankMap[program.programId].color }">
                                    <div v-for="n in selectedRankMap[program.programId].level" :key="n"
                                        class="w-1/12 max-w-[7px] h-[5px] ml-1"
                                        :style="{ backgroundColor: selectedRankMap[program.programId].levelColor }">
                                    </div>

                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Reset Button -->
                    <div class="col-span-1">
                        <Icon size="25" class="cursor-pointer " :style="{ color: program.programColor }"
                            name="material-symbols:forward-circle-rounded" @click="resetRank(program.programId)" />

                    </div>
                </div>
            </div>
            <div v-if="selectedDocuments.length > 0"
                class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Documents</div>
            <div v-if="selectedDocuments.length > 0"
                class="gap-4 border p-6 rounded-md border-gray-400 space-y-2 text-sm">
                <div v-for="document in selectedDocuments" :key="document.documentId"
                    class="grid grid-cols-4 text-sm p-2 space-x-6 bg-gray-100 rounded-lg">
                    <div class="col-span-3 items-center flex font-semibold">{{ document.documentTitle }}</div>

                    <div class="flex justify-end space-x-2 col-span-1 ">
                        <div class="rounded p-2 bg-black text-white cursor-pointer flex items-center gap-1 px-4"
                            @click="viewDocument(document)">
                            <!-- Optionally keep the same icon or use different icons based on signature_required -->
                            <Icon
                                :name="document.signature_required ? 'material-symbols:ink-pen' : 'material-symbols:visibility-outline'"
                                size="20" class="cursor-pointer" />
                            <!-- Conditionally display "Sign" or "View" text -->
                            {{ document.signature_required ? 'Sign' : 'View' }}
                        </div>
                    </div>

                </div>
            </div>
            <div class="flex justify-end mt-6 space-x-5">
                <Button class="sm:w-[100px] w-1/2" asChild>
                    <NuxtLink href="/staff/staffMembers">Cancel</NuxtLink>
                </Button>
                <Button type="submit" :disabled="submitting"
                    class="bg-darkgreen text-primary-foreground hover:bg-primary/90 sm:w-[120px] w-1/2">
                    {{ submitting ? 'Adding…' : 'Add Member' }}
                </Button>
            </div>

        </form>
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
    <Dialog :open="documentOpen" @update:open="setOpen">
        <DialogScrollContent class="w-full max-w-[90vw] ">
            <DialogHeader class=" pb-0 flex ">

                <DialogTitle class="font-bold underline text-left">
                    {{ viewDocumentTitle }} <span class="text-gray-300 font-normal text-xs">{{ viewDocumentId }}</span>

                </DialogTitle>
                <DialogDescription class="text-left pb-2">
                </DialogDescription>
            </DialogHeader>
            <div class="grid  overflow-y-auto px-0">
                <div class="flex flex-col justify-between ">

                    <div v-html="viewDocumentContent" />
                </div>
            </div>
            <client-only>

                Sign below:
                <VueSignaturePad v-if="viewDocumentSignatureRequired" ref="signaturePad" width="100%" height="200px"
                    class="border rounded-md" />

            </client-only>
            <DialogFooter class="py-6 pt-0 ">
                <Button class="bg-white text-black border my-2" v-if="viewDocumentSignatureRequired"
                    @click="saveSignature">Signed</Button>
                <Button class="bg-white text-black border my-2" @click="cancelChanges">Close</Button>
            </DialogFooter>

        </DialogScrollContent>
    </Dialog>

    <Dialog :open="membershipOpen" @update:open="setMembershipOpen">
        <DialogScrollContent class="w-full max-w-[90vw] ">
            <DialogHeader class=" pb-0 flex ">

                <DialogTitle class="font-bold text-left">
                    Do you want to add a membership for {{ returnedMember.firstName }} {{ returnedMember.lastName }}

                </DialogTitle>
                <DialogDescription class="text-left pb-2">
                </DialogDescription>
            </DialogHeader>
            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2">Membership Information
            </div>
            <div class="grid sm:grid-cols-4 grid-cols-1 gap-4 border p-6 rounded-md border-gray-400">
                <div v-if="selectedGymMemberships.length > 0" class="space-y-2 col-span-1">
                    <Label for="membership" class="block text-sm font-medium text-gray-700">
                        Select Membership
                    </Label>
                    <select id="membership" v-model="form.membershipId" class="mt-1 block w-full pl-3 pr-10 py-2 text-base border
           focus:outline-none focus:ring-indigo-500 focus:border-indigo-500
           sm:text-sm rounded-md">
                        <option value="">Select a membership</option>
                        <option value="">None</option>
                        <option v-for="membership in selectedGymMemberships" :key="membership.membershipId"
                            :value="membership.membershipId" :style="{ backgroundColor: membership.membershipColor }">
                            {{ membership.membershipName }}
                        </option>
                    </select>

                </div>
                <!-- Membership Details -->
                <div v-if="selectedMembership" class="col-span-3 border p-2 rounded-lg border-4 sm:mt-6"
                    :style="{ borderColor: selectedMembership?.membershipColor }">
                    <h3 class="text-lg font-bold p-2 w-auto rounded-md text-white flex items-center"
                        :style="{ backgroundColor: membershipBackgroundColor }">
                        <img v-if="selectedMembership.membershipPictureUrl"
                            :src="selectedMembership.membershipPictureUrl"
                            class="rounded-full aspect-square max-w-[28px] max-h-[28px] mr-2" />
                        <div>
                            {{ selectedMembership.membershipName }} <span class="text-sm font-normal italic "> {{
                                formatPaymentStructureType(selectedMembership.paymentStructureType) }} </span>
                        </div>
                    </h3>
                    <div class="grid md:grid-cols-8 grid-cols-4">
                        <div class="col-span-2 p-2 flex items-center">
                            <Icon class="mr-2 min-w-6" size="25" name="material-symbols:alarm-rounded"
                                :style="{ color: selectedMembership.membershipColor }" />
                            <p class="font-medium">Type <br>
                                <span class="font-normal text-sm">{{ selectedMembership.membershipDurationType }}
                                </span>
                            </p>
                        </div>
                        <div class="col-span-2 p-2 flex items-center">
                            <Icon class="mr-2 min-w-6" size="25" name="material-symbols:calendar-month-rounded"
                                :style="{ color: selectedMembership.membershipColor }" />
                            <p class="font-medium">
                                Duration <br />
                                <span class="font-normal text-sm">{{ membershipDurationText }}</span>
                            </p>
                        </div>
                        <div class="col-span-2 p-2 flex items-center">
                            <Icon class="mr-2 min-w-6" size="25" name="material-symbols:attach-money-rounded"
                                :style="{ color: selectedMembership.membershipColor }" />
                            <p class="font-medium">
                                Amount <br />
                                <span class="font-normal text-sm">${{ selectedMembership.membershipPaymentAmount
                                    }}</span>
                            </p>
                        </div>
                        <div class="col-span-2 p-2 flex items-center">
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
                <div v-if="selectedGymMemberships.length <= 0" class="space-y-2 col-span-1 sm:col-span-4 text-sm">
                    No memberships is created yet, you can <Button class="m-1"
                        @click="navigateTo('/addMembership')">Click Here</Button> to make a new membership or you can
                    allocate a membership to this member later
                </div>
            </div>

            <div class="font-bold text-md top-[20px] left-[15px] relative bg-white w-fit p-2" v-if="selectedMembership">
                Payment Information</div>
            <div class="gap-4 border p-6 rounded-md border-gray-400 text-sm grid lg:grid-cols-4"
                v-show="selectedMembership">
                <div class="flex flex-row space-x-2  sm:col-span-2"
                    :class="{ 'opacity-50 pointer-events-none': paymentVerified }">
                    <div @click="form.paymentType = 'card'" :class="[
                        'cursor-pointer p-4 border rounded text-center flex items-center flex-col w-1/2',
                        form.paymentType === 'card'
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-300'
                    ]">
                        <Icon name="material-symbols:add-card" size="25" class="text-color-black mb-2" />
                        Credit / Debit Card
                    </div>

                    <div @click="form.paymentType = 'bank'" :class="[
                        'cursor-pointer p-4 border rounded text-center flex items-center flex-col  w-1/2',
                        form.paymentType === 'bank'
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-300'
                    ]">
                        <Icon name="material-symbols:account-balance-rounded" size="25" class="text-color-black mb-2" />
                        Direct Debit
                    </div>
                </div>
                <div class="space-y-2 ">
                    <Label for="" class="block text-sm font-semibold text-black  ">
                        Please enter below
                    </Label>
                    <div v-show="form.paymentType === 'card'" id="card-element" class="p-2 border rounded"></div>
                    <div v-show="form.paymentType === 'bank'" id="bank-element" class="p-2 border rounded "></div>
                    <p class="text-gray-400 italic text-xs">This will be the current default payment method</p>
                </div>
                <div class="">
                    <Label for="" class="block text-sm font-semibold text-black  ">
                        &nbsp;
                    </Label>
                    <button @click="verifyPaymentMethod" :disabled="verifying" v-if="!paymentVerified"
                        class="mt-2 px-4 py-2 bg-green-800 text-white rounded hover:bg-green-600 disabled:opacity-50">
                        {{ verifying ? 'Verifying…' : 'Verify Payment Method' }}
                    </button>
                    <button v-else disabled
                        class="mt-2  px-4 py-2 bg-green-600 text-white rounded flex items-center space-x-1">
                        <Icon name="material-symbols:check-circle" />
                        <span>Verified</span>
                    </button>
                </div>

            </div>

            <DialogFooter class="py-6 pt-0 ">
                <Button class="bg-white text-black border my-2" @click="saveMembership"
                    :disabled="!paymentVerified||membershipAddingSubmitting">Add</Button>
                <Button class="bg-white text-black border my-2" @click="cancelMembershipAdd">Close</Button>
            </DialogFooter>

        </DialogScrollContent>
    </Dialog>
</template>

<style>
/* Optionally style the card element */
#card-element {
    padding: 10px;
    border: 1px solid #ccc;
    border-radius: 4px;
}
</style>