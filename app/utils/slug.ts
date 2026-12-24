// Sama dengan SlugUtil BE: aksen dibuang (é → e), selain huruf/angka jadi "-", tanpa "-" di ujung
// (nama berakhiran emoji dulu menghasilkan "akun-ml-")
export const slugify = (text: string): string => {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
