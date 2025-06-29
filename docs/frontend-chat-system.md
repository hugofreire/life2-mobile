# Life² Frontend Chat System Documentation

## 📚 Overview

This document provides a comprehensive guide to the Life² frontend chat system, covering architecture, components, features, and implementation details. The chat system is built with React Native and Expo, featuring real-time messaging, image support, and AI integration.

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     Chat System Architecture                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────┐ │
│  │   Chat Screen   │────│   useChat Hook  │────│ ChatService │ │
│  │                 │    │                 │    │             │ │
│  │ - UI Container  │    │ - State Mgmt    │    │ - WebSocket │ │
│  │ - Message List  │    │ - Event Handling│    │ - Connection│ │
│  │ - Input + Camera│    │ - Conversation  │    │ - Events    │ │
│  └─────────────────┘    └─────────────────┘    └─────────────┘ │
│           │                       │                       │    │
│           ▼                       ▼                       ▼    │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────┐ │
│  │ Message Bubble  │    │ Message Queue   │    │   Backend   │ │
│  │                 │    │                 │    │             │ │
│  │ - Text Display  │    │ - Offline Queue │    │ - Socket.IO │ │
│  │ - Image Thumbs  │    │ - Retry Logic   │    │ - AI Svc    │ │
│  │ - Animations    │    │ - Persistence   │    │ - Streaming │ │
│  └─────────────────┘    └─────────────────┘    └─────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 📁 File Structure & Components

### Core Files

```
life2-mobile/
├── app/(drawer)/chat.tsx                    # Main chat screen
├── components/chat/
│   ├── AnimatedMessage.tsx                  # Message animation wrapper
│   ├── ChatInput.tsx                        # Input field with camera button
│   ├── MessageBubble.tsx                    # Message bubble with image support
│   └── TypingIndicator.tsx                  # Loading indicator
├── hooks/
│   └── useChat.ts                           # Core chat logic & state
├── services/
│   └── chatService.ts                       # WebSocket client
├── types/
│   └── chat.ts                             # TypeScript interfaces
├── utils/
│   └── messageQueue.ts                      # Offline message handling
└── components/nutrition/
    └── SimpleCameraModal.tsx                # Camera integration
```

---

## 🎯 Core Components

### 1. Chat Screen (`app/(drawer)/chat.tsx`)

**Purpose**: Main container for the entire chat interface

**Key Features**:
- Message list with scroll-to-bottom
- Pull-to-refresh for new conversations
- Camera integration
- Real-time state updates

**Core Functions**:
```typescript
const handleSendMessage = async (messageText: string) => {
  // Send text messages via useChat hook
};

const handlePhotoCapture = async (uri: string, base64?: string) => {
  // Handle camera photo capture and send to chat
  await sendMessageWithImages(message, images, conversationId, imageMetadata);
};
```

**State Management**:
```typescript
const {
  messages,              // Array of Message objects
  isLoading,            // Loading state for API calls
  isStreaming,          // Real-time streaming state
  streamingMessage,     // Current streaming content
  sendMessage,          // Send text messages
  sendMessageWithImages,// Send messages with images
  addMessage,           // Add message locally
  currentConversation,  // Current conversation ID
} = useChat({ autoConnect: true });
```

---

### 2. Chat Input (`components/chat/ChatInput.tsx`)

**Purpose**: Text input with camera button and send functionality

**Features**:
- Multi-line text input (max 1000 chars)
- Camera button for image capture
- Send button with loading states
- Keyboard handling (iOS/Android)

**Props Interface**:
```typescript
interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onCameraPress?: () => void;
  isLoading: boolean;
  placeholder?: string;
}
```

**Visual Elements**:
- **Camera Button**: Blue camera icon, 32x32px circular button
- **Send Button**: Dynamic color (blue when active, gray when disabled)
- **Text Input**: Rounded container with auto-expanding height

---

### 3. Message Components

#### AnimatedMessage (`components/chat/AnimatedMessage.tsx`)
**Purpose**: Wrapper that handles message animations

**Animations**:
- **Fade In**: 0 → 1 opacity over 300ms
- **Slide Up**: 20px → 0px translateY over 300ms  
- **Scale**: 0.95 → 1.0 scale with spring animation
- **Stagger**: 50ms delay between messages

#### MessageBubble (`components/chat/MessageBubble.tsx`)
**Purpose**: Core message display with text and image support

**Features**:
- **Dual Layout**: User (right, blue) vs Assistant (left, gray)
- **Image Thumbnails**: 120x120px with rounded corners
- **Text Content**: Markdown support, proper typography
- **Timestamps**: 12px gray text, right-aligned
- **Streaming Cursor**: Blinking "|" during live responses

