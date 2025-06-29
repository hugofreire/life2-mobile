import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Message } from '../../../types/chat';
import { RendererRegistry } from '../../../utils/rendererRegistry';
import { AIFunctionType } from '../../../types/aiFunctionResults';
import { FallbackRenderer } from './renderers/FallbackRenderer';

interface AIFunctionResultMessageProps {
  message: Message;
}

export const AIFunctionResultMessage: React.FC<AIFunctionResultMessageProps> = ({ 
  message 
}) => {
  const { aiFunctionResult } = message;
  
  if (!aiFunctionResult) {
    return <FallbackRenderer data={null} />;
  }
  
  const RendererComponent = RendererRegistry.getRenderer(
    aiFunctionResult.functionName as AIFunctionType
  );
  
  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };
  
  return (
    <View style={styles.aiFunctionMessage}>
      <View style={styles.messageHeader}>
        <Ionicons name="sparkles" size={16} color="#007AFF" />
        <Text style={styles.aiLabel}>AI Result</Text>
        <Text style={styles.timestamp}>
          {formatTime(aiFunctionResult.timestamp)}
        </Text>
      </View>
      
      <RendererComponent
        functionName={aiFunctionResult.functionName as AIFunctionType}
        rawData={aiFunctionResult.results}
        conversationId={message.conversationId}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  aiFunctionMessage: {
    marginBottom: 16,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  aiLabel: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
    marginLeft: 4,
    flex: 1,
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
});