<template>
    <nav class="sticky top-0 z-50 w-full shadow-sm backdrop-blur supports-[backdrop-filter]:bg-black/0"
        :style="{ backgroundColor: bgColor, color: textColor }" role="navigation" aria-label="Public Gym Top Bar">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div class="flex h-14 items-center justify-between">
                <!-- Left: Logo + Name -->
                <NuxtLink to="/public" class="flex items-center gap-3 group">
                    <div class="flex items-center justify-center h-10 w-10 rounded-full bg-black/10 overflow-hidden ring-1 ring-black/10"
                        :style="{ color: textColor }" aria-label="Gym logo">
                        <img v-if="gym.profilePictureUrl" :src="gym.profilePictureUrl" :alt="gym.name || 'Gym Logo'"
                            crossorigin="anonymous" class="h-full w-full " />
                        <span v-else class="font-semibold" :style="{ color: textColor }">
                            {{ initials(gym.name, '') }}
                        </span>
                    </div>

                    <div class="hidden sm:block">
                        <span class="font-semibold leading-tight" :style="{ color: textColor }">
                            {{ gym.name || 'Gym' }}
                        </span>
                    </div>
                </NuxtLink>


                <!-- Right: Nav + Actions -->
                <div class="hidden md:flex items-center gap-2 text-sm">
                    <ul class="flex items-center gap-1">
                        <li>
                            <NuxtLink to="#instructors" class="px-3 py-2 rounded-lg hover:bg-black/10 transition"
                                :style="{ color: textColor }">Instructors</NuxtLink>
                        </li>
                        <li>
                            <NuxtLink to="#programs" class="px-3 py-2 rounded-lg hover:bg-black/10 transition"
                                :style="{ color: textColor }">Programs</NuxtLink>
                        </li>
                        <li>
                            <NuxtLink to="#memberships" class="px-3 py-2 rounded-lg hover:bg-black/10 transition"
                                :style="{ color: textColor }">Memberships</NuxtLink>
                        </li>
                        <li>
                            <NuxtLink to="#timetable" class="px-3 py-2 rounded-lg hover:bg-black/10 transition"
                                :style="{ color: textColor }">Timetable</NuxtLink>
                        </li>
                    </ul>

                    <div class="ml-2 flex items-center gap-2">
                        <a v-if="telUrl || mapsUrl" :href="telUrl || mapsUrl"
                            class="px-3 py-2 rounded-xl ring-1 transition hover:ring-2 "
                            :style="{ color: textColor, borderColor: 'transparent', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.15)' }">
                            Contact
                        </a>
                        <a :href="`/loginMember/${gym.id}`"
                            class="flex items-center justify-center rounded-lg px-3 py-2 text-center font-medium whitespace-nowrap"
                            :style="{ backgroundColor: btnBg, color: btnText }">
                            Member Login
                        </a>
                    </div>
                </div>


                <!-- Mobile menu button -->
                <button class="md:hidden inline-flex items-center justify-center rounded-lg p-2 ring-1 ring-black/10"
                    :style="{ color: textColor }" @click="menuOpen = !menuOpen"
                    :aria-expanded="menuOpen ? 'true' : 'false'" aria-controls="mobile-nav">
                    <span class="sr-only">Toggle menu</span>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="h-6 w-6">
                        <path v-if="!menuOpen" fill-rule="evenodd"
                            d="M3.75 5.25a.75.75 0 0 1 .75-.75h15a.75.75 0 0 1 0 1.5h-15a.75.75 0 0 1-.75-.75Zm0 6a.75.75 0 0 1 .75-.75h15a.75.75 0 0 1 0 1.5h-15a.75.75 0 0 1-.75-.75Zm.75 5.25a.75.75 0 0 0 0 1.5h15a.75.75 0 0 0 0-1.5h-15Z"
                            clip-rule="evenodd" />
                        <path v-else fill-rule="evenodd"
                            d="M5.47 5.47a.75.75 0 0 1 1.06 0L12 10.94l5.47-5.47a.75.75 0 1 1 1.06 1.06L13.06 12l5.47 5.47a.75.75 0 1 1-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 0 1-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 0 1 0-1.06Z"
                            clip-rule="evenodd" />
                    </svg>
                </button>
            </div>
        </div>


        <!-- Mobile nav -->
        <div v-show="menuOpen" id="mobile-nav" class="md:hidden border-t border-black/10" :style="{ color: textColor }">
            <div class="space-y-1 px-4 py-3">
                <NuxtLink to="#instructors" class="block rounded-lg px-3 py-2 hover:bg-black/10">Instructors</NuxtLink>
                <NuxtLink to="#programs" class="block rounded-lg px-3 py-2 hover:bg-black/10">Programs</NuxtLink>
                <NuxtLink to="#memberships" class="block rounded-lg px-3 py-2 hover:bg-black/10">Memberships</NuxtLink>
                <NuxtLink to="#timetable" class="block rounded-lg px-3 py-2 hover:bg-black/10">Timetable</NuxtLink>
                <div class="mt-2 flex items-center gap-2">
                    <a v-if="telUrl || mapsUrl" :href="telUrl || mapsUrl"
                        class="flex-1 rounded-lg px-3 py-2 ring-1 ring-black/10 text-center">Contact</a>
                    <NuxtLink :to="`/loginMember/${gym.id}`" class="flex-1 rounded-lg px-3 py-2 text-center font-medium"
                        :style="{ backgroundColor: btnBg, color: btnText }">Member Login</NuxtLink>
                </div>
            </div>
        </div>
    </nav>
    <section class="relative flex flex-col items-center justify-center text-center py-12 sm:py-20"
        :style="{ backgroundColor: bgColor, color: textColor }">
        <div class="px-4 flex flex-col items-center gap-3">
            <!-- Rounded logo -->
            <div class="w-28 h-28 rounded-full bg-black/10 overflow-hidden flex items-center justify-center
         shadow-[0_0_36px_rgba(255,255,255,0.9)]">
                <img v-if="gym.profilePictureUrl" :src="gym.profilePictureUrl" :alt="gym.name || 'Gym Logo'"
                    class="w-full h-full object-cover object-center" loading="lazy" decoding="async" />
                <span v-else class="text-xl font-semibold" :style="{ color: textColor }">
                    {{ initials(gym.name || 'Gym') }}
                </span>
            </div>

            <!-- Gym name -->
            <h1 class="text-3xl sm:text-4xl font-bold tracking-tight">
                {{ gym.name || 'Gym' }}
            </h1>

            <!-- Location -->
            <p v-if="locationLine" class="mt-1 text-sm sm:text-base opacity-80">
                {{ locationLine }}
            </p>
        </div>
    </section>
    <section v-if="instructors && instructors.length" id="instructors" class="relative py-12 sm:py-16">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div class="flex items-center justify-center">
                <h2 class="text-2xl sm:text-2xl font-bold text-center mb-12 w-fit p-4 rounded-3xl"
                    :style="{ backgroundColor: bgColor }">
                    Instructors at {{ gym.name }}
                </h2>
            </div>


            <div class="grid gap-6" :class="instructors.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'">
                <div v-for="(ins, index) in instructors" :key="ins.instructorId || ins.instructor_id"
                    :style="{ borderColor: bgColor }" :class="[
                        'relative overflow-hidden rounded-2xl bg-white/95 shadow-sm ring-1 ring-black/5 flex flex-col sm:flex-row ',
                        // center when only one instructor total
                        instructors.length === 1 ? 'max-w-3xl mx-auto w-full' : '',
                        // if odd number of instructors AND this is the last one → span both cols & center on lg
                        instructors.length > 1 &&
                            instructors.length % 2 === 1 &&
                            index === instructors.length - 1
                            ? 'lg:col-span-2 lg:mx-auto'
                            : ''
                    ]">

                    <!-- LEFT: Instructor info -->
                    <div class="relative z-10 flex-1 p-6 text-left flex flex-col gap-2">
                        <!-- Avatar -->
                        <div class="mb-2">
                            <img v-if="ins.photoUrl || ins.instructorPhotoUrl"
                                :src="ins.photoUrl || ins.instructorPhotoUrl"
                                :alt="`${(ins.firstName || ins.instructorFirstName) || ''} ${(ins.lastName || ins.instructorLastName) || ''}`.trim() || 'Instructor'"
                                class="w-20 h-20 rounded-full object-cover object-center ring-1 ring-black/10" />
                            <div v-else
                                class="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center text-lg font-semibold text-gray-700">
                                {{
                                    ((ins.firstName || ins.instructorFirstName || '')[0] || '') +
                                    ((ins.lastName || ins.instructorLastName || '')[0] || '') || '??'
                                }}

                            </div>
                        </div>

                        <!-- Name + title -->
                        <h3 class="text-lg font-semibold">
                            {{ ins.firstName || ins.instructorFirstName || '' }} <span v-if="ins.alias">{{ '"' +
                                ins.alias + '"' || '' }}</span>
                            {{ ins.lastName || ins.instructorLastName || '' }}
                            <span v-if="flagCode(ins.country)" class="fi" :class="`fi-${flagCode(ins.country)}`"
                                aria-hidden="true"> </span>
                        </h3>

                        <p v-if="ins.title || ins.instructorTitle" class="text-sm text-gray-600 mt-1">
                            {{ ins.title || ins.instructorTitle }}
                        </p>

                        <!-- Description / achievements -->
                        <p v-if="ins.description || ins.instructorDescription"
                            class="mt-3 text-xs text-gray-700 line-clamp-8 w-[65%]">
                            <span v-html="nl2brSafe(ins.description || ins.instructorDescription)"></span>
                        </p>

                        <!-- Achievements -->
                        <p v-if="ins.instructorAchievements" class="mt-3 text-xs text-gray-500">
                            <span v-html="nl2brSafe(ins.instructorAchievements)"></span>
                        </p>
                        <!-- Country -->
                        <p v-if="ins.country" class="mt-3 text-xs text-gray-500">

                        </p>

                        <!-- Optional gallery -->
                        <div v-if="(ins.images && ins.images.length) || (ins.InstructorImages && ins.InstructorImages.length)"
                            class="mt-4 flex flex-wrap gap-2">
                            <img v-for="img in (ins.images || ins.InstructorImages || [])"
                                :key="img.imageId || img.id || img.instructorImgUrl || img.url"
                                :src="img.url || img.instructorImgUrl"
                                class="w-12 h-12 rounded-md object-cover object-center ring-1 ring-black/10" />
                        </div>
                    </div>

                    <!-- RIGHT: Photo with gradient -->
                    <div class="pointer-events-none absolute inset-y-0 right-0 w-[55%] min-h-[160px] overflow-hidden">
                        <img :src="ins.photoUrl || ins.instructorPhotoUrl || '../_nuxt/assets/img/blank_dp.png'"
                            :alt="`${(ins.firstName || ins.instructorFirstName || '')} ${(ins.lastName || ins.instructorLastName || '')}`.trim() || 'Instructor'"
                            class="w-full h-full object-cover object-top" style="
      -webkit-mask-image: linear-gradient(to left, black 20%, transparent 100%);
      mask-image: linear-gradient(to left, black 20%, transparent 100%);
    " />
                    </div>



                </div>
            </div>
        </div>
    </section>
    <section v-if="programs && programs.length" id="programs" class="relative py-12 sm:py-16"
        :style="{ backgroundColor: bgColor || '#ffffff' }">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 class="text-2xl sm:text-2xl font-bold text-center mb-12 text-black">
                Programs at {{ gym.name }}
            </h2>

            <div class="grid gap-6 justify-items-center"
                :class="programs.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'">
                <div v-for="(program, index) in programs" :key="program.id || program.programId" :class="[
                    'relative flex flex-col h-fit rounded-2xl bg-white/95 max-w-[600px] ',
                    // center when only one total
                    programs.length === 1 ? 'mx-auto' : '',
                    // if odd number of programs AND this is the last one → span both cols & center on lg
                    programs.length > 1 && programs.length % 2 === 1 && index === programs.length - 1
                        ? 'lg:col-span-2 lg:mx-auto min-w-[50vw]'
                        : ''
                ]">
                    <!-- TOP: Program info -->
                    <div class="px-6 pt-6 pb-4 flex flex-col gap-2 text-left">
                        <!-- Icon + name + type -->
                        <div class="flex flex-col items-center ">
                            <div class="w-24 h-24 rounded-full  flex items-center justify-center"
                                :style="{ backgroundColor: program.color || '#000' }">
                                <Icon :name="getProgramIcon(program.type)" size="60" :style="{ color: '#fff' }" />
                            </div>
                            <div class="flex flex-col items-center border-b-4 py-8 "
                                :style="{ borderColor: bgColor || '#fff' }">
                                <h3 class="text-lg font-semibold text-black">
                                    {{ program.name || 'Program' }}
                                </h3>
                                <p v-if="program.type" class="text-xs text-gray-600">
                                    {{ program.type }}
                                </p>
                            </div>
                        </div>

                        <!-- Description -->


                    </div>

                    <!-- BOTTOM: Image / gradient strip -->
                    <div class="mt-2 relative h-auto w-full overflow-hidden rounded-2xl pb-8">
                        <!-- Background: image or gradient (unchanged, just positioned behind) -->
                        <img v-if="program.photoUrl" :src="program.photoUrl" :alt="program.name || 'Program image'"
                            class="absolute inset-0 w-full h-full object-cover object-center pt-8" style="
      opacity: 0.5;
      -webkit-mask-image: linear-gradient(to top, black 25%, transparent 100%);
      mask-image: linear-gradient(to top, black 25%, transparent 100%);
    " />
                        <div v-else class="absolute inset-0 w-full h-full" :style="{
                            backgroundImage: `linear-gradient(
        to top,
        ${program.color || bgColor || '#111827'},
        ${program.color || '#4b5563'} 40%,
        transparent 100%
      )`,
                            WebkitMaskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
                            maskImage: 'linear-gradient(to top, black 25%, transparent 100%)'
                        }"></div>

                        <!-- Text OVER the background -->
                        <p v-if="program.description" class="relative z-10 text-sm py-4 px-8">
                            <span v-html="nl2brSafe(program.description)"></span>
                        </p>
                    </div>

                </div>
            </div>
        </div>
    </section>
    <section v-if="gymSessions" id="timetable" class="flex-cols justify-center ">
        <div class="flex justify-center">
            <h2 class="text-2xl sm:text-2xl font-bold text-center my-12 text-black w-fit p-4 rounded-3xl"
                :style="{ backgroundColor: bgColor || '#ffffff' }">
                {{ gym.name || 'Gym' }} Timetable
            </h2>
        </div>
        <div class=" rounded-md grid grid-cols-1 xs:grid-cols-4 md:grid-cols-8 mx-4">


            <div class="flex align-center justify-center col-span-1 xs:col-span-4 md:col-span-8 items-center">
                <Icon @click="previousWeek" name="material-symbols:arrow-circle-left-rounded"
                    class="text-black cursor-pointer" size="30" />
                <div class="date-range text-sm px-4 py-2 border m-1 rounded-full border-black font-semibold">
                    {{ formatDate(startOfWeek) }} - {{ formatDate(endOfWeek) }}
                </div>
                <Icon @click="nextWeek" name="material-symbols:arrow-circle-right-rounded"
                    class="text-black  cursor-pointer" size="30" />
                <Icon @click="resetWeek" name="material-symbols:forward-circle-rounded"
                    class="text-black cursor-pointer" size="30" />
            </div>

        </div>
        <div class="grid gap-4 grid-cols-1 md:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]"
            :style="{ '--cols': (daysWithSessions?.length || 1) }">
            <div v-for="(day) in visibleDays" :key="day" class="col-span-1">
                <div :class="[
                    'm-1 text-sm bg-black rounded-md text-white justify-center flex py-1 items-center font-semibold',
                    isToday(addDaysToDate(startOfWeek, daysOfWeek.indexOf(day))) ? 'border-0 border-green-500 bg-green-800' : ''
                ]">
                    {{ day }}
                    <span class="text-xs italic ml-1 font-normal">
                        {{ formatDate(addDaysToDate(startOfWeek, daysOfWeek.indexOf(day))) }}
                    </span>
                </div>
                <div class="min-h-[50px] flex border rounded-md m-1 text-xs ">
                    <!-- Dynamically display sessions for each day -->
                    <div v-if="daySessions[day].length" class="w-full">
                        <div v-for="(session, sessionIndex) in daySessions[day]" :key="sessionIndex" :style="{}"
                            class="w-full cursor-pointer" draggable="false" @dragstart="onDragStart(session)">
                            <div v-if="sessionInWeekCheck(session, startOfWeek)"
                                class="w-full h-2/3 flex border-4 rounded-lg px-2 py-1"
                                :style="{ borderColor: session.sessionColor, backgroundColor: isBeforeNow(addDaysToDate(startOfWeek, dayNumber(day)), session) ? 'gray' : '' }">

                                <div class="w-full text-sm whitespace-nowrap text-ellipsis text-xs ">
                                    <div class="flex">
                                        <b class="mr-1 overflow-hidden">{{ session.program.programName }} </b>
                                        <div class="ml-auto">
                                            <div class="float-right flex relative justify-center group">
                                                <!-- Room Color Dots -->
                                                <div v-for="room in session.room" :key="room.roomId"
                                                    :style="{ backgroundColor: room.roomColor }"
                                                    class="w-3 h-3 rounded-full ml-[-10px]"></div>

                                                <!-- Grouped Tooltip -->
                                                <div class="absolute bottom-full mb-2 right-0 transform
            hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-50">
                                                    {{session.room.map(room => room.roomName).join(', ')}}
                                                    <div class="absolute right-0 transform top-full
            w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                                                </div>
                                            </div>
                                        </div>

                                    </div>
                                    <div class="text-xs overflow-hidden">{{ session.sessionName }}</div>
                                    <div class="text-lg font-bold">
                                        {{ session.sessionStartHour }}:{{ session.sessionStartMinutes }}-{{
                                            session.sessionEndHour }}:{{
                                            session.sessionEndMinutes }}
                                    </div>
                                    <div class="float-right flex relative justify-center group"
                                        aria-label="Instructors: {{ session.instructors.map(instr => instr.instructorFirstName).join(', ') }}"
                                        tabindex="0">
                                        <!-- Instructor Images -->
                                        <div v-for="instructor in session.instructors" :key="instructor.instructorId"
                                            class="flex">
                                            <img :src="instructor.instructorPhotoUrl ? instructor.instructorPhotoUrl : profile_picture"
                                                alt="Instructor Photo"
                                                class="max-w-[200%] w-5 h-5 rounded-full ml-[-10px]" />
                                        </div>

                                        <!-- Grouped Tooltip -->
                                        <div class="absolute bottom-full mb-2 right-0 transform
            hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-50">
                                            {{session.instructors.map(instr => instr.instructorFirstName).join(',')
                                            }}
                                            <div class="absolute right-0 transform top-full
            w-0 h-0 border-t-8 border-t-gray-800 border-x-8 border-x-transparent border-b-0"></div>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </div>
                    </div>
                    <div v-else class="flex justify-center text-center items-center h-full w-full font-bold mt-1">
                    </div>
                </div>

            </div>
        </div>

    </section>
    <section v-if="memberships && memberships.length" id="memberships" class="relative py-12 sm:py-16 bg-white'">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 class="text-2xl sm:text-2xl font-bold text-center mb-12 text-black">
                Memberships at {{ gym.name }}
            </h2>

            <div class="grid gap-6" :class="memberships.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'">
                <div v-for="(m, index) in memberships" :key="m.id" :style="{ borderColor: m.color }" :class="[
                    'relative flex flex-col overflow-hidden rounded-2xl bg-white/95 max-w-[600px] border-8',
                    // center when only one total
                    memberships.length === 1 ? 'mx-auto' : '',
                    // odd number and this is last → center on last row
                    memberships.length > 1 &&
                        memberships.length % 2 === 1 &&
                        index === memberships.length - 1
                        ? 'lg:col-span-2 lg:mx-auto'
                        : ''
                ]">
                    <!-- TOP: Membership info -->
                    <div class="px-6 pt-6 pb-4 flex flex-col gap-3 text-left">
                        <!-- Icon bubble + name/type -->
                        <div class="flex flex-col items-center">
                            <div class="w-24 h-24 rounded-full flex items-center justify-center"
                                :style="{ backgroundColor: m.color || '#000' }">
                                <!-- Simple membership icon -->
                                <Icon name="material-symbols:workspace-premium" size="60" class="text-white" />
                            </div>

                            <div class="flex flex-col items-center border-b-4 py-6"
                                :style="{ borderColor: bgColor || '#fff' }">
                                <h3 class="text-lg font-semibold text-black">
                                    {{ m.name || 'Membership' }}
                                </h3>
                                <p v-if="m.type" class="text-xs text-gray-600 capitalize">
                                    {{ m.type }}
                                </p>
                            </div>
                        </div>

                        <!-- Pricing / duration summary -->
                        <div class="flex flex-col items-center gap-1 text-xs text-gray-700 mt-2">
                            <div v-if="m.paymentAmount" class="text-center ">
                                <div class="font-bold text-black text-xl">
                                    ${{ Number(m.paymentAmount).toFixed(2) }}
                                </div>

                                <!-- One-time price -->
                                <template v-if="m.paymentStructureType == 'one'">
                                    <span class="ml-1 text-gray-600">One time price</span>
                                </template>

                                <!-- Per-session price -->
                                <template v-else-if="m.paymentStructureType == 'per'">
                                    <span class="ml-1 text-gray-600">Per session price</span>
                                </template>

                                <!-- Subscription: keep your existing period display -->
                                <template v-else-if="m.paymentStructureType == 'sub'">
                                    <span v-if="m.paymentPeriodType && m.paymentPeriod">
                                        / {{ m.paymentPeriod }} {{ m.paymentPeriodType }}
                                    </span>
                                    <span v-else-if="m.paymentPeriodType">
                                        / {{ m.paymentPeriodType }}
                                    </span>
                                </template>

                                <!-- Fallback (unknown type) -->
                                <template v-else>
                                    <span class="ml-1 text-gray-500">{{ m.paymentStructureType }}</span>
                                </template>
                            </div>

                            <div v-if="m.signupFee && Number(m.signupFee) > 0">
                                Signup fee:
                                <span class="font-semibold">
                                    ${{ Number(m.signupFee).toFixed(2) }}
                                </span>
                            </div>

                            <div v-if="m.durationType && m.duration">
                                Duration:
                                <span class="font-semibold">
                                    {{ m.duration }} {{ m.durationPeriod || '' }}
                                </span>
                                <span class="ml-1">({{ m.durationType }})</span>
                            </div>

                            <div v-else-if="m.durationType === 'ongoing'">
                                Duration:
                                <span class="font-semibold">Ongoing</span>
                            </div>
                        </div>
                    </div>

                    <!-- BOTTOM: Image / gradient strip with description overlay -->
                    <div class="mt-2 relative h-48 w-full overflow-hidden">
                        <!-- Background image if present -->
                        <img v-if="m.pictureUrl" :src="m.pictureUrl" :alt="m.name || 'Membership image'"
                            class="absolute inset-0 w-full h-full object-cover object-center" style="
                opacity: 0.5;
                -webkit-mask-image: linear-gradient(to top, black 25%, transparent 100%);
                mask-image: linear-gradient(to top, black 25%, transparent 100%);
                " />
                        <!-- Otherwise gradient based on membership color -->
                        <div v-else class="absolute inset-0 w-full h-full" :style="{
                            backgroundImage: `linear-gradient(
                    to top,
                    ${m.color || bgColor || '#111827'},
                    ${m.color || '#4b5563'} 40%,
                    transparent 100%
                )`,
                            WebkitMaskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
                            maskImage: 'linear-gradient(to top, black 25%, transparent 100%)'
                        }"></div>

                        <!-- Text OVER the background -->
                        <p v-if="m.description" class="relative z-10 text-sm py-4 px-8">
                            {{ m.description }}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </section>
    <!-- Contact Section -->
    <section id="contact" class="relative py-12 sm:py-16" :style="{ backgroundColor: bgColor, color: textColor }">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 class="text-2xl sm:text-3xl font-bold text-center mb-8">Contact</h2>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <!-- Left: Contact form -->
                <form class="rounded-2xl p-6 " :style="{ backgroundColor: 'rgba(255,255,255,0.3)' }"
                    @submit.prevent="submitContact">
                    <div class="space-y-5">
                        <div>
                            <label for="contact-email" class="block text-sm font-medium mb-1">Email</label>
                            <input id="contact-email" v-model="contactEmail" type="email" inputmode="email"
                                autocomplete="email" required
                                class="w-full rounded-lg px-3 py-2 ring-1 ring-black/10 bg-white/90 text-black placeholder-black/50 focus:outline-none focus:ring-2"
                                placeholder="you@example.com" />
                        </div>

                        <div>
                            <label for="contact-mobile" class="block text-sm font-medium mb-1">Mobile</label>
                            <input id="contact-mobile" v-model="contactMobile" type="tel" inputmode="tel"
                                autocomplete="tel"
                                class="w-full rounded-lg px-3 py-2 ring-1 ring-black/10 bg-white/90 text-black placeholder-black/50 focus:outline-none focus:ring-2"
                                placeholder="+1 555 123 4567" />
                        </div>

                        <div>
                            <label for="contact-message" class="block text-sm font-medium mb-1">Message</label>
                            <textarea id="contact-message" v-model="contactMessage" rows="5" required
                                class="w-full rounded-lg px-3 py-2 ring-1 ring-black/10 bg-white/90 text-black placeholder-black/50 focus:outline-none focus:ring-2"
                                placeholder="Tell us a bit about your enquiry…"></textarea>
                        </div>

                        <p v-if="sendOk" class="mt-2 text-sm text-green-700">Thanks! Your message has been sent.</p>
                        <p v-if="sendErr" class="mt-2 text-sm text-red-700">{{ sendErr }}</p>

                        <button type="submit"
                            class="inline-flex items-center justify-center rounded-lg px-4 py-2 font-medium disabled:opacity-60"
                            :disabled="isSending" :style="{ backgroundColor: btnBg, color: btnText }">
                            {{ isSending ? 'Sending…' : 'Send' }}
                        </button>
                    </div>
                    <input v-model="trap" name="t" autocomplete="off" tabindex="-1" class="hidden" />
                    <input v-model="submittedAt" type="hidden" name="submittedAt" />
                </form>

                <!-- Right: Gym details -->
                <div class="rounded-2xl p-6 " :style="{ backgroundColor: 'rgba(255,255,255,0.30)' }">
                    <h3 class="text-lg font-semibold mb-4">Gym Details</h3>

                    <ul class="space-y-3 text-sm">
                        <li v-if="gym.name">
                            <div class="opacity-60">Name</div>
                            <div class="font-medium">{{ gym.name }}</div>
                        </li>

                        <li v-if="fullAddress">
                            <div class="opacity-60">Address</div>
                            <div class="font-medium">
                                <a v-if="mapsUrl" :href="mapsUrl" class=" underline-offset-4 hover:no-underline">
                                    {{ fullAddress }}
                                </a>
                                <span v-else>{{ fullAddress }}</span>
                            </div>

                        </li>

                        <li v-if="gym.contactNumber">
                            <div class="opacity-60">Phone</div>
                            <div class="font-medium">
                                <a :href="telUrl" class=" underline-offset-4 hover:no-underline">
                                    {{ gym.contactNumber }}
                                </a>
                            </div>
                        </li>

                        <li v-if="owner.email">
                            <div class="opacity-60">Email</div>
                            <div class="font-medium">
                                <a :href="`mailto:${owner.email}`"
                                    class="underline underline-offset-4 hover:no-underline">
                                    {{ owner.email }}
                                </a>
                            </div>
                        </li>

                        <li v-if="gym.website">
                            <div class="opacity-60">Website</div>
                            <div class="font-medium">
                                <a :href="gym.website" target="_blank" rel="noopener"
                                    class="underline underline-offset-4 hover:no-underline">
                                    {{ gym.website }}
                                </a>
                            </div>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </section>
    <footer class="w-full   py-6 text-center text-sm" :style="{ backgroundColor: bgColor, color: textColor }">
        <div
            class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
            <p class="opacity-80">
                © {{ new Date().getFullYear() }} {{ gym.name || 'Gym' }}. All rights reserved.
            </p>

            <div class="flex items-center gap-3">
                <a href="/terms" class="underline underline-offset-4 hover:no-underline">
                    Terms & Conditions
                </a>
                <span>|</span>
                <a href="/privacy" class="underline underline-offset-4 hover:no-underline">
                    Privacy Policy
                </a>
            </div>
        </div>
    </footer>
