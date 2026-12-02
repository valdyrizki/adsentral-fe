import DOMPurify from 'isomorphic-dompurify'

// Deskripsi produk adalah HTML tulisan seller (editor TipTap): wajib disanitasi sebelum v-html di halaman mana pun, termasuk
// panel admin tempat CS meninjau produk (F-81). Satu daftar tag untuk semua halaman. Sejak 2026-12-02 BE juga menyanitasi saat
// simpan (`ProductDescriptionSanitizer`) dengan daftar yang sama, tetapi data lama tidak: sanitasi di sini tetap wajib, dan
// perubahan daftar tag harus dilakukan di kedua sisi.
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
