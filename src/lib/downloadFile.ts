import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

function base64Utf8(value: string) {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  bytes.forEach(byte => { binary += String.fromCharCode(byte) })
  return btoa(binary)
}

export async function downloadTextFile(filename: string, content: string, mimeType: string) {
  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: filename,
      data: base64Utf8(content),
      directory: Directory.Cache,
      recursive: true,
    })
    await Share.share({
      title: filename,
      text: filename,
      url: saved.uri,
      dialogTitle: 'Save or share your report',
    })
    return
  }

  const blob = new Blob(['\\uFEFF', content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}