</template>
<script setup>
import { computed, onMounted, ref } from 'vue'
import { getCode } from 'country-list'
import moment from 'moment-timezone'
const props = defineProps({ payload: { type: Object, required: true } })
const gym = computed(() => props.payload?.gym || {})
const owner = computed(() => props.payload?.owner || {})
const instructors = computed(() => props.payload?.instructors || [])
const programs = computed(() => props.payload?.programs || [])
const memberships = computed(() => props.payload?.memberships || [])
const gymSessions = computed(() => props.payload?.sessions || [])
const menuOpen = ref(false)
const weekOffset = ref(0);
const bgColor = ref('#ffffff')
const textColor = ref('#111')
const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const contactEmail = ref('')
const contactMobile = ref('')
const contactMessage = ref('')

const isSending = ref(false)
const sendOk = ref(false)
const sendErr = ref('')

// anti-bot bits:
const trap = ref('')                       // honeypot must be empty
const submittedAt = ref(String(Date.now()))// used to check speed on server

const daysOfWeekNumber = {

    'Mon': 0,
    'Tue': 1,
    'Wed': 2,
    'Thu': 3,
    'Fri': 4,
    'Sat': 5,
    'Sun': 6,
};
const daySessions = ref({

    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
    Sun: [],
});
const locationLine = computed(() => {
    const a = gym.value?.address || {}
    const cityState = [a.city, a.state].filter(Boolean).join(', ')
    return [cityState, a.country].filter(Boolean).join(', ')
})

