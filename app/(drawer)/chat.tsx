import React, { useRef, useEffect, useState } from 'react';
import { StyleSheet, ScrollView, SafeAreaView, RefreshControl, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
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
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ChatScreen() {
  console.log('📱 ChatScreen component mounted/rendered');
  const scrollViewRef = useRef<ScrollView>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [isCameraVisible, setIsCameraVisible] = useState(false);
  const [hasCreatedConversation, setHasCreatedConversation] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  
  // Get conversation ID from URL parameters
  const { conversationId, fresh } = useLocalSearchParams<{ conversationId?: string, fresh?: string }>();
  
  console.log('📱 ChatScreen URL params:', { conversationId, fresh });
  console.log('📱 ChatScreen render time:', new Date().toISOString());
  
  // Check if this is a fresh conversation request
  const isFreshRequest = !!fresh;
  console.log('📱 ChatScreen: Fresh conversation request:', isFreshRequest);

  // Initial conversation creation effect - runs once on mount if fresh request
  console.log('📱 ChatScreen: About to set up mount useEffect...');
  useEffect(() => {
    console.log('📱 ChatScreen: ✅ MOUNT useEffect IS RUNNING!');
    
    if (isFreshRequest && !hasCreatedConversation) {
      console.log('📱 ChatScreen: Mount effect - fresh request detected, checking for pending message...');
      AsyncStorage.getItem('pendingChatMessage').then(result => {
        console.log('📱 ChatScreen: Mount effect - AsyncStorage result:', result ? 'Message found' : 'No message');
        if (result) {
          console.log('📱 ChatScreen: Mount effect - Found message, will trigger conversation creation');
          // The conversation monitoring effect will handle the actual creation
        }
      }).catch(error => {
        console.error('📱 ChatScreen: Mount effect - AsyncStorage error:', error);
      });
    } else {
      console.log('📱 ChatScreen: Mount effect - no fresh request or already created');
    }
  }, []); // Only run once on mount
  console.log('📱 ChatScreen: useEffect setup complete');
  
  // Use the chat hook for state management and WebSocket integration
  console.log('📱 ChatScreen: About to call useChat hook...');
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
    connectionState,
    isConnected,
  } = useChat({
    conversationId: isFreshRequest ? undefined : conversationId, // Don't pass conversationId for fresh requests
    autoConnect: true,
  });
  
  console.log('📱 ChatScreen: useChat hook result:', {
    messagesCount: messages?.length || 0,
    isLoading,
    currentConversation,
    connectionState,
    isConnected
  });
  
  // Only trigger conversation creation once when component first mounts with fresh request
  console.log('📱 ChatScreen: Checking if fresh conversation needed...');
  if (isFreshRequest && !currentConversation) {
    console.log('📱 ChatScreen: Fresh request detected, will create new conversation via effect');
  }

  // Debug logging for state changes
  console.log('📱 ChatScreen: Setting up state monitoring useEffect...');
  useEffect(() => {
    console.log('📊 ChatScreen: ✅ STATE MONITORING EFFECT IS RUNNING!');
    console.log('📊 ChatScreen state update:', {
      messagesCount: messages.length,
      isLoading,
      isStreaming,
      streamingMessageLength: streamingMessage.length,
      streamingPreview: streamingMessage.substring(0, 100),
      currentConversation: currentConversation,
      connectionState: connectionState
    });
  }, [messages.length, isLoading, isStreaming, streamingMessage, currentConversation, connectionState]);

  // Start new conversation every time user navigates to Chat tab
  // useEffect(() => {
  //   startNewConversation(); // Disabled for testing with fixed conversation ID
  // }, []);

  // Keyboard event listeners for better handling
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
        // Scroll to bottom when keyboard appears
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );
    
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardDidShowListener?.remove();
      keyboardDidHideListener?.remove();
    };
  }, []);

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

  // REMOVED DUPLICATE EFFECT - handled by simplified effect below

  // Simplified pending message handler - try to send when conversation becomes available OR when connected
  console.log('📱 ChatScreen: Setting up conversation monitoring useEffect...');
  useEffect(() => {
    console.log('📱 ChatScreen: ✅ CONVERSATION EFFECT IS RUNNING!');
    console.log('📱 ChatScreen: SIMPLIFIED effect - currentConversation:', currentConversation, 'isConnected:', isConnected, 'fresh:', isFreshRequest);
    
    if (currentConversation) {
      console.log('📱 ChatScreen: Conversation available, checking for pending message...');
      
      AsyncStorage.getItem('pendingChatMessage')
        .then(async (pendingMessage) => {
          if (pendingMessage) {
            console.log('📱 ChatScreen: FOUND pending message, sending immediately...');
            console.log('📱 ChatScreen: Message preview:', pendingMessage.substring(0, 100));
            
            // Clear first to avoid re-sending
            await AsyncStorage.removeItem('pendingChatMessage');
            console.log('📱 ChatScreen: Cleared AsyncStorage, now sending...');
            
            // Send the message
            try {
              await sendMessage(pendingMessage);
              console.log('📱 ChatScreen: SUCCESS - Message sent!');
            } catch (error) {
              console.error('📱 ChatScreen: ERROR sending message:', error);
            }
          } else {
            console.log('📱 ChatScreen: No pending message found');
          }
        })
        .catch(error => {
          console.error('📱 ChatScreen: Error checking AsyncStorage:', error);
        });
    } else {
      // If no conversation exists and we have a fresh request, create one (but only once)
      if (isFreshRequest && !hasCreatedConversation) {
        console.log('📱 ChatScreen: No conversation but fresh request, checking for pending message...');
        AsyncStorage.getItem('pendingChatMessage')
          .then(async (pendingMessage) => {
            if (pendingMessage) {
              console.log('📱 ChatScreen: Found pending message, creating FRESH conversation...');
              // Clear the force flag immediately and mark as created
              await AsyncStorage.removeItem('forceFreshConversation');
              setHasCreatedConversation(true);
              
              // Wait for the conversation to be created before proceeding
              try {
                await startNewConversation();
                console.log('📱 ChatScreen: Fresh conversation creation completed');
              } catch (error) {
                console.error('📱 ChatScreen: Error starting new conversation:', error);
                setHasCreatedConversation(false); // Reset on error
              }
            } else {
              console.log('📱 ChatScreen: No pending message, no conversation needed');
            }
          })
          .catch(error => {
            console.error('📱 ChatScreen: Error checking for conversation creation:', error);
          });
      } else if (isFreshRequest && hasCreatedConversation && !currentConversation) {
        console.log('📱 ChatScreen: Fresh request, already created conversation flag set, but no conversation yet - waiting...');
      } else {
        console.log('📱 ChatScreen: No conversation and no fresh request (or already created), waiting...');
      }
    }
  }, [currentConversation, isConnected, isFreshRequest, hasCreatedConversation]); // Depend on connection state too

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
              <KeyboardAvoidingView 
          style={{ flex: 1 }} 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
        >
        <View style={ChatStyles.messagesContainer}>
          <ScrollView
            ref={scrollViewRef}
            style={ChatStyles.scrollView}
            contentContainerStyle={ChatStyles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustContentInsets={false}
            contentInsetAdjustmentBehavior="automatic"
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
      </KeyboardAvoidingView>
      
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