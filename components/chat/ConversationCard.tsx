import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { Conversation } from '@/types/chat';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

interface ConversationCardProps {
  conversation: Conversation;
  isActive?: boolean;
  onPress: (conversationId: string) => void;
}

export default function ConversationCard({ 
  conversation, 
  isActive = false, 
  onPress 
}: ConversationCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const handlePress = () => {
    onPress(conversation.id);
  };

  return (
    <TouchableOpacity 
      style={[
        styles.container,
        {
          backgroundColor: isActive ? colors.tint + '20' : 'transparent',
          borderLeftColor: isActive ? colors.tint : 'transparent',
        }
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <Text 
          style={[
            styles.title,
            { color: colors.text }
          ]}
          numberOfLines={1}
        >
          {conversation.title || 'Untitled Chat'}
        </Text>
        <Text 
          style={[
            styles.conversationId,
            { color: colors.tabIconDefault }
          ]}
          numberOfLines={1}
        >
          {conversation.id}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 8,
    marginVertical: 2,
    borderRadius: 8,
    borderLeftWidth: 3,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  conversationId: {
    fontSize: 12,
    fontFamily: 'Courier',
  },
});