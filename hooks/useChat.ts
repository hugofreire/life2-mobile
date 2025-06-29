import { useState, useEffect, useCallback, useRef } from 'react';
import { Message, ChatStreamEvent } from '@/types/chat';
import { ChatService, ConnectionState, getChatService } from '@/services/chatService';
import { getMessageQueue } from '@/utils/messageQueue';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '@/config';
import { MessageClassifier } from '@/utils/messageClassifier';
import { RendererRegistry } from '@/utils/rendererRegistry';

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
  sendMessageWithImages: (message: string, images: Array<{base64: string, mimeType: string}>) => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => void;
  clearMessages: () => void;
  startNewConversation: () => Promise<void>;
  switchConversation: (conversationId: string) => Promise<void>;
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

  // Initialize RendererRegistry
  useEffect(() => {
    RendererRegistry.initialize();
  }, []);
  const [authToken, setAuthToken] = useState<string | null>(providedAuthToken || null);

  // Refs
  const chatServiceRef = useRef<ChatService | null>(null);
  const messageQueueRef = useRef(getMessageQueue());
  const unsubscribeFunctionsRef = useRef<(() => void)[]>([]);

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
      hasChatService: !!chatServiceRef.current,
      currentConversation
    });
  }, [connectionState, isConnected, authToken, currentConversation]);

  // Debug: Log conversation changes
  useEffect(() => {
    console.log('💬 useChat conversation changed:', {
      currentConversation,
      messagesCount: messages.length,
      shouldClearMessages: !!currentConversation
    });
  }, [currentConversation, messages.length]);

  // Auto-connect if enabled
  useEffect(() => {
    if (autoConnect && chatServiceRef.current) {
      connect();
    }
  }, [autoConnect]);

  // Define switchConversation function first to avoid circular dependency
  const switchConversation = useCallback(async (conversationId: string): Promise<void> => {
    console.log('🔄 switchConversation called:', conversationId);
    
    if (conversationId === currentConversation) {
      console.log('⚠️ Already on this conversation, skipping switch');
      return;
    }

    try {
      // Clear current messages
      setMessages([]);
      setIsStreaming(false);
      setStreamingMessage('');
      setIsLoading(false);
      
      // Set the new conversation
      setCurrentConversation(conversationId);
      
      // Load messages for this conversation
      if (authToken) {
        const apiUrl = websocketUrl.replace(/^ws/, 'http');
        const response = await fetch(`${apiUrl}/api/chat/conversations/${conversationId}/messages`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          const conversationMessages = data.data.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          }));
          
          console.log('✅ Loaded messages for conversation:', {
            conversationId,
            messageCount: conversationMessages.length
          });
          
          setMessages(conversationMessages);
        } else {
          console.error('❌ Failed to load conversation messages:', response.status);
        }
      }
      
      // Join the conversation in WebSocket if connected
      if (isConnected && chatServiceRef.current) {
        await chatServiceRef.current.joinConversation(conversationId);
      }
      
    } catch (error) {
      console.error('❌ Error switching conversation:', error);
    }
  }, [currentConversation, authToken, websocketUrl, isConnected]);

  // Handle initial conversation ID from parameters
  useEffect(() => {
    if (initialConversationId && initialConversationId !== currentConversation) {
      console.log('🔄 Switching to conversation from URL parameter:', initialConversationId);
      switchConversation(initialConversationId);
    }
  }, [initialConversationId, currentConversation, switchConversation]);

  // Helper function to create a new conversation
  const createNewConversation = useCallback(async (): Promise<string> => {
    console.log('🚀 Creating new conversation for first message');
    
    if (!authToken) {
      console.warn('⚠️ No auth token, using temporary conversation ID');
      return generateConversationId();
    }

    try {
      const apiUrl = websocketUrl.replace(/^ws/, 'http');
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
        console.log('✅ New conversation created for first message:', newConversationId);
        return newConversationId;
      } else {
        console.error('❌ Failed to create conversation:', response.status);
        return generateConversationId();
      }
    } catch (error) {
      console.error('❌ Error creating conversation:', error);
      return generateConversationId();
    }
  }, [authToken, websocketUrl]);

  // Event handlers
  const handleNewMessage = useCallback((message: Message) => {
    console.log('📨 useChat handleNewMessage:', {
      id: message.id,
      role: message.role,
      messageConversationId: message.conversationId,
      currentConversation,
      contentLength: message.content.length,
      contentPreview: message.content.substring(0, 100),
      isCorrectConversation: message.conversationId === currentConversation
    });
    
    // Check if this message is for the current conversation
    if (!currentConversation || message.conversationId !== currentConversation) {
      console.log('⚠️ Ignoring message for different conversation:', {
        currentConversation,
        messageConversationId: message.conversationId,
        hasCurrentConversation: !!currentConversation
      });
      return;
    }
    
    // Clear streaming state immediately when final message arrives to prevent double rendering
    if (message.role === 'assistant') {
      setIsStreaming(false);
      setStreamingMessage('');
      setIsLoading(false);
    }
    
    setMessages(prev => {
      // Avoid duplicates
      const exists = prev.some(m => m.id === message.id);
      if (exists) {
        console.log('⚠️ Duplicate message detected, skipping:', message.id);
        return prev;
      }
      
      console.log('✅ Adding new message to chat, total messages will be:', prev.length + 1);
      return [...prev, message];
    });
  }, [currentConversation]);

  const handleStreamEvent = useCallback((event: ChatStreamEvent) => {
    console.log('🌊 useChat handleStreamEvent:', {
      type: event.type,
      eventConversationId: event.conversationId,
      currentConversation,
      contentPreview: event.content?.substring(0, 100),
      isCorrectConversation: event.conversationId === currentConversation
    });
    
    // Check if this event is for the current conversation
    if (!currentConversation || event.conversationId !== currentConversation) {
      console.log('⚠️ Ignoring stream event for different conversation:', {
        currentConversation,
        eventConversationId: event.conversationId,
        hasCurrentConversation: !!currentConversation
      });
      return;
    }
    
    switch (event.type) {
      case 'token':
        setIsStreaming(true);
        // Accumulate tokens instead of replacing
        setStreamingMessage(prev => {
          const newContent = prev + (event.content || '');
          // Debug log to track token accumulation
          if (event.content) {
            console.log('🔤 Token received:', {
              tokenLength: event.content.length,
              currentLength: prev.length,
              newLength: newContent.length,
              tokenPreview: event.content.substring(0, 20)
            });
          }
          return newContent;
        });
        break;
        
      case 'complete':
        console.log('✅ Stream complete, final content length:', event.content?.length);
        setIsStreaming(false);
        setStreamingMessage('');
        setIsLoading(false);
        // Note: The final message is already handled by onMessageReceived in chatService
        break;
        
      case 'error':
        console.error('❌ Streaming error:', event.error);
        setIsStreaming(false);
        setStreamingMessage('');
        setIsLoading(false);
        break;
    }
  }, [currentConversation]);

  const handleError = useCallback((error: string) => {
    console.error('Chat service error:', error);
    setIsLoading(false);
    setIsStreaming(false);
    setStreamingMessage('');
  }, []);

  const handleAIFunctionResult = useCallback((data: any) => {
    console.log('🤖 AI Function Result received in useChat:', data);
    
    if (MessageClassifier.isAIFunctionResult(data)) {
      const functionResultMessage = MessageClassifier.createAIFunctionMessage(
        data,
        currentConversation || 'unknown'
      );
      
      console.log('✨ Created AI function result message:', {
        id: functionResultMessage.id,
        functionName: functionResultMessage.aiFunctionResult?.functionName,
        messageType: functionResultMessage.messageType
      });
      
      // Add the AI function result message to the chat
      setMessages(prev => [...prev, functionResultMessage]);
    }
  }, [currentConversation]);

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

  const sendMessage = useCallback(async (messageText: string, conversationId?: string): Promise<void> => {
    if (!messageText.trim()) return;

    let targetConversation = conversationId || currentConversation;
    
    // Create conversation if none exists (first message)
    if (!targetConversation) {
      console.log('🆕 No conversation exists, creating one for first message');
      targetConversation = await createNewConversation();
      setCurrentConversation(targetConversation);
    }

    // Create user message immediately
    const userMessage: Message = {
      id: Date.now().toString(),
      conversationId: targetConversation,
      content: messageText.trim(),
      role: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setIsStreaming(false);
    setStreamingMessage(''); // Reset streaming state for new message

    try {
      console.log('📤 sendMessage called:', {
        isConnected,
        connectionState,
        hasService: !!chatServiceRef.current,
        messageText: messageText.substring(0, 30) + '...',
        currentConversation,
        targetConversation
      });
      
      if (isConnected && chatServiceRef.current) {
        console.log('✅ Sending via WebSocket');
        // Send via WebSocket if connected
        await chatServiceRef.current.sendMessage(messageText, targetConversation);
      } else {
        console.log('❌ Not connected, using message queue:', {
          isConnected,
          hasService: !!chatServiceRef.current
        });
        // Queue message if not connected
        messageQueueRef.current.enqueue(messageText, targetConversation);
        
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
      messageQueueRef.current.enqueue(messageText, targetConversation);
      setIsLoading(false);
      
      throw error;
    }
  }, [currentConversation, isConnected, createNewConversation]);

  const sendMessageWithImages = useCallback(async (
    messageText: string, 
    images: Array<{base64: string, mimeType: string}>, 
    conversationId?: string,
    imageMetadata?: Array<{uri: string, base64?: string, mimeType: string}>
  ): Promise<void> => {
    if (!messageText.trim()) return;

    let targetConversation = conversationId || currentConversation;
    
    // Create conversation if none exists (first message with image)
    if (!targetConversation) {
      console.log('🆕 No conversation exists, creating one for first image message');
      targetConversation = await createNewConversation();
      setCurrentConversation(targetConversation);
    }

    // Create user message immediately with image metadata for thumbnails
    const userMessage: Message = {
      id: Date.now().toString(),
      conversationId: targetConversation,
      content: messageText.trim(),
      role: 'user',
      timestamp: new Date(),
      images: imageMetadata, // Include image metadata for local display
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      console.log('📤 sendMessageWithImages called:', {
        isConnected,
        connectionState,
        hasService: !!chatServiceRef.current,
        messageText: messageText.substring(0, 30) + '...',
        currentConversation,
        targetConversation,
        imageCount: images.length
      });
      
      if (isConnected && chatServiceRef.current) {
        console.log('✅ Sending via WebSocket with images');
        // Send via WebSocket if connected
        await chatServiceRef.current.sendMessage(messageText, targetConversation, images);
      } else {
        console.log('❌ Not connected, queueing message with images for retry');
        // Queue message if not connected (now with images support!)
        messageQueueRef.current.enqueue(messageText, targetConversation, images);
        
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
      console.error('Failed to send message with images:', error);
      
      // Queue the message for retry (now with images support!)
      messageQueueRef.current.enqueue(messageText, targetConversation, images);
      setIsLoading(false);
      
      throw error;
    }
  }, [currentConversation, isConnected, createNewConversation]);

  const clearMessages = useCallback((): void => {
    console.log('🧹 clearMessages called - clearing all chat state');
    setMessages([]);
    setIsStreaming(false);
    setStreamingMessage('');
    setIsLoading(false);
  }, []);

  const startNewConversation = useCallback(async (): Promise<void> => {
    console.log('🆕 startNewConversation called - creating backend conversation');
    clearMessages();
    
    try {
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        console.error('❌ No auth token available for conversation creation');
        return;
      }

      // Call backend API to create conversation
      console.log('🔄 Creating conversation via API call...');
      const response = await fetch(`${config.API_URL}/api/chat/conversations`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: 'Sleep Analysis Chat'
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to create conversation: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ Backend conversation created:', result.data);
      
      // Use the conversation ID from the backend
      const newConversationId = result.data.id;
      console.log('🆔 Setting backend conversation ID:', newConversationId);
      setCurrentConversation(newConversationId);
      
    } catch (error) {
      console.error('❌ Failed to create backend conversation:', error);
      
      // Fallback to local ID generation if API fails
      console.log('🔄 Falling back to local conversation ID generation...');
      const fallbackId = generateConversationId();
      console.log('🆔 Setting fallback conversation ID:', fallbackId);
      setCurrentConversation(fallbackId);
    }
  }, [clearMessages]);

  // Initialize chat service
  useEffect(() => {
    if (!chatServiceRef.current && authToken) {
      chatServiceRef.current = getChatService({
        websocketUrl,
        authToken,
      });

      // Connect MessageQueue to ChatService
      messageQueueRef.current.setChatService(chatServiceRef.current);
    }
  }, [websocketUrl, authToken]);

  // Set up event listeners - separate effect to update when handlers change
  useEffect(() => {
    if (!chatServiceRef.current) return;

    // Clean up previous listeners
    unsubscribeFunctionsRef.current.forEach(unsubscribe => {
      try {
        unsubscribe();
      } catch (error) {
        console.error('Error unsubscribing from previous chat service listeners:', error);
      }
    });

    // Set up fresh event listeners with current handlers
    const unsubscribeConnState = chatServiceRef.current.onConnectionStateChanged(setConnectionState);
    const unsubscribeMessage = chatServiceRef.current.onMessage(handleNewMessage);
    const unsubscribeStream = chatServiceRef.current.onStreamingEvent(handleStreamEvent);
    const unsubscribeError = chatServiceRef.current.onErrorOccurred(handleError);
    
    // 🆕 Register AI function result handler
    chatServiceRef.current.onAIFunctionResult(handleAIFunctionResult);
    
    // Store unsubscribe functions for cleanup
    unsubscribeFunctionsRef.current = [
      unsubscribeConnState,
      unsubscribeMessage,
      unsubscribeStream,
      unsubscribeError,
      () => chatServiceRef.current?.offAIFunctionResult(handleAIFunctionResult)
    ];

  }, [handleNewMessage, handleStreamEvent, handleError, handleAIFunctionResult]);

  const addMessage = useCallback((message: Message): void => {
    console.log('📝 Adding message locally:', {
      id: message.id,
      role: message.role,
      hasImages: !!message.images?.length,
      imageCount: message.images?.length || 0
    });
    setMessages(prev => [...prev, message]);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Unsubscribe from all event listeners first
      unsubscribeFunctionsRef.current.forEach(unsubscribe => {
        try {
          unsubscribe();
        } catch (error) {
          console.error('Error unsubscribing from chat service:', error);
        }
      });
      unsubscribeFunctionsRef.current = [];
      
      // Then disconnect the service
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
    sendMessageWithImages,
    addMessage,
    connect,
    disconnect,
    clearMessages,
    startNewConversation,
    switchConversation,
  };
};

// Helper function to generate conversation IDs
const generateConversationId = (): string => {
  return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};