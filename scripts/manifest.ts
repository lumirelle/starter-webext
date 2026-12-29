import fs from 'fs-extra'
import { getManifest } from '../src/manifest.ts'
import { log, r } from './utils.ts'

export async function writeManifest() {
  await fs.writeJSON(r('extension/manifest.json'), getManifest(), { spaces: 2 })
  log('PRE', 'write manifest.json')
}

await writeManifest()
