// Alamat halaman produk /product/123-akun-ml-epic (PL-08). ID tetap kunci; slug dibuat dari nama saat ini agar alamat
// terbaca dan selalu sesuai nama, bukan dari kolom slug yang tidak ikut berubah saat produk diganti nama.
export const productPath = (id: number | string | undefined, name?: string | null): string => {
  const slug = name ? slugify(name) : ''
  return slug ? `/product/${id}-${slug}` : `/product/${id}`
}

// ID dari parameter rute: angka di depan ("123-akun-ml-epic" dan alamat lama "123" → "123"); null bila tidak diawali angka
export const productIdFromParam = (param: unknown): string | null => {
  return /^(\d+)(?:-|$)/.exec(String(param ?? ''))?.[1] ?? null
}
