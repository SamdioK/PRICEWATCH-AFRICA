module.exports = ({ config }) => ({
  ...config,
  icon: './assets/pricewatch-icon.png',
  android: {
    ...config.android,
    adaptiveIcon: {
      foregroundImage: './assets/pricewatch-adaptive-foreground.png',
      backgroundColor: '#07532F',
    },
  },
});