**Image Display**:
```typescript
{message.images && message.images.length > 0 && (
  <View style={styles.imagesContainer}>
    {message.images.map((image, index) => (
      <Image
        key={index}
        source={{ uri: image.uri }}
        style={styles.imageThumbnail}
        resizeMode="cover"
      />
    ))}
  </View>
)}
```

---

## 🔧 Core Logic & Hooks

### useChat Hook (`hooks/useChat.ts`)

**Purpose**: Central state management and chat logic

**Key Responsibilities**:
1. **Connection Management**: WebSocket connection state
2. **Message Handling**: Send, receive, stream processing
3. **Conversation Management**: Create, switch, clear conversations
4. **Offline Support**: Message queuing when disconnected
5. **Image Support**: Handle image metadata for thumbnails

**Core State**:
```typescript
const [messages, setMessages] = useState<Message[]>([]);
const [isLoading, setIsLoading] = useState(false);
const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
const [isStreaming, setIsStreaming] = useState(false);
const [streamingMessage, setStreamingMessage] = useState('');
const [currentConversation, setCurrentConversation] = useState<string | null>(null);
```

**Key Methods**:

#### `sendMessage(text, conversationId?)`
- Sends text-only messages
- Handles conversation routing
- Queues messages when offline

#### `sendMessageWithImages(text, images, conversationId?, imageMetadata?)`
- Sends messages with image attachments
- Includes image metadata for local thumbnails
- Handles both small (WebSocket) and large (HTTP) images

#### `addMessage(message)`
- Adds messages locally without backend call
- Used for immediate UI updates

#### `startNewConversation()`
- Clears current messages
- Generates new conversation ID
- Resets chat state

**Event Handlers**:
```typescript
const handleStreamEvent = useCallback((event: ChatStreamEvent) => {
  switch (event.type) {
    case 'token':
      setIsStreaming(true);
      setStreamingMessage(prev => prev + (event.content || ''));
      break;
    case 'complete':
      setIsStreaming(false);
      setStreamingMessage('');
      break;
    case 'error':
      // Handle stream errors
      break;
  }
}, [currentConversation]);
```

---

## 🌐 WebSocket Integration

### ChatService (`services/chatService.ts`)

**Purpose**: WebSocket client for real-time communication

**Connection Management**:
```typescript
class ChatService {
  private socket: Socket | null = null;
  private websocketUrl: string;
  private authToken: string;
  
  async connect(): Promise<void> {
    this.socket = io(this.websocketUrl, {
      auth: { token: this.authToken },
      transports: ['websocket'],
    });
  }
}
```

**Event Handling**:
- **`connect`**: Connection established
- **`chat-stream`**: Real-time message streaming
- **`conversation-joined`**: Successfully joined conversation
- **`disconnect`**: Connection lost

**Message Transmission**:
```typescript
async sendMessage(
  message: string, 
  conversationId: string, 
  images?: Array<{base64: string, mimeType: string}>
): Promise<void> {
  const payload = {
    conversationId,
    message,
    ...(images && { images })
  };
  
  this.socket?.emit('stream-message', payload);
}
```

---

## 📱 Image Support System

### Image Flow Architecture

```mermaid
sequenceDiagram
    participant User
    participant ChatInput
    participant CameraModal
    participant ChatScreen
    participant useChat
    participant Backend
    
    User->>ChatInput: Tap camera button
    ChatInput->>CameraModal: Open camera
    User->>CameraModal: Take photo
    CameraModal->>ChatScreen: Return uri + base64
    ChatScreen->>useChat: sendMessageWithImages()
    useChat->>useChat: Create message with image metadata
    useChat->>Backend: Send base64 for AI analysis
    Backend->>useChat: Stream AI response
    useChat->>ChatScreen: Update UI with response
```

### Image Data Structure

```typescript
interface Message {
  id: string;
  conversationId: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  images?: Array<{
    uri: string;        // Local file URI for thumbnail
    base64?: string;    // Base64 for backend transmission
    mimeType: string;   // 'image/jpeg', 'image/png', etc.
  }>;
}
```

### Camera Integration

**SimpleCameraModal** (`components/nutrition/SimpleCameraModal.tsx`):
- Full-screen camera overlay
- Quality 0.1 for optimal WebSocket transmission
- Returns both URI (for thumbnails) and base64 (for backend)

**Integration Points**:
1. **ChatInput**: Camera button triggers modal
2. **ChatScreen**: Handles photo capture and message creation
3. **MessageBubble**: Displays image thumbnails
4. **useChat**: Manages image data flow

---

## 🔄 Message Flow & State Management

### Real-time Message Flow

