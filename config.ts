// Environment configuration for different build types
import Constants from 'expo-constants';

const isStandalone = Constants.appOwnership === 'standalone';
const isDevelopment = __DEV__ || process.env.NODE_ENV === 'development';

interface Config {
  API_URL: string;
  WEBSOCKET_URL: string;
  IS_STANDALONE: boolean;
  IS_DEVELOPMENT: boolean;
}

// Get the hostname from the current window location for dynamic API URL
const getApiHost = () => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    return hostname === 'localhost' ? 'localhost' : hostname;
  }
  return 'localhost';
};

const getConfig = (): Config => {
  // For standalone builds (physical device testing)
  if (isStandalone) {
    return {
      API_URL: 'http://10.8.0.3:3001', // Your VPN IP address
      WEBSOCKET_URL: 'http://10.8.0.3:3001',
      IS_STANDALONE: true,
      IS_DEVELOPMENT: isDevelopment,
    };
  }

  // For Expo Go / development builds - use dynamic host detection
  if (isDevelopment) {
    const apiHost = getApiHost();
    return {
      API_URL: `http://${apiHost}:3001`,
      WEBSOCKET_URL: `http://${apiHost}:3001`,
      IS_STANDALONE: false,
      IS_DEVELOPMENT: true,
    };
  }

  // For production builds
  return {
    API_URL: 'https://your-production-api.com', // Replace with production API
    WEBSOCKET_URL: 'wss://your-production-api.com',
    IS_STANDALONE: true,
    IS_DEVELOPMENT: false,
  };
};

export const config = getConfig();

// Helper function to get local IP for standalone builds
export const getLocalIP = () => {
  // You'll need to replace this with your computer's local IP address
  // Run `ipconfig getifaddr en0` (macOS) or `hostname -I` (Linux) to find it
  return '192.168.1.100'; // Example IP - replace with your actual IP
};

// Debug info
console.log('📱 App Configuration:', {
  isStandalone,
  isDevelopment,
  apiUrl: config.API_URL,
  websocketUrl: config.WEBSOCKET_URL,
});