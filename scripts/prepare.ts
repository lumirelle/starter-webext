// generate stub index.html files for dev entry
import { execSync } from 'node:child_process'
import { watch } from 'chokidar'
import fs from 'fs-extra'
import { isDev, log, port, r } from './utils.ts'

/**
 * Stub index.html to use Vite in development
 */
async function stubIndexHtml() {
  const views = ['options', 'popup', 'sidepanel']

  await Promise.all(
    views.map(async (view) => {
      await fs.ensureDir(r(`extension/dist/${view}`))
      let data = await fs.readFile(r(`src/${view}/index.html`), 'utf8')
      data = data
        .replace('"./main.ts"', `"http://localhost:${port}/${view}/main.ts"`)
        .replace('<div id="app"></div>', '<div id="app">Vite server did not start</div>')
      await fs.writeFile(r(`extension/dist/${view}/index.html`), data, 'utf8')
      log('PRE', `stub ${view}`)
    }),
  )
}

function writeManifest() {
  execSync('node ./scripts/manifest.ts', { stdio: 'inherit' })
}

writeManifest()

if (isDev) {
  void stubIndexHtml()
  watch(r('src/**/*.html')).on('change', () => {
    void stubIndexHtml()
  })
  watch([r('src/manifest.ts'), r('package.json')]).on('change', () => {
    writeManifest()
  })
}
