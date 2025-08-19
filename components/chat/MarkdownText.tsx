import React from 'react';
import Markdown from 'react-native-markdown-display';
import { StyleSheet, TextStyle } from 'react-native';

interface MarkdownTextProps {
  content: string;
  style?: TextStyle;
  isUser?: boolean;
}

export const MarkdownText: React.FC<MarkdownTextProps> = ({ 
  content, 
  style = {},
  isUser = false 
}) => {
  // Create markdown styles based on whether it's user or AI message
  const markdownStyles = {
    // Body text styles
    body: {
      color: isUser ? '#FFFFFF' : '#000000',
      fontSize: 16,
      lineHeight: 20,
      ...style,
    },
    // Heading styles
    heading1: {
      color: isUser ? '#FFFFFF' : '#000000',
      fontSize: 20,
      fontWeight: 'bold' as const,
      marginVertical: 4,
    },
    heading2: {
      color: isUser ? '#FFFFFF' : '#000000',
      fontSize: 18,
      fontWeight: 'bold' as const,
      marginVertical: 4,
    },
    heading3: {
      color: isUser ? '#FFFFFF' : '#000000',
      fontSize: 16,
      fontWeight: 'bold' as const,
      marginVertical: 2,
    },
    // Emphasis styles
    strong: {
      fontWeight: 'bold' as const,
      color: isUser ? '#FFFFFF' : '#000000',
    },
    em: {
      fontStyle: 'italic' as const,
      color: isUser ? '#FFFFFF' : '#000000',
    },
    // Code styles
    code_inline: {
      backgroundColor: isUser ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
      color: isUser ? '#FFFFFF' : '#000000',
      fontSize: 14,
      fontFamily: 'monospace',
      paddingHorizontal: 4,
      paddingVertical: 2,
      borderRadius: 3,
    },
    code_block: {
      backgroundColor: isUser ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
      color: isUser ? '#FFFFFF' : '#000000',
      fontSize: 14,
      fontFamily: 'monospace',
      padding: 8,
      borderRadius: 6,
      marginVertical: 4,
    },
    fence: {
      backgroundColor: isUser ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
      color: isUser ? '#FFFFFF' : '#000000',
      fontSize: 14,
      fontFamily: 'monospace',
      padding: 8,
      borderRadius: 6,
      marginVertical: 4,
    },
    // List styles
    bullet_list: {
      marginVertical: 4,
    },
    ordered_list: {
      marginVertical: 4,
    },
    list_item: {
      color: isUser ? '#FFFFFF' : '#000000',
      marginVertical: 2,
    },
    // Link styles
    link: {
      color: isUser ? '#87CEEB' : '#007AFF',
      textDecorationLine: 'underline' as const,
    },
    // Quote styles
    blockquote: {
      backgroundColor: isUser ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
      borderLeftWidth: 4,
      borderLeftColor: isUser ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)',
      paddingLeft: 8,
      marginVertical: 4,
    },
    // Paragraph styles
    paragraph: {
      marginVertical: 2,
      color: isUser ? '#FFFFFF' : '#000000',
    },
  };

  return (
    <Markdown style={markdownStyles}>
      {content}
    </Markdown>
  );
};

const styles = StyleSheet.create({
  // Additional styles if needed
});