// Checks the built page. Run `npm run build` first.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { built, me, skills } from '../src/content.ts'

const dist = new URL('../dist/', import.meta.url)
const html = existsSync(new URL('index.html', dist)) ? readFileSync(new URL('index.html', dist), 'utf8') : ''
const options = { skip: html ? false : 'not built yet' }
const plain = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')

test('the text is in the page itself, for readers and tools without scripts', options, () => {
  for (const words of [me.name, 'InternTrack', 'Tankful', ...skills.map((skill) => skill.name), ...built.map((item) => item.text)]) {
    assert.ok(plain.includes(words), `missing: ${words}`)
  }
})

test('every file the page asks for is there, by a relative address', options, () => {
  const files = [...html.matchAll(/(?:src|href)="(?!https?:|mailto:|#|data:)([^"]+)"/g)].map((match) => match[1])
  assert.ok(files.length > 8)
  for (const file of files) {
    assert.ok(file.startsWith('./'), `${file} would break in a subfolder`)
    assert.ok(existsSync(new URL(file, dist)), `${file} is not in dist`)
  }
})

test('it opens from a folder: no module script and no cross-origin tags on our own files', options, () => {
  assert.doesNotMatch(html, /type="module"/)
  assert.doesNotMatch(html, /<script[^>]+crossorigin|rel="stylesheet"[^>]+crossorigin/)
})

test('links inside the page lead somewhere', options, () => {
  const places = new Set([...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]))
  assert.ok(places.size >= 5)
  for (const place of places) assert.ok(html.includes(`id="${place}"`), `nothing is called ${place}`)
})

test('links to other sites open safely', options, () => {
  for (const [tag] of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) assert.match(tag, /rel="noreferrer"/)
})

test('an address is only published when you filled it in', options, () => {
  const everything = html + readdirSync(new URL('assets/', dist)).filter((name) => /\.(js|css)$/.test(name)).map((name) => readFileSync(new URL('assets/' + name, dist), 'utf8')).join('')
  const found = [...new Set(everything.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/gi) ?? [])]
  assert.deepEqual(found, me.email ? [me.email] : [])
})

test('every icon named in the content exists', () => {
  for (const { icon } of [...built, ...skills]) assert.ok(existsSync(new URL(`../src/assets/mono/${icon}.svg`, import.meta.url)), icon)
})
