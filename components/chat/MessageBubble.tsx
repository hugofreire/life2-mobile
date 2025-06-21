import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { Text, View } from '@/components/Themed';
import { Message } from '@/types/chat';

interface MessageBubbleProps {
  message: string;
  isUser: boolean;
  isStreaming?: boolean;
  timestamp: Date;
}

export default function MessageBubble({ 
  message, 
  isUser, 
  isStreaming = false, 
  timestamp 
}: MessageBubbleProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const bubbleStyle: ViewStyle = isUser ? styles.userBubble : styles.aiBubble;
  const contentStyle = isUser ? styles.userContent : styles.aiContent;
  const textStyle = isUser ? styles.userText : styles.aiText;

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.aiContainer]}>
      <View style={[styles.bubble, bubbleStyle]}>
        <Text style={[styles.messageText, textStyle]}>
          {message}
          {isStreaming && <Text style={styles.cursor}>|</Text>}
        </Text>
        <Text style={styles.timestamp}>{formatTime(timestamp)}</Text>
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
});