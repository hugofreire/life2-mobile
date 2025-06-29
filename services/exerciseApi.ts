import { API_URL, API_CONFIG } from '@/constants/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Types based on backend Swagger schemas
export interface Exercise {
  id: string;
  name: string;
  category: string;
  muscleGroups: string[];
  equipment?: string | null;
  instructions?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutProgram {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutTemplate {
  id: string;
  workoutProgramId: string;
  name: string;
  description?: string | null;
  estimatedMinutes?: number | null;
  targetIntensity?: 'HEAVY' | 'MODERATE' | 'LIGHT' | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseGroup {
  id: string;
  workoutTemplateId: string;
  groupType: 'SUPERSET' | 'STRAIGHT_SETS' | 'CIRCUIT' | 'GIANT_SET';
  name?: string | null;
  rounds: number;
  restBetweenRounds?: number | null;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
  templateExercises?: TemplateExercise[];
  _count?: {
    templateExercises: number;
  };
}

export interface TemplateExercise {
  id: string;
  exerciseGroupId: string;
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  targetRepsMin?: number | null;
  targetRepsMax?: number | null;
  targetWeight?: number | null;
  restSeconds?: number | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  exercise?: Exercise;
}

export interface WeeklySchedule {
  id: string;
  workoutProgramId: string;
  workoutTemplateId: string | null;
  dayOfWeek: number; // 1=Monday, 7=Sunday
  activeFrom: string;
  activeTo?: string | null;
  createdAt: string;
  updatedAt: string;
  workoutProgram?: {
    id: string;
    name: string;
  };
  workoutTemplate?: {
    id: string;
    name: string;
    estimatedMinutes?: number | null;
    targetIntensity?: 'HEAVY' | 'MODERATE' | 'LIGHT' | null;
  } | null;
  isRestDay?: boolean;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  workoutProgramId?: string | null;
  workoutTemplateId?: string | null;
  name: string;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';
  startedAt?: string | null;
  completedAt?: string | null;
  estimatedMinutes?: number | null;
  actualMinutes?: number | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  workoutProgram?: {
    id: string;
    name: string;
  } | null;
  workoutTemplate?: {
    id: string;
    name: string;
    estimatedMinutes?: number | null;
    targetIntensity?: 'HEAVY' | 'MODERATE' | 'LIGHT' | null;
  } | null;
  workoutExercises?: WorkoutExercise[];
  _count?: {
    workoutExercises: number;
  };
}

export interface WorkoutExercise {
  id: string;
  workoutSessionId: string;
  exerciseId: string;
  orderIndex: number;
  plannedSets?: number | null;
  completedSets: number;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  exercise?: Exercise;
  exerciseSets?: ExerciseSet[];
  _count?: {
    exerciseSets: number;
  };
}

export interface ExerciseSet {
  id: string;
  workoutExerciseId: string;
  setNumber: number;
  plannedReps?: number | null;
  actualReps?: number | null;
  plannedWeight?: number | null;
  actualWeight?: number | null;
  restSeconds?: number | null;
  isCompleted: boolean;
  completedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

// Request DTOs
export interface CreateExerciseDto {
  name: string;
  category: string;
  muscleGroups: string[];
  equipment?: string;
  instructions?: string;
}

export interface CreateWorkoutProgramDto {
  name: string;
  description?: string;
}

export interface CreateWorkoutSessionDto {
  name: string;
  workoutTemplateId?: string;
  workoutProgramId?: string;
  notes?: string;
}

export interface UpdateSetDto {
  actualReps?: number;
  actualWeight?: number;
  isCompleted?: boolean;
  completedAt?: string;
  notes?: string;
}

export interface ExerciseFilters {
  category?: string;
  muscleGroup?: string;
  equipment?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

// New Analytics Interfaces (Task 9 Integration)
export interface WorkoutProgress {
  sessionId: string;
  completionPercentage: number;
  setsCompleted: number;
  totalSets: number;
  exercisesCompleted: number;
  totalExercises: number;
  timeElapsed?: number; // minutes
  estimatedTimeRemaining?: number; // minutes
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';
}

export interface WorkoutSummary {
  sessionId: string;
  sessionName: string;
  completedAt: string;
  duration: number; // minutes
  totalSets: number;
  totalVolume: number; // kg * reps
  plannedVsActual: {
    plannedSets: number;
    completedSets: number;
    plannedVolume: number;
    actualVolume: number;
    adherencePercentage: number;
  };
  exerciseBreakdown: {
    exerciseId: string;
    exerciseName: string;
    plannedSets: number;
    completedSets: number;
    bestSet: {
      weight: number;
      reps: number;
    };
  }[];
  personalRecords?: PersonalRecord[];
}

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  exerciseName: string;
  recordType: 'MAX_WEIGHT' | 'MAX_REPS' | 'MAX_VOLUME' | 'BEST_SET';
  value: number;
  previousValue?: number;
  achievedAt: string;
  workoutSessionId: string;
}

export interface WorkoutHistoryFilters {
  programId?: string;
  exerciseId?: string;
  status?: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';
  dateFrom?: string; // ISO date
  dateTo?: string; // ISO date
  limit?: number;
  offset?: number;
}

// API Response types
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export class ExerciseApiService {
  private baseUrl: string;
  private headers: Record<string, string>;

  constructor() {
    this.baseUrl = API_URL;
    this.headers = {
      ...API_CONFIG.headers,
    };
  }

  private async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const authToken = await this.getAuthToken();
    
    console.log(`🌐 API Request: ${options.method || 'GET'} ${this.baseUrl}${endpoint}`);
    console.log('🔑 Auth token available:', !!authToken);
    
    // Add timeout to prevent hanging requests
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
    
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          ...this.headers,
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          ...options.headers,
        },
      });
      
      clearTimeout(timeoutId);
      console.log(`📡 Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        console.error(`❌ API Error: ${response.status} - ${error.message || response.statusText}`);
        
        // Handle authentication errors specifically
        if (response.status === 401) {
          console.warn('🔐 Authentication failed - token may be expired');
          // Clear the expired token
          try {
            await AsyncStorage.removeItem('authToken');
            console.log('🗑️ Expired auth token cleared from storage');
          } catch (storageError) {
            console.error('Error clearing auth token:', storageError);
          }
          throw new Error('Authentication failed - please log in again');
        }
        
        throw new Error(error.message || `Request failed: ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`✅ API Success:`, result.data ? `${Object.keys(result.data).length} items` : 'success');
      
      if (result.success === false) {
        throw new Error(result.message || 'Request failed');
      }

      return result.data || result;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        console.error('⏱️ Request timeout after 15 seconds');
        throw new Error('Request timeout - please check your internet connection');
      }
      console.error('🚫 Request failed:', error);
      throw error;
    }
  }

  // Exercise Library
  async getExercises(filters?: ExerciseFilters): Promise<Exercise[]> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined) params.append(key, value.toString());
      });
    }
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.makeRequest<Exercise[]>(`/api/exercises${query}`);
  }

  async createExercise(exercise: CreateExerciseDto): Promise<Exercise> {
    return this.makeRequest<Exercise>('/api/exercises', {
      method: 'POST',
      body: JSON.stringify(exercise),
    });
  }

  // Workout Programs
  async getWorkoutPrograms(): Promise<WorkoutProgram[]> {
    return this.makeRequest<WorkoutProgram[]>('/api/workout-programs');
  }

  async getCurrentProgram(): Promise<WorkoutProgram | null> {
    const programs = await this.getWorkoutPrograms();
    return programs.find(p => p.isActive) || null;
  }

  async createProgram(program: CreateWorkoutProgramDto): Promise<WorkoutProgram> {
    return this.makeRequest<WorkoutProgram>('/api/workout-programs', {
      method: 'POST',
      body: JSON.stringify(program),
    });
  }

  async activateProgram(programId: string): Promise<WorkoutProgram> {
    return this.makeRequest<WorkoutProgram>(`/api/workout-programs/${programId}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: true }),
    });
  }

  // Weekly Schedule
  async getWeeklySchedule(programId: string): Promise<WeeklySchedule[]> {
    return this.makeRequest<WeeklySchedule[]>(
      `/api/workout-programs/${programId}/schedule`
    );
  }

  async getTodaysWorkout(): Promise<WeeklySchedule | null> {
    try {
      const currentProgram = await this.getCurrentProgram();
      if (!currentProgram) return null;

      const schedule = await this.getWeeklySchedule(currentProgram.id);
      const today = new Date().getDay() || 7; // Convert Sunday (0) to 7

      return schedule.find(s => s.dayOfWeek === today) || null;
    } catch (error) {
      console.error('Error getting today\'s workout:', error);
      return null;
    }
  }

  // Workout Sessions
  async startWorkoutSession(templateId: string): Promise<WorkoutSession> {
    // First get the template details
    const template = await this.makeRequest<WorkoutTemplate>(
      `/api/workout-templates/${templateId}`
    );

    const sessionData: CreateWorkoutSessionDto = {
      name: template.name,
      workoutTemplateId: templateId,
      workoutProgramId: template.workoutProgramId,
    };

    // Create the session
    const createdSession = await this.makeRequest<WorkoutSession>('/api/workout-sessions', {
      method: 'POST',
      body: JSON.stringify(sessionData),
    });

    // Fetch the complete session with exercises and sets
    return this.getWorkoutSession(createdSession.id);
  }

  async getActiveSession(): Promise<WorkoutSession | null> {
    try {
      const sessions = await this.makeRequest<WorkoutSession[]>(
        '/api/workout-sessions?status=IN_PROGRESS'
      );
      return sessions[0] || null;
    } catch (error) {
      console.error('Error getting active session:', error);
      return null;
    }
  }

  async getWorkoutSession(sessionId: string): Promise<WorkoutSession> {
    return this.makeRequest<WorkoutSession>(`/api/workout-sessions/${sessionId}`);
  }

  async updateSet(setId: string, data: UpdateSetDto): Promise<ExerciseSet> {
    return this.makeRequest<ExerciseSet>(`/api/exercise-sets/${setId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async completeWorkout(sessionId: string): Promise<WorkoutSession> {
    return this.makeRequest<WorkoutSession>(
      `/api/workout-sessions/${sessionId}/complete`,
      {
        method: 'POST',
      }
    );
  }

  // Workout Templates
  async getWorkoutTemplates(programId: string): Promise<WorkoutTemplate[]> {
    return this.makeRequest<WorkoutTemplate[]>(
      `/api/workout-programs/${programId}/templates`
    );
  }

  async getWorkoutTemplate(templateId: string): Promise<WorkoutTemplate> {
    return this.makeRequest<WorkoutTemplate>(`/api/workout-templates/${templateId}`);
  }

  // Exercise Groups
  async getExerciseGroups(templateId: string): Promise<ExerciseGroup[]> {
    return this.makeRequest<ExerciseGroup[]>(
      `/api/workout-templates/${templateId}/exercise-groups`
    );
  }

  // Helper method to get completed workouts for the current week
  async getWeeklyProgress(programId: string): Promise<{
    completed: number;
    total: number;
    sessions: WorkoutSession[];
  }> {
    const schedule = await this.getWeeklySchedule(programId);
    const sessions = await this.makeRequest<WorkoutSession[]>(
      `/api/workout-sessions?workoutProgramId=${programId}`
    );

    // Filter sessions from current week
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const weekSessions = sessions.filter(session => {
      const sessionDate = new Date(session.createdAt);
      return sessionDate >= startOfWeek && session.status === 'COMPLETED';
    });

    return {
      completed: weekSessions.length,
      total: schedule.length,
      sessions: weekSessions,
    };
  }

  // ============================================================================
  // NEW ANALYTICS METHODS (Task 9 Integration)
  // ============================================================================

  /**
   * Get real-time progress for an active workout session
   * Endpoint: GET /api/workout-sessions/:id/progress
   */
  async getWorkoutProgress(sessionId: string): Promise<WorkoutProgress> {
    return this.makeRequest<WorkoutProgress>(`/api/workout-sessions/${sessionId}/progress`);
  }

  /**
   * Get comprehensive workout summary after completion
   * Endpoint: GET /api/workout-sessions/:id/summary
   */
  async getWorkoutSummary(sessionId: string): Promise<WorkoutSummary> {
    return this.makeRequest<WorkoutSummary>(`/api/workout-sessions/${sessionId}/summary`);
  }

  /**
   * Get workout history with filtering capabilities
   * Endpoint: GET /api/workout-sessions (with filters)
   */
  async getWorkoutHistory(filters?: WorkoutHistoryFilters): Promise<WorkoutSession[]> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined) params.append(key, value.toString());
      });
    }
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.makeRequest<WorkoutSession[]>(`/api/workout-sessions${query}`);
  }

  /**
   * Get personal records for exercises
   * Endpoint: GET /api/personal-records
   */
  async getPersonalRecords(exerciseId?: string): Promise<PersonalRecord[]> {
    const query = exerciseId ? `?exerciseId=${exerciseId}` : '';
    return this.makeRequest<PersonalRecord[]>(`/api/personal-records${query}`);
  }

  /**
   * Get workout analytics for a specific program
   * Includes completion rates, volume trends, and performance metrics
   */
  async getProgramAnalytics(programId: string, dateFrom?: string, dateTo?: string): Promise<{
    totalWorkouts: number;
    completedWorkouts: number;
    adherenceRate: number;
    totalVolume: number;
    averageWorkoutDuration: number;
    volumeTrend: Array<{ date: string; volume: number }>;
    exerciseProgress: Array<{
      exerciseId: string;
      exerciseName: string;
      totalSets: number;
      averageWeight: number;
      progressPercentage: number;
    }>;
  }> {
    const params = new URLSearchParams({ programId });
    if (dateFrom) params.append('dateFrom', dateFrom);
    if (dateTo) params.append('dateTo', dateTo);

    return this.makeRequest(`/api/workout-analytics/program?${params.toString()}`);
  }

  /**
   * Get exercise-specific progress analytics
   * Shows strength progression over time for specific exercise
   */
  async getExerciseAnalytics(exerciseId: string, timeframe: '1month' | '3months' | '6months' | '1year' = '3months'): Promise<{
    exerciseId: string;
    exerciseName: string;
    totalWorkouts: number;
    personalRecords: PersonalRecord[];
    progressData: Array<{
      date: string;
      maxWeight: number;
      totalVolume: number;
      averageReps: number;
    }>;
    strengthGain: {
      percentage: number;
      period: string;
    };
  }> {
    return this.makeRequest(`/api/workout-analytics/exercise/${exerciseId}?timeframe=${timeframe}`);
  }
}

// Singleton instance
let exerciseApiInstance: ExerciseApiService | null = null;

export const getExerciseApi = (): ExerciseApiService => {
  if (!exerciseApiInstance) {
    exerciseApiInstance = new ExerciseApiService();
  }
  return exerciseApiInstance;
};