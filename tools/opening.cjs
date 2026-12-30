// Build sparse opening sheets from the shipped art. Keep the sheet coordinates
// and a 16px sampling margin so small CSS icons scale just as the originals do.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const docs = path.resolve(__dirname, '../docs')

async function build(name, cells) {
  const {data, info} = await sharp(path.join(docs, name + '.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {width,height,channels} = info
  const bytes = (width / 3 * cells + 16) * channels
  const opening = Buffer.alloc(data.length)
  for (let y = 0; y < height / 3 + 16; y++) {
    const offset = y * width * channels
    data.copy(opening, offset, offset, offset + bytes)
  }
  const image = await sharp(opening, {raw:info}).webp({lossless:true, effort:6}).toBuffer()
  const decoded = await sharp(image).ensureAlpha().raw().toBuffer()
  for (let i = 0; i < opening.length; i += 4) {
    assert.equal(opening[i+3], decoded[i+3])
    if (opening[i+3]) assert.equal(opening.readUInt32LE(i), decoded.readUInt32LE(i))
  }
  fs.writeFileSync(path.join(docs, name + '-start.webp'), image)
  console.log(name, image.length, 'bytes, visible RGBA verified')
}
;(async () => {
  for (const name of ['pasture','keepsakes','puppy']) await build(name, name === 'puppy' ? 2 : 1)
})()
