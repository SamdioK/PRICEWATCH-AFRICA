const path = require('path');
const sharp = require('sharp');

async function generateLauncherAssets() {
  const root = __dirname;
  const source = path.join(root, 'assets', 'pricewatch-icon.svg');
  const adaptiveSource = path.join(root, 'assets', 'pricewatch-adaptive.svg');
  const iconOutput = path.join(root, 'assets', 'pricewatch-icon.png');
  const adaptiveOutput = path.join(root, 'assets', 'pricewatch-adaptive-foreground.png');

  await sharp(source).png().toFile(iconOutput);
  await sharp(adaptiveSource)
    .resize(720, 720, { fit: 'contain' })
    .extend({
      top: 152,
      bottom: 152,
      left: 152,
      right: 152,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toFile(adaptiveOutput);
}

module.exports = async ({ config }) => {
  await generateLauncherAssets();
  return {
    ...config,
    icon: './assets/pricewatch-icon.png',
    android: {
      ...config.android,
      adaptiveIcon: {
        foregroundImage: './assets/pricewatch-adaptive-foreground.png',
        backgroundColor: '#07532F',
      },
    },
  };
};
