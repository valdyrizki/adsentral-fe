import type { ProductResponse } from '~/types/product/ProductResponse'

// Menandai kontak di luar Adsentral (nomor HP, WhatsApp, email) pada teks produk supaya mudah terlihat CS saat review
// (SOP S6). Hanya penanda: tidak memblokir apa pun, dan bisa meleset, jadi keputusan tetap pada CS.

// Pemisah yang biasa diselipkan di antara digit, termasuk spasi tak terlihat. Baris baru sengaja tidak termasuk
const SEP = '[ \\t\\u00a0\\u200b-\\u200d\\ufeff.()\\-]'
const EMAIL = '[\\w.+\\-]+ ?(?:@|[(\\[]at[)\\]]) ?[a-z0-9\\-]+(?:(?:\\.|[(\\[]dot[)\\]])[a-z0-9\\-]+)*(?:\\.|[(\\[]dot[)\\]])[a-z]{2,}'
const WA_LINK = '(?:https?://)?(?:wa\\.me|(?:api|chat|web)\\.whatsapp\\.com)(?:/[^\\s<>"]*)?'
// Huruf yang dipakai menggantikan angka (o=0, i/l/|=1, s=5, b=8). Setelah pemisah hanya dihitung bila diikuti angka,
// supaya kata sesudah nomor tidak ikut tertandai
const LOOKALIKE = '[oil|sb]'
const DIGITISH = `(?:${SEP}{0,3}\\d|${LOOKALIKE}|${SEP}{1,3}${LOOKALIKE}(?=${SEP}{0,3}\\d))`
// Minimal 6 angka asli, supaya kata atau kode biasa tidak dianggap nomor
const MOSTLY_DIGITS = `(?=(?:(?:${SEP}|${LOOKALIKE}){0,6}\\d){6})`
const KEYWORD_NUMBER = '[ \\t\\u00a0:=.\\-]{0,4}\\+?'
  + `(?:${MOSTLY_DIGITS}[\\do]${DIGITISH}{7,13}(?![\\p{L}\\d])|\\d(?:${SEP}{0,3}\\d){7,13}(?!\\d))`
// "WA", "WhatsApp", "no HP", dst., beserta nomor yang langsung mengikutinya walau tanpa awalan 0/62.
// "wawa" bisa juga nama, jadi hanya ditandai bila diikuti nomor
const KEYWORD = '(?<![\\p{L}\\d])(?:(?:(?:no|nomor|nomer)\\.? ?(?:hp|wa|telp|telepon|handphone)|wa|whats?app?|wh?ats?ap|wasap)(?!\\p{L})'
  + `(?:${KEYWORD_NUMBER})?|wawa${KEYWORD_NUMBER})`
// 08xx / 628xx / +628xx, juga dengan huruf mirip angka; tanggal seperti 08-12-2026 dikecualikan
const PHONE_START = '(?<![\\p{L}\\d]|\\d[.,])(?!\\d{2}[.\\-]\\d{1,2}[.\\-](?:19|20)\\d{2}(?!\\d))'
const PHONE_ID = `${PHONE_START}(?:`
  + `\\+?${MOSTLY_DIGITS}(?:62${SEP}{0,3}[8b]|[0o]${SEP}{0,3}8|0${SEP}{0,3}b)${DIGITISH}{7,11}(?![\\p{L}\\d])`
  + `|(?:\\+?62|[0o])${SEP}{0,3}8(?:${SEP}{0,3}\\d){7,11}(?!\\d))`
const PHONE_INTL = `\\+\\d(?:${SEP}{0,3}\\d){8,13}(?!\\d)`

const CONTACT = new RegExp([EMAIL, WA_LINK, KEYWORD, PHONE_ID, PHONE_INTL].join('|'), 'giu')
const CONTACT_HREF = /wa\.me|whatsapp\.com|^whatsapp:|^mailto:|^tel:/i

const MARK_CLASS = 'rounded bg-yellow-200 px-0.5 text-gray-900'

/** Teks dipecah menjadi potongan biasa dan potongan kontak, untuk dirender tanpa v-html */
export const contactSegments = (text: string): { text: string, contact: boolean }[] => {
  const segments: { text: string, contact: boolean }[] = []
  let last = 0
  for (const match of text.matchAll(CONTACT)) {
    if (match.index > last) segments.push({ text: text.slice(last, match.index), contact: false })
    last = match.index + match[0].length
    segments.push({ text: match[0], contact: true })
  }
  if (last < text.length) segments.push({ text: text.slice(last), contact: false })
  return segments
}

