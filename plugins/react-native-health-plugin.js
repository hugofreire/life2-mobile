const { withInfoPlist, withEntitlementsPlist, withPodfile } = require('@expo/config-plugins');

const withHealthKit = (config) => {
  // Add HealthKit entitlements
  config = withEntitlementsPlist(config, (config) => {
    config.modResults['com.apple.developer.healthkit'] = true;
    return config;
  });

  // Add HealthKit usage descriptions
  config = withInfoPlist(config, (config) => {
    config.modResults.NSHealthShareUsageDescription = 
      config.modResults.NSHealthShareUsageDescription || 
      'This app reads sleep data from HealthKit to provide personalized health insights and tracking.';
    
    config.modResults.NSHealthUpdateUsageDescription = 
      config.modResults.NSHealthUpdateUsageDescription || 
      'This app writes sleep data to HealthKit to help you track your sleep patterns.';
    
    config.modResults.UIRequiredDeviceCapabilities = 
      config.modResults.UIRequiredDeviceCapabilities || [];
    
    if (!config.modResults.UIRequiredDeviceCapabilities.includes('healthkit')) {
      config.modResults.UIRequiredDeviceCapabilities.push('healthkit');
    }
    
    return config;
  });

  // Add react-native-health to Podfile
  config = withPodfile(config, (config) => {
    const podfileContent = config.modResults.contents;
    
    // Add react-native-health pod if not already present
    if (!podfileContent.includes("pod 'react-native-health'")) {
      const podInstallIndex = podfileContent.lastIndexOf('end');
      if (podInstallIndex !== -1) {
        const beforeEnd = podfileContent.substring(0, podInstallIndex);
        const afterEnd = podfileContent.substring(podInstallIndex);
        
        config.modResults.contents = beforeEnd + 
          "\n  # React Native Health integration\n" +
          "  pod 'react-native-health', :path => '../node_modules/react-native-health'\n\n" +
          afterEnd;
      }
    }
    
    return config;
  });

  return config;
};

module.exports = withHealthKit;