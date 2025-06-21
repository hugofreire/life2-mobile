import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message, Conversation } from '@/types/chat';

// Storage keys
const STORAGE_KEYS = {
  CONVERSATIONS: '@chat_conversations',
  MESSAGES_PREFIX: '@chat_messages_',
  USER_PREFERENCES: '@chat_user_preferences',
  CONVERSATION_CACHE: '@chat_conversation_cache',
} as const;

// User preferences interface
export interface UserPreferences {
  lastActiveConversation: string | null;
  userId: string | null;
  theme?: 'light' | 'dark';
  notifications?: boolean;
  autoSave?: boolean;
}

// Conversation cache for quick access
interface ConversationCache {
  [conversationId: string]: {
    lastAccessed: number;
    messageCount: number;
    lastMessage?: Message;
  };
}

export class ChatStorage {
  private conversationCache: ConversationCache = {};
  private maxCachedConversations = 20;
  private maxMessagesPerConversation = 500;

  constructor() {
    this.loadConversationCache();
  }

  // Conversation methods
  async saveConversations(conversations: Conversation[]): Promise<void> {
    try {
      const data = JSON.stringify(conversations);
      await AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, data);
      
      // Update cache
      this.updateConversationCache(conversations);
    } catch (error) {
      console.error('Failed to save conversations:', error);
      throw error;
    }
  }

  async loadConversations(): Promise<Conversation[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
      if (!data) return [];

      const conversations = JSON.parse(data);
      return conversations.map((conv: any) => ({
        ...conv,
        createdAt: new Date(conv.createdAt),
        lastMessageAt: new Date(conv.lastMessageAt),
      }));
    } catch (error) {
      console.error('Failed to load conversations:', error);
      return [];
    }
  }

  async deleteConversation(conversationId: string): Promise<void> {
    try {
      // Remove messages
      await this.deleteMessages(conversationId);
      
      // Remove from conversations list
      const conversations = await this.loadConversations();
      const filteredConversations = conversations.filter(conv => conv.id !== conversationId);
      await this.saveConversations(filteredConversations);
      
      // Remove from cache
      delete this.conversationCache[conversationId];
      await this.saveConversationCache();
    } catch (error) {
      console.error('Failed to delete conversation:', error);
      throw error;
    }
  }

  // Message methods
  async saveMessages(conversationId: string, messages: Message[]): Promise<void> {
    try {
      // Limit messages to prevent storage bloat
      const limitedMessages = messages.slice(-this.maxMessagesPerConversation);
      
      const data = JSON.stringify(limitedMessages);
      const key = `${STORAGE_KEYS.MESSAGES_PREFIX}${conversationId}`;
      await AsyncStorage.setItem(key, data);
      
      // Update cache
      this.updateMessageCache(conversationId, limitedMessages);
    } catch (error) {
      console.error('Failed to save messages:', error);
      throw error;
    }
  }

  async loadMessages(conversationId: string): Promise<Message[]> {
    try {
      const key = `${STORAGE_KEYS.MESSAGES_PREFIX}${conversationId}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return [];

      const messages = JSON.parse(data);
      return messages.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp),
      }));
    } catch (error) {
      console.error('Failed to load messages:', error);
      return [];
    }
  }

  async deleteMessages(conversationId: string): Promise<void> {
    try {
      const key = `${STORAGE_KEYS.MESSAGES_PREFIX}${conversationId}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Failed to delete messages:', error);
      throw error;
    }
  }

  async addMessage(conversationId: string, message: Message): Promise<void> {
    try {
      const existingMessages = await this.loadMessages(conversationId);
      const updatedMessages = [...existingMessages, message];
      await this.saveMessages(conversationId, updatedMessages);
    } catch (error) {
      console.error('Failed to add message:', error);
      throw error;
    }
  }

  // User preferences methods
  async saveUserPreferences(preferences: UserPreferences): Promise<void> {
    try {
      const data = JSON.stringify(preferences);
      await AsyncStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, data);
    } catch (error) {
      console.error('Failed to save user preferences:', error);
      throw error;
    }
  }

  async loadUserPreferences(): Promise<UserPreferences> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      if (!data) {
        return {
          lastActiveConversation: null,
          userId: null,
          theme: 'light',
          notifications: true,
          autoSave: true,
        };
      }

      return JSON.parse(data);
    } catch (error) {
      console.error('Failed to load user preferences:', error);
      return {
        lastActiveConversation: null,
        userId: null,
        theme: 'light',
        notifications: true,
        autoSave: true,
      };
    }
  }

  // Cache management
  private async loadConversationCache(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CONVERSATION_CACHE);
      if (data) {
        this.conversationCache = JSON.parse(data);
      }
    } catch (error) {
      console.error('Failed to load conversation cache:', error);
      this.conversationCache = {};
    }
  }

  private async saveConversationCache(): Promise<void> {
    try {
      const data = JSON.stringify(this.conversationCache);
      await AsyncStorage.setItem(STORAGE_KEYS.CONVERSATION_CACHE, data);
    } catch (error) {
      console.error('Failed to save conversation cache:', error);
    }
  }

  private updateConversationCache(conversations: Conversation[]): void {
    conversations.forEach(conv => {
      this.conversationCache[conv.id] = {
        ...this.conversationCache[conv.id],
        lastAccessed: Date.now(),
      };
    });

    // Clean up old entries
    this.cleanupCache();
    this.saveConversationCache();
  }

  private updateMessageCache(conversationId: string, messages: Message[]): void {
    const lastMessage = messages[messages.length - 1];
    
    this.conversationCache[conversationId] = {
      lastAccessed: Date.now(),
      messageCount: messages.length,
      lastMessage,
    };

    this.cleanupCache();
    this.saveConversationCache();
  }

  private cleanupCache(): void {
    const entries = Object.entries(this.conversationCache);
    
    if (entries.length <= this.maxCachedConversations) {
      return;
    }

    // Sort by last accessed time and keep only the most recent
    entries.sort(([, a], [, b]) => b.lastAccessed - a.lastAccessed);
    
    const toKeep = entries.slice(0, this.maxCachedConversations);
    this.conversationCache = Object.fromEntries(toKeep);
  }

  // Utility methods
  async getStorageStats(): Promise<{
    conversationCount: number;
    totalMessages: number;
    storageSize: string;
  }> {
    try {
      const conversations = await this.loadConversations();
      let totalMessages = 0;
      
      for (const conv of conversations) {
        const messages = await this.loadMessages(conv.id);
        totalMessages += messages.length;
      }

      // Estimate storage size (rough calculation)
      const storageSize = await this.calculateStorageSize();

      return {
        conversationCount: conversations.length,
        totalMessages,
        storageSize: `${(storageSize / 1024).toFixed(1)} KB`,
      };
    } catch (error) {
      console.error('Failed to get storage stats:', error);
      return {
        conversationCount: 0,
        totalMessages: 0,
        storageSize: '0 KB',
      };
    }
  }

  private async calculateStorageSize(): Promise<number> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const chatKeys = keys.filter(key => 
        key.startsWith('@chat_') || 
        key.startsWith(STORAGE_KEYS.MESSAGES_PREFIX)
      );
      
      let totalSize = 0;
      for (const key of chatKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          totalSize += data.length;
        }
      }
      
      return totalSize;
    } catch (error) {
      console.error('Failed to calculate storage size:', error);
      return 0;
    }
  }

  async clearAllData(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const chatKeys = keys.filter(key => 
        key.startsWith('@chat_') || 
        key.startsWith(STORAGE_KEYS.MESSAGES_PREFIX)
      );
      
      await AsyncStorage.multiRemove(chatKeys);
      this.conversationCache = {};
    } catch (error) {
      console.error('Failed to clear chat data:', error);
      throw error;
    }
  }
}

// Singleton instance
let chatStorageInstance: ChatStorage | null = null;

export const getChatStorage = (): ChatStorage => {
  if (!chatStorageInstance) {
    chatStorageInstance = new ChatStorage();
  }
  return chatStorageInstance;
};