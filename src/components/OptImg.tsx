import { useState, type ImgHTMLAttributes } from 'react'
import { imageSrcSet, optimizeImage } from '../lib/images'

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'alt'> { src: string; alt: string; widths?: number[]; eager?: boolean }

/** Neutral placeholder shown if an image URL stops working (deleted file, network error), so layouts never show a broken-image icon. */
const FALLBACK = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#06110C"/><g fill="none" stroke="#B8B8B8" stroke-opacity=".5" stroke-width="3"><rect x="150" y="105" width="100" height="80" rx="6"/><circle cx="180" cy="130" r="8"/><path d="M155 180l35-32 25 22 15-12 20 22"/></g><text x="200" y="220" fill="#B8B8B8" fill-opacity=".6" font-family="sans-serif" font-size="13" text-anchor="middle">Image unavailable</text></svg>')}`

/** <img> that requests a right-sized, compressed version of Cloudinary images and lazy-loads by default. */
export default function OptImg({ src, alt, widths = [480, 960, 1440], sizes = '100vw', eager = false, ...rest }: Props) {
  const [failed, setFailed] = useState(false)
  if (failed) return <img src={FALLBACK} alt={alt} {...rest} />
  const srcSet = imageSrcSet(src, widths)
  return <img src={optimizeImage(src, widths[1] ?? widths[0])} srcSet={srcSet} sizes={srcSet ? sizes : undefined} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} {...rest} />
}
