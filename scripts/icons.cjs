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

  const foreground = svg.replace(/<rect[^>]+\/>/, '').replace('0 0 512 512', '-80 -80 672 672')
  const circle = svg.replace(/<rect[^>]+\/>/, '<circle cx="256" cy="256" r="256" fill="#b13621"/>')
  const scales = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }
  for (const [dpi, scale] of Object.entries(scales)) {
    const path = `${res}/mipmap-${dpi}/ic_launcher`
    await render(svg, 48 * scale).png().toFile(path + '.png')
    await render(circle, 48 * scale).png().toFile(path + '_round.png')
    await render(foreground, 108 * scale).png().toFile(path + '_foreground.png')
  }
}

icons()
