import { satteri } from '@astrojs/markdown-satteri'
import type { AstroIntegration } from 'astro'
import { defineConfig, fontProviders } from 'astro/config'
import type { ViteDevServer } from 'vite'

import { renderKeyDerivationFlow } from './src/content/phantom/key-derivation-flow.ts'
import { applicationAccess, privateHeaders } from './src/phantom-access.ts'

function gateApplication(server: ViteDevServer) {
  server.middlewares.use(async (req, res, next) => {
    delete req.headers['x-phantom-restricted']
    const url = new URL(`http://localhost${req.url ?? '/'}`)
    const access = await applicationAccess(url, {
      cookie: req.headers.cookie,
      userAgent: req.headers['user-agent'],
    })
    if (!access) return next()

    for (const [name, value] of Object.entries(privateHeaders)) res.setHeader(name, value)
    if (!access.allowed) {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 404
        return res.end()
      }

      if (access.page) req.headers['x-phantom-restricted'] = '1'
      req.url = '/404'
      return next()
    }
    if (access.page) req.url = '/phantom-application/'
    if (access.setCookie) res.setHeader('Set-Cookie', access.setCookie)
    next()
  })
}

function local404(): AstroIntegration {
  let dev = false
  return {
    name: 'local-404',
    hooks: {
      'astro:config:setup': ({ command }) => {
        dev = command === 'dev'
      },
      'astro:route:setup': ({ route }) => {
        if (dev && route.component === 'src/pages/404.astro') route.prerender = false
      },
    },
  }
}

export default defineConfig({
  publicDir: './static',
  site: 'https://kyranjamie.com',
  integrations: [local404()],
  markdown: {
    processor: satteri({
      mdastPlugins: [
        {
          name: 'key-derivation-flow',
          html(node) {
            if (node.value.trim() !== '<!-- key-derivation-flow -->') return
            return { type: 'html', value: renderKeyDerivationFlow() }
          },
        },
      ],
    }),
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
        variants: [
          {
            src: ['./src/assets/fonts/CommitMono-VF.woff2'],
            weight: '200 700',
            style: 'normal',
            display: 'swap',
          },
        ],
      },
    },
  ],
})
