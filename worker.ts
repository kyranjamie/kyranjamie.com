import { applicationAccess, privateHeaders, restrictedPageNote } from './src/phantom-access.ts'

const restrictedPage = new HTMLRewriter().on('.intro-header', {
  element(header) {
    header.append(`<p>${restrictedPageNote}</p>`, { html: true })
  },
})

// Static assets return the full MP4 even for browser range requests.
async function serveApprovalVideo(
  request: Request,
  assets: Cloudflare.Env['ASSETS'],
): Promise<Response> {
  const asset = await assets.fetch(request)
  if (asset.status !== 200) return asset

  const headers = new Headers(asset.headers)
  headers.set('Accept-Ranges', 'bytes')
  const range = request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/i)
  const ifRange = request.headers.get('If-Range')
  if (request.method !== 'GET' || !range || (!range[1] && !range[2]) ||
      (ifRange && ifRange !== headers.get('ETag'))) {
    return new Response(asset.body, { headers })
  }

  const video = await asset.arrayBuffer()
  const size = video.byteLength
  const [, first, last] = range
  const start = first ? Number(first) : Math.max(0, size - Number(last))
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1
  if (start > end) {
    headers.set('Content-Range', `bytes */${size}`)
    headers.set('Content-Length', '0')
    return new Response(null, { status: 416, headers })
  }

  headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
  headers.set('Content-Length', String(end - start + 1))
  return new Response(video.slice(start, end + 1), { status: 206, headers })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/media/approval-flow-demo.mp4') {
      return serveApprovalVideo(request, env.ASSETS)
    }
    const access = await applicationAccess(url, {
      cookie: request.headers.get('Cookie'),
      userAgent: request.headers.get('User-Agent'),
    })
    if (!access) return env.ASSETS.fetch(request)
    if (!access.allowed) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 404, headers: privateHeaders })
      }

      // Use an internal asset URL to avoid the public host redirect rules.
      const page = await env.ASSETS.fetch(new Request('https://assets/404', { method: request.method }))
      const response = new Response(page.body, { status: 404, headers: page.headers })
      for (const [name, value] of Object.entries(privateHeaders)) response.headers.set(name, value)
      if (!access.page) return response

      response.headers.delete('ETag')
      response.headers.delete('Content-Length')
      return restrictedPage.transform(response)
    }

    if (access.page) url.pathname = '/phantom-application/'
    url.search = ''
    const asset = await env.ASSETS.fetch(new Request(url, request))
    const response = new Response(asset.body, asset)
    for (const [name, value] of Object.entries(privateHeaders)) response.headers.set(name, value)
    if (access.setCookie && response.ok) response.headers.append('Set-Cookie', access.setCookie)
    if (access.page && request.method === 'GET' && response.status === 200 &&
        response.headers.get('Content-Type')?.startsWith('text/html')) {
      console.log({ event: 'phantom_page_view', ip: request.headers.get('CF-Connecting-IP') })
    }
    return response
  },
} satisfies ExportedHandler<Cloudflare.Env>
