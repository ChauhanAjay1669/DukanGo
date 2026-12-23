// Expo config plugin: allow HTTP (cleartext) traffic in release builds so the
// app can talk to a local/LAN API server during testing (http://192.168.x.x:5000).
// For Play Store production with an HTTPS API you can remove this plugin.
const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return cfg;
  });
};
