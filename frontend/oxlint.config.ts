import cloudflare from '@cloudflare/oxlint-config'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [cloudflare],
  env: {
    ...cloudflare.env,
    // Vue compiler macros (defineProps, defineEmits, ...) are globals.
    vue: true,
  },
  ignorePatterns: cloudflare.ignorePatterns,
  options: {
    ...cloudflare.options,
    // The compiler runs separately via `npm run typecheck` (vue-tsc --build),
    // which understands Vue SFCs; oxlint's compiler check does not.
    // Type-aware lint rules still run.
    typeCheck: false,
  },
  overrides: [
    {
      // A generic fetch wrapper must assert the untyped JSON body to the
      // response type; the server contract defines that shape.
      files: ['src/api.ts'],
      rules: {
        'typescript/no-unsafe-type-assertion': 'off',
      },
    },
    {
      // tsrs cannot resolve .vue SFC imports, so App is error-typed here.
      // vue-tsc covers the type checking of SFC usage.
      files: ['src/main.ts'],
      rules: {
        'typescript/no-unsafe-argument': 'off',
      },
    },
    {
      // Writing the locale refs is the point of this composable; the
      // react immutability rule mistakes them for immutable React state.
      files: ['src/composables/useAppLocale.ts'],
      rules: {
        'react/immutability': 'off',
      },
    },
  ],
})
