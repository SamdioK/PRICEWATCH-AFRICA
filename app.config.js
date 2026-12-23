const path = require('path');
const { execFileSync } = require('child_process');

module.exports = ({ config }) => {
  // Expo SDK 53 requires app.config.js to be synchronous.
  // Generate the PNG launcher assets in a child process before Expo validates paths.
  execFileSync(
    process.execPath,
    [path.join(__dirname, 'scripts', 'generate-icons.js')],
    { cwd: __dirname, stdio: 'inherit' }
  );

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
