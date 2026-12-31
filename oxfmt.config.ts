import { oxfmt } from '@lumirelle/code-style/oxfmt'

export default oxfmt({
  ignorePatterns: ['src/auto-imports.d.ts', 'src/components.d.ts'],
})
