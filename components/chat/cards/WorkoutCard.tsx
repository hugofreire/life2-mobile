import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface WorkoutCardProps {
  type: string;
  data: any;
}

export const WorkoutCard: React.FC<WorkoutCardProps> = ({ type, data }) => {
  const renderContent = () => {
    switch (type) {
      case 'templates':
        return <WorkoutTemplatesCard data={data} />;
      case 'programs':
        return <WorkoutProgramsCard data={data} />;
      case 'exercises':
        return <ExercisesCard data={data} />;
      case 'sessions':
        return <WorkoutSessionsCard data={data} />;
      default:
        return <FallbackCard type={type} data={data} />;
    }
  };

  return (
    <View style={styles.cardContainer}>
      {renderContent()}
    </View>
  );
};

// Workout Templates Card Component
const WorkoutTemplatesCard: React.FC<{ data: any }> = ({ data }) => {
  const { templates, count } = data;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="fitness-outline" size={20} color="#007AFF" />
        <Text style={styles.cardTitle}>
          Your Workout Templates ({count})
        </Text>
      </View>
      
      {templates && templates.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {templates.map((template: any, index: number) => (
            <WorkoutTemplateItem key={template.id || index} template={template} />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.emptyText}>No templates found</Text>
      )}
      
      <TouchableOpacity style={styles.viewAllButton}>
        <Text style={styles.viewAllText}>View All Templates</Text>
      </TouchableOpacity>
    </View>
  );
};

// Individual Template Item
const WorkoutTemplateItem: React.FC<{ template: any }> = ({ template }) => {
  const exerciseCount = template.exercises?.length || 0;
  const estimatedDuration = exerciseCount * 4; // ~4 min per exercise
  
  return (
    <View style={styles.templateItem}>
      <Text style={styles.templateName}>{template.name}</Text>
      <View style={styles.templateStats}>
        <Text style={styles.statText}>{exerciseCount} exercises</Text>
        <Text style={styles.statText}>{estimatedDuration} min</Text>
      </View>
      {template.exercises && template.exercises.length > 0 && (
        <View style={styles.exercisesList}>
          {template.exercises.slice(0, 3).map((exercise: any, index: number) => (
            <Text key={index} style={styles.exerciseName} numberOfLines={1}>
              • {exercise.exercise?.name || exercise.name || 'Exercise'}
            </Text>
          ))}
          {template.exercises.length > 3 && (
            <Text style={styles.moreExercises}>+{template.exercises.length - 3} more</Text>
          )}
        </View>
      )}
    </View>
  );
};

// Workout Programs Card Component
const WorkoutProgramsCard: React.FC<{ data: any }> = ({ data }) => {
  const { programs, count, summary } = data;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="calendar-outline" size={20} color="#28A745" />
        <Text style={styles.cardTitle}>
          Your Workout Programs ({count})
        </Text>
      </View>
      
      {summary?.activeProgram && (
        <View style={styles.activeProgramBanner}>
          <Ionicons name="star" size={16} color="#FFD700" />
          <Text style={styles.activeProgramText}>
            Active: {summary.activeProgram}
          </Text>
        </View>
      )}
      
      {programs && programs.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {programs.map((program: any, index: number) => (
            <WorkoutProgramItem key={program.id || index} program={program} />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.emptyText}>No programs found</Text>
      )}
    </View>
  );
};

// Individual Program Item
const WorkoutProgramItem: React.FC<{ program: any }> = ({ program }) => {
  const workoutCount = program.workouts?.length || 0;
  
  return (
    <View style={styles.programItem}>
      <Text style={styles.programName}>{program.name}</Text>
      <View style={styles.programStats}>
        <Text style={styles.statText}>{workoutCount} workouts</Text>
        {program.isActive && (
          <View style={styles.activeIndicator}>
            <Text style={styles.activeText}>Active</Text>
          </View>
        )}
      </View>
      <Text style={styles.programDescription} numberOfLines={2}>
        {program.description || 'Structured workout program'}
      </Text>
    </View>
  );
};

// Exercises Card Component
const ExercisesCard: React.FC<{ data: any }> = ({ data }) => {
  const { exercises, count, summary } = data;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="barbell-outline" size={20} color="#DC3545" />
        <Text style={styles.cardTitle}>
          Exercise Library ({count})
        </Text>
      </View>
      
      {summary?.categories && summary.categories.length > 0 && (
        <View style={styles.categoriesContainer}>
          {summary.categories.slice(0, 4).map((category: string, index: number) => (
            <View key={index} style={styles.categoryTag}>
              <Text style={styles.categoryText}>{category}</Text>
            </View>
          ))}
        </View>
      )}
      
      {exercises && exercises.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {exercises.slice(0, 6).map((exercise: any, index: number) => (
            <ExerciseItem key={exercise.id || index} exercise={exercise} />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.emptyText}>No exercises found</Text>
      )}
    </View>
  );
};

// Individual Exercise Item
const ExerciseItem: React.FC<{ exercise: any }> = ({ exercise }) => {
  return (
    <View style={styles.exerciseItem}>
      <Text style={styles.exerciseItemName}>{exercise.name}</Text>
      <Text style={styles.exerciseCategory}>{exercise.category || 'Exercise'}</Text>
      {exercise.primaryMuscles && exercise.primaryMuscles.length > 0 && (
        <Text style={styles.exerciseMuscles} numberOfLines={1}>
          {exercise.primaryMuscles.slice(0, 2).join(', ')}
        </Text>
      )}
    </View>
  );
};

