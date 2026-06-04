const sharp = require('sharp')
const pngToIco = require('png-to-ico')
const fs = require('fs')
const path = require('path')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" rx="40" fill="#1a1a2e"/>
  <text x="128" y="190" text-anchor="middle"
        font-family="serif" font-size="160" fill="#a78bfa">&#x2211;</text>
</svg>`

async function generate() {
  const png = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer()
  const ico = await pngToIco([png])
  fs.mkdirSync(path.join(__dirname, '../public'), { recursive: true })
  fs.writeFileSync(path.join(__dirname, '../public/icon.ico'), ico)
  console.log('Icon generated: public/icon.ico')
}

generate()
