const path = require('path');
const sharp = require('sharp');

async function main() {
  const root = path.resolve(__dirname, '..');
  const assets = path.join(root, 'assets');
  const iconSource = path.join(assets, 'pricewatch-icon.svg');
  const adaptiveSource = path.join(assets, 'pricewatch-adaptive.svg');

  await sharp(iconSource)
    .png()
    .toFile(path.join(assets, 'pricewatch-icon.png'));

  await sharp(adaptiveSource)
    .resize(680, 680, { fit: 'contain' })
    .extend({
      top: 172,
      bottom: 172,
      left: 172,
      right: 172,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toFile(path.join(assets, 'pricewatch-adaptive-foreground.png'));
}

main().catch((error) => {
  console.error('Failed to generate PRICEWATCH AFRICA launcher icons:', error);
  process.exitCode = 1;
});
