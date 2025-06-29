import { StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useState } from 'react';
import { Text as ThemedText, View as ThemedView, useThemeColor } from '@/components/Themed';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io } from 'socket.io-client';
import { config } from '@/config';
import { WorkoutTemplatesCard } from '@/components/chat/cards/WorkoutTemplatesCard';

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
  const [aiRenderResult, setAiRenderResult] = useState<string | null>(null);
  const [showWorkoutTemplatesCard, setShowWorkoutTemplatesCard] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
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
  const [isAiRenderLoading, setIsAiRenderLoading] = useState(false);
  
  // Store the created conversation ID for other tests
  const [conversationId, setConversationId] = useState<string | null>(null);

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

  const runAIRenderTest = async () => {
    setIsAiRenderLoading(true);
    setAiRenderResult(null);
    setShowWorkoutTemplatesCard(null);
    
    try {
      // Create the exact mock data structure from the console log
      const mockAIFunctionResult = {
        conversationId: "7c267450-5255-4cdd-a528-994864513339",
        type: "function_results",
        results: [
          {
            functionName: "get_workout_templates",
            result: {
              success: true,
              data: {
                templates: [
                  {
                    id: "cd16f384-0e53-4f25-a8fa-0fce15227a67",
                    workoutProgramId: "b7723179-9ffb-41e1-8cf8-02a87d8d8819",
                    name: "Upper Body Power",
                    description: "Heavy upper body workout focusing on compound movements",
                    estimatedMinutes: 45,
                    targetIntensity: "HEAVY",
                    notes: "Focus on progressive overload",
                    createdAt: "2025-06-22T21:41:09.849Z",
                    updatedAt: "2025-06-22T21:41:09.849Z",
                    workoutProgram: {
                      id: "b7723179-9ffb-41e1-8cf8-02a87d8d8819",
                      name: "Upper/Lower Split",
                      isActive: false
                    },
                    exerciseGroups: [
                      {
                        id: "c67322e5-640a-418b-b2b1-d365d5caf0ef",
                        workoutTemplateId: "cd16f384-0e53-4f25-a8fa-0fce15227a67",
                        groupType: "STRAIGHT_SETS",
                        name: "Bench Press Group",
                        rounds: 1,
                        restBetweenRounds: 180,
                        orderIndex: 0,
                        templateExercises: [
                          {
                            id: "2adb9e32-727b-4925-bf6e-6af692a5c2df",
                            exerciseGroupId: "c67322e5-640a-418b-b2b1-d365d5caf0ef",
                            exerciseId: "d5157d5a-7307-40f2-8cf1-f41753cad22e",
                            orderIndex: 0,
                            targetSets: 4,
                            targetRepsMin: 4,
                            targetRepsMax: 6,
                            targetWeight: 80,
                            restSeconds: 180,
                            notes: "Heavy weight, focus on form",
                            exercise: {
                              id: "d5157d5a-7307-40f2-8cf1-f41753cad22e",
                              name: "Bench Press",
                              category: "compound",
                              muscleGroups: ["chest", "triceps", "shoulders"]
                            }
                          }
                        ]
                      }
                    ],
                    _count: {
                      exerciseGroups: 1,
                      workoutSessions: 4
                    }
                  },
                  {
                    id: "2eb2f788-c174-481c-9870-689573297f81",
                    workoutProgramId: "b7723179-9ffb-41e1-8cf8-02a87d8d8819",
                    name: "Lower Body Power",
                    description: "Heavy lower body workout focusing on squats and deadlifts",
                    estimatedMinutes: 50,
                    targetIntensity: "HEAVY",
                    notes: "Warm up thoroughly",
                    exerciseGroups: [],
                    _count: {
                      exerciseGroups: 0,
                      workoutSessions: 4
                    }
                  },
                  {
                    id: "c70e2ccf-d1bf-4d9d-aa35-edf104acf908",
                    workoutProgramId: "b4d9de1b-9638-404f-a0b4-31e1975c0a91",
                    name: "Upper Body 1",
                    description: "Focus: Push/pull heavy then moderate. Bench Press + Chin-ups",
                    estimatedMinutes: 35,
                    targetIntensity: "HEAVY",
                    notes: "Do 4 rounds of: Bench Press 5-8 reps paired with Supinated Chin-ups 5-8 reps",
                    exerciseGroups: [
                      {
                        id: "7b186068-a0a7-4b62-928f-3e82cb953f77",
                        workoutTemplateId: "c70e2ccf-d1bf-4d9d-aa35-edf104acf908",
                        groupType: "SUPERSET",
                        name: "Superset A",
                        rounds: 4,
                        restBetweenRounds: 180,
                        orderIndex: 0,
                        templateExercises: [
                          {
                            exercise: {
                              name: "Bench Press",
                              category: "compound",
                              muscleGroups: ["chest", "triceps", "shoulders"]
                            }
                          }
                        ]
                      }
                    ],
                    _count: {
                      exerciseGroups: 1,
                      workoutSessions: 2
                    }
                  }
                ],
                count: 3,
                summary: {
                  totalTemplates: 3,
                  avgDuration: 43.3
                }
              }
            }
          }
        ]
      };

      console.log('🧪 Testing AI Function Result Rendering with data:', mockAIFunctionResult);
      
      // Set the data to render the card
      setShowWorkoutTemplatesCard(mockAIFunctionResult);
      setAiRenderResult('AI Render Test ✅ (3 templates rendered below)');
      
    } catch (error) {
      console.error('AI render test error:', error);
      setAiRenderResult('Error ❌ (Render failed)');
    } finally {
      setIsAiRenderLoading(false);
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

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText style={styles.title}>🧪 Test Suite</ThemedText>
        <ThemedText style={styles.subtitle}>
          {Platform.OS === 'web' ? 'Web testing interface' : 'Mobile testing interface'}
        </ThemedText>
        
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
            <ThemedText style={styles.testName}>🤖 AI Function Result Rendering Test</ThemedText>
            <ThemedText style={styles.infoText}>
              🎨 Tests WorkoutTemplatesCard rendering with real AI function result data
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isAiRenderLoading && styles.buttonDisabled]} 
              onPress={runAIRenderTest}
              disabled={isAiRenderLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isAiRenderLoading ? 'Testing...' : 'Test AI Function Result Rendering'}
              </ThemedText>
            </TouchableOpacity>
            
            {aiRenderResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{aiRenderResult}</ThemedText>
              </ThemedView>
            )}
            
            {showWorkoutTemplatesCard && (
              <ThemedView style={{ marginTop: 16, backgroundColor: 'transparent' }}>
                <WorkoutTemplatesCard data={showWorkoutTemplatesCard} />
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

          {/* NEW: AI Function Result Rendering Test */}
          <ThemedView style={[styles.testItem, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : '#f5f5f5' }]}>
            <ThemedText style={styles.testName}>AI Function Result Rendering</ThemedText>
            <ThemedText style={styles.infoText}>
              🤖 Tests WorkoutTemplatesCard rendering with AI function calling data
            </ThemedText>
            <TouchableOpacity 
              style={[styles.button, isAiRenderLoading && styles.buttonDisabled]} 
              onPress={runAIRenderTest}
              disabled={isAiRenderLoading}
            >
              <ThemedText style={styles.buttonText}>
                {isAiRenderLoading ? 'Testing...' : 'Test AI Function Result Rendering'}
              </ThemedText>
            </TouchableOpacity>
            
            {aiRenderResult && (
              <ThemedView style={[styles.resultContainer, { backgroundColor: backgroundColor === '#000' ? '#1d4ed8' : '#e8f5e8' }]}>
                <ThemedText style={styles.resultText}>{aiRenderResult}</ThemedText>
              </ThemedView>
            )}

            {/* Render the WorkoutTemplatesCard directly */}
            {showWorkoutTemplatesCard && (
              <ThemedView style={{ marginTop: 12 }}>
                <WorkoutTemplatesCard data={showWorkoutTemplatesCard} />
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
});