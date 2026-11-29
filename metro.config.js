const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const defaults = getDefaultConfig(__dirname);
const path = require('node:path');
const webPath = path.join(__dirname, 'web').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const existing = defaults.resolver.blockList;
const config = {
  resolver: {
    blockList: [
      ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
      new RegExp(`^${webPath}(?:/|$)`),
    ],
  },
};

module.exports = mergeConfig(defaults, config);
