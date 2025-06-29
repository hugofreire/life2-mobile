import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WorkoutDataTransformer } from '../../../utils/dataTransformers/workoutDataTransformer';
import { WorkoutTemplateUIModel } from '../../../types/workoutUIModels';

interface WorkoutTemplatesCardProps {
  data: any;
}

export const WorkoutTemplatesCard: React.FC<WorkoutTemplatesCardProps> = ({ data }) => {
  const templates = WorkoutDataTransformer.transformWorkoutTemplates(data);
  
  if (templates.length === 0) {
    return (
      <View style={styles.cardContainer}>
        <Text style={styles.emptyText}>No workout templates found</Text>
      </View>
    );
  }
  
  return (
    <View style={styles.cardContainer}>
      <View style={styles.cardHeader}>
        <Ionicons name="fitness-outline" size={20} color="#007AFF" />
        <Text style={styles.cardTitle}>
          Your Workout Templates ({templates.length})
        </Text>
      </View>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.templatesScroll}
      >
        {templates.map(template => (
          <WorkoutTemplateCard key={template.id} template={template} />
        ))}
      </ScrollView>
    </View>
  );
};

interface WorkoutTemplateCardProps {
  template: WorkoutTemplateUIModel;
}

const WorkoutTemplateCard: React.FC<WorkoutTemplateCardProps> = ({ template }) => {
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return '#4CAF50';
      case 'Intermediate': return '#FF9800';
      case 'Advanced': return '#F44336';
      default: return '#757575';
    }
  };
  
  return (
    <View style={styles.templateCard}>
      <Text style={styles.templateName} numberOfLines={2}>
        {template.name}
      </Text>
      
      <View style={styles.templateStats}>
        <View style={styles.statItem}>
          <Ionicons name="barbell-outline" size={16} color="#666" />
          <Text style={styles.statText}>{template.exerciseCount} exercises</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="time-outline" size={16} color="#666" />
          <Text style={styles.statText}>{template.estimatedDuration}</Text>
        </View>
      </View>
      
      {template.exercises.length > 0 && (
        <View style={styles.exercisesList}>
          <Text style={styles.exercisesTitle}>Exercises:</Text>
          <Text style={styles.exercisesText} numberOfLines={2}>
            {template.exercises.join(' • ')}
          </Text>
        </View>
      )}
      
      <View style={styles.muscleGroups}>
        {template.muscleGroups.map((group, index) => (
          <View key={`${group}-${index}`} style={styles.muscleTag}>
            <Text style={styles.muscleTagText}>{group}</Text>
          </View>
        ))}
      </View>
      
      <View style={styles.templateFooter}>
        <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(template.difficulty) }]}>
          <Text style={styles.difficultyText}>{template.difficulty}</Text>
        </View>
        {template.lastUsed && (
          <Text style={styles.lastUsed}>
            Last: {formatRelativeDate(template.lastUsed)}
          </Text>
        )}
      </View>
    </View>
  );
};

const formatRelativeDate = (date: Date): string => {
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return `${Math.floor(diffDays / 30)} months ago`;
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginLeft: 8,
  },
  templatesScroll: {
    marginBottom: 0,
  },
  templateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 16,
    marginRight: 12,
    width: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  templateName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  templateStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  exercisesList: {
    marginBottom: 12,
  },
  exercisesTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  exercisesText: {
    fontSize: 11,
    color: '#666',
    lineHeight: 16,
  },
  muscleGroups: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  muscleTag: {
    backgroundColor: '#E3F2FD',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
  },
  muscleTagText: {
    fontSize: 12,
    color: '#1976D2',
  },
  templateFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  difficultyBadge: {
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  difficultyText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  lastUsed: {
    fontSize: 12,
    color: '#999',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 14,
  },
});