```
┌─ User Input ─┐    ┌─ Processing ─┐    ┌─ AI Response ─┐
│              │    │              │    │               │
│ 1. Type text │───▶│ 4. Create    │───▶│ 7. Stream     │
│ 2. Add image │    │    user msg  │    │    tokens     │
│ 3. Send      │    │ 5. Send to   │    │ 8. Complete   │
│              │    │    backend   │    │    response   │
│              │    │ 6. Show      │    │ 9. Save to    │
│              │    │    loading   │    │    messages   │
└──────────────┘    └──────────────┘    └───────────────┘
```

### State Transitions

```typescript
// Message sending flow
setIsLoading(true);                    // Show loading
setMessages(prev => [...prev, msg]);  // Add user message
await chatService.sendMessage(...);   // Send to backend
setIsStreaming(true);                  // Start streaming
setStreamingMessage(content);          // Show live tokens
setIsStreaming(false);                 // Complete
setIsLoading(false);                   // Hide loading
```

### Conversation Management

**Auto-Creation**:
```typescript
useEffect(() => {
  if (!currentConversation && authToken) {
    // Create default conversation via HTTP POST
    const response = await fetch('/api/chat/conversations', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${authToken}` },
      body: JSON.stringify({ title: 'General Chat' })
    });
    setCurrentConversation(response.data.id);
  }
}, [authToken, currentConversation]);
```

---

## 🚫 Offline Support & Error Handling

### Message Queue (`utils/messageQueue.ts`)

**Purpose**: Queue messages when WebSocket is disconnected

**Features**:
- **Persistent Storage**: Uses AsyncStorage for offline persistence
- **Retry Logic**: Exponential backoff (1s, 2s, 4s, 8s max)
- **Image Support**: Handles both text and image messages
- **Auto-Process**: Processes queue when connection restored

**Queue Structure**:
```typescript
interface QueuedMessage {
  id: string;
  message: string;
  conversationId: string;
  timestamp: Date;
  retryCount: number;
  images?: Array<{base64: string, mimeType: string}>;
}
```

**Error Handling Scenarios**:
1. **Connection Lost**: Messages → Queue → Retry when reconnected
2. **Send Failure**: Retry with exponential backoff
3. **Large Images**: Fallback to HTTP upload if WebSocket fails
4. **Auth Failure**: Clear queue, request re-authentication

---

## 🎨 UI/UX Design Patterns

### Visual Design System

**Color Palette**:
- **User Messages**: Blue (#007AFF) background, white text
- **Assistant Messages**: Light gray (#F2F2F7) background, black text
- **Timestamps**: 60% opacity gray
- **Camera Button**: Blue icon on light gray background

**Typography**:
- **Message Text**: 16px regular, 20px line height
- **Timestamps**: 12px regular, right-aligned
- **Input Placeholder**: 16px regular, gray

**Spacing & Layout**:
- **Message Padding**: 16px horizontal, 12px vertical
- **Container Margins**: 16px horizontal, 4px vertical
- **Image Thumbnails**: 120x120px with 8px border radius
- **Max Width**: 80% of screen width for messages

### Animation System

**Message Entrance**:
```typescript
const animationSequence = Animated.sequence([
  Animated.delay(50 * index),        // Stagger by index
  Animated.parallel([
    Animated.timing(fadeAnim, {      // Fade in
      toValue: 1,
      duration: 300,
    }),
    Animated.timing(slideAnim, {     // Slide up
      toValue: 0,
      duration: 300,
    }),
    Animated.spring(scaleAnim, {     // Scale spring
      toValue: 1,
      tension: 100,
      friction: 7,
    }),
  ]),
]);
```

**Loading States**:
- **Typing Indicator**: Animated dots for "thinking"
- **Streaming Cursor**: Blinking "|" during live responses
- **Send Button**: Hourglass icon when loading

---

## 🔗 Integration Points

### Backend Communication

**HTTP Endpoints**:
- `POST /api/chat/conversations` - Create conversation
- `GET /api/chat/conversations` - List conversations  
- `POST /api/chat/upload-image` - Upload large images

**WebSocket Events**:
- **Outgoing**: `stream-message`, `join-conversation`
- **Incoming**: `chat-stream`, `conversation-joined`, `user-typing`

### Authentication Integration

```typescript
const authToken = await AsyncStorage.getItem('authToken');
const chatService = new ChatService(websocketUrl, authToken);
```

### Navigation Integration

```typescript
// Auto-navigate to chat from other screens
router.replace('/chat');

