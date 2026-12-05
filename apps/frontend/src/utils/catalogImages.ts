const FALLBACK_IMAGES = {
  pizza:
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80',
  pasta:
    'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=700&q=80',
  entrada:
    'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=700&q=80',
  bebida:
    'https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=700&q=80',
};

export function resolveProductImage(
  imagenUrl?: string | null,
  nombre = '',
): string {
  if (imagenUrl && imagenUrl.trim()) return imagenUrl;
  const lower = nombre.toLowerCase();
  if (lower.includes('lasa')) return FALLBACK_IMAGES.pasta;
  if (lower.includes('pan')) return FALLBACK_IMAGES.entrada;
  if (
    lower.includes('chicha') ||
    lower.includes('mango') ||
    lower.includes('limon') ||
    lower.includes('cocona') ||
    lower.includes('durazno') ||
    lower.includes('maracuy')
  ) {
    return FALLBACK_IMAGES.bebida;
  }
  return FALLBACK_IMAGES.pizza;
}
