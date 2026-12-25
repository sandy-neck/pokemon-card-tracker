import { supabase } from '@/lib/supabase'

export async function shrinkPhoto(file: Blob, maxWidth = 900): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxWidth / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read photo'))), 'image/jpeg', 0.85)
  )
}

export async function toBase64(photo: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(photo)
  })
}

export async function uploadPhoto(photo: Blob): Promise<string> {
  const { data, error } = await supabase.storage
    .from('card-images')
    .upload(`${crypto.randomUUID()}.jpg`, photo, { contentType: 'image/jpeg' })
  if (error) throw error
  return supabase.storage.from('card-images').getPublicUrl(data.path).data.publicUrl
}

export function isOwnPhoto(url: string | null): boolean {
  return !!url && url.includes('/card-images/')
}
