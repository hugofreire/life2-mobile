import { ChatStreamEvent, Message } from '@/types/chat';
import { io, Socket } from 'socket.io-client';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface ChatServiceConfig {
  websocketUrl: string;
  authToken?: string;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
}

export class ChatService {
  private socket: Socket | null = null;
  private config: ChatServiceConfig;
  private connectionState: ConnectionState = 'disconnected';
  private reconnectAttempts = 0;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  
  // Event listeners - now supporting multiple listeners
  private onConnectionStateChangeListeners: ((state: ConnectionState) => void)[] = [];
  private onMessageReceivedListeners: ((message: Message) => void)[] = [];
  private onStreamEventListeners: ((event: ChatStreamEvent) => void)[] = [];
  private onErrorListeners: ((error: string) => void)[] = [];

  constructor(config: ChatServiceConfig) {
    this.config = {
      reconnectInterval: 3000,
      maxReconnectAttempts: 5,
      ...config,
    };
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve();
        return;
      }

      this.setConnectionState('connecting');
      
      try {
        // Connect to real backend when dependencies are available
        // For now, fall back to simulation
        if (typeof window !== 'undefined') {
          this.connectToRealBackend(resolve, reject);
        } else {
          this.simulateWebSocketConnection();
          resolve();
        }
      } catch (error) {
        this.setConnectionState('error');
        reject(error);
      }
    });
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    this.setConnectionState('disconnected');
    this.reconnectAttempts = 0;
  }

  joinConversation(conversationId: string): void {
    if (this.socket && this.socket.connected) {
      console.log('🚪 Joining conversation:', conversationId);
      this.socket.emit('join-conversation', { conversationId });
    }
  }

  leaveConversation(conversationId: string): void {
    if (this.socket && this.socket.connected) {
      console.log('🚪 Leaving conversation:', conversationId);
      this.socket.emit('leave-conversation', { conversationId });
    }
  }

  sendMessage(message: string, conversationId: string, images?: Array<{base64: string, mimeType: string}>): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.connectionState !== 'connected') {
        reject(new Error('Socket not connected'));
        return;
      }

      try {
        if (this.socket && this.socket.connected) {
          // Auto-join conversation before sending message
          this.joinConversation(conversationId);
          
          // Send real message to backend using correct event name
          const imageInfo = images && images.length > 0 ? 
            { count: images.length, totalSize: images.reduce((sum, img) => sum + img.base64.length, 0) } : 
            { count: 0, totalSize: 0 };
          
          console.log('📤 Sending stream-message to backend:', { 
            message: message.substring(0, 50) + '...', 
            conversationId, 
            hasImages: !!images,
            imageInfo
          });
          
          const payload: any = {
            message,
            conversationId,
          };
          
          if (images && images.length > 0) {
            payload.images = images;
            console.log('🖼️ Including images in payload:', {
              imageCount: images.length,
              firstImageSize: images[0]?.base64.length || 0,
              firstImageType: images[0]?.mimeType || 'unknown'
            });
          }
          
          console.log('🚀 About to emit stream-message...');
          this.socket.emit('stream-message', payload);
          console.log('✅ stream-message emitted successfully');
          resolve();
        } else {
          // Fall back to simulation if not connected
          console.log('📱 Using simulation (not connected to backend)');
          this.simulateMessageSend(message, conversationId);
          resolve();
        }
      } catch (error) {
        reject(error);
      }
    });
  }

  // Event listener registration - now supporting multiple listeners
  onConnectionStateChanged(callback: (state: ConnectionState) => void): () => void {
    this.onConnectionStateChangeListeners.push(callback);
    // Return unsubscribe function
    return () => {
      const index = this.onConnectionStateChangeListeners.indexOf(callback);
      if (index > -1) {
        this.onConnectionStateChangeListeners.splice(index, 1);
      }
    };
  }

  onMessage(callback: (message: Message) => void): () => void {
    this.onMessageReceivedListeners.push(callback);
    // Return unsubscribe function
    return () => {
      const index = this.onMessageReceivedListeners.indexOf(callback);
      if (index > -1) {
        this.onMessageReceivedListeners.splice(index, 1);
      }
    };
  }

  onStreamingEvent(callback: (event: ChatStreamEvent) => void): () => void {
    this.onStreamEventListeners.push(callback);
    // Return unsubscribe function
    return () => {
      const index = this.onStreamEventListeners.indexOf(callback);
      if (index > -1) {
        this.onStreamEventListeners.splice(index, 1);
      }
    };
  }

  onErrorOccurred(callback: (error: string) => void): () => void {
    this.onErrorListeners.push(callback);
    // Return unsubscribe function
    return () => {
      const index = this.onErrorListeners.indexOf(callback);
      if (index > -1) {
        this.onErrorListeners.splice(index, 1);
      }
    };
  }

  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  // Private methods
  private setConnectionState(state: ConnectionState): void {
    this.connectionState = state;
    // Notify all connection state listeners
    this.onConnectionStateChangeListeners.forEach(listener => {
      try {
        listener(state);
      } catch (error) {
        console.error('Error in connection state listener:', error);
      }
    });
  }

  private connectToRealBackend(resolve: () => void, reject: (error: any) => void): void {
    try {
      console.log('Attempting to connect to backend at:', this.config.websocketUrl);
      
      // Create real Socket.IO connection
      this.socket = io(this.config.websocketUrl, {
        auth: {
          token: this.config.authToken,
        },
        transports: ['websocket', 'polling'],
        forceNew: true,
      });
      
      // Set up event listeners
      this.socket.on('connect', () => {
        console.log('✅ Connected to backend successfully');
        this.setConnectionState('connected');
        this.reconnectAttempts = 0;
        resolve();
      });
      
      this.socket.on('disconnect', (reason) => {
        console.log('❌ Disconnected from backend:', reason);
        this.setConnectionState('disconnected');
        if (reason === 'io server disconnect') {
          // Server disconnected, attempt reconnect
          this.attemptReconnect();
        }
      });
      
      this.socket.on('connect_error', (error) => {
        console.warn('❌ Connection error:', error.message);
        this.setConnectionState('error');
        reject(error);
      });
      
      // Listen for backend events
      this.socket.on('connected', (data) => {
        console.log('🎉 Welcome message:', data);
      });
      
      this.socket.on('chat-stream', (data) => {
        console.log('🌊 Chat stream event:', data);
        
        if (data.type === 'token') {
          // Notify all stream event listeners
          this.onStreamEventListeners.forEach(listener => {
            try {
              listener({
                type: 'token',
                conversationId: data.conversationId,
                messageId: data.messageId,
                content: data.content,
              });
            } catch (error) {
              console.error('Error in stream event listener:', error);
            }
          });
        } else if (data.type === 'complete') {
          // Convert streaming complete to a final message
          const finalMessage: Message = {
            id: data.messageId || Date.now().toString(),
            conversationId: data.conversationId,
            content: data.content || '',
            role: 'assistant',
            timestamp: new Date(),
          };
          // Notify all message listeners
          this.onMessageReceivedListeners.forEach(listener => {
            try {
              listener(finalMessage);
            } catch (error) {
              console.error('Error in message listener:', error);
            }
          });
          
          // Notify all stream event listeners
          this.onStreamEventListeners.forEach(listener => {
            try {
              listener({
                type: 'complete',
                conversationId: data.conversationId,
                messageId: data.messageId,
              });
            } catch (error) {
              console.error('Error in stream event listener:', error);
            }
          });
        } else if (data.type === 'error') {
          // Notify all stream event listeners
          this.onStreamEventListeners.forEach(listener => {
            try {
              listener({
                type: 'error',
                conversationId: data.conversationId,
                messageId: data.messageId,
                error: data.error,
              });
            } catch (error) {
              console.error('Error in stream event listener:', error);
            }
          });
        }
      });
      
      // 🏋️‍♂️ Listen for workout-data events with comprehensive logging
      this.socket.on('workout-data', (data) => {
        console.log('🏋️‍♂️ WORKOUT-DATA EVENT RECEIVED:');
        console.log('📊 Full workout-data payload:', JSON.stringify(data, null, 2));
        
        if (data.type === 'function_results') {
          console.log('🎯 Function results detected:');
          data.results?.forEach((result: any, index: number) => {
            console.log(`📋 Result ${index + 1}:`, {
              functionName: result.functionName,
              success: result.result?.success,
              dataKeys: result.result?.data ? Object.keys(result.result.data) : [],
              dataPreview: result.result?.data
            });
            
            // Log specific data types
            if (result.functionName === 'get_workout_templates' && result.result?.data?.templates) {
              console.log('📝 Template data:', {
                count: result.result.data.templates.length,
                templates: result.result.data.templates.map((t: any) => ({
                  id: t.id,
                  name: t.name,
                  exerciseCount: t.exercises?.length || 0
                }))
              });
            }
            
            if (result.functionName === 'get_workout_programs' && result.result?.data?.programs) {
              console.log('📋 Program data:', {
                count: result.result.data.programs.length,
                programs: result.result.data.programs.map((p: any) => ({
                  id: p.id,
                  name: p.name,
                  active: p.active,
                  workoutCount: p.workouts?.length || 0
                }))
              });
            }
            
            if (result.functionName === 'get_user_exercises' && result.result?.data?.exercises) {
              console.log('💪 Exercise data:', {
                count: result.result.data.exercises.length,
                exercises: result.result.data.exercises.map((e: any) => ({
                  id: e.id,
                  name: e.name,
                  category: e.category,
                  muscleGroups: e.muscleGroups
                }))
              });
            }
            
            if (result.functionName === 'get_workout_sessions' && result.result?.data?.sessions) {
              console.log('📅 Session data:', {
                count: result.result.data.sessions.length,
                sessions: result.result.data.sessions.map((s: any) => ({
                  id: s.id,
                  date: s.date,
                  completed: s.completed,
                  templateName: s.template?.name || 'Unknown'
                }))
              });
            }
          });
        } else {
          console.log('🔄 Other workout-data type:', data.type);
        }
      });
      
      this.socket.on('conversation-joined', (data) => {
        console.log('✅ Joined conversation:', data.conversationId);
      });
      
      this.socket.on('conversation-left', (data) => {
        console.log('👋 Left conversation:', data.conversationId);
      });
      
      this.socket.on('error', (data) => {
        console.error('❌ Socket error:', data);
        this.onError?.(data.message);
      });
      
      // Connection timeout
      setTimeout(() => {
        if (!this.socket?.connected) {
          console.warn('⏰ Connection timeout, falling back to simulation');
          this.socket?.disconnect();
          this.simulateWebSocketConnection();
          resolve();
        }
      }, 5000);
      
    } catch (error) {
      console.warn('❌ Real backend connection failed, falling back to simulation:', error);
      this.simulateWebSocketConnection();
      resolve();
    }
  }

  private simulateWebSocketConnection(): void {
    // Simulate connection delay
    setTimeout(() => {
      this.setConnectionState('connected');
      this.reconnectAttempts = 0;
    }, 1000);
  }

  private simulateMessageSend(message: string, conversationId: string): void {
    // Simulate AI response with streaming
    setTimeout(() => {
      const responseText = `Thank you for your message: "${message}". This is a mock WebSocket response with streaming simulation.`;
      
      // Simulate streaming tokens
      this.simulateStreamingResponse(responseText, conversationId);
    }, 500);
  }

  private simulateStreamingResponse(fullText: string, conversationId: string): void {
    const messageId = Date.now().toString();
    const words = fullText.split(' ');
    let currentText = '';
    
    // Start streaming event
    // Notify all stream event listeners
    this.onStreamEventListeners.forEach(listener => {
      try {
        listener({
          type: 'token',
          conversationId,
          messageId,
          content: '',
        });
      } catch (error) {
        console.error('Error in stream event listener:', error);
      }
    });

    // Stream words one by one
    words.forEach((word, index) => {
      setTimeout(() => {
        currentText += (index > 0 ? ' ' : '') + word;
        
        // Notify all stream event listeners
        this.onStreamEventListeners.forEach(listener => {
          try {
            listener({
              type: 'token',
              conversationId,
              messageId,
              content: currentText,
            });
          } catch (error) {
            console.error('Error in stream event listener:', error);
          }
        });

        // Complete streaming on last word
        if (index === words.length - 1) {
          setTimeout(() => {
            const completeMessage: Message = {
              id: messageId,
              conversationId,
              content: currentText,
              role: 'assistant',
              timestamp: new Date(),
            };

            // Notify all message listeners
            this.onMessageReceivedListeners.forEach(listener => {
              try {
                listener(completeMessage);
              } catch (error) {
                console.error('Error in message listener:', error);
              }
            });
            
            // Notify all stream event listeners
            this.onStreamEventListeners.forEach(listener => {
              try {
                listener({
                  type: 'complete',
                  conversationId,
                  messageId,
                });
              } catch (error) {
                console.error('Error in stream event listener:', error);
              }
            });
          }, 200);
        }
      }, index * 150); // 150ms delay between words
    });
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= (this.config.maxReconnectAttempts || 5)) {
      this.setConnectionState('error');
      this.onError?.('Maximum reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    this.reconnectTimeout = setTimeout(() => {
      this.connect().catch(() => {
        this.attemptReconnect();
      });
    }, this.config.reconnectInterval);
  }
}

// Singleton instance for the app
let chatServiceInstance: ChatService | null = null;

export const getChatService = (config?: ChatServiceConfig): ChatService => {
  if (!chatServiceInstance && config) {
    chatServiceInstance = new ChatService(config);
  }
  
  if (!chatServiceInstance) {
    throw new Error('ChatService must be initialized with config first');
  }
  
  return chatServiceInstance;
};