// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  
  modules: ['@nuxtjs/tailwindcss', 'shadcn-nuxt', 'nuxt-icon', "@nuxt/image","@pinia/nuxt"],


  shadcn: {
    prefix: '',
    componentDir: './components/ui'
  },
  runtimeConfig: {
    // Available in both client and server
    API_BASE_INTERNAL: process.env.API_BASE_INTERNAL || 'http://127.0.0.1:8080',
    tokenSecret: process.env.TOKEN_SECRET || 'my-secret-token',

    public: {
      API_BASE_URL: process.env.API_BASE_URL || 'http://localhost:8080',
      STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY || 'pk_test_51RGwFG2UAoyIZMsFoLRBhgJnSA78yEu4iM2o1I1OXoV716iDCjrGIzA13ipso5zCW8PXyk8TCuhqXV5XU2L8OloS00WenMqxyg',
      LOGIN_BASE: process.env.NUXT_PUBLIC_LOGIN_BASE || ''
    },
 
  },
  build: {
    transpile: ['vue3-colorpicker']
  },

  compatibilityDate: '2024-07-22'
})