import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

// Use the exact original logo uploaded to /public for BOTH legacy and
// Android adaptive launcher icons (Android 8+).
const source = path.resolve('public/cp-digital-diary-logo.webp')
const androidRes = path.resolve('android/app/src/main/res')

const densities = [
  ['mdpi', 48, 108],
  ['hdpi', 72, 162],
  ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324],
  ['xxxhdpi', 192, 432],
]

for (const [density, legacySize, adaptiveSize] of densities) {
  const mipmapDir = path.join(androidRes, `mipmap-${density}`)
  await fs.mkdir(mipmapDir, { recursive: true })

  // Legacy bitmap launcher icons.
  const legacy = await sharp(source)
    .resize(legacySize, legacySize, { fit: 'contain', background: '#000000' })
    .png()
    .toBuffer()
  await fs.writeFile(path.join(mipmapDir, 'ic_launcher.png'), legacy)
  await fs.writeFile(path.join(mipmapDir, 'ic_launcher_round.png'), legacy)

  // Adaptive foreground: keep the complete circular artwork inside the
  // Android safe zone so launchers do not crop its gold outer ring.
  const foregroundArtwork = await sharp(source)
    .resize(Math.round(adaptiveSize * 0.70), Math.round(adaptiveSize * 0.70), {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer()
  const foreground = await sharp({
    create: {
      width: adaptiveSize,
      height: adaptiveSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: foregroundArtwork, gravity: 'centre' }])
    .png()
    .toBuffer()
  await fs.writeFile(path.join(mipmapDir, 'ic_launcher_foreground.png'), foreground)
}

// Explicit adaptive icon XML ensures Android 8+ uses our generated artwork,
// not Capacitor's default launcher foreground.
const adaptiveDir = path.join(androidRes, 'mipmap-anydpi-v26')
await fs.mkdir(adaptiveDir, { recursive: true })
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`
await fs.writeFile(path.join(adaptiveDir, 'ic_launcher.xml'), adaptiveXml)
await fs.writeFile(path.join(adaptiveDir, 'ic_launcher_round.xml'), adaptiveXml)

const valuesDir = path.join(androidRes, 'values')
await fs.mkdir(valuesDir, { recursive: true })
const colorsPath = path.join(valuesDir, 'ic_launcher_background.xml')
const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#000000</color>
</resources>
`
await fs.writeFile(colorsPath, colorsXml)

console.log('Original CP Digital Diary logo generated for legacy and adaptive Android launcher icons.')
