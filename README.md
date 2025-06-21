# Life2 Mobile App

Standalone React Native Expo application for Life2 - AI-Powered Life Optimization Coach.

## Features

- ✅ Real OpenAI Chat Integration (GPT-4.1-mini with token streaming)
- ✅ Tab-based navigation with Expo Router
- ✅ WebSocket real-time communication
- ✅ Offline support with message queuing
- ✅ Native iOS/Android UI components
- ✅ Production-ready for App Store submission

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npx expo start

# Build for iOS (requires EAS CLI)
npx eas build --platform ios --profile development
```

## Configuration

### API Endpoints
The app automatically connects to:
- **Development**: `http://localhost:3001`
- **Production**: `https://api.life2app.com`

Update `constants/config.ts` to modify API endpoints.

### Environment Variables
No environment variables required - configuration is handled automatically based on `__DEV__` flag.

## Development

```bash
# Web development
npm run web

# iOS simulator
npm run ios

# Android emulator
npm run android
```

## Building

### Development Build
```bash
eas build --platform ios --profile development
```

### Production Build
```bash
eas build --platform ios --profile production
```

## Testing

```bash
# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format
```

## Project Structure

```
life2-mobile/
├── app/                 # App screens (Expo Router)
├── components/         # Reusable components
├── constants/          # Configuration and constants
├── hooks/              # Custom React hooks
├── services/           # API clients and services
├── utils/              # Utility functions
└── types/              # TypeScript type definitions
```

## Standalone Architecture

This app is completely independent from the backend services. It communicates with the Life2 Backend via REST API and WebSocket connections.

No monorepo complexity, no workspace dependencies, no build issues! 🚀