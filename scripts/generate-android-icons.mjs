import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

// Use the exact original logo uploaded to /public.
const source = path.resolve('public/cp-digital-diary-logo.webp')
const androidRes = path.resolve('android/app/src/main/res')
const densities = [
  ['mipmap-mdpi', 48],
  ['mipmap-hdpi', 72],
  ['mipmap-xhdpi', 96],
  ['mipmap-xxhdpi', 144],
  ['mipmap-xxxhdpi', 192],
]
for (const [folder, size] of densities) {
  const dir = path.join(androidRes, folder)
  await fs.mkdir(dir, { recursive: true })
  const output = await sharp(source)
    .resize(size, size, { fit: 'contain', background: '#000000' })
    .png()
    .toBuffer()
  await fs.writeFile(path.join(dir, 'ic_launcher.png'), output)
  await fs.writeFile(path.join(dir, 'ic_launcher_round.png'), output)
}
console.log('Original CP Digital Diary logo launcher icons generated.')
