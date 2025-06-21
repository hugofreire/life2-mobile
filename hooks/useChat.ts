import { useState, useEffect, useCallback, useRef } from 'react';
import { Message, ChatStreamEvent } from '@/types/chat';
import { ChatService, ConnectionState, getChatService } from '@/services/chatService';
import { getMessageQueue } from '@/utils/messageQueue';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '@/config';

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
    websocketUrl = config.WEBSOCKET_URL,
    authToken: providedAuthToken,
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
  const [authToken, setAuthToken] = useState<string | null>(providedAuthToken || null);

  // Refs
  const chatServiceRef = useRef<ChatService | null>(null);
  const messageQueueRef = useRef(getMessageQueue());

  // Load auth token from AsyncStorage
  useEffect(() => {
    const loadAuthToken = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('authToken');
        if (storedToken && !providedAuthToken) {
          setAuthToken(storedToken);
        }
      } catch (error) {
        console.error('Failed to load auth token:', error);
      }
    };
    loadAuthToken();
  }, [providedAuthToken]);

  // Derived state
  const isConnected = connectionState === 'connected';
  
  // Debug: Log connection state changes
  useEffect(() => {
    console.log('🔄 useChat connectionState changed:', {
      connectionState,
      isConnected,
      hasAuthToken: !!authToken,
      hasChatService: !!chatServiceRef.current
    });
  }, [connectionState, isConnected, authToken]);

  // Initialize chat service
  useEffect(() => {
    if (!chatServiceRef.current && authToken) {
      chatServiceRef.current = getChatService({
        websocketUrl,
        authToken,
      });

      // Set up event listeners
      chatServiceRef.current.onConnectionStateChanged(setConnectionState);
      chatServiceRef.current.onMessage(handleNewMessage);
      chatServiceRef.current.onStreamingEvent(handleStreamEvent);
      chatServiceRef.current.onErrorOccurred(handleError);

      // Connect MessageQueue to ChatService
      messageQueueRef.current.setChatService(chatServiceRef.current);
    }
  }, [websocketUrl, authToken]);

  // Auto-connect if enabled
  useEffect(() => {
    if (autoConnect && chatServiceRef.current) {
      connect();
    }
  }, [autoConnect]);

  // Auto-create conversation when user has auth token but no conversation
  useEffect(() => {
    const createDefaultConversation = async () => {
      if (!currentConversation && authToken) {
        try {
          console.log('🚀 Creating default conversation for authenticated user');
          
          const apiUrl = websocketUrl.replace(/^ws/, 'http'); // Convert ws://localhost:3001 to http://localhost:3001
          const response = await fetch(`${apiUrl}/api/chat/conversations`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              title: 'General Chat'
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const newConversationId = data.data.id;
            console.log('✅ Default conversation created:', newConversationId);
            setCurrentConversation(newConversationId);
          } else {
            console.error('❌ Failed to create default conversation:', response.status);
            // Fallback to a temporary conversation ID
            setCurrentConversation(generateConversationId());
          }
        } catch (error) {
          console.error('❌ Error creating default conversation:', error);
          // Fallback to a temporary conversation ID
          setCurrentConversation(generateConversationId());
        }
      }
    };

    createDefaultConversation();
  }, [authToken, currentConversation, websocketUrl]);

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
      // Disconnect MessageQueue from ChatService
      messageQueueRef.current.setChatService(null);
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
      console.log('📤 sendMessage called:', {
        isConnected,
        connectionState,
        hasService: !!chatServiceRef.current,
        messageText: messageText.substring(0, 30) + '...',
        currentConversation
      });
      
      if (isConnected && chatServiceRef.current) {
        console.log('✅ Sending via WebSocket');
        // Send via WebSocket if connected
        await chatServiceRef.current.sendMessage(messageText, currentConversation);
      } else {
        console.log('❌ Not connected, using message queue:', {
          isConnected,
          hasService: !!chatServiceRef.current
        });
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
        // Disconnect MessageQueue from ChatService
        messageQueueRef.current.setChatService(null);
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