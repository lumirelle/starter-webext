<script setup lang="ts">
import { useToggle } from '@vueuse/core'
import 'uno.css'

const [show, toggle] = useToggle(false)
</script>

<template>
  <div class="leading-1em fixed right-0 bottom-0 z-100 m-5 flex items-end font-sans select-none">
    <div
      v-show="show"
      class="h-min w-max rounded-lg bg-white text-gray-800 shadow"
      p="x-4 y-2"
      m="y-auto r-2"
      transition="opacity duration-300"
      :class="show ? 'opacity-100' : 'opacity-0'"
    >
      <h1 class="text-lg">Starter WebExt</h1>
      <SharedSubtitle />
    </div>
    <button
      class="flex h-10 w-10 cursor-pointer rounded-full border-none shadow"
      bg="teal-600 hover:teal-700"
      @click="toggle()"
    >
      <pixelarticons-power class="m-auto block text-lg text-white" />
    </button>
  </div>
</template>
