import { StyleSheet, ScrollView, TouchableOpacity, FlatList, Dimensions } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, useRef } from 'react';

const { width } = Dimensions.get('window');

interface SetLog {
  id: string;
  reps: number;
  weight: number;
  done: boolean;
  ts?: number;
}

interface Exercise {
  id: string;
  name: string;
  loadUnit: 'kg' | 'lb';
  lastWeight: number;
  lastReps: number;
  targetSets: number;
  supersetWith?: string;
  sets: SetLog[];
}

const mockWorkoutData: Exercise[] = [
  {
    id: '1',
    name: 'Bench Press',
    loadUnit: 'kg',
    lastWeight: 70,
    lastReps: 8,
    targetSets: 4,
    sets: [
      { id: '1-1', reps: 8, weight: 70, done: true, ts: Date.now() - 300000 },
      { id: '1-2', reps: 8, weight: 70, done: true, ts: Date.now() - 180000 },
      { id: '1-3', reps: 8, weight: 72.5, done: false },
      { id: '1-4', reps: 8, weight: 72.5, done: false },
    ],
  },
  {
    id: '2',
    name: 'Supinated Chin',
    loadUnit: 'kg',
    lastWeight: 70,
    lastReps: 8,
    targetSets: 4,
    supersetWith: '1',
    sets: [
      { id: '2-1', reps: 8, weight: 70, done: false },
      { id: '2-2', reps: 8, weight: 70, done: false },
      { id: '2-3', reps: 8, weight: 70, done: false },
      { id: '2-4', reps: 8, weight: 70, done: false },
    ],
  },
];

// Generate weight options: previous (-2.5kg), current, next (+2.5kg)
const getWeightOptions = (currentWeight: number): number[] => {
  return [
    Math.max(0, currentWeight - 2.5),
    currentWeight,
    currentWeight + 2.5
  ];
};

interface SetRowProps {
  set: SetLog;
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
  exercise: Exercise;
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

export default function ExerciseScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const [exercises, setExercises] = useState<Exercise[]>(mockWorkoutData);
  const [restTimer, setRestTimer] = useState<number>(92); // 1:32 as shown in image
  const flatListRef = useRef<FlatList>(null);

  const updateSetWeight = (exerciseId: string, setIndex: number, weight: number) => {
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
  };

  const toggleSet = (exerciseId: string, setIndex: number) => {
    setExercises(prev => 
      prev.map(exercise => 
        exercise.id === exerciseId
          ? {
              ...exercise,
              sets: exercise.sets.map((set, idx) => 
                idx === setIndex 
                  ? { ...set, done: !set.done, ts: set.done ? undefined : Date.now() }
                  : set
              )
            }
          : exercise
      )
    );
  };

  const getCompletedSets = () => {
    return exercises.reduce((total, exercise) => 
      total + exercise.sets.filter(set => set.done).length, 0
    );
  };

  const getTotalSets = () => {
    return exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = (getCompletedSets() / getTotalSets()) * 100;

  // Check if user should add weight (all sets completed at current weight)
  const shouldSuggestIncrease = () => {
    const lastExercise = exercises[0];
    return lastExercise.sets.every(set => set.done && set.weight === lastExercise.sets[0].weight);
  };

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      <View style={[styles.stickyHeader, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <FontAwesome name="arrow-left" size={24} color="#333" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.sessionTitle}>Upper 1</Text>
            <TouchableOpacity style={styles.restTimer}>
              <Text style={styles.restTimerText}>{formatTime(restTimer)}</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
        
        <Text style={styles.supersetInfo}>Superset A • Push/Pull heavy</Text>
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

      {/* Floating Coach Bar */}
      {shouldSuggestIncrease() && (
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