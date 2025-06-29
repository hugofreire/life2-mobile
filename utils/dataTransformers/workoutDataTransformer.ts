import { WorkoutTemplateUIModel } from '../../types/workoutUIModels';

export class WorkoutDataTransformer {
  static transformWorkoutTemplates(rawData: any): WorkoutTemplateUIModel[] {
    console.log('🔄 WorkoutDataTransformer - Raw data received:');
    console.log('📊 FULL JSON OBJECT:', JSON.stringify(rawData, null, 2));
    console.log('📊 Type of rawData:', typeof rawData);
    console.log('📊 Is Array:', Array.isArray(rawData));
    console.log('📊 Object keys:', rawData ? Object.keys(rawData) : 'null/undefined');
    
    // Handle the nested structure from AI function results
    let templates: any[] = [];
    
    // Check for the exact structure from AI function calling: results[0].result.data.templates
    if (rawData?.results && Array.isArray(rawData.results) && rawData.results.length > 0) {
      console.log('🔍 Processing as AI function result with .results array, length:', rawData.results.length);
      const firstResult = rawData.results[0];
      console.log('🔍 First result:', JSON.stringify(firstResult, null, 2));
      
      if (firstResult?.result?.data?.templates) {
        templates = firstResult.result.data.templates;
        console.log('✅ Extracted templates from AI function result (results[0].result.data.templates):', templates.length);
        console.log('📋 Templates:', JSON.stringify(templates, null, 2));
      } else {
        console.log('❌ No templates found in results[0].result.data.templates');
        console.log('🔍 firstResult.result:', firstResult?.result);
        console.log('🔍 firstResult.result.data:', firstResult?.result?.data);
      }
    }
    // Legacy support: check if rawData is directly the results array 
    else if (Array.isArray(rawData) && rawData.length > 0) {
      console.log('🔍 Processing as legacy results array, length:', rawData.length);
      const firstResult = rawData[0];
      console.log('🔍 First result:', JSON.stringify(firstResult, null, 2));
      
      if (firstResult?.result?.data?.templates) {
        templates = firstResult.result.data.templates;
        console.log('✅ Extracted templates from legacy AI function result:', templates.length);
        console.log('📋 Templates:', JSON.stringify(templates, null, 2));
      } else {
        console.log('❌ No templates found in firstResult.result.data.templates');
        console.log('🔍 firstResult.result:', firstResult?.result);
        console.log('🔍 firstResult.result.data:', firstResult?.result?.data);
      }
    }
    // NEW: Handle direct API response format: { success: true, data: { templates: [...] } }
    else if (rawData?.success && rawData?.data?.templates) {
      templates = rawData.data.templates;
      console.log('✅ Extracted templates from direct API response (rawData.data.templates):', templates.length);
      console.log('📋 Templates:', JSON.stringify(templates, null, 2));
    }
    // Direct templates access
    else if (rawData?.templates) {
      templates = rawData.templates;
      console.log('✅ Found direct templates array:', templates.length);
    } 
    // Raw data is already templates array
    else if (Array.isArray(rawData)) {
      templates = rawData;
      console.log('✅ Raw data is templates array:', templates.length);
    } 
    else {
      console.log('❌ Unable to find templates in any expected location');
      console.log('🔍 Checking all possible paths:');
      console.log('  - rawData.results:', rawData?.results);
      console.log('  - rawData.results?.[0]:', rawData?.results?.[0]);
      console.log('  - rawData.results?.[0]?.result:', rawData?.results?.[0]?.result);
      console.log('  - rawData.results?.[0]?.result?.data:', rawData?.results?.[0]?.result?.data);
      console.log('  - rawData.results?.[0]?.result?.data?.templates:', rawData?.results?.[0]?.result?.data?.templates);
      console.log('  - rawData.success:', rawData?.success);
      console.log('  - rawData.data:', rawData?.data);
      console.log('  - rawData.data?.templates:', rawData?.data?.templates);
      console.log('  - rawData.templates:', rawData?.templates);
      console.log('  - rawData[0]:', rawData?.[0]);
      console.log('  - rawData[0]?.result:', rawData?.[0]?.result);
      console.log('  - rawData[0]?.result?.data:', rawData?.[0]?.result?.data);
      console.log('  - rawData[0]?.result?.data?.templates:', rawData?.[0]?.result?.data?.templates);
    }
    
    if (!Array.isArray(templates)) {
      console.warn('❌ WorkoutDataTransformer: Expected array of templates, got:', typeof templates);
      console.log('📊 templates value:', templates);
      return [];
    }
    
    return templates.map(template => ({
      id: template.id,
      name: template.name,
      exerciseCount: template._count?.exerciseGroups || 0,
      estimatedDuration: `${template.estimatedMinutes || 0} min`,
      muscleGroups: this.extractMuscleGroups(template.exerciseGroups || []),
      difficulty: this.calculateDifficulty(template),
      lastUsed: template.lastWorkoutSession ? new Date(template.lastWorkoutSession) : undefined,
      exercises: this.extractExerciseNames(template.exerciseGroups || [])
    }));
  }
  
  private static extractMuscleGroups(exerciseGroups: any[]): string[] {
    const groups = new Set<string>();
    
    exerciseGroups.forEach(group => {
      group.templateExercises?.forEach((templateExercise: any) => {
        const muscleGroups = templateExercise.exercise?.muscleGroups || [];
        muscleGroups.forEach((muscle: string) => {
          // Convert snake_case to Title Case
          const formatted = muscle
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
          groups.add(formatted);
        });
      });
    });
    
    return Array.from(groups).slice(0, 3); // Top 3 muscle groups
  }
  
  private static calculateDifficulty(template: any): 'Beginner' | 'Intermediate' | 'Advanced' {
    const intensity = template.targetIntensity;
    const exerciseGroupCount = template._count?.exerciseGroups || 0;
    
    // Check for compound exercises
    let compoundCount = 0;
    template.exerciseGroups?.forEach((group: any) => {
      group.templateExercises?.forEach((templateExercise: any) => {
        if (templateExercise.exercise?.category === 'compound') {
          compoundCount++;
        }
      });
    });
    
    // Difficulty logic based on intensity and compound exercises
    if (intensity === 'HEAVY' && compoundCount >= 3) return 'Advanced';
    if (intensity === 'HEAVY' || compoundCount >= 2) return 'Intermediate';
    return 'Beginner';
  }
  
  private static extractExerciseNames(exerciseGroups: any[]): string[] {
    const exercises: string[] = [];
    
    exerciseGroups.forEach(group => {
      group.templateExercises?.forEach((templateExercise: any) => {
        const exerciseName = templateExercise.exercise?.name;
        if (exerciseName && !exercises.includes(exerciseName)) {
          exercises.push(exerciseName);
        }
      });
    });
    
    return exercises;
  }
}