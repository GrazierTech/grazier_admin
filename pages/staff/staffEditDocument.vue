
<script setup>
definePageMeta({
    layout: 'staff',
});
import { ref, watch, onMounted } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import BulletList from '@tiptap/extension-bullet-list'
import OrderedList from '@tiptap/extension-ordered-list'
import ListItem from '@tiptap/extension-list-item'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import Image from '@tiptap/extension-image'
import { fetchDocumentByIdByStaff,updateDocumentByStaff } from '@/utils/staff/documentUtils'; // Utility functions
import { fetchGymsInfoByStaff } from '@/utils/staff/gymUtils'
const config = useRuntimeConfig()
const API_BASE_URL = config.public.API_BASE_URL;
const router = useRouter();
const document = useState('selectedDocumentToEdit');
const documentId =  ref('')
const selected = useState('selected')
const signature_required = ref(false)
const error = ref('')
const content = ref('') // Content for TipTap
const isSignatureRequired = ref(true)
const documentName = ref(''); // v-model for document name
const documentGymId = ref('');
const gyms = ref('')
const selectedGym = ref('')
// Configure TipTap editor
const editor = useEditor({
    extensions: [
        StarterKit,
        Underline, // Add Underline extension
        Image,
        TextAlign.configure({
            types: ['heading', 'paragraph'], // Enable text alignment
        }),
        BulletList,
        OrderedList,
        ListItem, // Add this for lists to work
        Link.configure({
            openOnClick: true, // Enable clicking links to open in a new tab
            HTMLAttributes: {
                target: '_blank', // Default behavior for opening links
                rel: 'noopener noreferrer',
            },
        }),
    ],
    content: '<p>Start editing here...</p>',
    onUpdate({ editor }) {
        content.value = editor.getHTML() // Update content ref on changes
    },
})

function addLink() {
    if (!editor.value || !editor.value.state || !editor.value.state.selection) {
        console.error('Editor is not ready or selection is unavailable.')
        return
    }

    const { selection } = editor.value.state
    if (!selection || selection.empty) {
        alert('Please select some text to create a link.')
        return
    }

    const url = prompt('Enter the URL:')

    if (url && url.trim()) {
        editor.value
            .chain()
            .focus()
            .extendMarkRange('link') // Extend selection to apply the link
            .setLink({ href: url.trim() }) // Set the link
            .run()

        //console.log('Editor Content:', editor.value.getHTML()) // Debugging
    } else {
        alert('Please enter a valid URL.')
    }
}
onBeforeMount(() => {
  if (!document.value) {
    alert('Sorry, please select a document first')
    navigateTo('/staff/staffDocuments')
  }
})

const loadDocuments = async () => {
    //console.log('document',document.value.documentId)    
    documentId.value = document.value.documentId 
    try {
        const staffToken = localStorage.getItem('staffToken')
        if (!staffToken) {
            alert('Sorry you need to re-login from the link provided by your gym (7101)')
            navigateTo('/')
            return
        }

       
        try {
         
            const [gymsRes, staffRes,response] = await Promise.all([
            fetchGymsInfoByStaff(staffToken),
            getStaffProfile(staffToken, API_BASE_URL),
            fetchDocumentByIdByStaff(staffToken, API_BASE_URL, documentId.value)
        ])
            if (!staffRes.staffAccessDocuments) {
            const gymName =
                gyms.value[0]?.name ||
                'your gym'
            alert(`Sorry, you don’t have permission to access programs at ${gymName}.`)
            return router.replace('/staff/staffDashboard')
        }
        if (!gymsRes.success) {
            localStorage.removeItem('staffToken') // Clear the token from localStorage
            router.push('/login')
        } else if (gymsRes.data == '') {
            router.push('/addGym')
        } else {
            gyms.value = gymsRes.data
            selectedGym.value = gyms.value.data
            //console.log('membershipRes',membershipRes)
           
            //console.log("here", gyms.value)
        }
            if (response.success) {
                const doc = response.data;
                documentName.value = doc.documentTitle;
                content.value = doc.documentContent;
                signature_required.value = doc.signature_required;
                documentGymId.value = doc.gymId
                editor.value
                    .chain()
                    .focus()
                    .setContent(content.value)
                    .run();
            } else {
                alert(response.message || 'Failed to load document.');
                throw new Error(response.message);
            }
        } catch (err) {
            console.error('Error fetching document:', err);
            alert('Failed to load document details.');
            navigateTo('/staff/staffDocuments')
        }
    } catch (err) {
        error.value = err.message
        console.error('Error loading documents:', err)
    }
}