const fullAddress = computed(() => {
    const a = gym.value?.address || {}
    return [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(' '), a.country, a.postcode]
        .filter(Boolean)
        .join(', ')
})
const mapsUrl = computed(() =>
    fullAddress.value
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress.value)}`
        : null
)
const telUrl = computed(() =>
    gym.value?.contactNumber ? `tel:${String(gym.value.contactNumber).replace(/\s+/g, '')}` : null
)

const btnBg = computed(() => (textColor.value === '#fff' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)'))
const btnText = computed(() => textColor.value)

function initials(name = '') {
    const words = String(name).trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) return '??'
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
    return (words[0][0] + words[1][0]).toUpperCase()
}

/* --- ultra-simple average color --- */
function avgColorFromImage(img) {
    const canvas = document.createElement('canvas')
    const w = 16, h = 16 // tiny and fast
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    try {
        ctx.drawImage(img, 0, 0, w, h)
        const { data } = ctx.getImageData(0, 0, w, h)

        let r = 0, g = 0, b = 0, n = 0
        for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3]
            if (a < 16) continue // skip near-transparent
            r += data[i]
            g += data[i + 1]
            b += data[i + 2]
            n++
        }
        if (!n) return { r: 245, g: 245, b: 245 }
        return {
            r: Math.round(r / n),
            g: Math.round(g / n),
            b: Math.round(b / n)
        }
    } catch {
        // CORS taint or draw failure → neutral fallback
        return { r: 245, g: 245, b: 245 }
    }
}

function isDarkBg(r, g, b) {
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return lum < 160
}

onMounted(() => {
    const url = gym.value?.profilePictureUrl
    if (!url) return

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = url

    img.onload = () => {
        const { r, g, b } = avgColorFromImage(img)
        bgColor.value = `rgb(${r}, ${g}, ${b})`
        textColor.value = isDarkBg(r, g, b) ? '#fff' : '#111'
    }
    img.onerror = () => {
        bgColor.value = '#f5f5f5'
        textColor.value = '#111'
    }
    filterSessionsByDay();
})

const flagCode = (country) => {
    if (!country) return 'un'  // UN “earth” for empty
    const key = country.trim().toLowerCase()
    // 1) try exact match
    let code = getCode(country)
    // 2) fallback to our alias map
    if (!code && COUNTRY_ALIASES[key]) {
        code = COUNTRY_ALIASES[key]
    }
    // 3) fallback to UN
    return code ? code.toLowerCase() : 'un'
}

const programTypeIcons = {
    'Martial Arts Studios': 'material-symbols:sports-martial-arts',
    'Fitness and Wellness Centers': 'material-symbols:fitness-center',
    'Creative Studios': 'material-symbols:wall-art',
    'Wellness and Healing Spaces': 'solar:health-bold',
    'Outdoor and Adventure Centers': 'material-symbols:camping',
    'Dance and Movement Studios': 'mdi:human-female-dance',
    'Mind-Body Connection Studios': 'material-symbols:menstrual-health-rounded',
    'Sports Clubs': 'material-symbols:sports-and-outdoors',
    'Music and Performance Spaces': 'material-symbols:music-cast',
    'Other': 'mdi:dog'
}

function getProgramIcon(type) {
    return programTypeIcons[type] || 'mdi:dog'
}

const filterSessionsByDay = () => {
    if (!gymSessions.value) return;

    // Clear existing sessions for each day
    Object.keys(daySessions.value).forEach(day => {
        daySessions.value[day] = [];
    });

    gymSessions.value.forEach(session => {
        const sessionDay = session.sessionDay;
        if (daySessions.value[sessionDay]) {
            // Insert each session in the correct position based on start and end times
            let index = daySessions.value[sessionDay].findIndex(currentSession => {
                return (session.sessionStartHour < currentSession.sessionStartHour) ||
                    (session.sessionStartHour === currentSession.sessionStartHour && session.sessionStartMinutes < currentSession.sessionStartMinutes);
            });
            if (index === -1) {
                daySessions.value[sessionDay].push(session); // Push to end if no earlier session
            } else {
                daySessions.value[sessionDay].splice(index, 0, session); // Insert at correct position
            }
        }
    });
    //console.log('daySessions', daySessions.value)
};


function isToday(date) {

    const tz = gym.value.timezone || 'UTC'
    const mDate = moment(date).format('YYYY-MM-DD')
    // compute “today” in the gym’s timezone
    const mNow = moment().tz(tz).format('YYYY-MM-DD')

    //   console.log('date',date)
    //   console.log('tz',tz)
    //   console.log('mDate',mDate)
    //   console.log('mNow',mNow)
    //   console.log('mDate.isSame(mNow', mDate === mNow)
    return mDate === mNow
}



function calculateWeekDates(offset = 0, tz = 'UTC') {
    const now = moment().tz(tz)
    const monday = now.clone().startOf('isoWeek').add(offset, 'weeks').startOf('day')
    const sunday = monday.clone().endOf('isoWeek').endOf('day')
    return {
        monday: monday.toDate(),
        sunday: sunday.toDate(),
    }
}

const weekDates = computed(() => {
    const tz = gym.value?.timezone || 'UTC'
    return calculateWeekDates(weekOffset.value, tz)
})

const startOfWeek = computed(() => weekDates.value.monday)
const endOfWeek = computed(() => weekDates.value.sunday)


const formatDate = (date) => {
    //console.log('date',date)
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString(undefined, options);
};


const previousWeek = () => {
    weekOffset.value -= 1
}
const nextWeek = () => {
    weekOffset.value += 1
}
const resetWeek = () => {
    weekOffset.value = 0
}




function addDaysToDate(date, numberOfDays) {
    // Create a new Date object to avoid mutating the original date
    const result = new Date(date);
    //   console.log('Type of date:', typeof date);
    // console.log('Value of date:', date);

    // Add the number of days
    result.setDate(result.getDate() + numberOfDays);
    return result;
}

const visibleDays = computed(() =>
    daysOfWeek.filter(d => Array.isArray(daySessions.value?.[d]) && daySessions.value[d].length > 0)
)

watch(gymSessions, () => {
    filterSessionsByDay()
}, { immediate: true, deep: true })

const daysWithSessions = computed(() =>
    daysOfWeek.filter(d => (daySessions.value?.[d] || []).length > 0)
)

function dayNumber(label) {
    return daysOfWeekNumber[label] ?? -1; // -1 if unknown
}

const { public: { API_BASE_URL } } = useRuntimeConfig()

async function submitContact() {
    sendOk.value = false
    sendErr.value = ''

    if (!owner.value?.email) {
        sendErr.value = 'Sorry, this gym has no contact email configured yet.'
        return
    }
    if (!contactEmail.value || !contactMessage.value) {
        sendErr.value = 'Please provide your email and a message.'
        return
    }

    isSending.value = true
    try {
        await $fetch(`${API_BASE_URL}/public/contact`, {
            method: 'POST',
            headers: { 'X-Requested-With': 'XMLHttpRequest' }, // little hint for the backend
            body: {
                to: owner.value.email,
                subject: `[${gym.value?.name || 'Gym'}] New website enquiry`,
                fromEmail: contactEmail.value,
                fromPhone: contactMobile.value || '',
                message: contactMessage.value,
                gymId: gym.value?.id,
                gymSlug: gym.value?.slug,
                gymName: gym.value?.name,
                pageUrl: typeof window !== 'undefined' ? window.location.href : '',
                // anti-abuse fields:
                t: trap.value,
                submittedAt: submittedAt.value
            }
        })
        sendOk.value = true
        contactEmail.value = ''
        contactMobile.value = ''
        contactMessage.value = ''
        submittedAt.value = String(Date.now()) // reset timer for next try
    } catch (e) {
        console.error(e)
        sendErr.value = 'Could not send your message. Please try again later.'
    } finally {
        isSending.value = false
    }
}

function normalizeMultiline(s) {
    return String(s ?? '')
        .replace(/\r\n/g, '\n')     // CRLF → LF
        .replace(/\r/g, '\n')       // stray CR → LF
        .replace(/\u00A0/g, ' ')    // NBSP → space
        .replace(/[ \t]+\n/g, '\n') // strip trailing spaces before newlines
        .trim();
}

function escapeHtml(s) {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function nl2brSafe(s, opts) {
    const escape = !opts || opts.escape !== false; // default true
    const norm = normalizeMultiline(s);
    const safe = escape ? escapeHtml(norm) : norm;
    return safe.replace(/\n/g, '<br>');
}
</script>