// Workout Sessions Card Component
const WorkoutSessionsCard: React.FC<{ data: any }> = ({ data }) => {
  const { sessions, count, summary } = data;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="trophy-outline" size={20} color="#FFA500" />
        <Text style={styles.cardTitle}>
          Workout History ({count})
        </Text>
      </View>
      
      {summary && (
        <View style={styles.summaryStats}>
          <StatItem 
            label="Completed" 
            value={summary.completedSessions || 0} 
            icon="checkmark-circle"
          />
          <StatItem 
            label="This Week" 
            value={summary.thisWeek || 0} 
            icon="calendar"
          />
        </View>
      )}
      
      {sessions && sessions.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {sessions.slice(0, 5).map((session: any, index: number) => (
            <WorkoutSessionItem key={session.id || index} session={session} />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.emptyText}>No workout sessions found</Text>
      )}
    </View>
  );
};

// Individual Session Item
const WorkoutSessionItem: React.FC<{ session: any }> = ({ session }) => {
  const date = new Date(session.startTime || session.date);
  const formattedDate = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  
  return (
    <View style={styles.sessionItem}>
      <Text style={styles.sessionDate}>{formattedDate}</Text>
      <Text style={styles.sessionName}>{session.workoutTemplate?.name || 'Workout'}</Text>
      <View style={styles.sessionStats}>
        <Text style={styles.sessionDuration}>
          {session.duration ? `${Math.round(session.duration / 60)}m` : '--'}
        </Text>
        <View style={[styles.statusIndicator, { 
          backgroundColor: session.status === 'completed' ? '#28A745' : '#FFA500' 
        }]}>
          <Text style={styles.statusText}>
            {session.status || 'In Progress'}
          </Text>
        </View>
      </View>
    </View>
  );
};

// Fallback Card for Unknown Types
const FallbackCard: React.FC<{ type: string; data: any }> = ({ type, data }) => {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="help-circle-outline" size={20} color="#6C757D" />
        <Text style={styles.cardTitle}>
          {type.charAt(0).toUpperCase() + type.slice(1)} Data
        </Text>
      </View>
      <Text style={styles.fallbackText}>
        Data available for {type}
      </Text>
      <Text style={styles.fallbackData} numberOfLines={3}>
        {JSON.stringify(data, null, 2)}
      </Text>
    </View>
  );
};

// Reusable Stat Item Component
const StatItem: React.FC<{ label: string; value: number | string; icon: string }> = ({ 
  label, 
  value, 
  icon 
}) => {
  return (
    <View style={styles.statItem}>
      <Ionicons name={icon as any} size={16} color="#007AFF" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginVertical: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1D1D1F',
    marginLeft: 8,
  },
  horizontalScroll: {
    marginVertical: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    fontStyle: 'italic',
    marginVertical: 16,
  },
  viewAllButton: {
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 8,
  },
  viewAllText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  
  // Template Item Styles
  templateItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    width: 160,
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
  },
  templateName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 4,
  },
  templateStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  exercisesList: {
    marginTop: 4,
  },
  exerciseName: {
    fontSize: 12,
    color: '#48484A',
    marginBottom: 2,
  },
  moreExercises: {
    fontSize: 12,
    color: '#8E8E93',
    fontStyle: 'italic',
  },
  
  // Program Item Styles
  programItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    width: 160,
    borderLeftWidth: 3,
    borderLeftColor: '#28A745',
  },
  programName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 4,
  },
  programStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  programDescription: {
    fontSize: 12,
    color: '#48484A',
    lineHeight: 16,
  },
  activeProgramBanner: {
    backgroundColor: '#FFF3CD',
    borderRadius: 6,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  activeProgramText: {
    fontSize: 12,
    color: '#856404',
    marginLeft: 4,
    fontWeight: '500',
  },
  activeIndicator: {
    backgroundColor: '#28A745',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  activeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  
  // Exercise Item Styles
  exerciseItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    width: 140,
    borderLeftWidth: 3,
    borderLeftColor: '#DC3545',
  },
  exerciseItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 4,
  },
  exerciseCategory: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 4,
  },
  exerciseMuscles: {
    fontSize: 11,
    color: '#48484A',
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  categoryTag: {
    backgroundColor: '#E9ECEF',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 4,
  },
  categoryText: {
    fontSize: 12,
    color: '#495057',
  },
  
  // Session Item Styles
  sessionItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    width: 140,
    borderLeftWidth: 3,
    borderLeftColor: '#FFA500',
  },
  sessionDate: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 4,
  },
  sessionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 8,
  },
  sessionStats: {
    flexDirection: 'column',
  },
  sessionDuration: {
    fontSize: 12,
    color: '#48484A',
    marginBottom: 4,
  },
  statusIndicator: {
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  
  // Summary Stats
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    paddingVertical: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1D1D1F',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  
  // Fallback Styles
  fallbackText: {
    fontSize: 14,
    color: '#48484A',
    marginBottom: 8,
  },
  fallbackData: {
    fontSize: 12,
    color: '#8E8E93',
    backgroundColor: '#F8F9FA',
    padding: 8,
    borderRadius: 4,
    fontFamily: 'monospace',
  },
});