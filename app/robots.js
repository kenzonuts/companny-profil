// Sitemap menyusul setelah alamat situs resmi (domain) ditetapkan.
export default function robots() {
  return { rules: { userAgent: '*', allow: '/' } };
}
