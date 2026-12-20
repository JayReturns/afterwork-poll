import { build } from 'esbuild'

// Bundles the backend into a single ESM file so production deployments
// (especially the Docker image) need no node_modules at all.
await build({
  entryPoints: ['src/server.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: 'dist/server.bundle.js',
  banner: {
    // Some CommonJS dependencies call require() dynamically at runtime.
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
})
