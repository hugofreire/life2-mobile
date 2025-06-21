import React, { createContext, useContext, useReducer, ReactNode, useEffect } from 'react';
import { Message, Conversation, ChatState } from '@/types/chat';
import { getChatStorage } from '@/utils/chatStorage';

// Extended state for global chat management
interface ExtendedChatState extends ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  user: {
    id: string;
    name: string;
  } | null;
}

// Action types for chat state management
type ChatAction =
  | { type: 'SET_MESSAGES'; payload: Message[] }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'UPDATE_STREAMING_MESSAGE'; payload: string }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_CONNECTED'; payload: boolean }
  | { type: 'SET_STREAMING'; payload: boolean }
  | { type: 'SET_CURRENT_CONVERSATION'; payload: string | null }
  | { type: 'ADD_CONVERSATION'; payload: Conversation }
  | { type: 'UPDATE_CONVERSATION'; payload: { id: string; updates: Partial<Conversation> } }
  | { type: 'SET_CONVERSATIONS'; payload: Conversation[] }
  | { type: 'SET_USER'; payload: { id: string; name: string } | null }
  | { type: 'CLEAR_CURRENT_CONVERSATION' }
  | { type: 'RESTORE_STATE'; payload: Partial<ExtendedChatState> };

// Initial state
const initialState: ExtendedChatState = {
  messages: [],
  isLoading: false,
  isConnected: false,
  currentConversation: null,
  isStreaming: false,
  streamingMessage: '',
  conversations: [],
  activeConversationId: null,
  user: null,
};

// Chat reducer
function chatReducer(state: ExtendedChatState, action: ChatAction): ExtendedChatState {
  switch (action.type) {
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };

    case 'ADD_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, action.payload],
        isLoading: false,
        isStreaming: false,
        streamingMessage: '',
      };

    case 'UPDATE_STREAMING_MESSAGE':
      return {
        ...state,
        streamingMessage: action.payload,
        isStreaming: action.payload.length > 0,
      };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_CONNECTED':
      return { ...state, isConnected: action.payload };

    case 'SET_STREAMING':
      return { ...state, isStreaming: action.payload };

    case 'SET_CURRENT_CONVERSATION':
      return { 
        ...state, 
        currentConversation: action.payload,
        activeConversationId: action.payload,
      };

    case 'ADD_CONVERSATION':
      return {
        ...state,
        conversations: [...state.conversations, action.payload],
      };

    case 'UPDATE_CONVERSATION':
      return {
        ...state,
        conversations: state.conversations.map(conv =>
          conv.id === action.payload.id
            ? { ...conv, ...action.payload.updates }
            : conv
        ),
      };

    case 'SET_CONVERSATIONS':
      return { ...state, conversations: action.payload };

    case 'SET_USER':
      return { ...state, user: action.payload };

    case 'CLEAR_CURRENT_CONVERSATION':
      return {
        ...state,
        messages: [],
        currentConversation: null,
        activeConversationId: null,
        isLoading: false,
        isStreaming: false,
        streamingMessage: '',
      };

    case 'RESTORE_STATE':
      return { ...state, ...action.payload };

    default:
      return state;
  }
}

// Context interface
interface ChatContextType {
  state: ExtendedChatState;
  dispatch: React.Dispatch<ChatAction>;
  
  // Convenient action creators
  addMessage: (message: Message) => void;
  setMessages: (messages: Message[]) => void;
  updateStreamingMessage: (message: string) => void;
  setLoading: (loading: boolean) => void;
  setConnected: (connected: boolean) => void;
  setCurrentConversation: (conversationId: string | null) => void;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (id: string, updates: Partial<Conversation>) => void;
  clearCurrentConversation: () => void;
  setUser: (user: { id: string; name: string } | null) => void;
  
  // Persistence
  saveState: () => Promise<void>;
  loadState: () => Promise<void>;
}

// Create context
const ChatContext = createContext<ChatContextType | undefined>(undefined);

// Context provider
interface ChatProviderProps {
  children: ReactNode;
}

export function ChatProvider({ children }: ChatProviderProps) {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const chatStorage = getChatStorage();

  // Load persisted state on mount
  useEffect(() => {
    loadState();
  }, []);

  // Auto-save state changes
  useEffect(() => {
    if (state.messages.length > 0 || state.conversations.length > 0) {
      saveState();
    }
  }, [state.messages, state.conversations, state.currentConversation]);

  // Action creators
  const addMessage = (message: Message) => {
    dispatch({ type: 'ADD_MESSAGE', payload: message });
  };

  const setMessages = (messages: Message[]) => {
    dispatch({ type: 'SET_MESSAGES', payload: messages });
  };

  const updateStreamingMessage = (message: string) => {
    dispatch({ type: 'UPDATE_STREAMING_MESSAGE', payload: message });
  };

  const setLoading = (loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  };

  const setConnected = (connected: boolean) => {
    dispatch({ type: 'SET_CONNECTED', payload: connected });
  };

  const setCurrentConversation = (conversationId: string | null) => {
    dispatch({ type: 'SET_CURRENT_CONVERSATION', payload: conversationId });
  };

  const addConversation = (conversation: Conversation) => {
    dispatch({ type: 'ADD_CONVERSATION', payload: conversation });
  };

  const updateConversation = (id: string, updates: Partial<Conversation>) => {
    dispatch({ type: 'UPDATE_CONVERSATION', payload: { id, updates } });
  };

  const clearCurrentConversation = () => {
    dispatch({ type: 'CLEAR_CURRENT_CONVERSATION' });
  };

  const setUser = (user: { id: string; name: string } | null) => {
    dispatch({ type: 'SET_USER', payload: user });
  };

  // Persistence methods
  const saveState = async () => {
    try {
      await chatStorage.saveConversations(state.conversations);
      if (state.currentConversation && state.messages.length > 0) {
        await chatStorage.saveMessages(state.currentConversation, state.messages);
      }
      await chatStorage.saveUserPreferences({
        lastActiveConversation: state.activeConversationId,
        userId: state.user?.id || null,
      });
    } catch (error) {
      console.error('Failed to save chat state:', error);
    }
  };

  const loadState = async () => {
    try {
      const [conversations, userPreferences] = await Promise.all([
        chatStorage.loadConversations(),
        chatStorage.loadUserPreferences(),
      ]);

      dispatch({ type: 'SET_CONVERSATIONS', payload: conversations });
      
      if (userPreferences.userId) {
        dispatch({ type: 'SET_USER', payload: { id: userPreferences.userId, name: 'User' } });
      }

      if (userPreferences.lastActiveConversation) {
        const messages = await chatStorage.loadMessages(userPreferences.lastActiveConversation);
        dispatch({ type: 'SET_CURRENT_CONVERSATION', payload: userPreferences.lastActiveConversation });
        dispatch({ type: 'SET_MESSAGES', payload: messages });
      }
    } catch (error) {
      console.error('Failed to load chat state:', error);
    }
  };

  const contextValue: ChatContextType = {
    state,
    dispatch,
    addMessage,
    setMessages,
    updateStreamingMessage,
    setLoading,
    setConnected,
    setCurrentConversation,
    addConversation,
    updateConversation,
    clearCurrentConversation,
    setUser,
    saveState,
    loadState,
  };

  return (
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  );
}

// Hook to use chat context
export function useChatContext(): ChatContextType {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  return context;
}

export default ChatContext;