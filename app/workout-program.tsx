import { StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getExerciseApi, WorkoutProgram as ApiWorkoutProgram, WeeklySchedule as ApiWeeklySchedule, WorkoutSession } from '@/services/exerciseApi';

const { width } = Dimensions.get('window');

// Enhanced UI interfaces that extend API types
interface UIWeeklySchedule extends ApiWeeklySchedule {
  status: 'completed' | 'today' | 'pending' | 'active';
}

interface UIWorkoutProgram extends ApiWorkoutProgram {
  currentWeek: number;
  totalWeeks: number;
  weeklySchedule: UIWeeklySchedule[];
}


// Helper function to get day of week correctly (Monday = 1, Sunday = 7)

const getCurrentDayOfWeek = (): number => {
  const today = new Date();
  return today.getDay() === 0 ? 7 : today.getDay(); // Convert Sunday=0 to Sunday=7
};

// Helper function to get the start of the week (Monday)
const getStartOfWeek = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  return new Date(d.setDate(diff));
};

// Helper function to format week range
const formatWeekRange = (startDate: Date): string => {
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 6);
  
  const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
  const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
  const startDay = startDate.getDate();
  const endDay = endDate.getDate();
  
  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}-${endDay}`;
  } else {
    return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
  }
};

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface DayCardProps {
  schedule: UIWeeklySchedule;
  dayName: string;
  date?: Date; // Optional specific date for this day
  isCurrentWeek: boolean;
  onPress: () => void;
}

const DayCard = ({ schedule, dayName, date, isCurrentWeek, onPress }: DayCardProps) => {
  const backgroundColor = useThemeColor({}, 'background');
  
  const getStatusIcon = () => {
    if (schedule.status === 'completed') return '✅';
    if (schedule.status === 'active') return '🔥';  // Active workout session
    if (schedule.status === 'today') return '⭕';
    if (schedule.isRestDay) return '🛌';
    return '⬜';
  };

  const getCardStyle = () => {
    if (schedule.status === 'completed') return styles.dayCardCompleted;
    if (schedule.status === 'active') return styles.dayCardActive;    // New active style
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
      {!isCurrentWeek && date && (
        <Text style={styles.dayDate}>{date.getDate()}</Text>
      )}
      <Text style={styles.statusIcon}>{getStatusIcon()}</Text>
      
      {schedule.isRestDay ? (
        <Text style={styles.restDayText}>Rest Day</Text>
      ) : (
        <>
          <Text style={styles.workoutName} numberOfLines={2}>
            {schedule.workoutTemplate?.name || 'Workout'}
          </Text>
          <Text style={styles.workoutDuration}>
            {schedule.workoutTemplate?.estimatedMinutes || '30'} min
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

export default function WorkoutProgramScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const exerciseApi = getExerciseApi();
  
  // State management
  const [program, setProgram] = useState<UIWorkoutProgram | null>(null);
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Week navigation state
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0); // 0 = current week, -1 = last week, 1 = next week
  const [selectedWeekStart, setSelectedWeekStart] = useState<Date>(getStartOfWeek(new Date()));
  
  // Load workout program data on component mount and when week changes
  useEffect(() => {
    loadWorkoutProgram();
  }, [currentWeekOffset]);

  // Week navigation functions
  const goToPreviousWeek = () => {
    const newOffset = currentWeekOffset - 1;
    setCurrentWeekOffset(newOffset);
    const newWeekStart = new Date(getStartOfWeek(new Date()));
    newWeekStart.setDate(newWeekStart.getDate() + (newOffset * 7));
    setSelectedWeekStart(newWeekStart);
  };

  const goToNextWeek = () => {
    const newOffset = currentWeekOffset + 1;
    setCurrentWeekOffset(newOffset);
    const newWeekStart = new Date(getStartOfWeek(new Date()));
    newWeekStart.setDate(newWeekStart.getDate() + (newOffset * 7));
    setSelectedWeekStart(newWeekStart);
  };
  
  const loadWorkoutProgram = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🏋️ Starting loadWorkoutProgram...');
      
      // Debug: Check auth token first
      const authToken = await AsyncStorage.getItem('authToken');
      console.log('🔑 Auth token exists:', !!authToken);
      
      // Get current active program with detailed logging
      console.log('📞 Calling exerciseApi.getCurrentProgram()...');
      const currentProgram = await exerciseApi.getCurrentProgram();
      console.log('📋 getCurrentProgram result:', currentProgram);
      
      if (!currentProgram) {
        console.warn('⚠️ No active workout program found');
        setError('No active workout program found. Please create a workout program first or contact support if you believe this is an error.');
        return;
      }
      
      // Get weekly schedule for the program
      let weeklySchedule = await exerciseApi.getWeeklySchedule(currentProgram.id);
      
      // If no weekly schedule exists, create a fallback schedule from workout templates
      if (!weeklySchedule || weeklySchedule.length === 0) {
        console.log('No weekly schedule found, fetching workout templates for fallback');
        console.log('📞 Calling exerciseApi.getWorkoutTemplates()...');
        const templates = await exerciseApi.getWorkoutTemplates(currentProgram.id);
        console.log('📋 getWorkoutTemplates result:', templates);
        
        // Create a simple fallback schedule mapping templates to consecutive days
        weeklySchedule = templates.map((template, index) => ({
          id: `fallback-${index}`,
          workoutProgramId: currentProgram.id,
          workoutTemplateId: template.id,
          dayOfWeek: (index % 6) + 1, // Monday=1 to Saturday=6, cycle through
          activeFrom: new Date().toISOString(),
          activeTo: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          workoutProgram: {
            id: currentProgram.id,
            name: currentProgram.name,
          },
          workoutTemplate: {
            id: template.id,
            name: template.name,
            estimatedMinutes: template.estimatedMinutes,
            targetIntensity: null,
          },
          isRestDay: false,
        }));
        
        // Add Sunday as rest day if we have less than 7 days
        if (weeklySchedule.length < 7) {
          weeklySchedule.push({
            id: 'fallback-rest',
            workoutProgramId: currentProgram.id,
            workoutTemplateId: null,
            dayOfWeek: 7, // Sunday
            activeFrom: new Date().toISOString(),
            activeTo: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            workoutProgram: {
              id: currentProgram.id,
              name: currentProgram.name,
            },
            workoutTemplate: null,
            isRestDay: true,
          });
        }
      }
      
      // Get active session to determine current workout status
      console.log('📞 Calling exerciseApi.getActiveSession()...');
      const activeWorkoutSession = await exerciseApi.getActiveSession();
      console.log('📋 getActiveSession result:', activeWorkoutSession);
      setActiveSession(activeWorkoutSession);
      
      // Transform schedule to include status based on selected week and current day
      console.log('🗓️ Starting schedule transformation...');
      const today = new Date();
      const currentDayOfWeek = today.getDay() === 0 ? 7 : today.getDay(); // Convert Sunday (0) to 7
      const isCurrentWeek = currentWeekOffset === 0;
      const selectedWeekEnd = new Date(selectedWeekStart);
      selectedWeekEnd.setDate(selectedWeekStart.getDate() + 6);
      
      console.log('📅 Current day of week:', currentDayOfWeek);
      console.log('📅 Selected week start:', selectedWeekStart);
      console.log('📅 Is current week:', isCurrentWeek);
      console.log('📋 Weekly schedule to process:', weeklySchedule);
      
      const enhancedSchedule: UIWeeklySchedule[] = weeklySchedule.map(schedule => {
        let status: 'completed' | 'today' | 'pending' | 'active' = 'pending';
        
        if (isCurrentWeek) {
          // Current week logic
          if (schedule.dayOfWeek === currentDayOfWeek) {
            if (activeWorkoutSession && 
                activeWorkoutSession.workoutTemplateId === schedule.workoutTemplate?.id) {
              status = 'active'; // Currently in progress
            } else {
              status = 'today'; // Available for today
            }
          } else if (schedule.dayOfWeek < currentDayOfWeek) {
            // Past days - check if they have completed sessions (simplified for now)
            status = 'pending'; // TODO: Check actual completion status from database
          }
        } else {
          // Past or future weeks - all days are available for logging
          status = 'pending';
        }
        
        return {
          ...schedule,
          status
        };
      });
      
      // Create enhanced program object
      const enhancedProgram: UIWorkoutProgram = {
        ...currentProgram,
        currentWeek: 1, // TODO: Calculate actual current week
        totalWeeks: 8,  // TODO: Get from program settings
        weeklySchedule: enhancedSchedule
      };
      
      console.log('✅ Enhanced program ready:', enhancedProgram);
      setProgram(enhancedProgram);
      console.log('🎉 loadWorkoutProgram completed successfully!');
    } catch (err) {
      console.error('Error loading workout program:', err);
      
      // Check if it's an authentication error
      if (err.message && err.message.includes('Authentication failed')) {
        setError('Your session has expired. Please log in again.');
        // Optionally redirect to login screen
        // router.push('/auth/login');
      } else {
        setError('Failed to load workout program. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };
  
  const handleDayPress = async (schedule: UIWeeklySchedule) => {
    if (schedule.isRestDay) return;
    
    if (schedule.status === 'active' && activeSession) {
      // Navigate to existing active session (only possible for current week)
      router.push(`/workout-session?sessionId=${activeSession.id}`);
    } else if (schedule.workoutTemplate?.id) {
      // Calculate the specific date for this workout
      const workoutDate = new Date(selectedWeekStart);
      workoutDate.setDate(selectedWeekStart.getDate() + (schedule.dayOfWeek - 1)); // dayOfWeek is 1-based
      
      // Navigate to create new session with template ID and specific date
      const dateParam = workoutDate.toISOString().split('T')[0]; // YYYY-MM-DD format
      router.push(`/workout-session?templateId=${schedule.workoutTemplate.id}&date=${dateParam}`);
    }
  };

  const handleStartTodayWorkout = async () => {
    const todaySchedule = program?.weeklySchedule.find(s => s.status === 'today' || s.status === 'active');
    
    if (todaySchedule?.status === 'active' && activeSession) {
      // Continue existing active session
      router.push(`/workout-session?sessionId=${activeSession.id}`);
    } else if (todaySchedule?.workoutTemplate) {
      // Start new session with template ID
      router.push(`/workout-session?templateId=${todaySchedule.workoutTemplate.id}`);
    }
  };
  
  // Loading state
  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#5B9BD5" />
        <Text style={styles.loadingText}>Loading workout program...</Text>
      </View>
    );
  }
  
  // Error state
  if (error || !program) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <FontAwesome name="exclamation-circle" size={60} color="#999" />
        <Text style={styles.errorText}>{error || 'No workout program found'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadWorkoutProgram}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }
  
  // Calculate stats
  const todaySchedule = program.weeklySchedule.find(s => s.status === 'today' || s.status === 'active');
  const completedWorkouts = program.weeklySchedule.filter(s => s.status === 'completed').length;
  const totalWorkouts = program.weeklySchedule.filter(s => !s.isRestDay).length;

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
        <View style={styles.weekHeader}>
          <TouchableOpacity 
            style={styles.weekNavButton}
            onPress={goToPreviousWeek}
            activeOpacity={0.7}
          >
            <FontAwesome name="chevron-left" size={18} color="#5B9BD5" />
          </TouchableOpacity>
          
          <Text style={styles.sectionTitle}>
            {currentWeekOffset === 0 ? 'This Week' : formatWeekRange(selectedWeekStart)}
          </Text>
          
          <TouchableOpacity 
            style={styles.weekNavButton}
            onPress={goToNextWeek}
            activeOpacity={0.7}
          >
            <FontAwesome name="chevron-right" size={18} color="#5B9BD5" />
          </TouchableOpacity>
        </View>
        
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.weeklyCalendar}
        >
          {program.weeklySchedule.map((schedule, index) => {
            const cardDate = new Date(selectedWeekStart);
            cardDate.setDate(selectedWeekStart.getDate() + index);
            
            return (
              <DayCard
                key={schedule.dayOfWeek}
                schedule={schedule}
                dayName={dayNames[index]}
                date={cardDate}
                isCurrentWeek={currentWeekOffset === 0}
                onPress={() => handleDayPress(schedule)}
              />
            );
          })}
        </ScrollView>
      </View>

      {/* Today's Workout */}
      {todaySchedule && !todaySchedule.isRestDay && (
        <View style={[styles.todaySection, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
          <Text style={styles.sectionTitle}>
            {todaySchedule.status === 'active' ? 'Active Workout' : 'Today\'s Workout'}
          </Text>
          <View style={styles.todayWorkoutCard}>
            <View style={styles.todayWorkoutInfo}>
              <Text style={styles.todayWorkoutName}>{todaySchedule.workoutTemplate?.name || 'Today\'s Workout'}</Text>
              <Text style={styles.todayWorkoutDetails}>
                {todaySchedule.workoutTemplate?.estimatedMinutes || '30'} min
                {todaySchedule.workoutTemplate?.targetIntensity && ` • ${todaySchedule.workoutTemplate.targetIntensity} intensity`}
                {todaySchedule.status === 'active' && ' • IN PROGRESS'}
              </Text>
            </View>
            <TouchableOpacity 
              style={[
                styles.startWorkoutButton,
                todaySchedule.status === 'active' && styles.continueWorkoutButton
              ]}
              onPress={handleStartTodayWorkout}
            >
              <FontAwesome 
                name={todaySchedule.status === 'active' ? 'play-circle' : 'play'} 
                size={16} 
                color="white" 
                style={styles.playIcon} 
              />
              <Text style={styles.startWorkoutText}>
                {todaySchedule.status === 'active' ? 'Continue Workout' : 'Start Workout'}
              </Text>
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
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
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
  weekHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  weekNavButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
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
  dayCardActive: {
    borderWidth: 2,
    borderColor: '#FF6B35',
    backgroundColor: '#FFF3E0',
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
  dayDate: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 2,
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
  continueWorkoutButton: {
    backgroundColor: '#FF6B35',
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