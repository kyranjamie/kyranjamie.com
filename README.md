## kyranjamie.com

Source code for the personal website of Kyran Jamie

## Writing content

Edit the plain Markdown files in `src/content/home/`:

- `header.md`: name and role.
- `intro.md`: introductory text.
- `recently.md`: recent role or project. Reference links keep long URLs out of the prose.
- `work.md`: work history, with a `###` heading and link paragraph for each entry.
- `links.md`: profile links, using the same heading and paragraph format.

`src/pages/index.astro` places these sections in the page; the layout and CSS own
the HTML shell and appearance. Content edits need no HTML or JavaScript.
The site uses Astro's built-in Markdown renderer, without MDX or custom parsing.

`/index.html.md` is generated from the same files at build time, so the public
Markdown version stays in sync. Run `pnpm dev` to preview edits.

## Development

Develop inside the Dev Container so Node.js and installed packages stay in Docker.
Open this repository in VS Code and choose **Dev Containers: Reopen in Container**,
or use the CLI:

```sh
devcontainer up --workspace-folder .
devcontainer exec --workspace-folder . pnpm dev
```

The container uses the Node.js 24 Dev Container image and the pnpm version pinned
in `package.json`. The workspace is shared with the host, so `node_modules` is visible
on both host and container. pnpm keeps its download store in a container-only
cache. Rebuild the container from VS Code's Command Palette with **Dev Containers:
Rebuild Container**. To install dependencies again, run
`devcontainer exec --workspace-folder . pnpm install --frozen-lockfile`.

Run project commands through `devcontainer exec --workspace-folder .` from the
host, or in the container terminal:

```sh
pnpm dev             # Astro at port 4321
pnpm build
pnpm check           # TypeScript check
pnpm lint
pnpm preview         # Preview the production build on Cloudflare's runtime at port 8787
pnpm preview:worker  # Build first, then start the same preview
```

`pnpm preview` requires `pnpm build` first.

## Deployment

The Astro build is deployed as Cloudflare Workers Static Assets using Wrangler.
The default configuration deploys a separate `kyranjamie-com-preview` Worker on
`workers.dev`. The production environment deploys `kyranjamie-com` on
`https://kyranjamie.com`, with its `workers.dev` and version preview URLs disabled.
`www.kyranjamie.com` redirects to the canonical domain, preserving the path.

### Phantom application

`/phantom-job-application` uses the shared site layout and requires the correct
`pass` query parameter on every page request. Use `pnpm preview:worker` to
exercise the deployed access rules locally. The page sends crawler exclusion
directives and stays out of the site navigation. Serve the build through the
Worker so the access check runs before Cloudflare serves the files.

Copy `src/content/phantom/index.md` to
`src/content/phantom/application.local.md` to edit a private version of the
application. Put private images, videos, and other media under
`static/phantom-job-application/media/private/` and reference them by their
absolute site paths, for example
`![Alt text](/phantom-job-application/media/private/screenshot.png)`. Markdown
also accepts HTML media tags such as `<video controls src="…"></video>` for
same-site media. These files use a short-lived cookie set by the application
page, so media URLs need no query string.

The local Markdown override and private media directory are ignored by Git.
Deploy from the checkout containing those files to publish them. A deploy from
GitHub Actions uses the tracked `index.md` from the public repository.

```sh
# Open the printed login URL manually in your preferred browser.
pnpm exec wrangler login --browser=false

# Deploy and check the separate preview before switching production traffic.
pnpm deploy:preview

# Attach the production domain and deploy the site.
pnpm deploy
```

The production command can change the domain's hosting configuration. During the
initial migration, record the existing GitHub Pages DNS records before running it.
Resolve any conflicting records at the cutover, preserving mail and unrelated DNS
records. Keep the existing Pages deployment available until the production Worker
has been checked.

Public DNS observed before migration (2026-09-07): apex A records
`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`, and
`www` CNAME `kyranjamie.github.io`. Confirm their current TTL and proxy settings in
Cloudflare before changing them. The existing `www` CNAME must be removed at
cutover before a Worker Custom Domain can be attached to that hostname.

### GitHub Actions

Pull requests build the site and validate the production Wrangler configuration
without deploying. Pushes to `main` and manual runs on `main` also deploy.
Configure these under repository Settings > Secrets and variables > Actions:

- Variable `CLOUDFLARE_ACCOUNT_ID`: the account containing the domain and Worker.
- Secret `CLOUDFLARE_API_TOKEN`: a token scoped to that account with Workers Scripts
  Edit, and to the `kyranjamie.com` zone with Workers Routes Edit and Zone Read.
  Use the Cloudflare "Edit Cloudflare Workers" token template as a starting point.

After verifying Cloudflare serves the domain, unpublish the site and disable GitHub
Pages in repository Settings > Pages. Removing the workflow and `static/CNAME`
alone does not disable the existing published site. Verify one deployment from
GitHub Actions after configuring the credentials and pushing the changes.

### Verification and rollback

Check `/`, the font and CSS URLs in its HTML, `/favicon.png`, `/pgp.asc`,
`/index.html.md`, and `/llms.txt`. Unknown paths must return 404, and `/CNAME` must
no longer be served. Repeat these checks on the preview and production URLs.

```sh
pnpm build
pnpm exec wrangler deploy --env production --dry-run
pnpm exec wrangler deployments list --env production
# Roll back to a known-good deployed version (interactive selection).
pnpm exec wrangler rollback --env production
```

Wrangler rollback requires an earlier deployment and does not restore DNS. During
the initial cutover, rollback means removing the Worker Custom Domain and restoring
the recorded Pages DNS records while Pages is still published. After Pages is
disabled, restore the old Pages workflow and CNAME from git, re-enable Pages, and
verify that deployment before reverting DNS.

### Traffic controls and future forms

Response headers live in `static/_headers`; redirects live in
`static/_redirects`. Cloudflare zone rules can control traffic at the domain.
The Worker gates the Phantom application and passes public requests to the
static assets binding. There is no form endpoint.

To add a form later, handle submissions in the existing Worker before it
passes requests to static assets. Store API keys as Wrangler
secrets, validate submissions on the server, and verify any Turnstile token before
processing the message. Worker invocations and external services have separate
usage limits from static assets.
