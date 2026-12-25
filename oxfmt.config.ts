import { oxfmt } from '@lumirelle/code-style'

export default oxfmt({
  ignorePatterns: ['src/auto-imports.d.ts', 'src/components.d.ts'],
})
