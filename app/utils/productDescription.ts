import DOMPurify from 'isomorphic-dompurify'

// Deskripsi produk adalah HTML tulisan seller (editor TipTap) dan BE menyimpannya apa adanya: wajib disanitasi sebelum
// v-html di halaman mana pun, termasuk panel admin tempat CS meninjau produk (F-81). Satu daftar tag untuk semua halaman.
export const sanitizeProductDescription = (html: string | null | undefined): string => {
  if (!html) return ''
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's',
      'h2', 'h3', 'ul', 'ol', 'li',
      'blockquote', 'a', 'hr',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  })
}
