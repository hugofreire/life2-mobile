import { StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useState } from 'react';
import { Text as ThemedText, View as ThemedView } from '@/components/Themed';

export default function TestsScreen() {
  const [sanityResult, setSanityResult] = useState<string | null>(null);
  const [databaseResult, setDatabaseResult] = useState<string | null>(null);
  const [authResult, setAuthResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDatabaseLoading, setIsDatabaseLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const runSanityTest = async () => {
    setIsLoading(true);
    setSanityResult(null);
    
    try {
      // In web environment, we can access localhost API
      const apiUrl = Platform.OS === 'web' ? 'http://localhost:3001' : 'http://10.0.2.2:3001';
      const response = await fetch(`${apiUrl}/health`);
      
      if (response.ok) {
        setSanityResult('Valid ✅');
      } else {
        setSanityResult('Failed ❌');
      }
    } catch (error) {
      console.error('Sanity test error:', error);
      setSanityResult('Error ❌');
    } finally {
      setIsLoading(false);
    }
  };

  const runDatabaseTest = async () => {
    setIsDatabaseLoading(true);
    setDatabaseResult(null);
    
    try {
      const apiUrl = Platform.OS === 'web' ? 'http://localhost:3001' : 'http://10.0.2.2:3001';
      const response = await fetch(`${apiUrl}/health/database`);
      const data = await response.json();
      
      if (response.ok && data.success) {
        setDatabaseResult(`Valid ✅ (${data.stats.users} users, ${data.stats.messages} messages)`);
      } else {
        setDatabaseResult(`Failed ❌ (${data.error || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Database test error:', error);
      setDatabaseResult('Error ❌ (Connection failed)');
    } finally {
      setIsDatabaseLoading(false);
    }
  };

  const runAuthTest = async () => {
    setIsAuthLoading(true);
    setAuthResult(null);
    
    try {
      const apiUrl = Platform.OS === 'web' ? 'http://localhost:3001' : 'http://10.0.2.2:3001';
      
      // Test 1: Register a new user
      const registerData = {
        email: `test_${Date.now()}@life2.app`,
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User'
      };

      const registerResponse = await fetch(`${apiUrl}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registerData),
      });

      if (!registerResponse.ok) {
        const registerError = await registerResponse.json();
        setAuthResult(`Register Failed ❌ (${registerError.error?.message || 'Unknown error'})`);
        return;
      }

      const registerResult = await registerResponse.json();
      const { accessToken } = registerResult.data.tokens;

      // Test 2: Login with the same user
      const loginResponse = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: registerData.email,
          password: registerData.password,
        }),
      });

      if (!loginResponse.ok) {
        setAuthResult('Login Failed ❌');
        return;
      }

      // Test 3: Access protected route
      const meResponse = await fetch(`${apiUrl}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (meResponse.ok) {
        setAuthResult('Auth Complete ✅ (Register → Login → Protected Route)');
      } else {
        setAuthResult('Protected Route Failed ❌');
      }

    } catch (error) {
      console.error('Auth test error:', error);
      setAuthResult('Error ❌ (Connection failed)');
    } finally {
      setIsAuthLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText style={styles.title}>🧪 Test Suite</ThemedText>
        <ThemedText style={styles.subtitle}>Web-only testing interface</ThemedText>
        
        <ThemedView style={styles.testSection}>
          <ThemedText style={styles.sectionTitle}>API Tests</ThemedText>
          
          <ThemedView style={styles.testItem}>
            <ThemedText style={styles.testName}>Sanity Endpoint Check</ThemedText>
            <TouchableOpacity 
              style={[styles.button, isLoading && styles.buttonDisabled]} 
              onPress={runSanityTest}
              disabled={isLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isLoading ? 'Testing...' : 'Run Sanity Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {sanityResult && (
              <ThemedView style={styles.resultContainer}>
                <ThemedText style={styles.resultText}>{sanityResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={styles.testItem}>
            <ThemedText style={styles.testName}>Database Connection Check</ThemedText>
            <TouchableOpacity 
              style={[styles.button, isDatabaseLoading && styles.buttonDisabled]} 
              onPress={runDatabaseTest}
              disabled={isDatabaseLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isDatabaseLoading ? 'Testing...' : 'Run Database Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {databaseResult && (
              <ThemedView style={styles.resultContainer}>
                <ThemedText style={styles.resultText}>{databaseResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={styles.testItem}>
            <ThemedText style={styles.testName}>Authentication Flow Test</ThemedText>
            <TouchableOpacity 
              style={[styles.button, isAuthLoading && styles.buttonDisabled]} 
              onPress={runAuthTest}
              disabled={isAuthLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isAuthLoading ? 'Testing...' : 'Run Auth Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {authResult && (
              <ThemedView style={styles.resultContainer}>
                <ThemedText style={styles.resultText}>{authResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.infoSection}>
          <ThemedText style={styles.infoText}>
            📱 This page is only accessible via web browser at /tests
          </ThemedText>
          <ThemedText style={styles.infoText}>
            🚀 Mobile apps (iOS/Android) won't show this route
          </ThemedText>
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
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 30,
  },
  testSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  testItem: {
    backgroundColor: '#f5f5f5',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  testName: {
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonDisabled: {
    backgroundColor: '#cccccc',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  resultContainer: {
    backgroundColor: '#e8f5e8',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  resultText: {
    fontSize: 18,
    fontWeight: '600',
  },
  infoSection: {
    backgroundColor: '#f0f0f0', 
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
  },
  infoText: {
    fontSize: 14,
    opacity: 0.8,
    marginBottom: 8,
    textAlign: 'center',
  },
});