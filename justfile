workspace := justfile_directory()
container := "devc-" + file_name(workspace)
exec := "devcontainer exec --workspace-folder " + quote(workspace)

[private]
show:
    @just --list

# Create or start the dev container
start:
    devcontainer up --workspace-folder {{ quote(workspace) }}

# Stop the dev container
stop:
    docker stop {{ quote(container) }}

# Open a shell in the dev container
shell:
    {{ exec }} bash

# Install dependencies from the lockfile
install:
    {{ exec }} pnpm install --frozen-lockfile

# Start the Astro development server
dev:
    {{ exec }} pnpm dev

# Build the site
build:
    {{ exec }} pnpm build

# Run TypeScript checks
check:
    {{ exec }} pnpm check

# Run ESLint
lint:
    {{ exec }} pnpm lint

# Build and preview the site in the Cloudflare runtime
preview:
    {{ exec }} pnpm preview:worker

# Deploy to the Cloudflare preview environment
deploy-preview:
    {{ exec }} pnpm deploy:preview

# Deploy to production
deploy:
    {{ exec }} pnpm deploy