// Pull-to-refresh starts new conversation
const handleRefresh = () => {
  startNewConversation();
};
```

---

## 🧪 Testing & Development

### Debug Features

**Console Logging**:
```typescript
console.log('📱 ChatScreen component mounted');
console.log('🔄 useChat connectionState changed:', state);
console.log('📨 useChat handleNewMessage:', message);
console.log('🌊 Chat stream event:', event);
```

**State Monitoring**:
```typescript
useEffect(() => {
  console.log('📊 ChatScreen state update:', {
    messagesCount: messages.length,
    isLoading,
    isStreaming,
    streamingMessageLength: streamingMessage.length,
  });
}, [messages.length, isLoading, isStreaming, streamingMessage]);
```

### Development Tools

**Hot Reload**: Supports Expo hot reload for rapid development
**TypeScript**: Full type safety across all components
**Error Boundaries**: Graceful error handling in production

---

## 🚀 Performance Optimizations

### Message Rendering
- **Virtualization**: ScrollView with efficient re-rendering
- **Key Props**: Stable keys for list items (`message.id`)
- **Memoization**: React.memo for static message components

### Image Handling
- **Compression**: Quality 0.1 for optimal file size
- **Lazy Loading**: Images load as needed
- **Cache Management**: Local URIs for immediate display

### WebSocket Efficiency
- **Connection Pooling**: Single connection per session
- **Event Debouncing**: Prevent spam during typing
- **Smart Reconnection**: Exponential backoff strategy

---

## 📋 Configuration & Environment

### Required Environment Variables
```bash
# Backend API URL for HTTP requests
API_URL=http://localhost:3001

# WebSocket URL for real-time communication  
WEBSOCKET_URL=ws://localhost:3001
```

### Platform-Specific Considerations

**iOS**:
- Camera permissions in Info.plist
- WebSocket transport limitations (~1MB)
- Navigation timing differences

**Android**:
- File system permissions
- Background WebSocket handling
- Keyboard avoiding behavior

**Web**:
- HTML5 File API for camera
- Different WebSocket implementation
- Browser security restrictions

---

## 🎯 Future Enhancements

### Planned Features
1. **Message Editing**: Edit sent messages
2. **Message Reactions**: Like/dislike responses  
3. **Voice Messages**: Audio recording and playback
4. **File Sharing**: PDF, documents, multiple images
5. **Message Search**: Full-text search across conversations
6. **Conversation Export**: Export chat history
7. **Message Threads**: Reply to specific messages

### Technical Improvements
1. **Virtual Scrolling**: Better performance for long conversations
2. **Optimistic Updates**: Immediate UI feedback
3. **Improved Offline**: Better queue management
4. **Push Notifications**: Background message alerts
5. **E2E Encryption**: Secure message transmission

### UX Enhancements
1. **Smart Conversations**: Auto-categorization
2. **Quick Actions**: Common response buttons
3. **Image Editing**: Crop, annotate before sending
4. **Dark Mode**: Complete theme support
5. **Accessibility**: Screen reader, voice control

---

## 🐛 Troubleshooting

### Common Issues

**WebSocket Connection Fails**:
```typescript
// Check authentication
const token = await AsyncStorage.getItem('authToken');
if (!token) {
  // Redirect to login
}

// Check network connectivity
if (!isConnected) {
  // Show offline indicator
}
```

**Images Not Displaying**:
```typescript
// Verify image URI format
console.log('Image URI:', image.uri);
// Should be: file:///path/to/image.jpg

// Check image size
const sizeKB = Math.round(image.base64.length * 0.75 / 1024);
console.log('Image size:', sizeKB, 'KB');
```

**Messages Not Sending**:
```typescript
// Check conversation state
console.log('Current conversation:', currentConversation);
// Should not be null

// Check connection state  
console.log('Connection:', connectionState);
// Should be 'connected'
```

### Debug Commands

```typescript
// Clear all messages
clearMessages();

// Force reconnection
await disconnect();
await connect();

// Check message queue
console.log('Queue size:', messageQueue.size());
```

---

## 📖 API Reference

### useChat Hook Interface

```typescript
interface UseChatReturn {
  // State
  messages: Message[];
  isLoading: boolean;
  isConnected: boolean;
  connectionState: ConnectionState;
  isStreaming: boolean;
  streamingMessage: string;
  currentConversation: string | null;
  
  // Actions
  sendMessage: (text: string, conversationId?: string) => Promise<void>;
  sendMessageWithImages: (
    text: string, 
    images: Array<{base64: string, mimeType: string}>, 
    conversationId?: string,
    imageMetadata?: Array<{uri: string, base64?: string, mimeType: string}>
  ) => Promise<void>;
  addMessage: (message: Message) => void;
  connect: () => Promise<void>;
  disconnect: () => void;
  clearMessages: () => void;
  startNewConversation: () => void;
}
```

### Message Interface

```typescript
interface Message {
  id: string;
  conversationId: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  isStreaming?: boolean;
  images?: Array<{
    uri: string;
    base64?: string;
    mimeType: string;
  }>;
}
```

---

This comprehensive documentation covers the entire frontend chat system. The implementation is production-ready with real-time messaging, image support, offline capabilities, and a polished user experience! 🎉