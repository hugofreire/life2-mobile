import { StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';

const { width } = Dimensions.get('window');

// Types matching backend schema from backend-exercise-tasklist.md
interface ExerciseGroup {
  id: string;
  type: 'SUPERSET' | 'STRAIGHT_SETS' | 'CIRCUIT';
  rounds: number;
  exercises: TemplateExercise[];
}

interface TemplateExercise {
  id: string;
  exerciseName: string;
  reps: string;
  notes?: string;
}

interface WorkoutTemplate {
  id: string;
  name: string;
  estimatedDuration: number;
  focus: string;
  exerciseGroups: ExerciseGroup[];
}

interface WeeklySchedule {
  dayOfWeek: number; // 1=Monday, 7=Sunday
  workoutTemplate: WorkoutTemplate | null;
  isRestDay: boolean;
  status: 'completed' | 'today' | 'pending';
}

interface WorkoutProgram {
  id: string;
  name: string;
  description: string;
  currentWeek: number;
  totalWeeks: number;
  weeklySchedule: WeeklySchedule[];
}

// Mock data based on user's example
const mockWorkoutTemplates: { [key: string]: WorkoutTemplate } = {
  'upper-1': {
    id: 'upper-1',
    name: 'Upper Body 1',
    estimatedDuration: 35,
    focus: 'Push/pull heavy then moderate',
    exerciseGroups: [
      {
        id: 'ub1-g1',
        type: 'SUPERSET',
        rounds: 4,
        exercises: [
          { id: 'ub1-e1', exerciseName: 'Bench Press', reps: '5-8' },
          { id: 'ub1-e2', exerciseName: 'Supinated Chin-ups', reps: '5-8' }
        ]
      },
      {
        id: 'ub1-g2',
        type: 'SUPERSET',
        rounds: 3,
        exercises: [
          { id: 'ub1-e3', exerciseName: 'Dumbbell Incline Press', reps: '10-12' },
          { id: 'ub1-e4', exerciseName: 'Seated Row', reps: '10-12' }
        ]
      }
    ]
  },
  'lower-1': {
    id: 'lower-1',
    name: 'Lower Body 1 + Core',
    estimatedDuration: 35,
    focus: 'Hinge and quad balance',
    exerciseGroups: [
      {
        id: 'lb1-g1',
        type: 'SUPERSET',
        rounds: 4,
        exercises: [
          { id: 'lb1-e1', exerciseName: 'Back Squat', reps: '5-8' },
          { id: 'lb1-e2', exerciseName: 'Hanging Knee Raises', reps: '12-15' }
        ]
      },
      {
        id: 'lb1-g2',
        type: 'SUPERSET',
        rounds: 3,
        exercises: [
          { id: 'lb1-e3', exerciseName: 'Romanian Deadlift', reps: '8-10' },
          { id: 'lb1-e4', exerciseName: 'Reverse Lunges', reps: '10-12', notes: 'per leg' }
        ]
      }
    ]
  },
  'bike-hiit': {
    id: 'bike-hiit',
    name: 'Bike HIIT',
    estimatedDuration: 38,
    focus: 'Aerobic power',
    exerciseGroups: [
      {
        id: 'hiit-g1',
        type: 'CIRCUIT',
        rounds: 1,
        exercises: [
          { id: 'hiit-e1', exerciseName: 'Norwegian 4x4 protocol', reps: 'Zone 5 intensity', notes: '5 min warm-up and cool-down' }
        ]
      }
    ]
  },
  'upper-2': {
    id: 'upper-2',
    name: 'Upper Body 2',
    estimatedDuration: 35,
    focus: 'Shoulder health and arms',
    exerciseGroups: [
      {
        id: 'ub2-g1',
        type: 'SUPERSET',
        rounds: 4,
        exercises: [
          { id: 'ub2-e1', exerciseName: 'Overhead Press', reps: '5-8' },
          { id: 'ub2-e2', exerciseName: 'Pendlay Row', reps: '5-8' }
        ]
      },
      {
        id: 'ub2-g2',
        type: 'CIRCUIT',
        rounds: 3,
        exercises: [
          { id: 'ub2-e3', exerciseName: 'Cable Fly', reps: '12' },
          { id: 'ub2-e4', exerciseName: 'Face Pulls', reps: '15' },
          { id: 'ub2-e5', exerciseName: 'Dumbbell Curls', reps: '10' }
        ]
      }
    ]
  },
  'lower-2': {
    id: 'lower-2',
    name: 'Lower Body 2 + Calves',
    estimatedDuration: 35,
    focus: 'Posterior chain emphasis',
    exerciseGroups: [
      {
        id: 'lb2-g1',
        type: 'SUPERSET',
        rounds: 4,
        exercises: [
          { id: 'lb2-e1', exerciseName: 'Trap Bar Deadlift', reps: '5-6' },
          { id: 'lb2-e2', exerciseName: 'Bulgarian Split Squats', reps: '8-10', notes: 'per leg' }
        ]
      },
      {
        id: 'lb2-g2',
        type: 'SUPERSET',
        rounds: 3,
        exercises: [
          { id: 'lb2-e3', exerciseName: 'Seated Calf Raises', reps: '12-15' },
          { id: 'lb2-e4', exerciseName: 'Plank holds', reps: '45 seconds' }
        ]
      }
    ]
  },
  'recovery': {
    id: 'recovery',
    name: 'Easy Recovery',
    estimatedDuration: 30,
    focus: 'Active recovery',
    exerciseGroups: [
      {
        id: 'rec-g1',
        type: 'STRAIGHT_SETS',
        rounds: 1,
        exercises: [
          { id: 'rec-e1', exerciseName: 'Easy bike ride or spin', reps: 'Zone 2', notes: 'with mobility work' }
        ]
      }
    ]
  }
};

const getCurrentDayOfWeek = (): number => {
  const today = new Date();
  return today.getDay() === 0 ? 7 : today.getDay(); // Convert Sunday=0 to Sunday=7
};

const mockWeeklySchedule: WeeklySchedule[] = [
  { dayOfWeek: 1, workoutTemplate: mockWorkoutTemplates['upper-1'], isRestDay: false, status: 'completed' },
  { dayOfWeek: 2, workoutTemplate: mockWorkoutTemplates['lower-1'], isRestDay: false, status: 'completed' },
  { dayOfWeek: 3, workoutTemplate: mockWorkoutTemplates['bike-hiit'], isRestDay: false, status: 'today' },
  { dayOfWeek: 4, workoutTemplate: mockWorkoutTemplates['upper-2'], isRestDay: false, status: 'pending' },
  { dayOfWeek: 5, workoutTemplate: mockWorkoutTemplates['lower-2'], isRestDay: false, status: 'pending' },
  { dayOfWeek: 6, workoutTemplate: mockWorkoutTemplates['recovery'], isRestDay: false, status: 'pending' },
  { dayOfWeek: 7, workoutTemplate: null, isRestDay: true, status: 'pending' },
];

const mockProgram: WorkoutProgram = {
  id: 'upper-lower-hiit',
  name: 'Upper/Lower + HIIT Split',
  description: 'A balanced 6-day program focusing on strength and cardiovascular fitness',
  currentWeek: 1,
  totalWeeks: 4,
  weeklySchedule: mockWeeklySchedule
};

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface DayCardProps {
  schedule: WeeklySchedule;
  dayName: string;
  onPress: () => void;
}

const DayCard = ({ schedule, dayName, onPress }: DayCardProps) => {
  const backgroundColor = useThemeColor({}, 'background');
  
  const getStatusIcon = () => {
    if (schedule.status === 'completed') return '✅';
    if (schedule.status === 'today') return '⭕';
    if (schedule.isRestDay) return '🛌';
    return '⬜';
  };

  const getCardStyle = () => {
    if (schedule.status === 'completed') return styles.dayCardCompleted;
    if (schedule.status === 'today') return styles.dayCardToday;
    return styles.dayCardPending;
  };

  return (
    <TouchableOpacity 
      style={[
        styles.dayCard, 
        getCardStyle(),
        { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }
      ]}
      onPress={onPress}
      disabled={schedule.isRestDay}
      activeOpacity={0.7}
    >
      <Text style={styles.dayName}>{dayName}</Text>
      <Text style={styles.statusIcon}>{getStatusIcon()}</Text>
      
      {schedule.isRestDay ? (
        <Text style={styles.restDayText}>Rest Day</Text>
      ) : (
        <>
          <Text style={styles.workoutName} numberOfLines={2}>
            {schedule.workoutTemplate?.name}
          </Text>
          <Text style={styles.workoutDuration}>
            {schedule.workoutTemplate?.estimatedDuration} min
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

export default function WorkoutProgramScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const [program] = useState<WorkoutProgram>(mockProgram);
  
  const todaySchedule = program.weeklySchedule.find(s => s.status === 'today');
  const completedWorkouts = program.weeklySchedule.filter(s => s.status === 'completed').length;
  const totalWorkouts = program.weeklySchedule.filter(s => !s.isRestDay).length;

  const handleDayPress = (schedule: WeeklySchedule) => {
    if (schedule.isRestDay) return;
    
    // Navigate to individual workout session
    router.push('/workout-session');
  };

  const handleStartTodayWorkout = () => {
    if (todaySchedule) {
      router.push('/workout-session');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <FontAwesome name="arrow-left" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Workout Program</Text>
        </View>
        
        {/* Active Program Info */}
        <View style={styles.programInfo}>
          <Text style={styles.programName}>{program.name}</Text>
          <Text style={styles.programProgress}>
            Week {program.currentWeek} of {program.totalWeeks} • {completedWorkouts}/{totalWorkouts} completed
          </Text>
        </View>
      </View>

      {/* Weekly Calendar */}
      <View style={styles.weekSection}>
        <Text style={styles.sectionTitle}>This Week</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.weeklyCalendar}
        >
          {program.weeklySchedule.map((schedule, index) => (
            <DayCard
              key={schedule.dayOfWeek}
              schedule={schedule}
              dayName={dayNames[index]}
              onPress={() => handleDayPress(schedule)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Today's Workout */}
      {todaySchedule && !todaySchedule.isRestDay && (
        <View style={[styles.todaySection, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
          <Text style={styles.sectionTitle}>Today's Workout</Text>
          <View style={styles.todayWorkoutCard}>
            <View style={styles.todayWorkoutInfo}>
              <Text style={styles.todayWorkoutName}>{todaySchedule.workoutTemplate?.name}</Text>
              <Text style={styles.todayWorkoutDetails}>
                {todaySchedule.workoutTemplate?.estimatedDuration} min • {todaySchedule.workoutTemplate?.focus}
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.startWorkoutButton}
              onPress={handleStartTodayWorkout}
            >
              <FontAwesome name="play" size={16} color="white" style={styles.playIcon} />
              <Text style={styles.startWorkoutText}>Start Workout</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Quick Actions */}
      <View style={[styles.actionsSection, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity style={styles.actionButton} disabled>
          <FontAwesome name="search" size={20} color="#999" />
          <Text style={styles.actionButtonTextDisabled}>Browse Programs</Text>
          <Text style={styles.comingSoonText}>Coming Soon</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton} disabled>
          <FontAwesome name="plus" size={20} color="#999" />
          <Text style={styles.actionButtonTextDisabled}>Custom Workout</Text>
          <Text style={styles.comingSoonText}>Coming Soon</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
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
    marginBottom: 20,
  },
  backButton: {
    padding: 10,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  programInfo: {
    alignItems: 'center',
  },
  programName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  programProgress: {
    fontSize: 16,
    color: '#666',
  },
  weekSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  weeklyCalendar: {
    gap: 12,
    paddingRight: 20,
  },
  dayCard: {
    width: 90,
    height: 120,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  dayCardCompleted: {
    borderWidth: 2,
    borderColor: '#90C695',
  },
  dayCardToday: {
    borderWidth: 2,
    borderColor: '#5B9BD5',
    backgroundColor: '#E3F2FD',
  },
  dayCardPending: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  dayName: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    color: '#666',
  },
  statusIcon: {
    fontSize: 20,
  },
  workoutName: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 14,
  },
  workoutDuration: {
    fontSize: 11,
    color: '#666',
  },
  restDayText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  todaySection: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  todayWorkoutCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  todayWorkoutInfo: {
    flex: 1,
  },
  todayWorkoutName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  todayWorkoutDetails: {
    fontSize: 14,
    color: '#666',
  },
  startWorkoutButton: {
    backgroundColor: '#5B9BD5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  playIcon: {
    marginRight: 8,
  },
  startWorkoutText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  actionsSection: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  actionButtonTextDisabled: {
    fontSize: 16,
    marginLeft: 15,
    flex: 1,
    color: '#999',
  },
  comingSoonText: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
});