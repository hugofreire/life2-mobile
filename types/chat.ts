export interface Message {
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

export interface Conversation {
  id: string;
  userId: string;
  title?: string;
  createdAt: Date;
  lastMessageAt: Date;
}

export interface ChatStreamEvent {
  type: 'token' | 'complete' | 'error';
  conversationId: string;
  messageId?: string;
  content?: string;
  error?: string;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isConnected: boolean;
  currentConversation: string | null;
  isStreaming: boolean;
  streamingMessage: string;
}