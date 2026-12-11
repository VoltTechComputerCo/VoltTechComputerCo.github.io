export async function loadSupplierSpecifications(product) {
  if (!product?.id) return {};
  const bucket = Array.from(String(product.id)).reduce((sum, letter) => (sum + letter.charCodeAt(0)) % 16, 0);
  const url = new URL('../../data/specifications/' + bucket + '.json', import.meta.url);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (response.ok) return (await response.json())[product.id] || {};
  } catch {
    // The catalogue fields remain available when a specification file is offline.
  }
  return {};
}
