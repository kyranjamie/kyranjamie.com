const applicationPath = '/phantom-job-application'
const mediaPath = `${applicationPath}/media/`
const cookieName = 'phantom_media'
const encodedPassDigest = '27924620a76a9fec2b070c831f94fb88914660d298febd6dcf17fd0f289a6033'

export const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, noimageindex, noai, noimageai',
}

async function matchesPass(encodedPass) {
  if (!encodedPass || encodedPass.length > 128) return false
  const bytes = new globalThis.TextEncoder().encode(encodedPass)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0'))
  return hex.join('') === encodedPassDigest
}

export async function applicationAccess(url, { cookie, userAgent }) {
  // Static asset resolution can recognize encoded and alternative HTML paths.
  let decodedPath
  try {
    decodedPath = decodeURIComponent(url.pathname)
  } catch {
    return { allowed: false }
  }
  const normalizedPath = decodedPath.replace(/[\\/]+/g, '/').replaceAll('?', '%3F').replaceAll('#', '%23')
  const path = new globalThis.URL(url.origin + normalizedPath).pathname
  const page = path === applicationPath || path === `${applicationPath}.html` ||
    path === `${applicationPath}/` || /^\/phantom-job-application\/index(?:\.html)?$/.test(path)
  if (!page && !path.startsWith(`${applicationPath}/`)) return

  if (/(bot|crawler|spider|ChatGPT-User|Claude-User|Perplexity-User)/i.test(userAgent ?? '')) {
    return { allowed: false }
  }

  if (page) {
    const passes = url.searchParams.getAll('pass')
    const encodedPass = passes.length === 1 ? encodeURIComponent(passes[0]) : ''
    if (!(await matchesPass(encodedPass))) return { allowed: false }
    return {
      allowed: true,
      page: true,
      setCookie: `${cookieName}=${encodedPass}; Path=${mediaPath}; Max-Age=3600; Secure; HttpOnly; SameSite=Strict`,
    }
  }

  const mediaPass = cookie?.split(';').map((item) => item.trim())
    .find((item) => item.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
  return { allowed: path.startsWith(mediaPath) && await matchesPass(mediaPass) }
}
