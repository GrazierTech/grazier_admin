function extractSubFromHost(host) {
  if (!host) return null
  const h = host.toLowerCase().split(':')[0]
  const parts = h.split('.')
  if (h.endsWith('.localhost') || h.endsWith('.nip.io') || h.endsWith('.sslip.io')) return parts[0]
  if (parts.length >= 3) return parts[0] // prod: sub.domain.com
  return null
}

export default defineNuxtRouteMiddleware(async (to) => {
  const host = process.server ? (useRequestHeaders(['host']).host || '') : window.location.hostname
  const sub  = extractSubFromHost(host)

  // ✅ EARLY: if on a subdomain and path is /loginMember/* → jump to apex LOGIN_BASE
  if (sub && to.path.startsWith('/loginMember/')) {
    const { public: { LOGIN_BASE } } = useRuntimeConfig()
    const base = (LOGIN_BASE || '').replace(/\/$/, '')
    const target = base ? `${base}${to.fullPath}` : `https://${host.replace(/^([^.]+)\./, '')}${to.fullPath}`
    return navigateTo(target, { external: true, redirectCode: 302 })
  }

  // ---- your existing subdomain/public guard logic below ----
  const publicTenant = useState('publicTenant', () => ({ resolved: false, ok: false, data: null }))

  // No subdomain → block /public; allow others
  if (!sub) {
    if (to.path === '/public') return navigateTo('/')
    return
  }

  const isPublicPath = to.path === '/public'

  if (!publicTenant.value.resolved) {
    const { public: { API_BASE_URL }, API_BASE_INTERNAL } = useRuntimeConfig()
    const base = process.server ? (API_BASE_INTERNAL || API_BASE_URL) : API_BASE_URL
    try {
      const data = await $fetch(`${API_BASE_URL}/gym/slug/${encodeURIComponent(sub)}`)
      publicTenant.value = { resolved: true, ok: true, data }
    } catch (e) {
      if (process.server) {
        console.error('slug fetch failed:', { base, sub, err: e && (e.status || e.code || e.message) })
      }
      publicTenant.value = { resolved: true, ok: false, data: null }
    }
  }

  if (!publicTenant.value.ok) {
    if (isPublicPath) return navigateTo('/')
    return
  }

  if (!isPublicPath) return navigateTo('/public')
})