# Afterwork-Poll

## Conventions
- Use Conventional Commits

## Frontend: Material Design 3
The frontend (Vue 3 + Vuetify 4) is styled as Material Design 3. Keep it that way:

- The official `md3` blueprint is applied in `frontend/src/plugins/vuetify.ts`
  (`import { md3 } from 'vuetify/blueprints'`). Do not remove it or re-create its
  component defaults by hand; extend via the `defaults` option only when a value
  is deliberately more MD3-correct (as done for `VBtn`/`VChip`).
- Rounding follows a two-step convention, set centrally in the `defaults`
  option of `vuetify.ts`: buttons use the MD3 full shape (`VBtn rounded:
  'pill'`, which also makes icon buttons circular), everything else uses the
  `lg` step (8px) — `VTextField`, `VTextarea`, `VSelect`, `VAlert`,
  `VDatePicker`, `VSheet`, `VChip` (`VCard` inherits the blueprint's `lg`).
  Use `rounded="lg"` for non-button one-offs and keep custom CSS
  `border-radius` at 8px; do not introduce other radii.
- Theme colors are the MD3 baseline tonal roles for light and dark
  (`primary`, `on-primary`, `primary-container`, `surface`, `surface-variant`,
  `outline`, `outline-variant`, `error`/`success`/`warning`/`info` plus their
  `-container` and `on-...` variants). In any custom CSS, reference them as
  `rgb(var(--v-theme-<role>))` — never hardcode hex or rgba colors.
- Prefer Vuetify components, props, and theme tokens over custom CSS. Do not
  override Vuetify styles with `!important`, deep selectors, or other hacks;
  if something cannot be expressed with props/defaults/tokens, keep the
  framework default.
- Use the MD3 typography classes (`text-display-*`, `text-headline-*`,
  `text-title-*`, `text-body-*`, `text-label-*`) instead of custom font sizes.
  Roboto is self-hosted via `@fontsource-variable/roboto` and wired through the
  `--v-font-body`/`--v-font-heading` hooks in `frontend/src/assets/main.css`.
- Custom CSS is acceptable only where Vuetify has no matching component (e.g.
  `VoteMatrix.vue`, `ResultsTable.vue`); keep it token-based and accessible
  (native inputs, visible focus, container queries).
- For web platform features (dark mode, dialogs, tables, forms, CSS), follow
  the `modern-web-guidance` skill.
