import { StyleSheet, ScrollView, TouchableOpacity, FlatList, Dimensions, ActivityIndicator, Alert } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useRef, useEffect } from 'react';
import { getExerciseApi, WorkoutSession, WorkoutExercise, ExerciseSet, UpdateSetDto, WorkoutProgress } from '@/services/exerciseApi';

const { width } = Dimensions.get('window');

// Extended interface for UI-specific properties
interface SetLogUI extends ExerciseSet {
  weight: number; // actualWeight with fallback to plannedWeight
  reps: number;   // actualReps with fallback to plannedReps
  done: boolean;  // mapped from isCompleted
}

interface ExerciseUI {
  id: string;
  name: string;
  loadUnit: 'kg' | 'lb';
  lastWeight: number;
  lastReps: number;
  targetSets: number;
  supersetWith?: string;
  sets: SetLogUI[];
  workoutExerciseId: string;
}


// Generate weight options: previous (-2.5kg), current, next (+2.5kg)
const getWeightOptions = (currentWeight: number): number[] => {
  return [
    Math.max(0, currentWeight - 2.5),
    currentWeight,
    currentWeight + 2.5
  ];
};

interface SetRowProps {
  set: SetLogUI;
  setIndex: number;
  exerciseId: string;
  onToggleDone: () => void;
  onUpdateWeight: (exerciseId: string, setIndex: number, weight: number) => void;
}

