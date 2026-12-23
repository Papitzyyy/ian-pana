// Checks the built pages. Run `npm run build` first.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { built, me, skills } from '../src/content.ts'

const dist = new URL('../dist/', import.meta.url)
const read = (path) => (existsSync(new URL(path, dist)) ? readFileSync(new URL(path, dist), 'utf8') : '')
// The home page, and one folder per project. `up` is the way from a page to the site's own folder.
const pages = [
  { path: 'index.html', up: './', words: [me.name, 'Selected work', 'InternTrack', 'Tankful', 'Gym management system', ...skills.map((skill) => skill.name)] },
  { path: 'interntrack/index.html', up: '../', words: ['InternTrack', 'Playground: try the AI chat', 'Try to cheat the time clock', ...built.map((item) => item.text)] },
  { path: 'tankful/index.html', up: '../', words: ['Tankful', 'What it does, in plain words', 'Set it up in three steps', 'irm https://tankful.tech/install.ps1 | iex'] },
].map((page) => ({ ...page, html: read(page.path) }))
const options = { skip: pages.every((page) => page.html) ? false : 'not built yet' }
const plain = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')

test('the text is in each page itself, for readers and tools without scripts', options, () => {
  for (const page of pages) {
    const text = plain(page.html)
    for (const words of page.words) assert.ok(text.includes(words), `${page.path} is missing: ${words}`)
  }
})

test('each page says which one it is, and has one main heading', options, () => {
  for (const page of pages) {
    const name = page.path === 'index.html' ? 'home' : page.path.split('/')[0]
    assert.match(page.html, new RegExp(`<div id="root" data-page="${name}">`), page.path)
    assert.equal(page.html.match(/<h1[\s>]/g)?.length, 1, `${page.path} needs exactly one h1`)
  }
})

test('every file a page asks for is there, by a relative address', options, () => {
  for (const page of pages) {
    const files = [...page.html.matchAll(/(?:src|href)="(?!https?:|mailto:|#|data:)([^"]+)"/g)].map((match) => match[1])
    assert.ok(files.length > 8, page.path)
    for (const file of files) {
      assert.ok(file.startsWith(page.up), `${page.path}: ${file} would break in a subfolder`)
      assert.ok(existsSync(new URL(file.replace(/#.*$/, ''), new URL(page.path, dist))), `${page.path}: ${file} is not in dist`)
    }
  }
})

test('they open from a folder: no module script and no cross-origin tags on our own files', options, () => {
  for (const { html } of pages) {
    assert.doesNotMatch(html, /type="module"/)
    assert.doesNotMatch(html, /<script[^>]+crossorigin|rel="stylesheet"[^>]+crossorigin/)
  }
})

test('links inside a page lead somewhere', options, () => {
  for (const { path, html } of pages) {
    const places = new Set([...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]))
    assert.ok(places.size >= 3, path)
    for (const place of places) assert.ok(html.includes(`id="${place}"`), `${path}: nothing is called ${place}`)
  }
  // Links to a place on another page.
  for (const { path, html } of pages) {
    for (const [, file, place] of html.matchAll(/href="(\.\.?\/[^"#]*)#([^"]+)"/g)) {
      const target = readFileSync(new URL(file.endsWith('/') ? `${file}index.html` : file, new URL(path, dist)), 'utf8')
      assert.ok(target.includes(`id="${place}"`), `${path}: ${file} has nothing called ${place}`)
    }
  }
})

test('links to other sites open safely', options, () => {
  for (const { html } of pages) for (const [tag] of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) assert.match(tag, /rel="noreferrer"/)
})

test('an address is only published when you filled it in', options, () => {
  const everything = pages.map((page) => page.html).join('') + readdirSync(new URL('assets/', dist)).filter((name) => /\.(js|css)$/.test(name)).map((name) => readFileSync(new URL('assets/' + name, dist), 'utf8')).join('')
  const found = [...new Set(everything.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/gi) ?? [])]
  assert.deepEqual(found, me.email ? [me.email] : [])
})

test('every icon named in the content exists', () => {
  for (const { icon } of [...built, ...skills]) assert.ok(existsSync(new URL(`../src/assets/mono/${icon}.svg`, import.meta.url)), icon)
})
