// Runs after `vite build`. It writes the page's text into dist/index.html, so the page can be read
// before (or without) its script, and makes that file open by double-click as well as from a host.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { build } from 'vite'

const page = new URL('../dist/index.html', import.meta.url)
const scratch = new URL('../node_modules/.prerender/', import.meta.url)

await build({
  logLevel: 'error',
  build: {
    ssr: 'src/prerender.tsx',
    outDir: 'node_modules/.prerender',
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: { output: { format: 'es', entryFileNames: 'page.mjs' } },
  },
})
const { render, me } = await import(new URL('page.mjs', scratch))

let html = await readFile(page, 'utf8')
const swap = (from, to) => {
  const next = html.replace(from, to)
  if (next === html) throw new Error(`finish.mjs: nothing matched ${from}`)
  html = next
}
// Browsers refuse module scripts and cross-origin styles when a page is opened from a folder.
swap(/<script type="module" crossorigin src="([^"]+)"><\/script>/, '<script defer src="$1"></script>')
swap(/<link rel="stylesheet" crossorigin href=/, '<link rel="stylesheet" href=')

// The name can't be cast before its font is here, so the font starts to load straight away.
const css = await readFile(new URL(html.match(/<link rel="stylesheet" href="([^"]+)"/)[1], page), 'utf8')
const font = css.match(/url\((?:\.\/|\/)?([^)]*mona-sans[^)]*\.woff2)\)/)?.[1]
if (font) swap('<link rel="stylesheet"', `<link rel="preload" href="./assets/${font.split('/').pop()}" as="font" type="font/woff2" crossorigin />\n    <link rel="stylesheet"`)
const template = html

// Each project has its own folder, so its page reads its files from one folder up.
const pages = [
  { name: 'home', folder: '' },
  { name: 'interntrack', folder: 'interntrack/', title: 'InternTrack, by Ian Paña', text: 'A web and phone app for internships: selfie and location time-ins, tasks, daily logs, and an AI chat you can try in a playground.' },
  { name: 'tankful', folder: 'tankful/', title: 'Tankful, by Ian Paña', text: 'A small free widget that shows how much of your Claude, Codex and Antigravity limits is left, and when each one resets.' },
]
for (const { name, folder, title, text: about } of pages) {
  html = folder ? template.replaceAll('="./', '="../') : template
  const up = folder ? '../' : './'
  if (title) {
    swap(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    swap(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${title}"`)
    swap(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${about}"`)
    swap(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${about}"`)
  }
  // The script works out its own place; in the text the pictures are found from the page.
  const text = render(name).replaceAll('="/assets/', `="${up}assets/`)
  if (text.startsWith('<link')) throw new Error('finish.mjs: give the new picture loading="lazy", or React puts a preload tag in the page')
  swap('<div id="root"></div>', () => `<div id="root" data-page="${name}">${text}</div>`)
  // Link previews need full addresses, which are only known once you have a place to publish.
  if (me.siteUrl) {
    const site = me.siteUrl.replace(/\/*$/, '/')
    swap('</head>', `  <link rel="canonical" href="${site}${folder}" />\n    <meta property="og:url" content="${site}${folder}" />\n    <meta property="og:image" content="${site}og.jpg" />\n  </head>`)
  }
  if (folder) await mkdir(new URL(folder, page), { recursive: true })
  await writeFile(new URL(`${folder}index.html`, page), html)
}
html = await readFile(page, 'utf8')

// The licenses of everything that ships with the page have to travel with it.
const parts = [
  ['Mona Sans (letters)', 'node_modules/@fontsource-variable/mona-sans/LICENSE'],
  ['Mono icons by shipbits.dev', 'src/assets/mono/LICENSE.txt'],
  ['Jiggicons (icons)', 'node_modules/jiggicons-react/LICENSE.md'],
  ['Tastie (toasts)', 'node_modules/tastie/LICENSE'],
  ['React, React DOM and Scheduler', 'node_modules/react/LICENSE'],
]
const licenses = await Promise.all(parts.map(async ([name, path]) => `${name}\n${'='.repeat(name.length)}\n\n${(await readFile(new URL('../' + path, import.meta.url), 'utf8')).trim()}\n`))
await writeFile(new URL('../dist/licenses.txt', import.meta.url), licenses.join('\n\n'))
await rm(scratch, { recursive: true, force: true })
console.log(`dist/index.html is ready (${Math.round(html.length / 1024)} KB with its text)${me.email ? '' : '. No email address yet: add yours in src/content.ts'}`)