const SetRow = ({ set, setIndex, exerciseId, onToggleDone, onUpdateWeight }: SetRowProps) => {
  const backgroundColor = useThemeColor({}, 'background');
  const weightOptions = getWeightOptions(set.weight);
  
  return (
    <View style={styles.setRow}>
      <Text style={styles.setLabel}>Set {setIndex + 1}/4</Text>
      
      {/* Per-set weight selector */}
      <View style={styles.setWeightSelector}>
        {weightOptions.map((weight, index) => (
          <TouchableOpacity
            key={weight}
            style={[
              styles.setWeightChip,
              weight === set.weight && styles.setWeightChipSelected,
              index === 0 && styles.setWeightChipFirst,
              index === 2 && styles.setWeightChipLast
            ]}
            onPress={() => onUpdateWeight(exerciseId, setIndex, weight)}
          >
            <Text style={[
              styles.setWeightText,
              weight === set.weight && styles.setWeightTextSelected
            ]}>
              {weight}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <Text style={styles.repsText}>× {set.reps}</Text>
      
      <TouchableOpacity
        style={[
          styles.checkbox,
          set.done && styles.checkboxChecked
        ]}
        onPress={onToggleDone}
        activeOpacity={0.7}
      >
        {set.done && (
          <FontAwesome name="check" size={14} color="white" />
        )}
      </TouchableOpacity>
    </View>
  );
};

interface ExerciseCardProps {
  exercise: ExerciseUI;
  onUpdateSetWeight: (exerciseId: string, setIndex: number, weight: number) => void;
  onToggleSet: (exerciseId: string, setIndex: number) => void;
}

const ExerciseCard = ({ exercise, onUpdateSetWeight, onToggleSet }: ExerciseCardProps) => {
  const backgroundColor = useThemeColor({}, 'background');
  const cardBgColor = backgroundColor === '#000' ? '#1c1c1e' : 'white';
  
  return (
    <View style={[styles.exerciseCard, { backgroundColor: cardBgColor }]}>
      <Text style={styles.exerciseName}>{exercise.name}</Text>
      <Text style={styles.lastPerformance}>
        Last: {exercise.lastWeight} {exercise.loadUnit} × {exercise.lastReps}
      </Text>
      
      {/* Sets */}
      <View style={styles.setsContainer}>
        {exercise.sets.map((set, index) => (
          <SetRow
            key={set.id}
            set={set}
            setIndex={index}
            exerciseId={exercise.id}
            onToggleDone={() => onToggleSet(exercise.id, index)}
            onUpdateWeight={onUpdateSetWeight}
          />
        ))}
      </View>
    </View>
  );
};

export default function WorkoutSessionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const backgroundColor = useThemeColor({}, 'background');
  
  const [workoutSession, setWorkoutSession] = useState<WorkoutSession | null>(null);
  const [exercises, setExercises] = useState<ExerciseUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restTimer, setRestTimer] = useState<number>(0);
  const [workoutStartTime] = useState<number>(Date.now());
  
  // NEW: Real-time progress tracking state
  const [workoutProgress, setWorkoutProgress] = useState<WorkoutProgress | null>(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  
  const exerciseApi = getExerciseApi();
  
  // Extract session ID or template ID from params
  const sessionId = params.sessionId as string;
  const templateId = params.templateId as string;

  useEffect(() => {
    loadWorkoutSession();
  }, []);

  // NEW: Load progress data when workout session changes
  useEffect(() => {
    if (workoutSession?.id) {
      loadWorkoutProgress();
      
      // Set up interval to update progress every 30 seconds for real-time tracking
      const progressInterval = setInterval(() => {
        loadWorkoutProgress();
      }, 30000);
      
      return () => clearInterval(progressInterval);
    }
  }, [workoutSession?.id]);

  const loadWorkoutSession = async () => {
    try {
      setError(null);
      let session: WorkoutSession;
      
      if (sessionId) {
        // Load existing session
        session = await exerciseApi.getWorkoutSession(sessionId);
      } else if (templateId) {
        // Create new session from template
        session = await exerciseApi.startWorkoutSession(templateId);
      } else {
        throw new Error('No session or template ID provided');
      }
      
      setWorkoutSession(session);
      
      // Transform workout exercises to UI format
      const uiExercises = transformWorkoutExercisesToUI(session.workoutExercises || []);
      setExercises(uiExercises);
      
      // Log for debugging
      console.log('Workout session loaded:', {
        sessionId: session.id,
        templateId: session.workoutTemplateId,
        exerciseCount: session.workoutExercises?.length || 0,
        uiExerciseCount: uiExercises.length
      });
      
    } catch (err) {
      console.error('Error loading workout session:', err);
      setError('Failed to load workout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // NEW: Load real-time progress data from analytics API
  const loadWorkoutProgress = async () => {
    if (!workoutSession?.id || progressLoading) return;
    
    try {
      setProgressLoading(true);
      const progress = await exerciseApi.getWorkoutProgress(workoutSession.id);
      setWorkoutProgress(progress);
    } catch (err) {
      console.error('Error loading workout progress:', err);
      // Don't show error to user - progress is supplementary data
    } finally {
      setProgressLoading(false);
    }
  };

  const transformWorkoutExercisesToUI = (workoutExercises: WorkoutExercise[]): ExerciseUI[] => {
    return workoutExercises.map((we, index) => {
      const exercise = we.exercise!;
      const sets = we.exerciseSets || [];
      
      // Get historical data for "Last:" display
      const lastWeight = 70; // TODO: Get from historical data
      const lastReps = 8;    // TODO: Get from historical data
      
      return {
        id: exercise.id,
        name: exercise.name,
        loadUnit: 'kg', // TODO: Get from user preferences
        lastWeight,
        lastReps,
        targetSets: we.plannedSets || sets.length || 3,
        workoutExerciseId: we.id,
        sets: sets.map(set => ({
          ...set,
          weight: set.actualWeight || set.plannedWeight || lastWeight,
          reps: set.actualReps || set.plannedReps || lastReps,
          done: set.isCompleted
        }))
      };
    });
  };

  const updateSetWeight = async (exerciseId: string, setIndex: number, weight: number) => {
    // Update UI immediately (optimistic update)
    setExercises(prev => 
      prev.map(exercise => 
        exercise.id === exerciseId 
          ? {
              ...exercise,
              sets: exercise.sets.map((set, idx) => 
                idx === setIndex ? { ...set, weight } : set
              )
            }
          : exercise
      )
    );
    
    // Sync with backend
    try {
      const exercise = exercises.find(e => e.id === exerciseId);
      if (exercise && exercise.sets[setIndex]) {
        const setId = exercise.sets[setIndex].id;
        await exerciseApi.updateSet(setId, {
          actualWeight: weight
        });
      }
    } catch (err) {
      console.error('Error updating set weight:', err);
      // Revert optimistic update on error
      loadWorkoutSession();
    }
  };

  const toggleSet = async (exerciseId: string, setIndex: number) => {
    const exercise = exercises.find(e => e.id === exerciseId);
    if (!exercise || !exercise.sets[setIndex]) return;
    
    const set = exercise.sets[setIndex];
    const newDoneState = !set.done;
    
    // Update UI immediately (optimistic update)
    setExercises(prev => 
      prev.map(ex => 
        ex.id === exerciseId
          ? {
              ...ex,
              sets: ex.sets.map((s, idx) => 
                idx === setIndex 
                  ? { ...s, done: newDoneState, completedAt: newDoneState ? new Date().toISOString() : null }
                  : s
              )
            }
          : ex
      )
    );
    
    // Sync with backend
    try {
      const setId = set.id;
      const updateData: UpdateSetDto = {
        isCompleted: newDoneState,
        actualReps: set.reps,
        actualWeight: set.weight
      };
      
      if (newDoneState) {
        updateData.completedAt = new Date().toISOString();
      }
      
      await exerciseApi.updateSet(setId, updateData);
      
      // NEW: Refresh progress data after set completion
      if (newDoneState) {
        loadWorkoutProgress();
      }
    } catch (err) {
      console.error('Error updating set completion:', err);
      // Revert optimistic update on error
      loadWorkoutSession();
    }
  };

  const completeWorkout = async () => {
    if (!workoutSession) return;
    
    try {
      await exerciseApi.completeWorkout(workoutSession.id);
      
      Alert.alert(
        'Workout Complete!',
        'Great job finishing your workout.',
        [
          {
            text: 'OK',
            onPress: () => router.back()
          }
        ]
      );
    } catch (err) {
      console.error('Error completing workout:', err);
      Alert.alert('Error', 'Failed to complete workout. Please try again.');
    }
  };

  const getCompletedSets = () => {
    return exercises.reduce((total, exercise) => 
      total + exercise.sets.filter(set => set.done).length, 0
    );
  };

  const getTotalSets = () => {
    return exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
  };

  const getCompletedExercises = () => {
    return exercises.filter(exercise => 
      exercise.sets.length > 0 && exercise.sets.every(set => set.done)
    ).length;
  };

  const getTotalExercises = () => {
    return exercises.length;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // NEW: Use analytics progress data if available, fallback to local calculation
  const progressPercent = workoutProgress?.completionPercentage ?? 
    (getCompletedSets() / getTotalSets()) * 100;

  // Check if user should add weight (all sets completed at current weight)
  const shouldSuggestIncrease = () => {
    if (!exercises || exercises.length === 0) return false;
    const lastExercise = exercises[0];
    if (!lastExercise || !lastExercise.sets || lastExercise.sets.length === 0) return false;
    return lastExercise.sets.every(set => set.done && set.weight === lastExercise.sets[0].weight);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#5B9BD5" />
        <Text style={styles.loadingText}>Loading workout...</Text>
      </View>
    );
  }

  if (error || !workoutSession) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <FontAwesome name="exclamation-circle" size={60} color="#999" />
        <Text style={styles.errorText}>{error || 'Workout not found'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadWorkoutSession}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Handle case where workout template has no exercises configured
  if (!exercises || exercises.length === 0) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <FontAwesome name="exclamation-triangle" size={60} color="#999" />
        <Text style={styles.errorText}>No Exercises Configured</Text>
        <Text style={styles.emptySubtext}>
          This workout template doesn't have any exercises set up yet.
        </Text>
        <Text style={styles.emptySubtext}>
          Template: {workoutSession?.workoutTemplate?.name || 'Unknown'}
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => router.back()}>
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const completedSets = getCompletedSets();
  const totalSets = getTotalSets();
  const allSetsCompleted = completedSets === totalSets && totalSets > 0;

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      <View style={[styles.stickyHeader, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <FontAwesome name="arrow-left" size={24} color="#333" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.sessionTitle}>{workoutSession?.name || 'Workout'}</Text>
            <View style={styles.timerContainer}>
              <TouchableOpacity style={styles.restTimer}>
                <Text style={styles.restTimerText}>{formatTime(restTimer)}</Text>
              </TouchableOpacity>
              {/* NEW: Show estimated time remaining if available */}
              {workoutProgress?.estimatedTimeRemaining && (
                <View style={styles.etaTimer}>
                  <Text style={styles.etaTimerText}>
                    ~{Math.round(workoutProgress.estimatedTimeRemaining)} min left
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
        
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
        
        <Text style={styles.supersetInfo}>
          {workoutProgress && workoutProgress.setsCompleted !== undefined && workoutProgress.totalSets !== undefined ? 
            `${workoutProgress.setsCompleted}/${workoutProgress.totalSets} sets • ${workoutProgress.exercisesCompleted}/${workoutProgress.totalExercises} exercises` + 
            (workoutProgress.timeElapsed ? ` • ${Math.round(workoutProgress.timeElapsed)} min` : '') :
            `${completedSets}/${totalSets} sets • ${getCompletedExercises()}/${getTotalExercises()} exercises • ${Math.round((Date.now() - workoutStartTime) / 60000)} min`
          }
        </Text>
      </View>

      {/* Exercise List */}
      <FlatList
        ref={flatListRef}
        data={exercises}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExerciseCard
            exercise={item}
            onUpdateSetWeight={updateSetWeight}
            onToggleSet={toggleSet}
          />
        )}
        contentContainerStyle={styles.exerciseList}
        showsVerticalScrollIndicator={false}
      />

      {/* Complete Workout Button */}
      {allSetsCompleted && (
        <View style={styles.floatingCoachBar}>
          <Text style={styles.coachText}>All sets completed!</Text>
          <TouchableOpacity style={styles.completeButton} onPress={completeWorkout}>
            <Text style={styles.completeButtonText}>Finish Workout</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {/* Coaching Suggestions */}
      {shouldSuggestIncrease() && !allSetsCompleted && (
        <View style={styles.floatingCoachBar}>
          <Text style={styles.coachText}>Great job! Consider adding 2.5 kg next week</Text>
          <TouchableOpacity style={styles.coachButton}>
            <FontAwesome name="thumbs-up" size={16} color="#5B9BD5" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  errorText: {
    fontSize: 16,
    color: '#d32f2f',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
  },
  retryButton: {
    backgroundColor: '#5B9BD5',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  completeButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  completeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  stickyHeader: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  backButton: {
    padding: 10,
    marginRight: 10,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timerContainer: {
    alignItems: 'flex-end',
    gap: 6,
  },
  sessionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  restTimer: {
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  restTimerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2E7D2E',
  },
  etaTimer: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  etaTimerText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#E65100',
  },
  progressContainer: {
    marginBottom: 10,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E3E3E3',
    borderRadius: 3,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#5B9BD5',
    borderRadius: 3,
  },
  supersetInfo: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  exerciseList: {
    padding: 20,
    paddingBottom: 100,
  },
  exerciseCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  exerciseName: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  lastPerformance: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  setsContainer: {
    gap: 16,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  setLabel: {
    fontSize: 16,
    fontWeight: '500',
    width: 70,
  },
  setWeightSelector: {
    flexDirection: 'row',
    flex: 1,
    marginHorizontal: 12,
  },
  setWeightChip: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  setWeightChipFirst: {
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    borderRightWidth: 0,
  },
  setWeightChipLast: {
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    borderLeftWidth: 0,
  },
  setWeightChipSelected: {
    backgroundColor: '#5B9BD5',
    borderColor: '#5B9BD5',
  },
  setWeightText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  setWeightTextSelected: {
    color: 'white',
  },
  repsText: {
    fontSize: 16,
    color: '#666',
    marginRight: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  checkboxChecked: {
    backgroundColor: '#5B9BD5',
    borderColor: '#5B9BD5',
  },
  floatingCoachBar: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
  },
  coachText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  coachButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
});