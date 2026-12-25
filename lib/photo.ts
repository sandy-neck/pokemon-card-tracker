import { supabase } from '@/lib/supabase'

const MAX_WIDTH = 900

export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_WIDTH / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read photo'))), 'image/jpeg', 0.85)
  )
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
