import React from 'react';
import { StyleSheet, ViewStyle, Image } from 'react-native';
import { Text, View } from '@/components/Themed';
import { Message } from '@/types/chat';
import { AIFunctionResultMessage } from './messages/AIFunctionResultMessage';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

export default function MessageBubble({ 
  message, 
  isStreaming = false, 
}: MessageBubbleProps) {
  // Route based on message type
  if (message.messageType === 'ai_function_result') {
    return <AIFunctionResultMessage message={message} />;
  }
  
  // Default to text message rendering
  const isUser = message.role === 'user';
  
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const bubbleStyle: ViewStyle = isUser ? styles.userBubble : styles.aiBubble;
  const contentStyle = isUser ? styles.userContent : styles.aiContent;
  const textStyle = isUser ? styles.userText : styles.aiText;

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.aiContainer]}>
      <View style={[styles.bubble, bubbleStyle]}>
        {/* Display images if present */}
        {message.images && message.images.length > 0 && (
          <View style={styles.imagesContainer}>
            {message.images.map((image, index) => (
              <Image
                key={index}
                source={{ uri: image.uri }}
                style={styles.imageThumbnail}
                resizeMode="cover"
              />
            ))}
          </View>
        )}
        
        {/* Display text content */}
        <Text style={[styles.messageText, textStyle]}>
          {message.content}
          {isStreaming && <Text style={styles.cursor}>|</Text>}
        </Text>
        <Text style={styles.timestamp}>{formatTime(message.timestamp)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    marginHorizontal: 16,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  aiContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  userBubble: {
    backgroundColor: '#007AFF',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: '#F2F2F7',
    borderBottomLeftRadius: 4,
  },
  userContent: {
    backgroundColor: 'transparent',
  },
  aiContent: {
    backgroundColor: 'transparent',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
    marginBottom: 4,
  },
  userText: {
    color: '#FFFFFF',
  },
  aiText: {
    color: '#000000',
  },
  timestamp: {
    fontSize: 12,
    opacity: 0.6,
    alignSelf: 'flex-end',
  },
  cursor: {
    opacity: 0.7,
    fontWeight: 'bold',
  },
  imagesContainer: {
    marginBottom: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  imageThumbnail: {
    width: 120,
    height: 120,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
});