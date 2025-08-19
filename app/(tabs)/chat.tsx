import React, { useRef, useEffect } from 'react';
import { StyleSheet, ScrollView, SafeAreaView, RefreshControl } from 'react-native';
// import * as Haptics from 'expo-haptics'; // Temporarily disabled for testing
import { View } from '@/components/Themed';
import AnimatedMessage from '@/components/chat/AnimatedMessage';
import ChatInput from '@/components/chat/ChatInput';
import TypingIndicator from '@/components/chat/TypingIndicator';
import NetworkLogger from '@/components/chat/NetworkLogger';
import { useChat } from '@/hooks/useChat';
import { ChatStyles } from '@/styles/chat';

export default function ChatScreen() {
  const scrollViewRef = useRef<ScrollView>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  
  // Use the chat hook for state management and WebSocket integration
  const {
    messages,
    isLoading,
    isStreaming,
    streamingMessage,
    sendMessage,
    startNewConversation,
  } = useChat({
    autoConnect: true,
  });

  // Start new conversation every time user navigates to Chat tab
  // useEffect(() => {
  //   startNewConversation(); // Disabled for testing with fixed conversation ID
  // }, []);

  // Auto-scroll to bottom when new messages arrive with haptic feedback
  useEffect(() => {
    if (messages.length > 0) {
      scrollViewRef.current?.scrollToEnd({ animated: true });
      
      // Haptic feedback for new messages (only for AI responses)
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && lastMessage.role === 'assistant') {
        // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // Temporarily disabled
      }
    }
  }, [messages, isStreaming]);

  const handleSendMessage = async (messageText: string) => {
    try {
      // Haptic feedback on message send
      // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); // Temporarily disabled
      await sendMessage(messageText);
    } catch (error) {
      console.error('Failed to send message:', error);
      // Haptic feedback for error
      // Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); // Temporarily disabled
    }
  };

  const handleRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Simulate loading new conversation or refreshing
    setTimeout(() => {
      startNewConversation();
      setRefreshing(false);
      // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // Temporarily disabled
    }, 1000);
  }, [startNewConversation]);

  return (
    <SafeAreaView style={ChatStyles.container}>
      <View style={ChatStyles.messagesContainer}>
        <ScrollView
          ref={scrollViewRef}
          style={ChatStyles.scrollView}
          contentContainerStyle={ChatStyles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#007AFF"
              title="Pull to start new conversation"
            />
          }
        >
          {messages.map((message, index) => (
            <AnimatedMessage
              key={message.id}
              message={message}
              isStreaming={false}
              animationDelay={index * 50} // Stagger animations
            />
          ))}
          
          {/* Show streaming message while AI is responding */}
          {isStreaming && streamingMessage && (
            <AnimatedMessage
              key="streaming"
              message={{
                id: 'streaming',
                content: streamingMessage,
                role: 'assistant',
                timestamp: new Date(),
                conversationId: ''
              }}
              isStreaming={true}
              animationDelay={0}
            />
          )}
          
          {/* Show typing indicator when loading but not streaming */}
          <TypingIndicator visible={isLoading && !isStreaming} />
        </ScrollView>
      </View>
      <ChatInput
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        placeholder="Ask me anything..."
      />
      <NetworkLogger />
    </SafeAreaView>
  );
}

// Styles are now imported from ChatStyles
