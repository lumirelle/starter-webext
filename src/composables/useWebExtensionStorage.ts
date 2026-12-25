import type { SerializerAsync, StorageLikeAsync, UseStorageAsyncOptions } from '@vueuse/core'
import type { RemovableRef } from '@vueuse/shared'
import type { MaybeRefOrGetter } from 'vue'
import type { Ref } from 'vue-demi'
import type { Storage } from 'webextension-polyfill'

import { StorageSerializers } from '@vueuse/core'
import { pausableWatch, tryOnScopeDispose } from '@vueuse/shared'
import { ref, shallowRef, toValue } from 'vue-demi'
import { storage } from 'webextension-polyfill'

export type WebExtensionStorageOptions<T> = UseStorageAsyncOptions<T>

// https://github.com/vueuse/vueuse/blob/658444bf9f8b96118dbd06eba411bb6639e24e88/packages/core/useStorage/guess.ts
export function guessSerializerType(rawInit: unknown) {
  if (rawInit == null) return 'any'
  if (rawInit instanceof Set) return 'set'
  if (rawInit instanceof Map) return 'map'
  if (rawInit instanceof Date) return 'date'
  if (typeof rawInit === 'boolean') return 'boolean'
  if (typeof rawInit === 'string') return 'string'
  if (typeof rawInit === 'object') return 'object'
  if (Number.isNaN(rawInit)) return 'any'
  return 'number'
}

const storageInterface: StorageLikeAsync = {
  async removeItem(key: string) {
    return storage.local.remove(key)
  },

  async setItem(key: string, value: string) {
    return storage.local.set({ [key]: value })
  },

  async getItem(key: string) {
    const storedData = await storage.local.get(key)
    const value: unknown = storedData[key]
    return typeof value === 'string' ? value : null
  },
}

/**
 * https://github.com/vueuse/vueuse/blob/658444bf9f8b96118dbd06eba411bb6639e24e88/packages/core/useStorageAsync/index.ts
 *
 * @param key
 * @param initialValue
 * @param options
 */
export function useWebExtensionStorage<T>(
  key: string,
  initialValue: MaybeRefOrGetter<T>,
  options: WebExtensionStorageOptions<T> = {},
): { data: RemovableRef<T>; dataReady: Promise<T> } {
  const {
    flush = 'pre',
    deep = true,
    listenToStorageChanges = true,
    writeDefaults = true,
    mergeDefaults = false,
    shallow,
    eventFilter,
    onError = (e) => {
      console.error(e)
    },
  } = options

  const rawInit: T = toValue(initialValue)
  const type = guessSerializerType(rawInit)

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const data = (shallow ? shallowRef : ref)(rawInit) as Ref<T>
  const serializer: SerializerAsync<T> = options.serializer ?? StorageSerializers[type]

  async function read(event?: { key: string; newValue: string | null }) {
    if (event && event.key !== key) return

    try {
      const rawValue = event ? event.newValue : await storageInterface.getItem(key)
      if (rawValue == null) {
        data.value = rawInit
        if (writeDefaults && rawInit !== null) {
          await storageInterface.setItem(key, await serializer.write(rawInit))
        }
      } else if (mergeDefaults === true || typeof mergeDefaults === 'function') {
        const value = await serializer.read(rawValue)
        if (typeof mergeDefaults === 'function') {
          data.value = mergeDefaults(value, rawInit)
        } else if (type === 'object' && !Array.isArray(value)) {
          data.value = Object.assign({}, rawInit, value)
        } else {
          data.value = value
        }
      } else {
        data.value = await serializer.read(rawValue)
      }
    } catch (error) {
      onError(error)
    }
  }

  const dataReadyPromise = (async () => {
    await read()
    return data.value
  })()

  async function write() {
    try {
      await (data.value == null
        ? storageInterface.removeItem(key)
        : storageInterface.setItem(key, await serializer.write(data.value)))
    } catch (error) {
      onError(error)
    }
  }

  // oxlint-disable-next-line typescript/no-deprecated
  const { pause: pauseWatch, resume: resumeWatch } = pausableWatch(data, write, {
    flush,
    deep,
    eventFilter,
  })

  if (listenToStorageChanges) {
    const listener = async (changes: Record<string, Storage.StorageChange>) => {
      try {
        pauseWatch()
        await Promise.all(
          Object.entries(changes).map(async ([changeKey, change]) => {
            await read({
              key: changeKey,
              newValue: typeof change.newValue === 'string' ? change.newValue : null,
            })
          }),
        )
      } finally {
        resumeWatch()
      }
    }

    // `onChanged` expects a synchronous callback, so the promise is detached on purpose.
    const onChanged = (changes: Record<string, Storage.StorageChange>) => {
      void listener(changes)
    }

    storage.onChanged.addListener(onChanged)

    tryOnScopeDispose(() => {
      storage.onChanged.removeListener(onChanged)
    })
  }

  return {
    data,
    dataReady: dataReadyPromise,
  }
}
