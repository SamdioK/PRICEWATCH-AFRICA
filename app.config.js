module.exports = ({ config }) => ({
  ...config,
  icon: './assets/pricewatch-icon.png',
  extra: {
    ...config.extra,
    googleMapsEnabled: Boolean(process.env.GOOGLE_MAPS_API_KEY),
  },
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: {
        ...config.android?.config?.googleMaps,
        apiKey: process.env.GOOGLE_MAPS_API_KEY || undefined,
      },
    },
    adaptiveIcon: {
      foregroundImage: './assets/pricewatch-adaptive-foreground.png',
      backgroundColor: '#07532F',
    },
  },
});
