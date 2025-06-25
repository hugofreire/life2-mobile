const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for react-native-health native module
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Fix for react-native-health + Expo SDK 53 compatibility
// Disable package exports to fix native module method exports
config.resolver.unstable_enablePackageExports = false;

module.exports = config;