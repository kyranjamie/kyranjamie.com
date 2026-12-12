const applicationPath = '/phantom-application'
const mediaPath = `${applicationPath}/media/`
const cookieName = 'phantom_media'
const encodedPassDigest = '27924620a76a9fec2b070c831f94fb88914660d298febd6dcf17fd0f289a6033'

export const restrictedPageNote =
  'Restricted content, query parameter pass="..." required. Value is the most apt emoji for this page.'

export const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, noimageindex, noai, noimageai',
}

interface AccessHeaders {
  cookie?: string | null
  userAgent?: string | null
}

interface ApplicationAccess {
  allowed: boolean
  page?: boolean
  setCookie?: string
}

async function matchesPass(encodedPass: string | undefined): Promise<boolean> {
  if (!encodedPass || encodedPass.length > 128) return false
  const bytes = new TextEncoder().encode(encodedPass)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0'))
  return hex.join('') === encodedPassDigest
}

export async function applicationAccess(
  url: URL,
  { cookie, userAgent }: AccessHeaders,
): Promise<ApplicationAccess | undefined> {
  // Static asset resolution can recognize encoded and alternative HTML paths.
  let decodedPath
  try {
    decodedPath = decodeURIComponent(url.pathname)
  } catch {
    return { allowed: false }
  }
  const normalizedPath = decodedPath
    .replace(/[\\/]+/g, '/')
    .replaceAll('?', '%3F')
    .replaceAll('#', '%23')
  const path = new URL(url.origin + normalizedPath).pathname
  const page =
    path === applicationPath ||
    path === `${applicationPath}.html` ||
    path === `${applicationPath}/` ||
    /^\/phantom-application\/index(?:\.html)?$/.test(path)
  if (!page && !path.startsWith(`${applicationPath}/`)) return

  if (/(bot|crawler|spider|ChatGPT-User|Claude-User|Perplexity-User)/i.test(userAgent ?? '')) {
    return { allowed: false, page }
  }

  if (page) {
    const passes = url.searchParams.getAll('pass')
    const encodedPass = passes.length === 1 ? encodeURIComponent(passes[0]) : ''
    if (!(await matchesPass(encodedPass))) return { allowed: false, page }
    return {
      allowed: true,
      page: true,
      setCookie: `${cookieName}=${encodedPass}; Path=${mediaPath}; Max-Age=3600; Secure; HttpOnly; SameSite=Strict`,
    }
  }

  const mediaPass = cookie
    ?.split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1)
  return { allowed: path.startsWith(mediaPath) && (await matchesPass(mediaPass)) }
}
