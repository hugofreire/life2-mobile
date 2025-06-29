import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FallbackRendererProps {
  data: any;
  functionName?: string;
}

export const FallbackRenderer: React.FC<FallbackRendererProps> = ({ data, functionName }) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="code-outline" size={20} color="#666" />
        <Text style={styles.title}>
          {functionName ? `${functionName} Result` : 'AI Function Result'}
        </Text>
      </View>
      
      <ScrollView style={styles.jsonContainer} horizontal>
        <Text style={styles.jsonText}>
          {JSON.stringify(data, null, 2)}
        </Text>
      </ScrollView>
      
      <Text style={styles.helpText}>
        This function result doesn't have a custom renderer yet.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 12,
    marginVertical: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginLeft: 8,
  },
  jsonContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    padding: 8,
    maxHeight: 200,
    marginBottom: 8,
  },
  jsonText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#666',
  },
  helpText: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
});