import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const source = path.resolve('public/cp-digital-diary-icon.svg')
const svg = await fs.readFile(source)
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
  const output = await sharp(svg).resize(size, size).png().toBuffer()
  await fs.writeFile(path.join(dir, 'ic_launcher.png'), output)
  await fs.writeFile(path.join(dir, 'ic_launcher_round.png'), output)
}
console.log('CP Digital Diary launcher icons generated.')
