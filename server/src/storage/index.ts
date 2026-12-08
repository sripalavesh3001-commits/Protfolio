import { env } from '../env'
import { cloudinaryProvider } from './cloudinary'
import { memoryProvider } from './memory'

export interface UploadInput { buffer: Buffer; publicId: string; folder: string; resourceType: 'image' | 'raw'; mimeType: string }
export interface UploadResult { url: string; publicId: string; format?: string; bytes: number; width?: number; height?: number }
export interface StorageProvider {
  upload(input: UploadInput): Promise<UploadResult>
  remove(publicId: string, resourceType: 'image' | 'raw'): Promise<void>
}

export const storage: StorageProvider = env.STORAGE_DRIVER === 'memory' ? memoryProvider : cloudinaryProvider