async function handleSubmit() {
    try {
        const staffToken = localStorage.getItem('staffToken');
        if (!staffToken) {
            alert('Sorry you need to re-login from the link provided by your gym (7103)')
            router.push('/');
            return;
        }

        if (!documentName.value.trim() || !content.value.trim()) {
            alert('Document Name and Content are required.');
            return;
        }

        const updatedDocument = {
            documentId:documentId.value,
            documentTitle: documentName.value.trim(),
            documentContent: content.value.trim(),
            signature_required: signature_required.value,
        };

        const response = await updateDocumentByStaff(staffToken, API_BASE_URL, updatedDocument);
        if (response.success) {
            alert('Document updated successfully!');
            router.push('/staff/staffDocuments'); // Redirect back to documents list
        } else {
            throw new Error(response.message || 'Failed to update document.');
        }
    } catch (err) {
        console.error('Error updating document:', err);
        alert(err.message);
    }
}



function populateDefaultWaiver() {
    if (!editor.value) {
        console.error('Editor is not initialized.')
        return
    }
    content.value = defaultWaiverContent;
    editor.value
        .chain()
        .focus()
        .setContent(defaultWaiverContent) // Replace the editor content
        .run()

    console.log('Editor populated with default waiver content.')
}

const defaultWaiverContent = `
  <h2>{ gym_name } Liability Waiver</h2>
  <p><strong>Assumption of Risk; Release of Liability; Indemnification Agreement</strong></p>
  <p>
    THIS IS A LEGALLY BINDING AGREEMENT. PLEASE READ IT CAREFULLY BEFORE SIGNING.
  </p>
  <p>
    In consideration of my participation in activities, use of equipment, and access to facilities
    provided by { gym_name }, I, { member_first_name } { member_last_name }, agree to the following:
  </p>

  <h3>1. Assumption of Risk</h3>
  <p>
    I understand that participating in fitness activities, including but not limited to cardiovascular exercise,
    weightlifting, and resistance training, involves inherent risks. These risks include, but are not limited to,
    bodily injury, muscle strains, heart attack, and other medical conditions. I acknowledge that injuries can occur
    as a result of my own actions, the actions of others, or equipment failure.
  </p>
  <p>
    I willingly assume all risks associated with my participation in activities at { gym_name } and accept full
    responsibility for my safety and well-being.
  </p>

  <h3>2. Medical Fitness and Responsibility</h3>
  <p>
    I certify that I am in good physical health and have no medical conditions or impairments that would prevent me
    from safely participating in fitness activities. If I have any medical concerns, I have consulted a physician and
    obtained approval to engage in exercise. I understand that it is my responsibility to monitor my own health and
    stop any activity if I experience discomfort or distress.
  </p>

  <h3>3. Release of Liability</h3>
  <p>
    I hereby release and hold harmless { gym_name }, its employees, owners, directors, agents, affiliates, and contractors
    from any and all liability, claims, or demands arising from injuries, illnesses, or damages that occur as a result
    of my participation in fitness activities. This includes but is not limited to claims based on negligence or
    equipment malfunction.
  </p>
  <p>
    I understand that this waiver applies to my use of any facilities, equipment, or services provided by { gym_name },
    whether on the premises or through virtual platforms.
  </p>

  <h3>4. Indemnification</h3>
  <p>
    I agree to indemnify and hold harmless { gym_name } from any claims, damages, or expenses, including legal fees,
    arising from my actions or omissions while participating in activities. This indemnification extends to any
    injuries or damages caused to other participants or third parties due to my negligence.
  </p>

  <h3>5. Emergency Contact</h3>
  <p>
    In the event of an emergency, please contact:
  </p>
  <ul>
    <li><strong>Emergency Contact Name:</strong> { contact_name }</li>
    <li><strong>Emergency Contact Phone:</strong> { contact_phone }</li>
  </ul>

  <h3>6. General Rules and Regulations</h3>
  <p>
    I agree to abide by all rules and regulations established by { gym_name }. These include, but are not limited to:
  </p>
  <ul>
    <li>Using equipment responsibly and as instructed.</li>
    <li>Maintaining proper hygiene and cleanliness while using the facilities.</li>
    <li>Respecting other members, staff, and the property of { gym_name }.</li>
    <li>Reporting any equipment malfunctions or safety hazards to staff immediately.</li>
  </ul>

  <h3>7. Acknowledgment and Agreement</h3>
  <p>
    By signing this waiver, I acknowledge that I have read and understood its terms and conditions. I agree to the
    waiver, release, and indemnification outlined above, and I voluntarily accept these terms as a condition of my
    participation at { gym_name }.
  </p>
  <p>
    <strong>Member Name:</strong> { member_first_name } { member_last_name }<br />
    <strong>Date of Birth:</strong> { dob }<br />
    <strong>Address:</strong> { address }<br />
    <strong>Phone:</strong> { phone }<br />
    <strong>Date:</strong> { today_date }
  </p>
 

`;
const membershipContractTemplate = `
<h2>{ membership_title } Membership Contract</h2>
<p><strong>Agreement between { gym_name } and { member_first_name } { member_last_name }</strong></p>

<p>This Membership Contract ("Agreement") is made and entered into on { today_date } between { gym_name }, located at { address }, and { member_first_name } { member_last_name } ("Member").</p>

<h3>1. Membership Details</h3>
<ul>
    <li><strong>Membership Start Date:</strong> { start_date }</li>
    <li><strong>Membership Expiration Date:</strong> { end_date }</li>
    <li><strong>Membership Title:</strong> { membership_title }</li>
    <li><strong>Membership Duration:</strong> { membership_duration }</li>
    <li><strong>Membership Fees:</strong> { membership_fees }</li>
    <li><strong>Membership Recurrence:</strong> { membership_recurrence }</li>
</ul>

<h3>2. Terms of Membership</h3>
<p>
    The Member agrees to pay the agreed-upon membership fees. If applicable, a <strong>sign-up fee</strong> of { signup_fee } and a <strong>cancellation fee</strong> of { cancel_fee } will also be charged as per the terms of this contract. Late payments may result in a <strong>late payment fee</strong> of { membership_late_fee }.
</p>

<h3>3. Member Responsibilities</h3>
<ul>
    <li>Members are responsible for adhering to the gym's rules and policies at all times.</li>
    <li>Access to the gym is permitted only during <strong>access days:</strong> { membership_access_days }.</li>
    <li>The Member understands that attendance may be limited to <strong>{ membership_limit_sessions }</strong> sessions within a specific period.</li>
</ul>

<h3>4. Liability Waiver</h3>
<p>
    The Member acknowledges that participating in fitness activities involves inherent risks, including but not limited to injuries or accidents. The Member assumes all risks and agrees to release { gym_name } from any liability or claims arising from their use of the facilities or participation in gym activities.
</p>

<h3>5. Termination and Refund Policy</h3>
<p>
    Either party may terminate this Agreement by providing written notice. Refunds for unused portions of the membership, if applicable, will be calculated at the discretion of { gym_name }.
</p>

<h3>6. Emergency Contact</h3>
<p>
    In case of an emergency, the Member authorizes { gym_name } to contact:
</p>
<ul>
    <li><strong>Contact Name:</strong> { contact_name }</li>
    <li><strong>Contact Phone:</strong> { contact_phone }</li>
</ul>

<h3>7. Member Acknowledgment</h3>
<p>
    By signing this Agreement, the Member acknowledges that they have read and understood all the terms and conditions. The Member agrees to abide by the rules and policies of { gym_name } and accepts full responsibility for their actions.
</p>

<p>
    <strong>Member Name:</strong> { member_first_name } { member_last_name }<br />
    <strong>Date of Birth:</strong> { dob }<br />
    <strong>Address:</strong> { address }<br />
    <strong>Phone:</strong> { phone }<br />
    <strong>Date:</strong> { today_date }
</p>


`;



