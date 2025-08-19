import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WorkoutCard } from './cards/WorkoutCard';
import { SupplementCard } from './cards/SupplementCard';
import { MarkdownText } from './MarkdownText';

interface MessageRendererProps {
  content: string;
  textStyle?: any;
  isStreaming?: boolean;
  isUser?: boolean;
}

interface MessagePart {
  type: 'text' | 'workout-card' | 'supplement-card';
  content?: string;
  cardType?: string;
  data?: any;
}

export const MessageRenderer: React.FC<MessageRendererProps> = ({ 
  content, 
  textStyle = {},
  isStreaming = false,
  isUser = false 
}) => {
  const parseContentWithCards = (text: string): MessagePart[] => {
    const parts: MessagePart[] = [];
    
    // Regex patterns for detecting embedded cards
    const workoutCardRegex = /<workout-card type="(\w+)">(.*?)<\/workout-card>/gs;
    const supplementCardRegex = /<supplement-card type="(\w+)">(.*?)<\/supplement-card>/gs;
    
    let lastIndex = 0;
    let match;

    // Find all workout cards
    const allMatches: Array<{ match: RegExpExecArray; type: 'workout' | 'supplement' }> = [];
    
    // Reset regex state
    workoutCardRegex.lastIndex = 0;
    supplementCardRegex.lastIndex = 0;
    
    // Collect all workout card matches
    while ((match = workoutCardRegex.exec(text)) !== null) {
      allMatches.push({ match, type: 'workout' });
    }
    
    // Collect all supplement card matches
    while ((match = supplementCardRegex.exec(text)) !== null) {
      allMatches.push({ match, type: 'supplement' });
    }
    
    // Sort matches by position in text
    allMatches.sort((a, b) => a.match.index - b.match.index);
    
    // Process matches in order
    for (const { match, type } of allMatches) {
      // Add text before card
      if (match.index > lastIndex) {
        const textContent = text.slice(lastIndex, match.index).trim();
        if (textContent) {
          parts.push({
            type: 'text',
            content: textContent
          });
        }
      }
      
      // Add card component
      try {
        const cardData = JSON.parse(match[2]);
        parts.push({
          type: type === 'workout' ? 'workout-card' : 'supplement-card',
          cardType: match[1], // 'templates', 'programs', etc.
          data: cardData
        });
      } catch (error) {
        console.error('Error parsing card data:', error);
        // Add as text if JSON parsing fails
        parts.push({
          type: 'text',
          content: match[0]
        });
      }
      
      lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text
    if (lastIndex < text.length) {
      const remainingText = text.slice(lastIndex).trim();
      if (remainingText) {
        parts.push({
          type: 'text',
          content: remainingText
        });
      }
    }
    
    // If no cards found, return as single text part
    if (parts.length === 0) {
      parts.push({
        type: 'text',
        content: text
      });
    }
    
    return parts;
  };

  const renderPart = (part: MessagePart, index: number) => {
    switch (part.type) {
      case 'text':
        return (
          <View key={index}>
            <MarkdownText 
              content={part.content || ''}
              style={textStyle}
              isUser={isUser}
            />
            {isStreaming && index === parseContentWithCards(content).length - 1 && (
              <Text style={[styles.cursor, textStyle]}>|</Text>
            )}
          </View>
        );
      
      case 'workout-card':
        return (
          <WorkoutCard 
            key={index} 
            type={part.cardType!} 
            data={part.data} 
          />
        );
      
      case 'supplement-card':
        return (
          <SupplementCard 
            key={index} 
            type={part.cardType!} 
            data={part.data} 
          />
        );
      
      default:
        return (
          <Text key={index} style={[styles.messageText, textStyle]}>
            Unknown card type: {part.type}
          </Text>
        );
    }
  };

  const parts = parseContentWithCards(content);

  return (
    <View style={styles.container}>
      {parts.map((part, index) => renderPart(part, index))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Remove flex: 1 to prevent layout issues in message bubbles
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
    marginBottom: 4,
  },
  cursor: {
    opacity: 0.7,
    fontWeight: 'bold',
  },
});