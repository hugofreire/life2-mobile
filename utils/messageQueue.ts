import { Message } from '@/types/chat';
import { ChatService } from '@/services/chatService';

export interface QueuedMessage {
  id: string;
  message: string;
  conversationId: string;
  timestamp: Date;
  retryCount: number;
  images?: Array<{base64: string, mimeType: string}>;
}

export class MessageQueue {
  private queue: QueuedMessage[] = [];
  private isProcessing = false;
  private maxRetries = 3;
  private retryDelay = 2000; // 2 seconds
  private chatService: ChatService | null = null;

  constructor() {
    // Load persisted queue from storage if needed
    this.loadQueueFromStorage();
  }

  // Set the ChatService instance for sending messages
  setChatService(chatService: ChatService | null): void {
    this.chatService = chatService;
  }

  // Add message to queue
  enqueue(message: string, conversationId: string, images?: Array<{base64: string, mimeType: string}>): string {
    const queuedMessage: QueuedMessage = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      message,
      conversationId,
      timestamp: new Date(),
      retryCount: 0,
      images,
    };

    this.queue.push(queuedMessage);
    this.saveQueueToStorage();
    
    // Start processing if not already processing
    if (!this.isProcessing) {
      this.processQueue();
    }

    return queuedMessage.id;
  }

  // Remove message from queue
  dequeue(messageId: string): void {
    this.queue = this.queue.filter(msg => msg.id !== messageId);
    this.saveQueueToStorage();
  }

  // Get all queued messages
  getAllQueued(): QueuedMessage[] {
    return [...this.queue];
  }

  // Get queued messages for specific conversation
  getQueuedForConversation(conversationId: string): QueuedMessage[] {
    return this.queue.filter(msg => msg.conversationId === conversationId);
  }

  // Clear all queued messages
  clearQueue(): void {
    this.queue = [];
    this.saveQueueToStorage();
  }

  // Process queue with retry logic
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;

    while (this.queue.length > 0) {
      const message = this.queue[0];
      
      try {
        // Attempt to send message
        await this.sendMessage(message);
        
        // Success - remove from queue
        this.dequeue(message.id);
        
      } catch (error) {
        console.warn('Failed to send queued message:', error);
        
        // Increment retry count
        message.retryCount++;
        
        if (message.retryCount >= this.maxRetries) {
          // Max retries reached - remove from queue
          console.error('Max retries reached for message:', message.id);
          this.dequeue(message.id);
        } else {
          // Wait before retrying
          await this.delay(this.retryDelay);
        }
      }
    }

    this.isProcessing = false;
  }

  private async sendMessage(queuedMessage: QueuedMessage): Promise<void> {
    if (!this.chatService) {
      throw new Error('ChatService not available - cannot send queued message');
    }

    console.log('📤 MessageQueue: Sending queued message via ChatService', {
      messageId: queuedMessage.id,
      conversationId: queuedMessage.conversationId,
      messagePreview: queuedMessage.message.substring(0, 30) + '...',
      retryCount: queuedMessage.retryCount,
      hasImages: !!queuedMessage.images && queuedMessage.images.length > 0
    });

    // Send message via ChatService with images if available
    await this.chatService.sendMessage(queuedMessage.message, queuedMessage.conversationId, queuedMessage.images);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private loadQueueFromStorage(): void {
    try {
      // Check if we're in a web environment or React Native
      if (typeof window !== 'undefined' && window.localStorage) {
        // Web environment
        const stored = localStorage.getItem('messageQueue');
        if (stored) {
          const parsed = JSON.parse(stored);
          this.queue = parsed.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          }));
        }
      } else {
        // React Native environment - would use AsyncStorage
        // For now, just initialize empty queue
        this.queue = [];
      }
    } catch (error) {
      console.warn('Failed to load message queue from storage:', error);
      this.queue = [];
    }
  }

  private saveQueueToStorage(): void {
    try {
      // Check if we're in a web environment or React Native
      if (typeof window !== 'undefined' && window.localStorage) {
        // Web environment
        localStorage.setItem('messageQueue', JSON.stringify(this.queue));
      } else {
        // React Native environment - would use AsyncStorage
        // For now, skip saving
      }
    } catch (error) {
      console.warn('Failed to save message queue to storage:', error);
    }
  }
}

// Singleton instance
let messageQueueInstance: MessageQueue | null = null;

export const getMessageQueue = (): MessageQueue => {
  if (!messageQueueInstance) {
    messageQueueInstance = new MessageQueue();
  }
  return messageQueueInstance;
};