function populateMembershipContract() {
    if (!editor.value) {
        console.error('Editor is not initialized.');
        return;
    }
    content.value = membershipContractTemplate;
    editor.value
        .chain()
        .focus()
        .setContent(membershipContractTemplate) // Replace the editor content
        .run();

    console.log('Editor populated with membership contract template.');
}


function refreshDocuments() {
    console.log('Refreshing document...')
    loadDocuments() // Simply re-fetch the document
}


onMounted(async () => {
    console.log('Editor Instance on Mounted:', editor.value)
    await loadDocuments()
})
</script>
<template>
    <client-only>
        <Card class="w-full my-4">
            <CardHeader class="pb-3">
                <CardTitle class="flex items-center">
                    <span class="text-lg">
                        Edit document {{ documentName }}
                        <br />
                        <span class="text-gray-600 font-normal text-sm"></span>
                    </span>
                </CardTitle>
            </CardHeader>

            <CardContent class="grid gap-4">
                <!-- Document name field -->
                <div>
                    <label for="documentName" class="block  font-semibold text-sm">
                        Document Name
                    </label>
                    <input type="text" id="documentName" placeholder="Enter document name..."
                        class="w-full p-2 border border-gray-300 rounded max-w-[300px]" v-model="documentName" />
                </div>
                <div>
                    <label for="documentContent" class="block font-semibold text-sm">
                        Waiver/Contract Content
                    </label>
                    <!-- Toolbar -->
                    <div class="menu-bar ">

                        <button :class="{ active: editor.isActive('bold') }" class="flex items-center"
                            @click="editor.chain().focus().toggleBold().run()">
                            <Icon size="20" name="material-symbols:format-bold" />
                        </button>
                        <button :class="{ active: editor.isActive('italic') }" class="flex items-center"
                            @click="editor.chain().focus().toggleItalic().run()">
                            <Icon size="20" name="material-symbols:format-italic" />
                        </button>
                        <button :class="{ active: editor && editor.isActive('underline') }" class="flex items-center"
                            @click="editor.chain().focus().toggleUnderline().run()">
                            <Icon size="20" name="material-symbols:format-underlined" />
                        </button>
                        <button :class="{ active: editor.isActive('strike') }" class="flex items-center"
                            @click="editor.chain().focus().toggleStrike().run()">
                            <Icon size="20" name="material-symbols:format-strikethrough" />
                        </button>
                        <button :class="{ active: editor.isActive({ textAlign: 'left' }) }" class="flex items-center"
                            @click="editor.chain().focus().setTextAlign('left').run()">
                            <Icon size="20" name="material-symbols:format-align-left" />
                        </button>
                        <button :class="{ active: editor.isActive({ textAlign: 'center' }) }" class="flex items-center"
                            @click="editor.chain().focus().setTextAlign('center').run()">
                            <Icon size="20" name="material-symbols:format-align-center" />
                        </button>
                        <button :class="{ active: editor.isActive({ textAlign: 'right' }) }" class="flex items-center"
                            @click="editor.chain().focus().setTextAlign('right').run()">
                            <Icon size="20" name="material-symbols:format-align-right" />
                        </button>
                        <!-- Bullet Points Button -->
                        <button :class="{ active: editor && editor.isActive('bulletList') }" class="flex items-center"
                            @click="editor && editor.chain().focus().toggleBulletList().run()">
                            <Icon size="20" name="material-symbols:format-list-bulleted" />
                        </button>

                        <!-- Numbered List Button -->
                        <button :class="{ active: editor && editor.isActive('orderedList') }" class="flex items-center"
                            @click="editor && editor.chain().focus().toggleOrderedList().run()">
                            <Icon size="20" name="material-symbols:format-list-numbered" />
                        </button>

                        <!-- Link Button -->
                        <button :class="{ active: editor && editor.isActive('link') }" class="flex items-center"
                            @click="addLink()">
                            <Icon size="20" name="material-symbols:link" />
                        </button>
                        <button @click="editor.chain().focus().unsetLink().run()" class="flex items-center">
                            <Icon size="20" name="material-symbols:link-off" />
                        </button>
                        <button @click="refreshDocuments()" class="flex items-center">
                            <Icon size="20" name="material-symbols:refresh" />
                        </button>

                    </div>
                </div>
                <div class="flex gap-2">
                    <button @click="populateDefaultWaiver" class="flex rounded-lg bg-black text-white p-2 items-center">
                        <Icon size="20" name="material-symbols:article" />
                        <span class="ml-1">Use Waiver Template</span>
                    </button>

                    <button @click="populateMembershipContract"
                        class="flex rounded-lg bg-black text-white p-2 items-center">
                        <Icon size="20" name="material-symbols:article" />
                        <span class="ml-1">Use Contract Template</span>
                    </button>

                </div>

                <!-- TipTap Editor -->
                <div>

                    <div id="documentContent" class="border border-gray-300 rounded p-2">
                        <EditorContent :editor="editor" class="tiptap-editor" />
                    </div>
                </div>
                <div class="text-sm">
                    <div class="text-lg font-semibold">Member Information Placeholders</div>
                    You can use placeholders in your document to automatically populate member-specific details, such as
                    their name, date of birth, and address, when the document is linked to a member. Placeholders must
                    be enclosed in curly braces {...} to function correctly.
                    <h3>Available Placeholders:</h3>
                    <ul>
                        <li><strong>{gym_name}</strong>: Gym name</li>
                        <li><strong>{member_first_name}</strong>: Member's first name</li>
                        <li><strong>{member_last_name}</strong>: Member's first name</li>
                        <li><strong>{dob}</strong>: Member's date of birth</li>
                        <li><strong>{address}</strong>: Member's address</li>
                        <li><strong>{phone}</strong>: Member's phone number</li>
                        <li><strong>{contact_name}</strong>: Emergency contact name (if available)</li>
                        <li><strong>{contact_phone}</strong>: Emergency contact phone number</li>
                        <li><strong>{today_date}</strong>: Date of today</li>

                    </ul>
                    <p>
                        By using these placeholders, you can customize your documents to automatically include
                        personalized details for each member.
                    </p>
                    <h3 class="font-semibold text-lg">Membership Information Placeholders</h3>

                    <ul>
                        <li><strong>{start_date}</strong>: Membership start date</li>
                        <li><strong>{end_date}</strong>: Membership expiration date (if applicable)</li>
                        <li><strong>{signup_fee}</strong>: Membership sign-up cost</li>
                        <li><strong>{cancel_fee}</strong>: Membership cancellation cost</li>
                        <li><strong>{membership_duration}</strong>: The duration of the membership</li>
                        <li><strong>{membership_title}</strong>: Membership title</li>
                        <li><strong>{membership_fees}</strong>: Membership fees (either recurring or one-time)</li>
                        <li><strong>{membership_recurrence}</strong>: The recurrence of the membership, if applicable
                            (e.g., "1 month")</li>
                        <li><strong>{membership_late_fee}</strong>: The late payment fee</li>
                        <li><strong>{membership_access_days}</strong>: The days or sessions members can attend</li>
                        <li><strong>{membership_limit_sessions}</strong>: The number of sessions limited within a period
                        </li>
                    </ul>
                </div>
                <div class=" r max-w-[300px] border rounded-lg p-2">
                    <label class="flex items-center gap-2 cursor-pointer">


                        <span>Signature Required?</span>
                        <Switch class="ml-auto" v-model:checked="signature_required" />
                    </label>
                </div>

                <!-- Submit button -->
                <div class="">
                    <button @click="handleSubmit" class="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
                        Save Document
                    </button>
                </div>
            </CardContent>
        </Card>
    </client-only>
