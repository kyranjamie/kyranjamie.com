import { defineConfig, fontProviders } from 'astro/config'

import { applicationAccess, privateHeaders } from './src/phantom-access.mjs'

function gateApplication(server) {
  server.middlewares.use(async (req, res, next) => {
    const url = new URL(`http://localhost${req.url ?? '/'}`)
    const access = await applicationAccess(url, {
      cookie: req.headers.cookie,
      userAgent: req.headers['user-agent'],
    })
    if (!access) return next()

    for (const [name, value] of Object.entries(privateHeaders)) res.setHeader(name, value)
    if (!access.allowed) {
      res.statusCode = 404
      return res.end()
    }
    if (access.page) req.url = '/phantom-job-application/'
    if (access.setCookie) res.setHeader('Set-Cookie', access.setCookie)
    next()
  })
}

export default defineConfig({
  publicDir: './static',
  site: 'https://kyranjamie.com',
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark' },
      defaultColor: false,
    },
  },
  vite: {
    plugins: [
      {
        name: 'phantom-application-access',
        configureServer: gateApplication,
      },
      {
        name: 'pgp-plain-text',
        configureServer(server) {
          // Cloudflare's static/_headers rules do not apply in Astro dev.
          server.middlewares.use((req, res, next) => {
            if (req.url?.split('?')[0] === '/pgp.asc') {
              res.setHeader('Content-Type', 'text/plain; charset=utf-8')
              res.setHeader('Content-Disposition', 'inline')
            }
            next()
          })
        },
      },
    ],
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Commit Mono',
      cssVariable: '--font-commit-mono',
      options: {
        display: 'swap',
        variants: [
          {
            src: ['./src/assets/fonts/CommitMono-VF.woff2'],
            weight: '200 700',
            style: 'normal',
          },
        ],
      },
    },
  ],
})
