import type { AttributifyAttributesWithNumericValues } from 'unocss/preset-attributify'

type UtilityAttributes = Record<`${string}-${string}` | `${string}:${string}`, unknown>

declare module 'vue' {
  interface HTMLAttributes extends AttributifyAttributesWithNumericValues, UtilityAttributes {}

  interface ComponentCustomProperties {
    $app: {
      context: string
    }
  }
}

// https://stackoverflow.com/a/64189046/479957
export {}
