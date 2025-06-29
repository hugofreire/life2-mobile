# HealthKit Integration Research Prompt

## Current Problem Statement

We're building a React Native Expo app that needs to integrate with iOS HealthKit to fetch real sleep data. The app builds successfully with EAS but HealthKit integration shows `isAvailable: false` even on physical iOS devices with the EAS development build.

## Technical Context

### Current Setup
- **Framework**: Expo SDK 53 with React Native 0.79.4
- **Build System**: EAS Build (not Expo Go)
- **Target Platform**: iOS physical devices (iPhone)
- **Package**: `react-native-health@1.19.0`
- **Permissions**: HealthKit entitlements and Info.plist configured
- **Testing Environment**: EAS development build on physical iPhone

### What Works
✅ EAS build completes successfully  
✅ App installs and runs on physical iOS device  
✅ HealthKit permissions configured in app.json  
✅ Conditional imports prevent web/simulator crashes  
✅ Fallback to sample data works correctly  

### What Doesn't Work
❌ `react-native-health` package not available in runtime  
❌ `AppleHealthKit.initHealthKit()` never executes  
❌ HealthKit shows as unavailable on physical iOS device  
❌ No native module linking appears to be happening  

## Research Areas Needed

Please research and provide detailed guidance on the following:

### 1. **Expo + Native Modules Integration**
- How do native modules like `react-native-health` work with EAS builds?
- What's the difference between Expo Go compatibility vs EAS build compatibility?
- Are there specific Expo plugins required for `react-native-health`?
- Do we need autolinking configuration or manual linking steps?

### 2. **EAS Build Configuration for HealthKit**
- What specific EAS build configuration is needed for HealthKit?
- Are there required build profiles or environment settings?
- Do we need specific iOS deployment target versions?
- What about code signing and provisioning profile requirements?

### 3. **Alternative HealthKit Packages**
- What are the most reliable HealthKit packages for Expo in 2024?
- Is there an official `@expo/health` or similar package?
- Should we use `react-native-health`, `expo-health`, or another package?
- What are the trade-offs between different HealthKit libraries?

### 4. **Expo Plugin Development**
- How to create a proper Expo config plugin for HealthKit?
- What native iOS configuration is needed (Podfile, frameworks, etc.)?
- How to ensure proper native module registration?
- Examples of working HealthKit Expo plugins?

### 5. **Debugging Native Module Issues**
- How to debug native module availability in EAS builds?
- What logs/tools can verify if native modules are properly linked?
- How to distinguish between permission issues vs module availability?
- Common troubleshooting steps for native module problems?

### 6. **iOS-Specific Considerations**
- What iOS versions support HealthKit through React Native?
- Are there specific Xcode or iOS SDK requirements?
- How does HealthKit work with different iOS deployment targets?
- Any known compatibility issues with recent iOS versions?

## Current Code Structure

### Package.json Dependencies
```json
{
  "react-native-health": "^1.19.0",
  "@expo/config-plugins": "^10.0.3"
}
```

### App.json Configuration
```json
{
  "ios": {
    "entitlements": {
      "com.apple.developer.healthkit": true
    },
    "infoPlist": {
      "NSHealthShareUsageDescription": "...",
      "UIRequiredDeviceCapabilities": ["healthkit"]
    }
  },
  "plugins": ["./plugins/react-native-health-plugin.js"]
}
```

### Hook Implementation
```typescript
// Conditional import approach
let AppleHealthKit: any;
if (Platform.OS === 'ios') {
  try {
    const RNHealth = require('react-native-health');
    AppleHealthKit = RNHealth.default;
  } catch (error) {
    console.warn('react-native-health not available:', error);
  }
}
```

### Current Error Behavior
- No JavaScript errors or crashes
- `AppleHealthKit` is undefined in runtime
- Console shows: `Platform: ios isAvailable: false`
- Package appears to not be linked/available

## Desired Outcome

A working step-by-step implementation guide that will:

1. **Enable HealthKit** on physical iOS devices with EAS builds
2. **Provide clear setup instructions** for the build configuration
3. **Include troubleshooting steps** for common issues
4. **Work with current Expo SDK 53** and React Native 0.79.4
5. **Maintain cross-platform compatibility** (web/Android fallback)

## Questions to Answer

1. Is `react-native-health` the right package for Expo + EAS builds?
2. What's missing from our current EAS build configuration?
3. How should native modules be configured in Expo config plugins?
4. Are there known working examples of HealthKit + Expo + EAS?
5. What's the most reliable approach for HealthKit in Expo apps in 2024?

Please provide a comprehensive markdown guide with:
- ✅ Working package recommendations
- ✅ Complete EAS build configuration
- ✅ Step-by-step setup instructions
- ✅ Troubleshooting guide
- ✅ Code examples that work with EAS builds