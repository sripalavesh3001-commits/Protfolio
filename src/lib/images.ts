/**
 * Delivery optimisation for images stored in Cloudinary: asks Cloudinary for a resized, modern-format
 * (f_auto) and compressed (q_auto) version. Any other URL (or a PDF/raw file) is returned unchanged.
 */
const CLOUDINARY_IMAGE = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/

export function optimizeImage(url: string, width: number): string {
  const m = CLOUDINARY_IMAGE.exec(url)
  return m ? `${m[1]}f_auto,q_auto,c_limit,w_${width}/${m[2]}` : url
}

/** srcset for responsive loading, or undefined when the URL cannot be resized. */
export function imageSrcSet(url: string, widths: number[]): string | undefined {
  if (!CLOUDINARY_IMAGE.test(url)) return undefined
  return widths.map((w) => `${optimizeImage(url, w)} ${w}w`).join(', ')
}
