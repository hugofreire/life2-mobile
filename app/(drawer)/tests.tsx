import { StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useState } from 'react';
import { Text as ThemedText, View as ThemedView, useThemeColor } from '@/components/Themed';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io } from 'socket.io-client';
import { config } from '@/config';
import * as FileSystem from 'expo-file-system';
import { Asset } from 'expo-asset';
import { router } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';

// Conditional import for HealthKit (iOS only)
let HealthKit: any = null;
let healthKitError: string | null = null;
if (Platform.OS === 'ios') {
  try {
    HealthKit = require('expo-health-kit');
  } catch (error) {
    console.warn('HealthKit not available:', error);
    healthKitError = error.message || 'Unknown import error';
  }
}

// Conditional import for DocumentPicker (native only)
let DocumentPicker: any = null;
let documentPickerError: string | null = null;
if (Platform.OS !== 'web') {
  try {
    DocumentPicker = require('expo-document-picker');
  } catch (error) {
    console.warn('DocumentPicker not available:', error);
    documentPickerError = error.message || 'Unknown import error';
  }
}

export default function TestsScreen() {
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');
  
  const [sanityResult, setSanityResult] = useState<string | null>(null);
  const [databaseResult, setDatabaseResult] = useState<string | null>(null);
  const [authResult, setAuthResult] = useState<string | null>(null);
  const [websocketResult, setWebsocketResult] = useState<string | null>(null);
  const [openaiResult, setOpenaiResult] = useState<string | null>(null);
  const [geminiResult, setGeminiResult] = useState<string | null>(null);
  const [healthKitResult, setHealthKitResult] = useState<string | null>(null);
  const [conversationResult, setConversationResult] = useState<string | null>(null);
  const [exerciseApiResult, setExerciseApiResult] = useState<string | null>(null);
  const [workoutProgramResult, setWorkoutProgramResult] = useState<string | null>(null);
  const [workoutSessionResult, setWorkoutSessionResult] = useState<string | null>(null);
  // NEW: Analytics test states
  const [workoutProgressResult, setWorkoutProgressResult] = useState<string | null>(null);
  const [workoutSummaryResult, setWorkoutSummaryResult] = useState<string | null>(null);
  const [workoutHistoryResult, setWorkoutHistoryResult] = useState<string | null>(null);
  const [workoutUserLoginResult, setWorkoutUserLoginResult] = useState<string | null>(null);
  const [imageChatResult, setImageChatResult] = useState<string | null>(null);
  const [filePickerResult, setFilePickerResult] = useState<string | null>(null);
  const [supplementResult, setSupplementResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isImageChatLoading, setIsImageChatLoading] = useState(false);
  const [isFilePickerLoading, setIsFilePickerLoading] = useState(false);
  const [isDatabaseLoading, setIsDatabaseLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isWebsocketLoading, setIsWebsocketLoading] = useState(false);
  const [isOpenaiLoading, setIsOpenaiLoading] = useState(false);
  const [isGeminiLoading, setIsGeminiLoading] = useState(false);
  const [isHealthKitLoading, setIsHealthKitLoading] = useState(false);
  const [isConversationLoading, setIsConversationLoading] = useState(false);
  const [isExerciseApiLoading, setIsExerciseApiLoading] = useState(false);
  const [isWorkoutProgramLoading, setIsWorkoutProgramLoading] = useState(false);
  const [isWorkoutSessionLoading, setIsWorkoutSessionLoading] = useState(false);
  // NEW: Analytics loading states
  const [isWorkoutProgressLoading, setIsWorkoutProgressLoading] = useState(false);
  const [isWorkoutSummaryLoading, setIsWorkoutSummaryLoading] = useState(false);
  const [isWorkoutHistoryLoading, setIsWorkoutHistoryLoading] = useState(false);
  const [isWorkoutUserLoginLoading, setIsWorkoutUserLoginLoading] = useState(false);
  const [isSupplementLoading, setIsSupplementLoading] = useState(false);
  
  // Store the created conversation ID for other tests
  const [conversationId, setConversationId] = useState<string | null>(null);

  // Load test image from assets using expo-file-system
  const getTestImageBase64 = async (): Promise<string> => {
    try {
      // Use require to get asset path (works in Expo/React Native)
      const asset = require('../../assets/images/hugo.jpg');
      
      // For web environment, we can use FileSystem.readAsStringAsync
      if (Platform.OS === 'web') {
        // In web environment, we need to use fetch to load the asset
        const response = await fetch(asset);
        const blob = await response.blob();
        
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            // Remove the data URL prefix to get just the base64 string
            const base64 = result.split(',')[1];
            resolve(base64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        // For native platforms, use FileSystem
        const base64 = await FileSystem.readAsStringAsync(asset, {
          encoding: FileSystem.EncodingType.Base64,
        });
        return base64;
      }
    } catch (error) {
      console.error('Failed to load image from assets:', error);
      // Fallback to hardcoded base64 if asset loading fails
      return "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";
    }
  };

  const runSanityTest = async () => {
    setIsLoading(true);
    setSanityResult(null);
    
    try {
      // In web environment, we can access localhost API
      const apiUrl = config.API_URL;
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
      const apiUrl = config.API_URL;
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
      const apiUrl = config.API_URL;
      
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
        // Save the token for WebSocket connections
        await AsyncStorage.setItem('authToken', accessToken);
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

  const runWorkoutUserLogin = async () => {
    setIsWorkoutUserLoginLoading(true);
    setWorkoutUserLoginResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Login with workout user credentials
      const loginResponse = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'workout@test.com',
          password: 'Password123!',
        }),
      });

      if (!loginResponse.ok) {
        const loginError = await loginResponse.json();
        setWorkoutUserLoginResult(`Login Failed ❌ (${loginError.error?.message || 'Unknown error'})`);
        return;
      }

      const loginResult = await loginResponse.json();
      const { accessToken } = loginResult.data.tokens;

      // Test protected route access
      const meResponse = await fetch(`${apiUrl}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (meResponse.ok) {
        // Save the token for other API calls
        await AsyncStorage.setItem('authToken', accessToken);
        setWorkoutUserLoginResult('Workout User Login ✅ (Access to workout program data)');
      } else {
        setWorkoutUserLoginResult('Protected Route Failed ❌');
      }

    } catch (error) {
      console.error('Workout user login error:', error);
      setWorkoutUserLoginResult('Error ❌ (Connection failed)');
    } finally {
      setIsWorkoutUserLoginLoading(false);
    }
  };

  const runWebSocketTest = async () => {
    setIsWebsocketLoading(true);
    setWebsocketResult(null);
    
    try {
      // Get auth token first
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        setWebsocketResult('Auth Required ❌ (Run Auth Test first)');
        return;
      }

      const socketUrl = config.API_URL;
      
      // Test Socket.IO connection
      const socket = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling']
      });

      let connectionResult = '';
      let connectedReceived = false;
      let messageReceived = false;

      const testPromise = new Promise<string>((resolve) => {
        const timeout = setTimeout(() => {
          socket.disconnect();
          resolve('Timeout ❌ (No response after 10s)');
        }, 10000);

        socket.on('connect', () => {
          console.log('📡 Socket.IO connected');
          connectionResult += 'Connected → ';
        });

        socket.on('connected', (data) => {
          console.log('📨 Connected event:', data);
          connectedReceived = true;
          connectionResult += 'Authenticated → ';
          
          // Send test message using stream-message event (use created conversation or fallback)
          const testConversationId = conversationId || 'test-conversation';
          socket.emit('stream-message', {
            message: 'Socket.IO test message',
            conversationId: testConversationId
          });
        });

        socket.on('chat-stream', (data) => {
          console.log('📨 Chat stream:', data);
          if (data.type === 'token' || data.type === 'complete') {
            messageReceived = true;
            connectionResult += 'Message Exchange ✅';
            clearTimeout(timeout);
            socket.disconnect();
            resolve(connectionResult);
          }
        });

        socket.on('connect_error', (error) => {
          console.error('📡 Socket.IO connect error:', error);
          clearTimeout(timeout);
          resolve('Connection Error ❌');
        });

        socket.on('disconnect', (reason) => {
          console.log('📡 Socket.IO disconnected:', reason);
          clearTimeout(timeout);
          if (!connectedReceived) {
            resolve('Connection Failed ❌ (Auth failed)');
          } else if (connectedReceived && !messageReceived) {
            resolve(connectionResult + 'No Message Response ⚠️');
          }
        });

        socket.on('error', (error) => {
          console.error('📡 Socket.IO error:', error);
          clearTimeout(timeout);
          resolve(`Error ❌ (${error.message || 'Unknown error'})`);
        });
      });

      const result = await testPromise;
      setWebsocketResult(result);

    } catch (error) {
      console.error('Socket.IO test error:', error);
      setWebsocketResult('Error ❌ (Test failed)');
    } finally {
      setIsWebsocketLoading(false);
    }
  };

  const runConversationTest = async () => {
    setIsConversationLoading(true);
    setConversationResult(null);
    
    try {
      // Get auth token first
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        setConversationResult('Auth Required ❌ (Run Auth Test first)');
        return;
      }

      const apiUrl = config.API_URL;
      
      // Create a new conversation
      const response = await fetch(`${apiUrl}/api/chat/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: 'Test Conversation for WebSocket'
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const newConversationId = data.data.id;
        setConversationId(newConversationId);
        setConversationResult(`Conversation Created ✅ (ID: ${newConversationId.substring(0, 8)}...)`);
      } else {
        const errorData = await response.json();
        setConversationResult(`Failed ❌ (${errorData.error || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Conversation test error:', error);
      setConversationResult('Error ❌ (Connection failed)');
    } finally {
      setIsConversationLoading(false);
    }
  };

  const runOpenAITest = async () => {
    setIsOpenaiLoading(true);
    setOpenaiResult(null);
    
    try {
      const apiUrl = config.API_URL;
      const response = await fetch(`${apiUrl}/health/openai`);
      const data = await response.json();
      
      if (response.ok && data.success) {
        setOpenaiResult(`OpenAI Connected ✅ (${data.test.responseLength} chars response)`);
      } else {
        setOpenaiResult(`OpenAI Failed ❌ (${data.error || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('OpenAI test error:', error);
      setOpenaiResult('Error ❌ (Connection failed)');
    } finally {
      setIsOpenaiLoading(false);
    }
  };

  const runGeminiTest = async () => {
    setIsGeminiLoading(true);
    setGeminiResult(null);
    
    try {
      const apiUrl = config.API_URL;
      const response = await fetch(`${apiUrl}/health/gemini`);
      const data = await response.json();
      
      if (response.ok && data.success) {
        setGeminiResult(`Gemini Connected ✅ (${data.test.responseLength} chars response)`);
      } else {
        setGeminiResult(`Gemini Failed ❌ (${data.error || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Gemini test error:', error);
      setGeminiResult('Error ❌ (Connection failed)');
    } finally {
      setIsGeminiLoading(false);
    }
  };

  const runHealthKitTest = async () => {
    setIsHealthKitLoading(true);
    setHealthKitResult(null);
    
    try {
      // Check if HealthKit is available (iOS only)
      if (Platform.OS !== 'ios') {
        setHealthKitResult('HealthKit iOS Only ⚠️ (Android/Web not supported)');
        return;
      }

      if (!HealthKit) {
        if (healthKitError) {
          setHealthKitResult(`HealthKit Module Error ❌ (${healthKitError})`);
        } else {
          setHealthKitResult('HealthKit Module Not Found ❌ (Requires dev build, not Expo Go)');
        }
        return;
      }

      // Check if HealthKit is available on this device
      const isAvailable = await HealthKit.isHealthKitAvailableAsync();
      if (!isAvailable) {
        setHealthKitResult('HealthKit Not Available ❌ (Device not supported)');
        return;
      }

      // Request permissions for sleep data
      const permissions = {
        read: [HealthKit.HealthKitCategoryTypeIdentifier.sleepAnalysis],
        write: [] // We're only reading for this test
      };

      const { granted } = await HealthKit.requestAuthorizationAsync(permissions);
      if (!granted) {
        setHealthKitResult('Permission Denied ❌ (User denied access)');
        return;
      }

      // Query sleep data from the last 7 days
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 7);

      const sleepSamples = await HealthKit.queryCategorySamplesAsync({
        sampleType: HealthKit.HealthKitCategoryTypeIdentifier.sleepAnalysis,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 10,
        ascending: false
      });

      if (sleepSamples && sleepSamples.length > 0) {
        const totalSamples = sleepSamples.length;
        const latestSample = sleepSamples[0];
        const duration = new Date(latestSample.endDate).getTime() - new Date(latestSample.startDate).getTime();
        const hours = Math.round(duration / (1000 * 60 * 60) * 10) / 10;
        
        setHealthKitResult(`HealthKit Sleep Data ✅ (${totalSamples} samples, latest: ${hours}h)`);
      } else {
        setHealthKitResult('HealthKit Connected ✅ (No sleep data found in last 7 days)');
      }
    } catch (error) {
      console.error('HealthKit test error:', error);
      setHealthKitResult(`HealthKit Error ❌ (${error.message || 'Unknown error'})`);
    } finally {
      setIsHealthKitLoading(false);
    }
  };

  const runExerciseApiTest = async () => {
    setIsExerciseApiLoading(true);
    setExerciseApiResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        setExerciseApiResult('Exercise API Failed ❌ (No auth token - run auth test first)');
        return;
      }
      
      // Test exercise library endpoint
      const response = await fetch(`${apiUrl}/api/exercises?limit=5`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        const exercises = data.data || data;
        setExerciseApiResult(`Exercise API Connected ✅ (${exercises.length} exercises loaded)`);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setExerciseApiResult(`Exercise API Failed ❌ (${response.status}: ${errorData.message || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Exercise API test error:', error);
      setExerciseApiResult('Exercise API Error ❌ (Connection failed)');
    } finally {
      setIsExerciseApiLoading(false);
    }
  };

  const runWorkoutProgramTest = async () => {
    setIsWorkoutProgramLoading(true);
    setWorkoutProgramResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        setWorkoutProgramResult('Workout Program Failed ❌ (No auth token - run auth test first)');
        return;
      }
      
      // Test workout programs endpoint
      const response = await fetch(`${apiUrl}/api/workout-programs`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        const programs = data.data || data;
        const activeProgram = programs.find((p: any) => p.isActive);
        
        if (activeProgram) {
          setWorkoutProgramResult(`Workout Program ✅ (Active: "${activeProgram.name}")`);
        } else {
          setWorkoutProgramResult(`Workout Program ✅ (${programs.length} programs, none active)`);
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        setWorkoutProgramResult(`Workout Program Failed ❌ (${response.status}: ${errorData.message || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Workout Program test error:', error);
      setWorkoutProgramResult('Workout Program Error ❌ (Connection failed)');
    } finally {
      setIsWorkoutProgramLoading(false);
    }
  };

  const runWorkoutSessionTest = async () => {
    setIsWorkoutSessionLoading(true);
    setWorkoutSessionResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        setWorkoutSessionResult('Workout Session Failed ❌ (No auth token - run auth test first)');
        return;
      }
      
      // Test creating a workout session
      const createResponse = await fetch(`${apiUrl}/api/workout-sessions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: 'Test Workout Session',
          notes: 'Created by API test'
        })
      });
      
      if (createResponse.ok) {
        const sessionData = await createResponse.json();
        const session = sessionData.data || sessionData;
        
        // Test getting the session back
        const getResponse = await fetch(`${apiUrl}/api/workout-sessions/${session.id}`, {
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (getResponse.ok) {
          setWorkoutSessionResult(`Workout Session ✅ (Created & retrieved "${session.name}")`);
        } else {
          setWorkoutSessionResult('Workout Session ⚠️ (Created but failed to retrieve)');
        }
      } else {
        const errorData = await createResponse.json().catch(() => ({}));
        setWorkoutSessionResult(`Workout Session Failed ❌ (${createResponse.status}: ${errorData.message || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Workout Session test error:', error);
      setWorkoutSessionResult('Workout Session Error ❌ (Connection failed)');
    } finally {
      setIsWorkoutSessionLoading(false);
    }
  };

  // ============================================================================
  // NEW ANALYTICS TEST FUNCTIONS (Task 9 Integration)
  // ============================================================================

  const runWorkoutProgressTest = async () => {
    setIsWorkoutProgressLoading(true);
    setWorkoutProgressResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        setWorkoutProgressResult('Progress Test Failed ❌ (No auth token - run auth test first)');
        return;
      }
      
      // First get any workout session to test progress
      const sessionsResponse = await fetch(`${apiUrl}/api/workout-sessions?limit=1`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!sessionsResponse.ok) {
        setWorkoutProgressResult('Progress Test Failed ❌ (No workout sessions found)');
        return;
      }
      
      const sessionsData = await sessionsResponse.json();
      const sessions = sessionsData.data || sessionsData;
      
      if (!sessions || sessions.length === 0) {
        setWorkoutProgressResult('Progress Test ⚠️ (No workout sessions - create one first)');
        return;
      }
      
      const sessionId = sessions[0].id;
      const sessionStatus = sessions[0].status;
      const sessionName = sessions[0].name;
      
      // Test progress endpoint
      const progressResponse = await fetch(`${apiUrl}/api/workout-sessions/${sessionId}/progress`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (progressResponse.ok) {
        const progressData = await progressResponse.json();
        const progress = progressData.data?.progress || progressData.progress || {};
        setWorkoutProgressResult(`Progress Analytics ✅ (${progress.completionPercentage || 'NaN'}% complete, ${progress.completedSets || 'undefined'}/${progress.totalSets || 'undefined'} sets) - Session: ${sessionName} (${sessionStatus}) - FULL ID: ${sessionId}`);
      } else {
        const errorData = await progressResponse.json().catch(() => ({}));
        setWorkoutProgressResult(`Progress Test Failed ❌ (${progressResponse.status}: ${errorData.message || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Workout Progress test error:', error);
      setWorkoutProgressResult('Progress Test Error ❌ (Connection failed)');
    } finally {
      setIsWorkoutProgressLoading(false);
    }
  };

  const runWorkoutSummaryTest = async () => {
    setIsWorkoutSummaryLoading(true);
    setWorkoutSummaryResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        setWorkoutSummaryResult('Summary Test Failed ❌ (No auth token - run auth test first)');
        return;
      }
      
      // Get completed workout sessions
      const sessionsResponse = await fetch(`${apiUrl}/api/workout-sessions?status=COMPLETED&limit=1`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!sessionsResponse.ok) {
        setWorkoutSummaryResult('Summary Test Failed ❌ (No completed workouts found)');
        return;
      }
      
      const sessionsData = await sessionsResponse.json();
      const sessions = sessionsData.data || sessionsData;
      
      if (!sessions || sessions.length === 0) {
        setWorkoutSummaryResult('Summary Test ⚠️ (No completed workouts - complete one first)');
        return;
      }
      
      const sessionId = sessions[0].id;
      
      // Test summary endpoint
      const summaryResponse = await fetch(`${apiUrl}/api/workout-sessions/${sessionId}/summary`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json();
        const summary = summaryData.data || summaryData;
        setWorkoutSummaryResult(`Workout Summary ✅ (${summary.duration}min, ${summary.totalVolume}kg volume, ${Math.round(summary.plannedVsActual.adherencePercentage)}% adherence)`);
      } else {
        const errorData = await summaryResponse.json().catch(() => ({}));
        setWorkoutSummaryResult(`Summary Test Failed ❌ (${summaryResponse.status}: ${errorData.message || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Workout Summary test error:', error);
      setWorkoutSummaryResult('Summary Test Error ❌ (Connection failed)');
    } finally {
      setIsWorkoutSummaryLoading(false);
    }
  };

  const runWorkoutHistoryTest = async () => {
    setIsWorkoutHistoryLoading(true);
    setWorkoutHistoryResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        setWorkoutHistoryResult('History Test Failed ❌ (No auth token - run auth test first)');
        return;
      }
      
      // Calculate date range (last 30 days)
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      // Test history endpoint with filters
      const historyResponse = await fetch(`${apiUrl}/api/workout-sessions?dateFrom=${startDate}&dateTo=${endDate}&limit=10`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        const sessions = historyData.data || historyData;
        const completedSessions = sessions.filter((s: any) => s.status === 'COMPLETED');
        setWorkoutHistoryResult(`Workout History ✅ (${sessions.length} total sessions, ${completedSessions.length} completed in last 30 days)`);
      } else {
        const errorData = await historyResponse.json().catch(() => ({}));
        setWorkoutHistoryResult(`History Test Failed ❌ (${historyResponse.status}: ${errorData.message || 'Unknown error'})`);
      }
    } catch (error) {
      console.error('Workout History test error:', error);
      setWorkoutHistoryResult('History Test Error ❌ (Connection failed)');
    } finally {
      setIsWorkoutHistoryLoading(false);
    }
  };

  const runImageChatTest = async () => {
    setIsImageChatLoading(true);
    setImageChatResult(null);
    
    try {
      // Get auth token first
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        setImageChatResult('Auth Required ❌ (Run Auth Test first)');
        return;
      }

      const apiUrl = config.API_URL;
      
      // Create a new conversation for image analysis
      const conversationResponse = await fetch(`${apiUrl}/api/chat/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: 'Image OCR Test Conversation'
        }),
      });

      if (!conversationResponse.ok) {
        setImageChatResult('Failed to create conversation ❌');
        return;
      }

      const conversationData = await conversationResponse.json();
      const newConversationId = conversationData.data.id;

      // Connect to WebSocket for streaming
      const socketUrl = config.API_URL;
      const socket = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling']
      });

      let responseReceived = false;
      let fullResponse = '';

      const testPromise = new Promise<string>((resolve) => {
        const timeout = setTimeout(() => {
          socket.disconnect();
          resolve('Timeout ❌ (No response after 15s)');
        }, 15000);

        socket.on('connect', () => {
          console.log('📡 Image Chat Socket connected');
          
          // Join the conversation
          socket.emit('join-conversation', {
            conversationId: newConversationId
          });
        });

        socket.on('conversation-joined', async () => {
          console.log('📡 Joined conversation, loading and sending image...');
          
          try {
            // Load the test image from assets (now async)
            const base64Image = await getTestImageBase64();
            console.log('📸 Image loaded, base64 length:', base64Image.length, 'chars');
            
            // Send image via WebSocket with OCR request
            socket.emit('stream-message', {
              conversationId: newConversationId,
              message: 'Please analyze this image and tell me what text you can see. What name is written in the image?',
              images: [{
                base64: base64Image,
                mimeType: 'image/jpeg'
              }]
            });
          } catch (error) {
            console.error('❌ Failed to load test image:', error);
            clearTimeout(timeout);
            socket.disconnect();
            resolve('Image Load Error ❌ (Failed to load test image)');
          }
        });

        socket.on('chat-stream', (data) => {
          console.log('📨 Image Chat stream:', data);
          
          if (data.type === 'token' && data.content) {
            responseReceived = true;
            fullResponse += data.content;
            console.log('📄 Token received:', data.content);
          } else if (data.type === 'complete') {
            responseReceived = true;
            // Use the complete response content, not the accumulated tokens
            const finalResponse = data.content || fullResponse;
            clearTimeout(timeout);
            socket.disconnect();
            
            // Analyze response for OCR success - specifically look for "HUGO"
            const responseLength = finalResponse.trim().length;
            const hasHugo = finalResponse.toLowerCase().includes('hugo');
            const hasTextAnalysis = finalResponse.toLowerCase().includes('text') || 
                                   finalResponse.toLowerCase().includes('read') ||
                                   finalResponse.toLowerCase().includes('name') ||
                                   finalResponse.toLowerCase().includes('handwritten');
            
            if (hasHugo) {
              resolve(`🎯 Image OCR SUCCESS ✅ ("Hugo" detected! ${responseLength} chars)`);
            } else if (responseLength > 15 && hasTextAnalysis) {
              resolve(`Image OCR Partial ⚠️ (${responseLength} chars, no "Hugo" found: "${finalResponse.substring(0, 80)}...")`);
            } else {
              resolve(`Image OCR Failed ❌ (${responseLength} chars: "${finalResponse.substring(0, 50)}...")`);
            }
          } else if (data.type === 'error') {
            clearTimeout(timeout);
            socket.disconnect();
            resolve(`Image Chat Error ❌ (${data.error})`);
          }
        });

        socket.on('connect_error', (error) => {
          console.error('📡 Image Chat Socket error:', error);
          clearTimeout(timeout);
          resolve('Connection Error ❌');
        });

        socket.on('error', (error) => {
          console.error('📡 Image Chat Socket error:', error);
          clearTimeout(timeout);
          resolve(`Socket Error ❌ (${error.message || 'Unknown error'})`);
        });
      });

      const result = await testPromise;
      setImageChatResult(result);

    } catch (error) {
      console.error('Image Chat test error:', error);
      setImageChatResult('Error ❌ (Test failed)');
    } finally {
      setIsImageChatLoading(false);
    }
  };

  const runFilePickerTest = async () => {
    setIsFilePickerLoading(true);
    setFilePickerResult(null);
    
    try {
      if (Platform.OS === 'web') {
        // Web platform: Use HTML5 File API
        console.log('🌐 Testing web file picker...');
        
        const fileSelected = await new Promise<boolean>((resolve) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '*/*'; // Accept all file types
          input.style.display = 'none';
          
          input.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (file) {
              console.log('📁 Web file selected:', {
                name: file.name,
                size: file.size,
                type: file.type,
                lastModified: new Date(file.lastModified)
              });
              setFilePickerResult(`Web File Selected ✅\nName: ${file.name}\nSize: ${file.size} bytes\nType: ${file.type}\nPath: ${file.name}`);
              resolve(true);
            } else {
              setFilePickerResult('No file selected ❌');
              resolve(false);
            }
            
            // Clean up
            if (document.body.contains(input)) {
              document.body.removeChild(input);
            }
          };
          
          input.oncancel = () => {
            setFilePickerResult('File selection cancelled ❌');
            resolve(false);
            
            // Clean up
            if (document.body.contains(input)) {
              document.body.removeChild(input);
            }
          };
          
          // Trigger file picker
          document.body.appendChild(input);
          setTimeout(() => {
            input.click();
          }, 10);
        });
        
      } else {
        // iOS/Android: Use expo-document-picker
        console.log('📱 Testing native file picker...');
        
        if (!DocumentPicker) {
          setFilePickerResult(`DocumentPicker Not Available ❌\n${documentPickerError || 'expo-document-picker not installed'}`);
          return;
        }
        
        const result = await DocumentPicker.getDocumentAsync({
          type: '*/*',
          copyToCacheDirectory: true,
        });
        
        if (!result.canceled && result.assets && result.assets.length > 0) {
          const file = result.assets[0];
          console.log('📁 Native file selected:', {
            name: file.name,
            size: file.size,
            uri: file.uri,
            mimeType: file.mimeType
          });
          
          setFilePickerResult(`Native File Selected ✅\nName: ${file.name}\nSize: ${file.size} bytes\nType: ${file.mimeType || 'unknown'}\nPath: ${file.uri}`);
        } else {
          setFilePickerResult('No file selected or operation cancelled ❌');
        }
      }
      
    } catch (error) {
      console.error('File picker test error:', error);
      setFilePickerResult(`File Picker Error ❌\n${error.message || 'Unknown error'}`);
    } finally {
      setIsFilePickerLoading(false);
    }
  };

  const runSupplementTest = async () => {
    setIsSupplementLoading(true);
    setSupplementResult(null);
    
    try {
      const apiUrl = config.API_URL;
      
      // Get auth token - check both keys used in the app
      const authToken = await AsyncStorage.getItem('authToken');
      const accessToken = await AsyncStorage.getItem('access_token');
      const tokenToUse = authToken || accessToken;
      
      console.log('🔑 Auth token check:');
      console.log('  - authToken:', !!authToken, authToken ? `${authToken.substring(0, 20)}...` : 'null');
      console.log('  - access_token:', !!accessToken, accessToken ? `${accessToken.substring(0, 20)}...` : 'null');
      console.log('  - using:', tokenToUse ? 'authToken' : 'access_token');
      
      if (!tokenToUse) {
        setSupplementResult('Supplement API Failed ❌ (No auth token - run auth test first)');
        return;
      }
      
      // Also save to the key the supplement API expects
      if (authToken && !accessToken) {
        await AsyncStorage.setItem('access_token', authToken);
        console.log('🔄 Copied authToken to access_token for supplement API compatibility');
      }
      
      // Test supplement endpoint
      const response = await fetch(`${apiUrl}/api/supplements?activeOnly=true`, {
        headers: {
          'Authorization': `Bearer ${tokenToUse}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📡 Supplement API response:', response.status, response.statusText);
      
      if (response.ok) {
        const data = await response.json();
        const supplements = data.data || data;
        console.log('📊 Supplement data:', supplements);
        setSupplementResult(`Supplement API ✅ (${Array.isArray(supplements) ? supplements.length : 0} supplements found)`);
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Supplement API error:', errorData);
        setSupplementResult(`Supplement API Failed ❌ (${response.status}: ${errorData.message || response.statusText})`);
      }
    } catch (error) {
      console.error('Supplement API test error:', error);
      setSupplementResult(`Supplement API Error ❌ (${error.message || 'Connection failed'})`);
    } finally {
      setIsSupplementLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText style={styles.title}>🧪 Test Suite</ThemedText>
        <ThemedText style={styles.subtitle}>
          {Platform.OS === 'web' ? 'Web testing interface' : 'Mobile testing interface'}
        </ThemedText>

        {/* Navigation Buttons */}
        <ThemedView style={styles.navigationContainer}>
          <TouchableOpacity
            style={[styles.navButton, { borderColor: tintColor }]}
            onPress={() => router.push('/(drawer)/tests')}
          >
            <FontAwesome name="flask" size={20} color={tintColor} />
            <ThemedText style={[styles.navButtonText, { color: tintColor }]}>Tests</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.navButton, { borderColor: tintColor }]}
            onPress={() => router.push('/(drawer)/photogallery')}
          >
            <FontAwesome name="photo" size={20} color={tintColor} />
            <ThemedText style={[styles.navButtonText, { color: tintColor }]}>Photo Gallery</ThemedText>
          </TouchableOpacity>
        </ThemedView>
        
        <ThemedView style={styles.testSection}>
          <ThemedText style={styles.sectionTitle}>API Tests</ThemedText>
          
          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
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
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{sanityResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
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
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{databaseResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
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
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{authResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Workout User Login</ThemedText>
            <ThemedText style={styles.infoText}>
              🏋️ Login as workout@test.com to access workout program data
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isWorkoutUserLoginLoading && styles.buttonDisabled]} 
              onPress={runWorkoutUserLogin}
              disabled={isWorkoutUserLoginLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isWorkoutUserLoginLoading ? 'Logging in...' : 'Login as Workout User'}
              </ThemedText>
            </TouchableOpacity>
            
            {workoutUserLoginResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{workoutUserLoginResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Create Conversation Test</ThemedText>
            <TouchableOpacity 
              style={[styles.button, isConversationLoading && styles.buttonDisabled]} 
              onPress={runConversationTest}
              disabled={isConversationLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isConversationLoading ? 'Creating...' : 'Create Conversation'}
              </ThemedText>
            </TouchableOpacity>
            
            {conversationResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{conversationResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>WebSocket Connection Test</ThemedText>
            <TouchableOpacity 
              style={[styles.button, isWebsocketLoading && styles.buttonDisabled]} 
              onPress={runWebSocketTest}
              disabled={isWebsocketLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isWebsocketLoading ? 'Testing...' : 'Run WebSocket Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {websocketResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{websocketResult}</ThemedText>
              </ThemedView>
            )}
            
            {conversationId && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: '#e0f7fa', marginTop: 8 }]}>
                <ThemedText style={[styles.resultText, { fontSize: 14 }]}>
                  💡 Using conversation: {conversationId.substring(0, 8)}...
                </ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>OpenAI Service Test</ThemedText>
            <TouchableOpacity 
              style={[styles.button, isOpenaiLoading && styles.buttonDisabled]} 
              onPress={runOpenAITest}
              disabled={isOpenaiLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isOpenaiLoading ? 'Testing...' : 'Run OpenAI Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {openaiResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{openaiResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Gemini AI Service Test</ThemedText>
            <TouchableOpacity 
              style={[styles.button, isGeminiLoading && styles.buttonDisabled]} 
              onPress={runGeminiTest}
              disabled={isGeminiLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isGeminiLoading ? 'Testing...' : 'Run Gemini Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {geminiResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{geminiResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>🖼️ Image Chat Test (OCR Validation)</ThemedText>
            <ThemedText style={styles.infoText}>
              📷 Tests OCR with image containing "HUGO" text via Gemini Vision
            </ThemedText>
            <ThemedText style={[styles.infoText, { fontSize: 12, marginTop: 8 }]}>
              ✅ Should return: "Hugo" text detected for successful OCR
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isImageChatLoading && styles.buttonDisabled]} 
              onPress={runImageChatTest}
              disabled={isImageChatLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isImageChatLoading ? 'Testing OCR...' : 'Test Image OCR'}
              </ThemedText>
            </TouchableOpacity>
            
            {imageChatResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{imageChatResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>📁 Cross-Platform File Picker Test</ThemedText>
            <ThemedText style={styles.infoText}>
              {Platform.OS === 'web' ? '🌐 Web: HTML5 File API' : '📱 Native: expo-document-picker'}
            </ThemedText>
            <ThemedText style={[styles.infoText, { fontSize: 12, marginTop: 8 }]}>
              ✅ Tests file browser opening and path retrieval on both platforms
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isFilePickerLoading && styles.buttonDisabled]} 
              onPress={runFilePickerTest}
              disabled={isFilePickerLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isFilePickerLoading ? 'Opening File Picker...' : 'Test File Picker'}
              </ThemedText>
            </TouchableOpacity>
            
            {filePickerResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{filePickerResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>HealthKit Sleep Data Test</ThemedText>
            <ThemedText style={styles.infoText}>
              🍎 iOS only - Reads sleep data from Apple HealthKit
            </ThemedText>
            <ThemedText style={[styles.infoText, { fontSize: 12, marginTop: 8 }]}>
              ⚠️ Requires development build (not Expo Go)
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isHealthKitLoading && styles.buttonDisabled]} 
              onPress={runHealthKitTest}
              disabled={isHealthKitLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isHealthKitLoading ? 'Testing...' : 'Run HealthKit Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {healthKitResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{healthKitResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>
        </ThemedView>
        
        <ThemedView style={styles.testSection}>
          <ThemedText style={styles.sectionTitle}>Exercise & Workout API Tests</ThemedText>
          
          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Exercise Library API</ThemedText>
            <ThemedText style={styles.infoText}>
              🏋️ Tests exercise library endpoint with authentication
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isExerciseApiLoading && styles.buttonDisabled]} 
              onPress={runExerciseApiTest}
              disabled={isExerciseApiLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isExerciseApiLoading ? 'Testing...' : 'Run Exercise API Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {exerciseApiResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{exerciseApiResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Workout Program API</ThemedText>
            <ThemedText style={styles.infoText}>
              📅 Tests workout program endpoints and active program detection
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isWorkoutProgramLoading && styles.buttonDisabled]} 
              onPress={runWorkoutProgramTest}
              disabled={isWorkoutProgramLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isWorkoutProgramLoading ? 'Testing...' : 'Run Program Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {workoutProgramResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{workoutProgramResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Workout Session API</ThemedText>
            <ThemedText style={styles.infoText}>
              💪 Tests workout session creation and retrieval
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isWorkoutSessionLoading && styles.buttonDisabled]} 
              onPress={runWorkoutSessionTest}
              disabled={isWorkoutSessionLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isWorkoutSessionLoading ? 'Testing...' : 'Run Session Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {workoutSessionResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{workoutSessionResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          {/* NEW: Analytics Test Section */}
          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Workout Progress Analytics</ThemedText>
            <ThemedText style={styles.infoText}>
              📊 Tests real-time workout progress tracking (Task 9)
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isWorkoutProgressLoading && styles.buttonDisabled]} 
              onPress={runWorkoutProgressTest}
              disabled={isWorkoutProgressLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isWorkoutProgressLoading ? 'Testing...' : 'Run Progress Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {workoutProgressResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{workoutProgressResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Workout Summary Analytics</ThemedText>
            <ThemedText style={styles.infoText}>
              📈 Tests workout summary with planned vs actual analysis
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isWorkoutSummaryLoading && styles.buttonDisabled]} 
              onPress={runWorkoutSummaryTest}
              disabled={isWorkoutSummaryLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isWorkoutSummaryLoading ? 'Testing...' : 'Run Summary Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {workoutSummaryResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{workoutSummaryResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Workout History Analytics</ThemedText>
            <ThemedText style={styles.infoText}>
              🗂️ Tests workout history with filtering capabilities
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isWorkoutHistoryLoading && styles.buttonDisabled]} 
              onPress={runWorkoutHistoryTest}
              disabled={isWorkoutHistoryLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isWorkoutHistoryLoading ? 'Testing...' : 'Run History Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {workoutHistoryResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{workoutHistoryResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>
        </ThemedView>
        
        <ThemedView style={styles.testSection}>
          <ThemedText style={styles.sectionTitle}>Bio-optimization API Tests</ThemedText>
          
          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>Supplement Management API</ThemedText>
            <ThemedText style={styles.infoText}>
              💊 Tests supplement CRUD operations and authentication
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isSupplementLoading && styles.buttonDisabled]} 
              onPress={runSupplementTest}
              disabled={isSupplementLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isSupplementLoading ? 'Testing...' : 'Run Supplement Test'}
              </ThemedText>
            </TouchableOpacity>
            
            {supplementResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{supplementResult}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>
        </ThemedView>

        <ThemedView style={[styles.infoSection, { backgroundColor: backgroundColor === '#000' ? '#2c2c2e' : '#f0f0f0' }]}>
          {Platform.OS === 'web' ? (
            <>
              <ThemedText style={styles.infoText}>
                📱 Access this page directly at /tests
              </ThemedText>
              <ThemedText style={styles.infoText}>
                🍎 HealthKit tests require iOS device for real data
              </ThemedText>
            </>
          ) : (
            <>
              <ThemedText style={styles.infoText}>
                🧪 Mobile Test Suite - Perfect for HealthKit testing!
              </ThemedText>
              <ThemedText style={styles.infoText}>
                🍎 iOS HealthKit integration ready for real device testing
              </ThemedText>
            </>
          )}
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
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  resultText: {
    fontSize: 18,
    fontWeight: '600',
  },
  infoSection: {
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
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 20,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: 'transparent',
    minWidth: 120,
    justifyContent: 'center',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});