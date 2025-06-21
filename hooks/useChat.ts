import { useState, useEffect, useCallback, useRef } from 'react';
import { Message, ChatStreamEvent } from '@/types/chat';
import { ChatService, ConnectionState, getChatService } from '@/services/chatService';
import { getMessageQueue } from '@/utils/messageQueue';

export interface UseChatOptions {
  conversationId?: string;
  autoConnect?: boolean;
  websocketUrl?: string;
  authToken?: string;
}

export interface UseChatReturn {
  // State
  messages: Message[];
  isLoading: boolean;
  isConnected: boolean;
  connectionState: ConnectionState;
  isStreaming: boolean;
  streamingMessage: string;
  currentConversation: string | null;
  
  // Actions
  sendMessage: (message: string) => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => void;
  clearMessages: () => void;
  startNewConversation: () => void;
}

export const useChat = (options: UseChatOptions = {}): UseChatReturn => {
  const {
    conversationId: initialConversationId,
    autoConnect = true,
    websocketUrl = 'http://localhost:3001',
    authToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxNGNhZDQ4Yy1lNzFjLTRiZDktYTQ5ZC0xZjBlMTc4YjU1YjQiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTA0NTkxMjMsImV4cCI6MTc1MDQ2MDAyMywiYXVkIjoibGlmZTItYXBwIiwiaXNzIjoibGlmZTItYXBpIn0.lpS1ljsomknRDPSMiA90mhBUuZUjsxLTI19m0a_KtW0',
  } = options;

  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [currentConversation, setCurrentConversation] = useState<string | null>(
    initialConversationId || null
  );

  // Refs
  const chatServiceRef = useRef<ChatService | null>(null);
  const messageQueueRef = useRef(getMessageQueue());

  // Derived state
  const isConnected = connectionState === 'connected';

  // Initialize chat service
  useEffect(() => {
    if (!chatServiceRef.current) {
      chatServiceRef.current = getChatService({
        websocketUrl,
        authToken,
      });

      // Set up event listeners
      chatServiceRef.current.onConnectionStateChanged(setConnectionState);
      chatServiceRef.current.onMessage(handleNewMessage);
      chatServiceRef.current.onStreamingEvent(handleStreamEvent);
      chatServiceRef.current.onErrorOccurred(handleError);
    }
  }, [websocketUrl, authToken]);

  // Auto-connect if enabled
  useEffect(() => {
    if (autoConnect && chatServiceRef.current) {
      connect();
    }
  }, [autoConnect]);

  // Use fixed conversation ID for testing (should be created via API first)
  useEffect(() => {
    if (!currentConversation) {
      setCurrentConversation('9577de07-8876-49b3-a3df-cad80c6bfb98'); // Real conversation ID from backend
    }
  }, [currentConversation]);

  // Event handlers
  const handleNewMessage = useCallback((message: Message) => {
    setMessages(prev => {
      // Avoid duplicates
      const exists = prev.some(m => m.id === message.id);
      if (exists) return prev;
      
      return [...prev, message];
    });
    
    setIsStreaming(false);
    setStreamingMessage('');
    setIsLoading(false);
  }, []);

  const handleStreamEvent = useCallback((event: ChatStreamEvent) => {
    switch (event.type) {
      case 'token':
        setIsStreaming(true);
        setStreamingMessage(event.content || '');
        break;
        
      case 'complete':
        setIsStreaming(false);
        setStreamingMessage('');
        setIsLoading(false);
        break;
        
      case 'error':
        setIsStreaming(false);
        setStreamingMessage('');
        setIsLoading(false);
        console.error('Streaming error:', event.error);
        break;
    }
  }, []);

  const handleError = useCallback((error: string) => {
    console.error('Chat service error:', error);
    setIsLoading(false);
    setIsStreaming(false);
    setStreamingMessage('');
  }, []);

  // Actions
  const connect = useCallback(async (): Promise<void> => {
    if (!chatServiceRef.current) return;
    
    try {
      await chatServiceRef.current.connect();
    } catch (error) {
      console.error('Failed to connect to chat service:', error);
      throw error;
    }
  }, []);

  const disconnect = useCallback((): void => {
    if (chatServiceRef.current) {
      chatServiceRef.current.disconnect();
    }
  }, []);

  const sendMessage = useCallback(async (messageText: string): Promise<void> => {
    if (!messageText.trim() || !currentConversation) return;

    // Create user message immediately
    const userMessage: Message = {
      id: Date.now().toString(),
      conversationId: currentConversation,
      content: messageText.trim(),
      role: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      if (isConnected && chatServiceRef.current) {
        // Send via WebSocket if connected
        await chatServiceRef.current.sendMessage(messageText, currentConversation);
      } else {
        // Queue message if not connected
        messageQueueRef.current.enqueue(messageText, currentConversation);
        
        // Attempt to reconnect
        if (chatServiceRef.current) {
          try {
            await chatServiceRef.current.connect();
          } catch (error) {
            console.warn('Reconnection failed, message queued');
          }
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      
      // Queue the message for retry
      messageQueueRef.current.enqueue(messageText, currentConversation);
      setIsLoading(false);
      
      throw error;
    }
  }, [currentConversation, isConnected]);

  const clearMessages = useCallback((): void => {
    setMessages([]);
    setIsStreaming(false);
    setStreamingMessage('');
    setIsLoading(false);
  }, []);

  const startNewConversation = useCallback((): void => {
    clearMessages();
    setCurrentConversation(generateConversationId());
  }, [clearMessages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (chatServiceRef.current) {
        chatServiceRef.current.disconnect();
      }
    };
  }, []);

  return {
    // State
    messages,
    isLoading,
    isConnected,
    connectionState,
    isStreaming,
    streamingMessage,
    currentConversation,
    
    // Actions
    sendMessage,
    connect,
    disconnect,
    clearMessages,
    startNewConversation,
  };
};

// Helper function to generate conversation IDs
const generateConversationId = (): string => {
  return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};