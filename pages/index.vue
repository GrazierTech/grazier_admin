<script setup>
import { ref, onMounted,onUnmounted  } from 'vue';
import Logo from '@/components/Logo.vue';
import { DonutChart } from '@/components/ui/chart-donut';


// Page Meta Configuration
definePageMeta({
    layout: 'custom',
});

// Reactive States
const menuOpen = ref(false);
const isScrolled = ref(false);

const form = ref({
    name: '',
    email: '',
    mobile: '',
    message: '',
});



// Donut Chart Data
const donutData = [
    { name: 'Jan', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
    { name: 'Feb', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
    { name: 'Mar', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
    { name: 'Apr', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
    { name: 'May', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
    { name: 'Jun', total: Math.floor(Math.random() * 2000) + 500, predicted: Math.floor(Math.random() * 2000) + 500 },
];

const valueFormatter = (tick) =>
    typeof tick === 'number' ? `$ ${new Intl.NumberFormat('us').format(tick).toString()}` : '';

// Animated Div References
const movingDiv = ref(null);
const movingDiv2 = ref(null);
const container = ref(null);
let animationFrameId;

// Toggle Mobile Menu
const toggleMenu = () => {
    menuOpen.value = !menuOpen.value;
};


const handleScroll = () => {
    const scrollY = window.scrollY;
    isScrolled.value = scrollY > 100; // Threshold for navbar style

    // Optional: Cap the dividerOffset to prevent excessive movement
 
};

// Animate Moving Divs
const animate = () => {
    const startTime = performance.now();

    const update = (currentTime) => {
        const elapsed = currentTime - startTime;
        const duration = 10000; // 10 seconds
        const duration2 = 13000; // 13 seconds
        const progress = (elapsed % duration) / duration; // Loop every 10 seconds
        const progress2 = (elapsed % duration2) / duration2;

        // Get container and element dimensions
        const containerWidth = container.value.offsetWidth;
        const elementWidth = movingDiv.value.offsetWidth;
        const elementWidth2 = movingDiv2.value.offsetWidth;

        // Calculate the horizontal position (x) from 0 to (containerWidth - elementWidth)
        const x = progress * (containerWidth - elementWidth);
        const x2 = progress2 * (containerWidth - elementWidth2);

        // Calculate the vertical position (y) using a sine wave
        const amplitude = 50; // Adjust the amplitude of the wave
        const amplitude2 = -30;
        const y = Math.sin(progress * 2 * Math.PI) * amplitude;
        const y2 = Math.sin(progress2 * 2 * Math.PI) * amplitude2;

        // Update the position of the moving div
        movingDiv.value.style.transform = `translate(${x}px, ${y}px)`;
        movingDiv2.value.style.transform = `translate(${x2}px, ${y2}px)`;

        // Request the next frame
        animationFrameId = requestAnimationFrame(update);
    };

    // Start the animation
    animationFrameId = requestAnimationFrame(update);
};


// Mounted Lifecycle Hook
onMounted(() => {

    //console.log('test mount')
    // Add scroll event listener
    window.addEventListener('scroll', handleScroll);

    // Initialize animations
    animate();
    
});

// Before Unmount Lifecycle Hook
onUnmounted(() => {
    // Remove scroll event listener
    window.removeEventListener('scroll', handleScroll);

    // Cancel animation frame to prevent memory leaks
    cancelAnimationFrame(animationFrameId);
});
</script>
<template class="">
 
  <div >
    <!-- Hero Section -->
    <section id="home" class="hero-section flex text-center overflow-x-hidden max-w-[100%] ">

        <div class="animation-container">
            <div class="moving-svg">
                <!-- Replace the SVG below with your actual SVG content -->
                <img class="w-3/5 mb-2 h-[100px] w-[180px]" :src="'../_nuxt/assets/img/cloud2.png'" />
            </div>
            <div class="moving-svg2">
                <!-- Replace the SVG below with your actual SVG content -->
                <img class="w-3/5 mb-2 h-[120px] w-[230px]" :src="'../_nuxt/assets/img/cloud1.png'" />
            </div>
        </div>
        <div class="grid grid-cols-2 py-20 gap-10 md:py-32 flex items-center">
            <div class="container mx-auto xl:col-span-1 col-span-2 text-center flex flex-col items-center">
                <h1 class="text-4xl md:text-6xl font-bold mb-4">Welcome to <span
                        class=" bg-gradient-to-r from-[#166534]  to-[#bbd0f7] text-transparent bg-clip-text">Grazier</span>
                </h1>
                <p class="text-xl md:text-2xl mb-6">Simpler and smarter member management</p>

                <button class="cta-button" ><a class="cta-button" href="/pricing">Get Started</a></button>
            </div>
            <div class="hidden xl:flex flex-row flex-wrap gap-8 relative w-[700px] h-[500px]">
                <div
                    class="rounded-lg border bg-card text-card-foreground shadow-sm absolute w-[340px] -top-[0px] drop-shadow-xl shadow-black/10 dark:shadow-white/10">
                    <div class="space-y-1.5 p-6 flex flex-row items-center gap-4 pb-2">

                        <div class="flex w-full items-center">
                            <h3 class="font-bold text-lg ">Simple and Fast Interface </h3>
                            <Icon size="30" class="text-green-600 ml-auto inline"
                                name="material-symbols:electric-bolt-rounded" />

                        </div>
                    </div>
                    <div class="p-6 pt-0 text-sm">We use the latest technology to maximise <b>functionality</b> with
                        lightning <b>speed</b></div>

                </div>
                <div
                    class="rounded-lg border bg-card text-card-foreground shadow-sm absolute right-[20px] top-4 w-80 flex flex-col justify-center items-center drop-shadow-xl shadow-black/10 dark:shadow-white/10">
                    <div class="flex-col space-y-2.5 p-6 mt-8 flex justify-center items-center pb-2"><img
                            :src="'../_nuxt/assets/img/giraffe_headset.png'" alt="user avatar"
                            class="absolute grayscale-[0%] -top-12 rounded-full w-24 h-24 aspect-square object-cover border-t p-1 bg-white">
                        <h3 class="text-2xl font-bold leading-none tracking-tight text-center">Customer Support</h3>
                        <p class="text-sm font-normal text-primary border-green-800 ">Every customer is <b
                                class="text-red-600">VIP</b>
                        </p>
                        <hr class="w-4/5 m-auto mb-4">
                    </div>

                    <div class="p-6 pt-0 text-center pb-2 text-sm">
                        <p>You can always reach us on every social platform below for questions</p>
                    </div>
                    <div class="flex items-center p-6 pt-0">
                        <div class="flex items-center"><a rel="noreferrer noopener"
                                href="https://github.com/leoMirandaa" target="_blank"
                                class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"><span
                                    class="sr-only">Instagram icon</span>
                                <svg fill="#000000" height="25px" width="25px" version="1.1"
                                    viewBox="0 0 551.034 551.034" xml:space="preserve">
                                    <g id="XMLID_13_">

                                        <linearGradient id="XMLID_2_" gradientUnits="userSpaceOnUse" x1="275.517"
                                            y1="4.5714" x2="275.517" y2="549.7202"
                                            gradientTransform="matrix(1 0 0 -1 0 554)">
                                            <stop offset="0" style="stop-color:#E09B3D" />
                                            <stop offset="0.3" style="stop-color:#C74C4D" />
                                            <stop offset="0.6" style="stop-color:#C21975" />
                                            <stop offset="1" style="stop-color:#7024C4" />
                                        </linearGradient>
                                        <path id="XMLID_17_" style="fill:url(#XMLID_2_);" d="M386.878,0H164.156C73.64,0,0,73.64,0,164.156v222.722
    c0,90.516,73.64,164.156,164.156,164.156h222.722c90.516,0,164.156-73.64,164.156-164.156V164.156
    C551.033,73.64,477.393,0,386.878,0z M495.6,386.878c0,60.045-48.677,108.722-108.722,108.722H164.156
    c-60.045,0-108.722-48.677-108.722-108.722V164.156c0-60.046,48.677-108.722,108.722-108.722h222.722
    c60.045,0,108.722,48.676,108.722,108.722L495.6,386.878L495.6,386.878z" />

                                        <linearGradient id="XMLID_3_" gradientUnits="userSpaceOnUse" x1="275.517"
                                            y1="4.5714" x2="275.517" y2="549.7202"
                                            gradientTransform="matrix(1 0 0 -1 0 554)">
                                            <stop offset="0" style="stop-color:#E09B3D" />
                                            <stop offset="0.3" style="stop-color:#C74C4D" />
                                            <stop offset="0.6" style="stop-color:#C21975" />
                                            <stop offset="1" style="stop-color:#7024C4" />
                                        </linearGradient>
                                        <path id="XMLID_81_" style="fill:url(#XMLID_3_);" d="M275.517,133C196.933,133,133,196.933,133,275.516
    s63.933,142.517,142.517,142.517S418.034,354.1,418.034,275.516S354.101,133,275.517,133z M275.517,362.6
    c-48.095,0-87.083-38.988-87.083-87.083s38.989-87.083,87.083-87.083c48.095,0,87.083,38.988,87.083,87.083
    C362.6,323.611,323.611,362.6,275.517,362.6z" />

                                        <linearGradient id="XMLID_4_" gradientUnits="userSpaceOnUse" x1="418.306"
                                            y1="4.5714" x2="418.306" y2="549.7202"
                                            gradientTransform="matrix(1 0 0 -1 0 554)">
                                            <stop offset="0" style="stop-color:#E09B3D" />
                                            <stop offset="0.3" style="stop-color:#C74C4D" />
                                            <stop offset="0.6" style="stop-color:#C21975" />
                                            <stop offset="1" style="stop-color:#7024C4" />
                                        </linearGradient>
                                        <circle id="XMLID_83_" style="fill:url(#XMLID_4_);" cx="418.306" cy="134.072"
                                            r="34.149" />
                                    </g>
                                </svg>
                            </a>
                            <a rel="noreferrer noopener" href="https://twitter.com/leo_mirand4" target="_blank"
                                class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"><span
                                    class="sr-only">Linkedin icon</span>
                                <svg width="30px" height="30px" viewBox="0 0 48 48" fill="none"
                                    xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="24" cy="24" r="20" fill="#0077B5" />
                                    <path fill-rule="evenodd" clip-rule="evenodd"
                                        d="M18.7747 14.2839C18.7747 15.529 17.8267 16.5366 16.3442 16.5366C14.9194 16.5366 13.9713 15.529 14.0007 14.2839C13.9713 12.9783 14.9193 12 16.3726 12C17.8267 12 18.7463 12.9783 18.7747 14.2839ZM14.1199 32.8191V18.3162H18.6271V32.8181H14.1199V32.8191Z"
                                        fill="white" />
                                    <path fill-rule="evenodd" clip-rule="evenodd"
                                        d="M22.2393 22.9446C22.2393 21.1357 22.1797 19.5935 22.1201 18.3182H26.0351L26.2432 20.305H26.3322C26.9254 19.3854 28.4079 17.9927 30.8101 17.9927C33.7752 17.9927 35.9995 19.9502 35.9995 24.219V32.821H31.4922V24.7838C31.4922 22.9144 30.8404 21.6399 29.2093 21.6399C27.9633 21.6399 27.2224 22.4999 26.9263 23.3297C26.8071 23.6268 26.7484 24.0412 26.7484 24.4574V32.821H22.2411V22.9446H22.2393Z"
                                        fill="white" />
                                </svg>
                            </a>
                            <a rel="noreferrer noopener" href="https://www.linkedin.com/in/leopoldo-miranda/"
                                target="_blank"
                                class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"><span
                                    class="sr-only">Wechat icon</span>
                                <svg width="25px" height="25px" viewBox="0 0 300 300"
                                    xmlns="http://www.w3.org/2000/svg">
                                    <path fill="#2DC100"
                                        d="M300 255c0 24.854-20.147 45-45 45H45c-24.854 0-45-20.146-45-45V45C0 20.147 20.147 0 45 0h210c24.853 0 45 20.147 45 45v210z" />
                                    <g fill="#FFF">
                                        <path
                                            d="M200.803 111.88c-24.213 1.265-45.268 8.605-62.362 25.188-17.271 16.754-25.155 37.284-23 62.734-9.464-1.172-18.084-2.462-26.753-3.192-2.994-.252-6.547.106-9.083 1.537-8.418 4.75-16.488 10.113-26.053 16.092 1.755-7.938 2.891-14.889 4.902-21.575 1.479-4.914.794-7.649-3.733-10.849-29.066-20.521-41.318-51.232-32.149-82.85 8.483-29.25 29.315-46.989 57.621-56.236 38.635-12.62 82.054.253 105.547 30.927 8.485 11.08 13.688 23.516 15.063 38.224zm-111.437-9.852c.223-5.783-4.788-10.993-10.74-11.167-6.094-.179-11.106 4.478-11.284 10.483-.18 6.086 4.475 10.963 10.613 11.119 6.085.154 11.186-4.509 11.411-10.435zm58.141-11.171c-5.974.11-11.022 5.198-10.916 11.004.109 6.018 5.061 10.726 11.204 10.652 6.159-.074 10.83-4.832 10.772-10.977-.051-6.032-4.981-10.79-11.06-10.679z" />
                                        <path
                                            d="M255.201 262.83c-7.667-3.414-14.7-8.536-22.188-9.318-7.459-.779-15.3 3.524-23.104 4.322-23.771 2.432-45.067-4.193-62.627-20.432-33.397-30.89-28.625-78.254 10.014-103.568 34.341-22.498 84.704-14.998 108.916 16.219 21.129 27.24 18.646 63.4-7.148 86.284-7.464 6.623-10.15 12.073-5.361 20.804.884 1.612.985 3.653 1.498 5.689zm-87.274-84.499c4.881.005 8.9-3.815 9.085-8.636.195-5.104-3.91-9.385-9.021-9.406-5.06-.023-9.299 4.318-9.123 9.346.166 4.804 4.213 8.69 9.059 8.696zm56.261-18.022c-4.736-.033-8.76 3.844-8.953 8.629-.205 5.117 3.772 9.319 8.836 9.332 4.898.016 8.768-3.688 8.946-8.562.19-5.129-3.789-9.364-8.829-9.399z" />

                                    </g>
                                </svg>
                            </a>
                        </div>
                    </div>
                </div>
                <div
                    class="rounded-lg border bg-card text-card-foreground shadow-sm absolute top-[150px] left-[50px] w-72 drop-shadow-xl shadow-black/10 dark:shadow-white/10">
                    <div class="flex flex-col space-y-1.5 p-6">
                        <h3 class="text-2xl font-bold leading-none tracking-tight flex item-center justify-between">
                            Data Analytics
                            <Icon size="30" class="text-green-600" name="material-symbols:chart-data-rounded" />
                        </h3>
                        <div class="flex justify-center items-center ">
                            <DonutChart class="w-1/2 h-1/3 aspect-square" index="name" :category="'total'" :type="'pie'"
                                :data="donutData"
                                :colors="['#166534', '#22c55e', '#bbf7d0', '#FF6699', '#FFCCCC', '#A3E635']"
                                :value-formatter="valueFormatter" />
                            <BarChart index="name" class="w-1/2 h-1/3 aspect-square pr-2" :showLegend="false"
                                :showGridLine="false" :showTooltip="false"
                                :colors="['#166534', '#22c55e', '#bbf7d0', '#FF6699', '#FFCCCC', '#A3E635']"
                                :data="donutData" :categories="['total', 'predicted']" :y-formatter="(tick, i) => {
                                    return typeof tick === 'number'
                                        ? ''
                                        : ''
                                }" :type="'stacked'" />

                        </div>
                        <p class="text-sm text-muted-foreground">We focus on utilizing data analytics to empower your
                            business!</p>
                    </div>
                    <div class="p-6 pt-0"><button
                            class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full">Sign
                            up to Trial</button></div>
                    <hr class="w-4/5 m-auto mb-4">
                    <div class="items-center p-6 pt-0 flex text-sm text-gray-500">
                        <div class="space-y-4"><span class="flex text-center">
                                <Icon size="25" class="text-green-800 "
                                    name="material-symbols:grouped-bar-chart-rounded" />
                                <p class="ml-2 text-center">We visualize your data</p>
                            </span><span class="flex">
                                <Icon size="25" class="text-green-800 "
                                    name="material-symbols:search-insights-rounded" />
                                <h3 class="ml-2">Help you analyze</h3>
                            </span><span class="flex">
                                <Icon size="25" class="text-green-800 " name="material-symbols:forest-rounded" />
                                <h3 class="ml-2">Create insights for value </h3>
                            </span></div>
                    </div>
                </div>
                <div
                    class="rounded-lg border bg-card text-card-foreground shadow-sm absolute w-[350px] -right-[10px] bottom-[35px] drop-shadow-xl shadow-black/10 dark:shadow-white/10">
                    <div class="flex-col p-6 space-y-1 flex md:flex-row justify-start items-start gap-4">
                        <!-- <div class="mt-1 bg-primary/20 p-1 rounded-2xl"></div> -->
                        <div class="flex flex-col items-center">
                            <div class="w-auto flex">
                                <h3 class="text-lg font-bold">Feedback & Features</h3>
                                <Icon name="material-symbols:wb-incandescent-rounded" size="30"
                                    class="inline ml-auto text-green-600 ml-3" />
                            </div>
                            <p class="text-muted-foreground text-sm mt-2">We never stop innovating. Our system will
                                create new features based on your feedback!</p>
                            <button class="bg-green-600 p-2 text-sm text-white rounded-lg w-[90px] h-[35px] mt-4">Read
                                more</button>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    </section>
    <div class="grass-divider-div-light mt-0"></div>

    <div class="background-div mt-12"></div>

    <section id="about" class="py-16 bg-green-800 text-white">
        <div class="container mx-auto space-y-16">

            <!-- First Layer: Passage Left, Photo Right -->
            <div class="flex flex-col md:flex-row items-center fade-in">
                <!-- Passage -->
                <div class="md:w-1/2 md:pr-8">
                    <h2 class="text-3xl font-bold mb-4">Our System is Designed by the Users</h2>
                    <p class="text-lg">
                        Grazier empowers you to efficiently manage your members with an intuitive interface that remains
                        robust and fully capable of handling all your operational needs.
                    </p>
                </div>
                <!-- Photo -->
                <div class="md:w-1/2 mt-8 md:mt-0 flex justify-center">
                    <img :src="'../_nuxt/assets/img/sample_photo3.png'" alt="Description of Image 1"
                        class="w-3/4 h-3/4 rounded-lg " />
                </div>
            </div>

            <!-- Second Layer: Photo Left, Passage Right -->
            <div class="flex flex-col md:flex-row items-center fade-in ">
                <!-- Photo -->
                <div class="md:w-1/2 order-1 md:pr-8 flex ">
                    <img :src="'../_nuxt/assets/img/sample_photo1.png'" alt="Description of Image 2"
                        class="w-full rounded-lg " />
                </div>
                <!-- Passage -->
                <div class="md:w-1/2 md:order-1  mt-8 md:mt-0 md:pl-8">
                    <h2 class="text-3xl font-bold mb-4">Streamline Your Operations</h2>
                    <p class="text-lg">
                        Our platform simplifies your daily tasks, allowing you to focus on what matters most—growing
                        your community and enhancing member engagement.
                    </p>
                </div>
            </div>

            <!-- Third Layer: Passage Left, Photo Right -->
            <div class="flex flex-col md:flex-row items-center fade-in">
                <!-- Passage -->
                <div class="md:w-1/2 md:pr-8">
                    <h2 class="text-3xl font-bold mb-4">Unlock New Growth with Data-Driven Insights</h2>
                    <p class="text-lg">
                        Harness the power of data analytics to identify trends, optimize your strategies, and
                        attract new members. Gain deeper insights into member behavior and discover opportunities to
                        expand your community.

                    </p>
                </div>
                <!-- Photo -->
                <div class="md:w-1/2 mt-8 md:mt-0 flex justify-center">
                    <img :src="'../_nuxt/assets/img/sample_photo2.png'" alt="Description of Image 3"
                        class="w-3/4 h-3/4 rounded-lg " />
                </div>
            </div>

        </div>
    </section>
    <div class="h-20 bg-gradient-to-b from-[#166534] to-[#2874a6]">

        <!-- Your content here -->
    </div>

    <section id="services" class="pt-16 bg-[#2874a6]">
        <div ref="container"
            class="container mx-auto fade-in flex items-center justify-center flex-col text-white text-center">
            <h2 class="text-3xl font-bold mb-4">We Partner with All Types of Businesses</h2>
            <!-- Service Cards -->

            <div class="">

                <!-- Martial Arts Studios Icon -->
                <Icon class="cursor-pointer align-bottom text-white m-4" size="36"
                    name="material-symbols:sports-martial-arts" title="Martial Arts Studios" />

                <!-- Fitness and Wellness Centers Icon -->
                <Icon class="cursor-pointer align-bottom text-white  m-4" size="36"
                    name="material-symbols:fitness-center" title="Fitness and Wellness Centers" />

                <!-- Creative Studios Icon -->
                <Icon class="cursor-pointer align-bottom text-white  m-4" size="36" name="material-symbols:wall-art"
                    title="Creative Studios" />

                <!-- Wellness and Healing Spaces Icon -->
                <Icon class="cursor-pointer align-bottom text-white  m-4" size="36" name="solar:health-bold"
                    title="Wellness and Healing Spaces" />

                <!-- Outdoor and Adventure Centers Icon -->
                <Icon class="cursor-pointer align-bottom text-white m-4" size="36" name="material-symbols:camping"
                    title="Outdoor and Adventure Centers" />

                <!-- Dance and Movement Studios Icon -->
                <Icon class="cursor-pointer align-bottom text-white m-4" size="36" name="mdi:human-female-dance"
                    title="Dance and Movement Studios" />

                <!-- Mind-Body Connection Studios Icon -->
                <Icon class="cursor-pointer align-bottom text-white m-4" size="36"
                    name="material-symbols:menstrual-health-rounded" title="Mind-Body Connection Studios" />

                <!-- Sports Clubs Icon -->
                <Icon class="cursor-pointer align-bottom text-white m-4" size="36"
                    name="material-symbols:sports-and-outdoors" title="Sports Clubs" />

                <!-- Music and Performance Spaces Icon -->
                <Icon class="cursor-pointer align-bottom text-white m-4" size="36" name="material-symbols:music-cast"
                    title="Music and Performance Spaces" />

                <Icon class="cursor-pointer align-bottom text-white m-4" size="36"
                    name="material-symbols:golf-course-rounded" title="Golf Clubs" />

                <Icon class="cursor-pointer align-bottom text-white m-4" size="36"
                    name="material-symbols:school-rounded" title="Education Clubs" />
                <!-- Other Icon -->
                <Icon class="cursor-pointer align-bottom text-white m-4" size="36" name="mdi:dog" title="Other" />

            </div>
            <h3 class="text-xl font-normal mb-3 text-center mt-4"> Don't see your business type above? Let us know!
                We'll customize our system to fit your unique operations.</h3>
        </div>
        <div ref="movingDiv" class="moving-div">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512">
                <path fill="#155a88"
                    d="M327.1 96c-89.97 0-168.54 54.77-212.27 101.63L27.5 131.58c-12.13-9.18-30.24.6-27.14 14.66L24.54 256 .35 365.77c-3.1 14.06 15.01 23.83 27.14 14.66l87.33-66.05C158.55 361.23 237.13 416 327.1 416 464.56 416 576 288 576 256S464.56 96 327.1 96zm87.43 184c-13.25 0-24-10.75-24-24 0-13.26 10.75-24 24-24 13.26 0 24 10.74 24 24 0 13.25-10.75 24-24 24z" />
            </svg>

        </div>
    </section>

    <div class="" :style="{ backgroundColor: '#155a88' }">
        <div class="wave-background-div"></div>

    </div>
    <div ref="movingDiv2" class="moving-div">
        <client-only>
            <svg version="1.0" xmlns="http://www.w3.org/2000/svg" width="684.000000pt" height="1280.000000pt"
                viewBox="0 0 684.000000 1280.000000" preserveAspectRatio="xMidYMid meet">
                <g transform="translate(0.000000,1280.000000) scale(0.100000,-0.100000)" fill="#2874a6" stroke="none">
                    <path d="M3925 12776 c-27 -12 -95 -63 -149 -112 -181 -162 -220 -194 -280
-224 -106 -53 -158 -38 -306 89 -93 80 -159 121 -194 121 -35 0 -48 -64 -56
-265 -6 -167 -9 -196 -29 -237 -44 -92 -143 -142 -323 -164 -132 -16 -216 -38
-224 -59 -3 -7 6 -50 20 -96 36 -121 49 -209 44 -309 -7 -151 -67 -243 -269
-411 -106 -89 -109 -92 -109 -132 0 -35 6 -47 48 -86 26 -25 93 -79 149 -118
124 -89 228 -189 253 -246 37 -81 30 -110 -64 -249 -641 -950 -774 -1825 -396
-2586 83 -166 158 -281 279 -427 206 -249 248 -314 258 -394 10 -90 -31 -134
-203 -218 -169 -83 -269 -83 -354 0 -77 75 -114 165 -175 427 -44 189 -70 278
-86 294 -5 6 -42 -23 -92 -70 -186 -179 -358 -260 -572 -271 -183 -9 -382 44
-612 162 -57 28 -103 46 -103 40 0 -33 70 -143 160 -250 181 -216 239 -325
226 -425 -9 -68 -60 -163 -113 -210 -82 -72 -165 -103 -453 -170 -52 -12 -119
-31 -148 -42 l-54 -20 22 -23 c48 -51 166 -94 410 -150 102 -23 161 -50 201
-91 29 -30 34 -42 37 -98 5 -78 -24 -150 -83 -209 -53 -51 -99 -77 -261 -143
-76 -31 -157 -65 -179 -76 -48 -25 -125 -79 -125 -88 0 -12 136 -48 315 -85
204 -41 224 -47 279 -79 57 -33 86 -98 86 -189 0 -75 -23 -158 -86 -305 -24
-57 -44 -107 -44 -111 0 -19 134 16 365 94 282 95 301 100 403 115 91 13 149
0 189 -42 26 -28 28 -34 27 -111 0 -73 -7 -102 -62 -262 -140 -413 -199 -725
-209 -1120 -15 -570 99 -1092 346 -1576 159 -315 337 -557 591 -809 264 -262
582 -478 910 -618 156 -67 188 -77 320 -101 390 -70 732 -49 1075 63 562 186
1000 622 1223 1221 101 269 138 447 148 705 18 439 -102 807 -340 1046 -132
132 -289 215 -486 256 -125 26 -345 21 -462 -10 -300 -81 -539 -257 -674 -498
-93 -166 -136 -467 -75 -527 45 -46 107 4 233 191 177 263 313 373 501 403
136 22 282 -35 394 -155 112 -120 179 -270 209 -469 32 -213 -21 -518 -129
-732 -61 -122 -112 -192 -207 -285 -136 -134 -287 -213 -470 -246 -370 -67
-794 139 -1033 503 -368 558 -489 1084 -371 1612 132 589 563 1100 1234 1464
47 25 182 89 300 142 692 310 1091 629 1335 1065 142 255 208 523 209 845 2
610 -244 1146 -727 1584 -179 162 -327 270 -707 516 -369 239 -624 465 -707
629 -38 74 -44 184 -13 269 28 79 171 377 201 418 26 37 33 29 43 -49 17 -137
117 -368 195 -453 137 -151 323 -204 951 -269 429 -45 543 -80 735 -226 175
-133 269 -169 424 -162 118 5 185 32 267 110 83 78 109 128 109 208 0 104 -28
143 -240 340 -522 485 -776 800 -969 1201 -106 220 -161 388 -216 659 -63 308
-204 566 -399 726 -108 90 -202 127 -344 138 -91 7 -130 24 -147 65 -15 37 -8
71 36 179 38 91 41 117 18 126 -17 6 -103 -20 -191 -60 -111 -49 -188 -75
-244 -81 -49 -5 -59 -3 -78 16 -17 17 -21 32 -20 89 0 37 4 90 9 117 7 41 5
52 -8 63 -24 18 -61 15 -117 -12z" />
                </g>
            </svg>
        </client-only>
    </div>
    <!-- Services Section -->
    <section id="services2" class="py-16 text-white" :style="{ backgroundColor: '#155a88' }">
        <div class="container mx-auto fade-in text-center">

            <!-- Service Cards -->
            <div class="grid lg:grid-cols-3 gap-8 ">
                <div class="m-4 flex flex-col items-center ">
                    <div class="mb-6 p-6 rounded-full shadow hover:shadow-lg transition-shadow "
                        :style="{ backgroundColor: '#2874a6' }">
                        <h3 class="text-2xl font-semibold ">Direct feedback system</h3>
                    </div>

                    <div class="mb-6 p-6 rounded-full  shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">
                        <p class="text-gray-200 "> Engage directly with our team through a dedicated feedback and
                            feature
                            suggestion page. Easily submit bug reports, which the Grazier team receives immediately to
                            ensure swift resolutions.</p>
                    </div>
                    <div class="mb-6 p-6 rounded-full aspect-square shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">
                        <Icon name="material-symbols:cycle-rounded" size="100" class="" />
                    </div>
                    <div class="p-6 rounded-full aspect-square shadow hover:shadow-lg transition-shadow lg:hidden"
                        :style="{ backgroundColor: '#2874a6' }">

                    </div>

                </div>
                <div class="m-4 flex flex-col items-center">
                    <div class="mb-6 p-6 rounded-full shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">

                        <h3 class="text-2xl font-semibold mb-2">Local customer support</h3>
                    </div>

                    <div class="mb-6 p-6 rounded-full shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">
                        <p class="text-gray-200">Benefit from our local customer support available on three platforms:
                            <b> Instagram, LinkedIn, and WeChat.</b> We offer super quick response times to address your
                            needs
                            and
                            resolve issues promptly.
                        </p>
                    </div>

                    <div class="mb-6 p-6 rounded-full aspect-square shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">
                        <Icon name="material-symbols:support-agent-rounded" size="100" class="" />
                    </div>
                    <div class="p-6 rounded-full aspect-square shadow hover:shadow-lg transition-shadow lg:hidden"
                        :style="{ backgroundColor: '#2874a6' }">

                    </div>
                </div>
                <div class="m-4 flex flex-col items-center">
                    <div class="mb-6 p-6 rounded-full shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">

                        <h3 class="text-2xl font-semibold mb-2">Built by Gym Owners</h3>
                    </div>

                    <div class="mb-6 p-6 rounded-full shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">
                        <p class="text-gray-200">As gym owners ourselves, we understand the challenges you face daily.
                            We're
                            dedicated to improving the system to help fellow owners operate more efficiently and
                            overcome
                            common obstacles.</p>
                    </div>
                    <div class="mb-6 p-6 rounded-full aspect-square shadow hover:shadow-lg transition-shadow"
                        :style="{ backgroundColor: '#2874a6' }">
                        <Icon name="material-symbols:handshake-rounded" size="100" class="" />
                    </div>
                    <div class="p-6 rounded-full aspect-square shadow hover:shadow-lg transition-shadow lg:hidden"
                        :style="{ backgroundColor: '#2874a6' }">

                    </div>
                </div>
            </div>
            <h2 class="text-3xl font-bold mt-8">Customers are at the center of everything we do</h2>
            <h3 class="text-xl font-normal mt-4">Whether you're a new customer or have been with us for years, we'll
                provide you with the VIP experience.</h3>
        </div>
    </section>

    <div class="bg-gradient-to-b from-orange-500 to-white h-48">
        <img class="w-full h-24" :src="'../_nuxt/assets/img/triangle.png'" />
    </div>

    <section id="contact" class="pb-16 " :style="{ backgroundColor: 'white', color: '#155a88' }">
        <form @submit.prevent="submitForm" class="space-y-4">
            <div class="container mx-auto fade-in">
                <div class="text-center mb-8">
                    <h2 class="text-3xl font-bold">Get in Touch with Us</h2>
                    <p class="text-xl mt-4">
                        Reach out and we will contact you ASAP. We're super excited to hear from you!
                    </p>
                </div>

                <!-- Contact Form and Map -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <!-- Contact Form -->
                    <div>

                        <!-- Name -->
                        <div>

                            <input type="text" id="name" v-model="form.name" placeholder="Name"
                                :style="{ backgroundColor: 'white', color: '#155a88' }"
                                class="w-full mb-8 border px-4 py-2 rounded-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 "
                                required />
                        </div>
                        <!-- Email -->
                        <div>

                            <input type="email" id="email" v-model="form.email" placeholder="Email"
                                :style="{ backgroundColor: 'white', color: '#155a88' }"
                                class="w-full mb-8 border px-4 py-2 rounded-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required />
                        </div>
                        <!-- Mobile -->
                        <div>

                            <input type="tel" id="mobile" v-model="form.mobile" placeholder="Mobile"
                                :style="{ backgroundColor: 'white', color: '#155a88' }"
                                class="w-full mb-8 border px-4 py-2 rounded-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <!-- Message -->
                        <div>

                            <textarea id="message" v-model="form.message" rows="5" placeholder="Message"
                                :style="{ backgroundColor: 'white', color: '#155a88' }"
                                class="w-full mb-8 border px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required></textarea>
                        </div>
                        <!-- Submit Button -->
                        <div>
                            <button type="submit" :style="{ backgroundColor: '#7fbadc' }"
                                class="w-full py-3 px-6 rounded-lg bg-green-600 hover:bg-green-700 transition-colors font-semibold text-white">
                                Send Message
                            </button>
                        </div>

                    </div>

                    <!-- Map -->
                    <div>
                        <!-- Replace the src with your actual Google Maps embed link -->

                        <iframe style="height:100%;width:100%;border:0;" frameborder="0"
                            src="https://www.google.com/maps/embed/v1/place?q=sydney,+Australia,+NSW,+2000&key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8"></iframe>

                    </div>
                </div>
            </div>
        </form>
    </section>
    <!-- Footer -->
    <footer :style="{ backgroundColor: '#7fbadc' }" class="text-white py-8">
        <div class="container mx-auto text-center">
            <p>&copy; 2024 Grazier. All rights reserved.</p>
        </div>
    </footer>
</div>
</template>



<style scoped>
.triangle-down {


    border-left: 50px solid transparent;
    /* Adjust the size as needed */
    border-right: 50px solid transparent;
    border-top: 50px solid black;
    /* This controls the color of the triangle */
    border-bottom: 0 solid transparent;
    /* This controls the color of the triangle */
}

.hero-section {
    @apply bg-cover bg-center flex items-center justify-center;

}

.cta-button {
    @apply bg-green-600 text-white py-3 px-6 rounded-full shadow hover:bg-green-700 transition-transform transform;
}

.cta-button:hover {
    @apply scale-105;
}

.background-div {
    background-image: url('@/assets/img/grass_divider.png');
    background-repeat: repeat-x;
    background-size: auto 100%;
    /* Width auto, height 100% of div */
    height: 80px;
    /* Adjust this height as desired */
}

.grass-divider-div-light {
    background-image: url('@/assets/img/grass_divider2.png');
    background-repeat: repeat-x;
    background-size: auto 100%;
    /* Width auto, height 100% of div */
    height: 120px;
    top:110px;
    position:relative;
    z-index: -999;
    /* Adjust this height as desired */
}

.moved-down {
    transform: translateY(30px);
    /* Move down */
}

.wave-background-div {
    background-image: url('@/assets/img/wave.png');
    background-repeat: repeat-x;
    background-size: auto 160%;
    /* Width auto, height 100% of div */
    height: 80px;
    /* Adjust this height as desired */
}

.wave2-background-div {
    background-image: url('@/assets/img/wave2.png');
    background-repeat: repeat-x;
    background-size: auto 160%;

    /* Width auto, height 100% of div */
    height: 80px;
    /* Adjust this height as desired */
}

.service-card {
    @apply p-6 bg-white rounded shadow hover:shadow-lg transition-shadow;
}

.wave-animation-container {
    position: relative;
    width: 100%;
    height: 200px;
    /* Adjust height as needed */
    overflow: hidden;
    /* Hide any overflow */
    background-color: #e0f7fa;
    /* Light blue background to simulate sky */
}

.animation-container {
    position: absolute;
    width: 100%;

    /* Full width of the parent container */
    top: 90px;
    overflow: hidden;
    /* Hide overflow to prevent scrollbar */
    height: 400px;
    /* Set the height as needed */
    z-index: -999;
}

.moving-svg {
    position: absolute;
    left: -100px;
    top: -5px;
    /* Start position (off-screen to the left) */
    animation: moveRight 38s linear infinite;
}

.moving-svg2 {
    position: absolute;
    left: -100px;
    top: 10px;
    /* Start position (off-screen to the left) */
    animation: moveRight 58s linear infinite;
}

/* Keyframes for the animation */
@keyframes moveRight {
    0% {
        left: -100px;
        /* Start off-screen to the left */
    }

    80% {
        left: 80%;
        /* Move to the right end of the container */
    }
}



.moving-div {
    position: absolute;
    width: 50px;
    /* Width of the div */
    height: 50px;
    /* Height of the div */

    /* Color or use an image/SVG */
    border-radius: 50%;
    /* Optional styling */
    z-index: 0;
}

.moving-div svg {
    width: 100%;
    height: 100%;
}

/* Keyframes for wave animation */
@keyframes wave {
    0% {
        transform: translate(0%, 0px);
    }

    5% {
        transform: translate(5%, -15px);
    }

    10% {
        transform: translate(10%, -20px);
    }

    15% {
        transform: translate(15%, -15px);
    }

    20% {
        transform: translate(20%, 0px);
    }

    25% {
        transform: translate(25%, 15px);
    }

    30% {
        transform: translate(30%, 20px);
    }

    35% {
        transform: translate(35%, 15px);
    }

    40% {
        transform: translate(40%, 0px);
    }

    /* Repeat the pattern */
    45% {
        transform: translate(45%, -15px);
    }

    50% {
        transform: translate(50%, -20px);
    }

    55% {
        transform: translate(55%, -15px);
    }

    60% {
        transform: translate(60%, 0px);
    }

    65% {
        transform: translate(65%, 15px);
    }

    70% {
        transform: translate(70%, 20px);
    }

    75% {
        transform: translate(75%, 15px);
    }

    80% {
        transform: translate(80%, 0px);
    }

    85% {
        transform: translate(85%, -15px);
    }

    90% {
        transform: translate(90%, -20px);
    }

    95% {
        transform: translate(95%, -15px);
    }

    100% {
        transform: translate(100%, 0px);
    }
}
</style>