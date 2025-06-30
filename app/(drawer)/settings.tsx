import { StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useState, useEffect } from 'react';
import { Text as ThemedText, View as ThemedView } from '@/components/Themed';
import { router } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { authService, User } from '@/services/authService';

export default function SettingsScreen() {
  const [showProfile, setShowProfile] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Load user data
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await authService.getUser();
      setUser(userData);
    } catch (error) {
      console.error('Failed to load user data:', error);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await authService.logout();
              console.log('✅ User logged out successfully');
              
              // Navigate to login screen
              router.replace('/auth/login');
            } catch (error) {
              console.error('❌ Logout failed:', error);
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
        },
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText style={styles.title}>Settings</ThemedText>
        
        <ThemedView style={styles.settingsList}>
          <TouchableOpacity 
            style={styles.settingItem} 
            onPress={() => setShowProfile(!showProfile)}
          >
            <ThemedText style={styles.settingText}>Profile</ThemedText>
            <ThemedText style={styles.arrow}>{showProfile ? '▼' : '▶'}</ThemedText>
          </TouchableOpacity>
          
          {showProfile && (
            <ThemedView style={styles.profileContent}>
              <ThemedView style={styles.card}>
                <ThemedText style={styles.cardTitle}>User Information</ThemedText>
                <ThemedText style={styles.cardText}>
                  Name: {user?.firstName && user?.lastName 
                    ? `${user.firstName} ${user.lastName}` 
                    : user?.name || 'N/A'}
                </ThemedText>
                <ThemedText style={styles.cardText}>Email: {user?.email || 'N/A'}</ThemedText>
                <ThemedText style={styles.cardText}>ID: {user?.id?.substring(0, 8) || 'N/A'}...</ThemedText>
              </ThemedView>

              <ThemedView style={styles.card}>
                <ThemedText style={styles.cardTitle}>Statistics</ThemedText>
                <ThemedText style={styles.cardText}>Chat messages: 142</ThemedText>
                <ThemedText style={styles.cardText}>Pillars completed: 8</ThemedText>
                <ThemedText style={styles.cardText}>Streak: 12 days</ThemedText>
              </ThemedView>
            </ThemedView>
          )}

          <TouchableOpacity 
            style={styles.settingItem} 
            onPress={() => router.push('/(drawer)/tests')}
          >
            <ThemedView style={styles.settingRow}>
              <FontAwesome name="flask" size={20} color="#007AFF" style={styles.settingIcon} />
              <ThemedText style={styles.settingText}>Tests</ThemedText>
            </ThemedView>
            <ThemedText style={styles.arrow}>▶</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <ThemedText style={styles.logoutText}>🚪 Logout</ThemedText>
          </TouchableOpacity>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  settingsList: {
    marginTop: 10,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginBottom: 8,
  },
  settingText: {
    fontSize: 18,
    fontWeight: '500',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingIcon: {
    marginRight: 12,
  },
  arrow: {
    fontSize: 16,
    opacity: 0.6,
  },
  profileContent: {
    marginLeft: 16,
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  cardText: {
    fontSize: 16,
    marginBottom: 8,
    opacity: 0.8,
  },
  logoutButton: {
    backgroundColor: '#ff4444',
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'center',
  },
  logoutText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
