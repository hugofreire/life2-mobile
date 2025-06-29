module.exports = {
  dependencies: {
    'react-native-health': {
      platforms: {
        android: {
          sourceDir: '../node_modules/react-native-health/android/',
          packageImportPath: 'import io.fitnesskeeper.hkpackage.HKPackage;',
        },
        ios: {},
      },
    },
  },
};