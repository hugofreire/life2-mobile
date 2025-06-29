// Get the hostname from the current window location for dynamic API URL
const getApiHost = () => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    console.log('📱 App Configuration: detecting hostname =', hostname);
    
    // If running on iOS device (not localhost), use the same host IP for API
    if (hostname !== 'localhost') {
      console.log('📱 Using iOS device IP for API:', hostname);
      return hostname; // Use same IP as frontend (10.8.0.6)
    }
    
    // If localhost, use localhost for API
    return 'localhost';
  }
  
  // Fallback for server-side rendering
  return 'localhost';
};

const ENV = {
  development: {
    apiUrl: `http://${getApiHost()}:3001`,
    wsUrl: `ws://${getApiHost()}:3001`
  },
  production: {
    apiUrl: 'https://api.life2app.com',
    wsUrl: 'wss://api.life2app.com'
  }
};

export const API_URL = __DEV__ 
  ? ENV.development.apiUrl 
  : ENV.production.apiUrl;

export const WS_URL = __DEV__
  ? ENV.development.wsUrl
  : ENV.production.wsUrl;

export const API_CONFIG = {
  timeout: 10000,
  retries: 3,
  headers: {
    'Content-Type': 'application/json'
  }
};

// Chat Message Limits and Configuration
export const CHAT_CONFIG = {
  // Message content limits
  MESSAGE_MAX_LENGTH: 4000,        // characters (backend sanitization limit)
  MESSAGE_MIN_LENGTH: 1,           // characters (cannot be empty)
  
  // Image size limits  
  IMAGE_MAX_SIZE_WS: 500000,       // bytes (500KB recommended for WebSocket)
  IMAGE_MAX_SIZE_HTTP: 10485760,   // bytes (10MB max for HTTP upload)
  
  // Performance settings
  WEBSOCKET_TIMEOUT: 10000,        // ms (connection timeout)
  MESSAGE_QUEUE_MAX_RETRIES: 3,    // retry attempts
  RETRY_BACKOFF_MS: 2000,          // ms (exponential backoff base)
  
  // AI Response configuration
  OPENAI_MAX_TOKENS: 1000,         // tokens per response (backend setting)
  STREAMING_CHUNK_SIZE: 1024,      // bytes per streaming chunk
} as const;

// Sleep data configuration
export const SLEEP_CONFIG = {
  JSON_CONTEXT_SIZE: 2731,         // typical sleep context JSON size in characters
  CONTEXT_BUFFER_SIZE: 4000,       // ensure full context fits within message limit
} as const;