</template>
<style>
.menu-bar {
    display: flex;
    gap: 10px;
}

.menu-bar button {
    padding: 5px 10px;
    border: 1px solid #ccc;
    background-color: #f9f9f9;
    cursor: pointer;
    border-radius: 4px;
}

.menu-bar button:hover {
    background-color: #e0e0e0;
}

.menu-bar button.active {
    background-color: #007bff;
    color: #fff;
    border-color: #0056b3;
}

#documentContent {
    height: 600px;
    /* Set the editor height */
    overflow-y: auto;
    /* Enable scrolling for overflow */
}

#documentContent:focus-within {
    outline: none;
    /* Remove focus outline */
}

.tiptap {
    outline: none;
    /* Ensure the editor itself doesn't have an outline */

}

.tiptap-editor u {
    text-decoration: underline;
}

.tiptap-editor ul {
    list-style-type: disc;
    margin-left: 20px;
}

.tiptap-editor ol {
    list-style-type: decimal;
    margin-left: 20px;
}

.tiptap-editor a {
    color: blue;
    text-decoration: underline;
    cursor: pointer;
}

.tiptap-editor ol {
    list-style-type: none;
    /* Remove default numbering */
    counter-reset: list-counter;
    /* Initialize counter */
    margin-left: 20px;
}

.tiptap-editor ol li {
    counter-increment: list-counter;
    /* Increment counter for each list item */
    margin-bottom: 8px;
}

.tiptap-editor ol li::before {
    content: counter(list-counter) ".";
    /* Display the counter followed by a dot */
    font-weight: bold;
    /* Make the number bold */
    margin-right: 10px;
    /* Add space between the number and the text */
}

/* Style for small screens */
@media (max-width: 768px) {
    .menu-bar {
        flex-wrap: wrap;
        /* Allow toolbar buttons to wrap onto new lines */
        gap: 5px;
        /* Reduce spacing for smaller screens */
    }

    #documentContent {
        min-height: 200px;
        /* Reduce height for smaller devices */
        padding: 8px;
        /* Add padding for better touch interaction */
    }

    .tiptap-editor {
        font-size: 14px;
        /* Adjust font size for readability on mobile */
    }

    .form-checkbox {
        width: 16px;
        height: 16px;
    }

    button {
        padding: 8px 10px;
        /* Adjust button padding */
        font-size: 14px;
        /* Adjust button text size */
    }

    input[type="text"] {
        font-size: 14px;
        /* Adjust input text size */
        padding: 6px;
        /* Reduce padding for compact input fields */
    }
}
</style>