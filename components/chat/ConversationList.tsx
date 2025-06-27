import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Conversation } from '@/types/chat';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import ConversationCard from './ConversationCard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '@/config';

interface ConversationListProps {
  activeConversationId?: string | null;
  onConversationSelect: (conversationId: string) => void;
}

export default function ConversationList({ 
  activeConversationId, 
  onConversationSelect 
}: ConversationListProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load conversations from API
  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      setIsLoading(true);
      const authToken = await AsyncStorage.getItem('authToken');
      
      if (!authToken) {
        console.log('No auth token found');
        setIsLoading(false);
        return;
      }

      const apiUrl = config.WEBSOCKET_URL.replace(/^ws/, 'http');
      const response = await fetch(`${apiUrl}/api/chat/conversations`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        const conversationData = data.data.map((conv: any) => ({
          ...conv,
          createdAt: new Date(conv.createdAt),
          lastMessageAt: new Date(conv.lastMessageAt),
        }));
        
        // Sort by lastMessageAt descending (most recent first)
        conversationData.sort((a: Conversation, b: Conversation) => 
          b.lastMessageAt.getTime() - a.lastMessageAt.getTime()
        );
        
        setConversations(conversationData);
      } else {
        console.error('Failed to load conversations:', response.status);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConversationPress = (conversationId: string) => {
    onConversationSelect(conversationId);
  };

  const renderConversation = ({ item }: { item: Conversation }) => (
    <ConversationCard
      conversation={item}
      isActive={item.id === activeConversationId}
      onPress={handleConversationPress}
    />
  );

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Conversations
        </Text>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: colors.tabIconDefault }]}>
            Loading conversations...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Conversations
      </Text>
      {conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.tabIconDefault }]}>
            No conversations yet
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversation}
          keyExtractor={(item) => item.id}
          style={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  list: {
    flex: 1,
    paddingTop: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
  },
  loadingText: {
    fontSize: 14,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
});