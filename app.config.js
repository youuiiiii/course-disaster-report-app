const googleMapsAndroidApiKey =
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY?.trim();

/** Everything else comes from app.json. */
module.exports = ({ config }) => {
  if (googleMapsAndroidApiKey) {
    config.android.config = {
      ...config.android.config,
      googleMaps: { apiKey: googleMapsAndroidApiKey },
    };
  }

  return config;
};