export const findContacts = (text: string | null | undefined): string[] =>
  contactSegments(text ?? '').filter(s => s.contact).map(s => s.text)

/**
 * Menandai kontak di HTML yang SUDAH disanitasi (`sanitizeProductDescription`). Yang diubah hanya node teks, jadi tidak ada
 * tag atau atribut dari seller yang bertambah. Teks satu blok digabung dulu supaya nomor yang dipecah tag
 * (`0812<b>3456</b>7890`) tetap terdeteksi. Hanya di browser (butuh DOMParser).
 */
export const highlightContactsInHtml = (sanitizedHtml: string): { html: string, contacts: string[] } => {
  if (!sanitizedHtml) return { html: '', contacts: [] }
  const doc = new DOMParser().parseFromString(sanitizedHtml, 'text/html')
  const contacts: string[] = []

  const wrap = (node: Text) => {
    const mark = doc.createElement('mark')
    mark.className = MARK_CLASS
    node.replaceWith(mark)
    mark.append(node)
  }

  // Kelompokkan node teks per blok; <br> dan <hr> juga memutus kelompok
  const blocks: Text[][] = []
  let currentBlock: Element | null = null
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (node instanceof Element) {
      if (node.matches('br, hr')) currentBlock = null
      continue
    }
    const block = node.parentElement!.closest('p, h2, h3, li, blockquote, body')
    if (!currentBlock || block !== currentBlock) blocks.push([])
    currentBlock = block
    blocks.at(-1)!.push(node as Text)
  }

  for (const nodes of blocks) {
    const text = nodes.map(n => n.data).join('')
    let offset = 0
    const ranges = contactSegments(text).flatMap((s) => {
      const range = { start: offset, end: offset += s.text.length, ...s }
      return s.contact ? [range] : []
    })
    contacts.push(...ranges.map(r => r.text))

    let nodeStart = 0
    for (const node of nodes) {
      const nodeEnd = nodeStart + node.data.length
      // dari belakang supaya posisi rentang sebelumnya tidak bergeser oleh splitText
      for (const r of [...ranges].reverse()) {
        const start = Math.max(r.start, nodeStart) - nodeStart
        const end = Math.min(r.end, nodeEnd) - nodeStart
        if (start >= end) continue
        const target = start > 0 ? node.splitText(start) : node
        if (end - start < target.data.length) target.splitText(end - start)
        wrap(target)
      }
      nodeStart = nodeEnd
    }
  }

  // Tautan WA/email/telepon yang disembunyikan di balik teks biasa ("klik di sini")
  for (const link of doc.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href')!
    if (!CONTACT_HREF.test(href) || link.querySelector('mark')) continue
    contacts.push(href)
    const texts = doc.createTreeWalker(link, NodeFilter.SHOW_TEXT)
    const nodes: Text[] = []
    while (texts.nextNode()) nodes.push(texts.currentNode as Text)
    nodes.forEach(wrap)
  }

  return { html: doc.body.innerHTML, contacts }
}

/** Kontak di nama dan deskripsi produk, tanpa duplikat */
export const productContacts = (product: ProductResponse): string[] => [...new Set([
  ...findContacts(product.name),
  ...highlightContactsInHtml(sanitizeProductDescription(product.description)).contacts,
])]

/** Isi dialog Setujui/Aktifkan produk di panel admin; mengingatkan lagi bila ada kontak supaya tidak tersetujui tanpa sengaja */
export const approveProductConfirm = (product: ProductResponse) => {
  const contacts = productContacts(product)
  const message = `Produk "${product.name}" dari ${product.merchant_name} akan diaktifkan.`
  return {
    title: 'Setujui Produk?',
    message: contacts.length
      ? `${message} Perhatian: terindikasi mencantumkan kontak pribadi (${contacts.join(', ')}). Pastikan deskripsinya sudah diperiksa.`
      : message,
    confirmText: contacts.length ? 'Tetap Setujui' : 'Ya, Setujui',
    cancelText: 'Batal',
    confirmColor: contacts.length ? 'warning' as const : 'success' as const,
  }
}
