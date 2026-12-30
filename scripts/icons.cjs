// для пересборки иконок нужен sharp
const fs = require('node:fs')
const sharp = require('sharp')
const svg = fs.readFileSync('public/icon.svg', 'utf8')
const res = 'android/app/src/main/res'

function render(source, width) {
  return sharp(Buffer.from(source), { density: 256 }).resize(width, width)
}

async function icons() {
  for (const size of [192, 512]) {
    await render(svg, size).png().toFile(`public/icon-${size}.png`)
  }

  for (const size of [512, 1024]) {
    await render(svg, size).removeAlpha().png().toFile(`store/icon-${size}.png`)
  }

  const circle = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="256"/></svg>'
  const scales = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }
  for (const [dpi, scale] of Object.entries(scales)) {
    const path = `${res}/mipmap-${dpi}/ic_launcher`
    await render(svg, 48 * scale).png().toFile(path + '.png')
    const mask = await render(circle, 48 * scale).png().toBuffer()
    await render(svg, 48 * scale).composite([{ input: mask, blend: 'dest-in' }]).png().toFile(path + '_round.png')

    // android обрезает адаптивный значок до центральных 72 из 108 dp
    const pad = 16 * scale
    await render(svg, 76 * scale).extend({ top: pad, right: pad, bottom: pad, left: pad, extendWith: 'copy' })
      .png().toFile(path + '_foreground.png')
  }
}

icons()
