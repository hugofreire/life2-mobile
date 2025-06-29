export interface WorkoutTemplateUIModel {
  id: string;
  name: string;
  exerciseCount: number;
  estimatedDuration: string;
  muscleGroups: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  lastUsed?: Date;
  exercises: string[]; // List of exercise names
}