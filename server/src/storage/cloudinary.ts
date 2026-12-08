import { v2 as cloudinary } from 'cloudinary'
import { env } from '../env'
import { AppError } from '../lib/http'
import type { StorageProvider } from './index'

if (env.cloudinaryConfigured) {
  cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true })
}
const ensure = () => { if (!env.cloudinaryConfigured) throw new AppError(503, 'File storage is not configured on the server.', 'STORAGE_NOT_CONFIGURED') }

/** Server-side uploads: the API secret never leaves the server. Raw resources keep their file extension in the public id. */
export const cloudinaryProvider: StorageProvider = {
  async upload({ buffer, publicId, folder, resourceType }) {
    ensure()
    const res = await new Promise<{ secure_url: string; public_id: string; format?: string; bytes: number; width?: number; height?: number }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, public_id: publicId, resource_type: resourceType, overwrite: false, unique_filename: false, use_filename: false },
        (err, result) => (err || !result ? reject(err ?? new Error('Upload failed')) : resolve(result as never)),
      )
      stream.end(buffer)
    }).catch((e) => { console.error('[cloudinary] upload failed:', (e as Error).message); throw new AppError(502, 'The file could not be stored. Please try again.', 'STORAGE_ERROR') })
    return { url: res.secure_url, publicId: res.public_id, format: res.format, bytes: res.bytes, width: res.width, height: res.height }
  },
  async remove(publicId, resourceType) {
    ensure()
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true })
  },
}
