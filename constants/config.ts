const ENV = {
  development: {
    apiUrl: 'http://localhost:3001',
    wsUrl: 'ws://localhost:3001'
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