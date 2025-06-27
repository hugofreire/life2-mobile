import React, { useRef, useEffect, useState } from 'react';
import { StyleSheet, ScrollView, SafeAreaView, RefreshControl } from 'react-native';
// import * as Haptics from 'expo-haptics'; // Temporarily disabled for testing
import { View } from '@/components/Themed';
import AnimatedMessage from '@/components/chat/AnimatedMessage';
import ChatInput from '@/components/chat/ChatInput';
import TypingIndicator from '@/components/chat/TypingIndicator';
import { useChat } from '@/hooks/useChat';
import { ChatStyles } from '@/styles/chat';
import { SimpleCameraModal } from '@/components/nutrition/SimpleCameraModal';
import { Message } from '@/types/chat';
import { useLocalSearchParams } from 'expo-router';

export default function ChatScreen() {
  console.log('📱 ChatScreen component mounted/rendered');
  const scrollViewRef = useRef<ScrollView>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [isCameraVisible, setIsCameraVisible] = useState(false);
  
  // Get conversation ID from URL parameters
  const { conversationId } = useLocalSearchParams<{ conversationId?: string }>();
  
  console.log('📱 ChatScreen URL params:', { conversationId });
  
  // Use the chat hook for state management and WebSocket integration
  const {
    messages,
    isLoading,
    isStreaming,
    streamingMessage,
    sendMessage,
    sendMessageWithImages,
    addMessage,
    startNewConversation,
    currentConversation,
    switchConversation,
  } = useChat({
    conversationId: conversationId,
    autoConnect: true,
  });

  // Debug logging for state changes
  useEffect(() => {
    console.log('📊 ChatScreen state update:', {
      messagesCount: messages.length,
      isLoading,
      isStreaming,
      streamingMessageLength: streamingMessage.length,
      streamingPreview: streamingMessage.substring(0, 100)
    });
  }, [messages.length, isLoading, isStreaming, streamingMessage]);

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

  const handleCameraPress = () => {
    console.log('📷 Camera button pressed');
    setIsCameraVisible(true);
  };

  const handlePhotoCapture = async (uri: string, base64?: string) => {
    console.log('📸 Photo captured in chat screen');
    setIsCameraVisible(false);
    
    try {
      if (base64) {
        console.log('🖼️ Sending captured image to chat...');
        
        // Send the image to backend for AI analysis using sendMessageWithImages
        // This will create the user message automatically, but we need to enhance it with image data
        await sendMessageWithImages(
          'Analyze this image and provide information about what you see.',
          [{
            base64: base64,
            mimeType: 'image/jpeg'
          }],
          currentConversation,
          // Pass image metadata for local display
          [{
            uri: uri,
            base64: base64,
            mimeType: 'image/jpeg'
          }]
        );
      }
    } catch (error) {
      console.error('❌ Error sending image:', error);
    }
  };

  const handleCameraClose = () => {
    console.log('🚪 Camera modal closed');
    setIsCameraVisible(false);
  };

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
                conversationId: currentConversation || '',
                content: streamingMessage,
                role: 'assistant',
                timestamp: new Date(),
                isStreaming: true,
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
        onCameraPress={handleCameraPress}
        isLoading={isLoading}
        placeholder="Ask me anything..."
      />
      
      {/* Camera Modal */}
      <SimpleCameraModal
        visible={isCameraVisible}
        onCapture={handlePhotoCapture}
        onClose={handleCameraClose}
      />
    </SafeAreaView>
  );
}

// Styles are now imported from ChatStyles