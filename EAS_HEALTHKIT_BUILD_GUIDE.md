# HealthKit EAS Build Guide for Life² Mobile

This guide covers building the Life² mobile app with HealthKit integration using EAS Build.

## 🏥 HealthKit Integration Overview

The app now includes real iOS HealthKit sleep data integration:
- **📱 iOS Platform Detection** - Automatically detects iOS and HealthKit availability
- **🔐 Permission Management** - Smart permission requests with user-friendly prompts
- **📊 Real Sleep Data** - Fetches actual sleep data from iOS Health app
- **🔄 Fallback System** - Uses sample data when HealthKit isn't available/authorized

## 📋 Prerequisites

1. **Apple Developer Account** (Paid)
2. **EAS CLI** installed: `npm install -g eas-cli`
3. **Expo Account** with access to project
4. **Physical iOS Device** (HealthKit doesn't work in simulators)

## 🔧 Configuration Complete ✅

The following has been configured for you:

### 1. HealthKit Permissions in `app.json`
```json
{
  "ios": {
    "entitlements": {
      "com.apple.developer.healthkit": true
    },
    "infoPlist": {
      "NSHealthShareUsageDescription": "This app reads sleep data from HealthKit...",
      "NSHealthUpdateUsageDescription": "This app writes sleep data to HealthKit...",
      "UIRequiredDeviceCapabilities": ["healthkit"]
    }
  }
}
```

### 2. Native Module Integration
- ✅ `react-native-health` package installed
- ✅ Custom Expo plugin for HealthKit configuration
- ✅ Metro config updated for native modules
- ✅ Auto-linking configured

### 3. Cross-Platform Compatibility
- ✅ Conditional imports for iOS-only features
- ✅ Web/Android fallback with sample data
- ✅ Error handling for missing HealthKit

## 🚀 Build Commands

### Development Build (Recommended)
```bash
# Create a development build for iOS
eas build --platform ios --profile development

# Install on device using URL or QR code from EAS
```

### Preview Build
```bash
# Create a preview build for testing
eas build --platform ios --profile preview
```

### Production Build
```bash
# Create production build for App Store
eas build --platform ios --profile production
```

## 📱 Testing HealthKit Integration

### 1. Web Testing (Current)
- Access: `http://localhost:8082/sleep`
- Shows: Sample data with "Sample Data" indicator
- No HealthKit prompts (expected behavior)

### 2. iOS Device Testing (After EAS Build)
- Install development build on physical device
- Navigate to sleep section
- Should see: "📱 Load Real Sleep Data" prompt
- Tap "Enable HealthKit" to grant permissions
- App fetches real sleep data from Health app

### 3. Expected User Flow on iOS
1. **First Launch**: Shows permission prompt
2. **Grant Permission**: Loads real HealthKit data
3. **Deny Permission**: Falls back to sample data
4. **Data Source Indicator**: Shows "❤️ HealthKit Data" or "🗄️ Sample Data"

## 🔍 Debugging

### Check Build Logs
```bash
# View build progress
eas build:list

# View specific build details
eas build:view <build-id>
```

### Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| **"react-native-health not found"** | Normal on web/simulator - uses conditional imports |
| **"HealthKit not available"** | Ensure testing on physical iOS device |
| **Permission denied** | Check Settings > Health > Data Access & Devices |
| **No sleep data** | Ensure Health app has sleep data from Watch/manual entry |

### HealthKit Debug Console
The app includes comprehensive logging:
```javascript
// In development, check console for:
console.log('HealthKit initialized successfully');
console.log('Sleep data fetched:', results);
console.log('HealthKit auth status:', results);
```

## 📊 Sleep Data Processing

The app processes HealthKit sleep data as follows:

1. **Fetches last 7 days** of sleep samples
2. **Filters for "ASLEEP" and "INBED"** samples only
3. **Groups by date** and finds longest session per night
4. **Converts to app format** with bedtime, wake time, duration
5. **Updates UI** with real data and charts

## 🔄 Fallback Behavior

| Platform/State | Data Source | UI Indicator |
|----------------|-------------|--------------|
| **Web** | Sample data | No indicator |
| **Android** | Sample data | No indicator |
| **iOS (No Permission)** | Sample data | "🗄️ Sample Data" |
| **iOS (With Permission)** | HealthKit | "❤️ HealthKit Data" |
| **iOS (Loading)** | Previous data | "Loading..." |

## 🛠️ Development Workflow

### Current Status
✅ **Web Development** - Complete with sample data  
✅ **HealthKit Integration** - Ready for iOS build  
✅ **EAS Configuration** - Configured for HealthKit  
⏳ **iOS Testing** - Requires EAS build  

### Next Steps
1. **Run EAS Build**: `eas build --platform ios --profile development`
2. **Install on Device**: Use build URL/QR code
3. **Test HealthKit**: Grant permissions and verify real data
4. **Iterate**: Make changes and rebuild as needed

## 🔐 Security & Privacy

- **Minimal Permissions**: Only requests sleep data access
- **User Control**: Clear permission prompts with explanations
- **Data Privacy**: Data stays on device, not sent to servers
- **Graceful Degradation**: Works without HealthKit access

## 📱 Build Profiles

The app includes multiple build profiles:

- **`development`**: For active development with dev client
- **`preview`**: For testing with stakeholders
- **`production`**: For App Store submission
- **`standalone-dev`**: For development without dev client

Choose the appropriate profile based on your testing needs.

---

**Ready to build!** 🚀 Run `eas build --platform ios --profile development` when you're ready to test HealthKit integration on a real iOS device.