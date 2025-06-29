import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedView } from '@/components/Themed';

interface LogEntry {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  status: number;
  requestBody?: any;
  responseBody?: any;
}

const NetworkLogger: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);

  // This is a placeholder for a global log subscription
  // In a real app, this would subscribe to a global logging service
  useEffect(() => {
    const mockLogs: LogEntry[] = [
      { id: '1', timestamp: new Date().toISOString(), method: 'POST', url: '/api/auth/login', status: 200, requestBody: {email: 'test@example.com'}, responseBody: {token: '...'} },
      { id: '2', timestamp: new Date().toISOString(), method: 'GET', url: '/api/conversations', status: 200, responseBody: [{id: 'conv1', name: 'Chat'}] },
      { id: '3', timestamp: new Date().toISOString(), method: 'POST', url: '/api/messages', status: 201, requestBody: {text: 'Hello!'}, responseBody: {id: 'msg1', text: 'Hello!'} },
    ];
    setLogs(mockLogs);
  }, []);

  const renderLogItem = ({ item }: { item: LogEntry }) => (
    <TouchableOpacity onPress={() => setSelectedLog(item)}>
        <View style={[styles.logItem, item.status >= 400 ? styles.errorLog : styles.successLog]}>
            <Text style={styles.logText}><Text style={styles.bold}>{item.method}</Text> {item.url}</Text>
            <Text style={[styles.logText, styles.statusText]}>{item.status}</Text>
        </View>
    </TouchableOpacity>
  );

  if (!isOpen) {
    return (
      <TouchableOpacity style={styles.header} onPress={() => setIsOpen(true)}>
        <Ionicons name="wifi-outline" size={16} color="#888" />
        <Text style={styles.headerText}>Network Logs</Text>
      </TouchableOpacity>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <TouchableOpacity style={styles.header} onPress={() => setIsOpen(false)}>
        <Ionicons name="wifi" size={16} color="#fff" />
        <Text style={styles.headerText}>Network Logs</Text>
        <Ionicons name="chevron-down" size={16} color="#fff" style={styles.chevron} />
      </TouchableOpacity>
      
      <View style={styles.contentContainer}>
        <FlatList
          data={logs}
          renderItem={renderLogItem}
          keyExtractor={item => item.id}
          style={styles.logList}
        />
        {selectedLog && (
          <ScrollView style={styles.detailsView}>
            <Text style={styles.detailsTitle}>Request Details</Text>
            <Text style={styles.detailsText}>URL: {selectedLog.url}</Text>
            <Text style={styles.detailsText}>Method: {selectedLog.method}</Text>
            <Text style={styles.detailsText}>Status: {selectedLog.status}</Text>
            <Text style={styles.detailsText}>Timestamp: {selectedLog.timestamp}</Text>
            {selectedLog.requestBody && <Text style={styles.detailsText}>Request Body: {JSON.stringify(selectedLog.requestBody, null, 2)}</Text>}
            {selectedLog.responseBody && <Text style={styles.detailsText}>Response Body: {JSON.stringify(selectedLog.responseBody, null, 2)}</Text>}
          </ScrollView>
        )}
      </View>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '33%',
    backgroundColor: '#1C1C1E',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  header: {
    flexDirection: 'row',
    padding: 8,
    backgroundColor: '#2C2C2E',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerText: {
    color: '#fff',
    marginLeft: 8,
    fontWeight: 'bold',
  },
  chevron: {
      marginLeft: 'auto',
  },
  contentContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  logList: {
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: '#333',
  },
  detailsView: {
    flex: 2,
    padding: 8,
  },
  logItem: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  successLog: {
    backgroundColor: 'rgba(46, 204, 113, 0.1)',
  },
  errorLog: {
    backgroundColor: 'rgba(231, 76, 60, 0.1)',
  },
  logText: {
    color: '#fff',
    fontFamily: 'SpaceMono-Regular',
    fontSize: 12,
  },
  bold: {
      fontWeight: 'bold'
  },
  statusText: {
    fontWeight: 'bold',
  },
  detailsTitle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: '#fff',
      marginBottom: 8,
  },
  detailsText: {
      color: '#ddd',
      fontFamily: 'SpaceMono-Regular',
      fontSize: 12,
  }
});

export default NetworkLogger; 