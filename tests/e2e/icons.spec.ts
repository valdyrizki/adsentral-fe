import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect } from './support/fixtures'

const APP_DIR = join(process.cwd(), 'app')
const COLLECTIONS = ['fa6-solid', 'heroicons', 'lucide', 'material-symbols', 'mdi', 'simple-icons', 'uiw'] // = icon.serverBundle di nuxt.config.ts

// Nama ikon yang salah tidak membuat build gagal: ikonnya hanya kosong di layar.
test('Semua ikon yang dipakai ada di koleksi', () => {
  const names = new Map(COLLECTIONS.map((collection) => {
    const { icons, aliases } = JSON.parse(readFileSync(join(process.cwd(), `node_modules/@iconify-json/${collection}/icons.json`), 'utf8'))
    return [collection, new Set([...Object.keys(icons), ...Object.keys(aliases ?? {})])]
  }))
  const missing = (readdirSync(APP_DIR, { recursive: true }) as string[])
    .filter((file) => /\.(vue|ts)$/.test(file))
    .flatMap((file) => [...readFileSync(join(APP_DIR, file), 'utf8').matchAll(/\bi-([a-z][a-z0-9]*-[a-z0-9-]+)/g)]
      .map((match) => match[1]!)
      .filter((icon) => {
        const collection = COLLECTIONS.find((name) => icon.startsWith(`${name}-`))
        return !collection || !names.get(collection)!.has(icon.slice(collection.length + 1))
      })
      .map((icon) => `${file}: i-${icon}`))
  expect(missing).toEqual([])
})
