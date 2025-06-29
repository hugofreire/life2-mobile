export interface AIFunctionResult {
  type: 'function_results';
  functionName: string;
  results: any;
  timestamp: Date;
  conversationId: string;
}

export type AIFunctionType = 
  | 'get_workout_templates'
  | 'get_workout_programs' 
  | 'get_user_exercises'
  | 'get_workout_sessions'
  | 'get_sleep_data'        // Future
  | 'get_supplement_data'   // Future
  | 'get_nutrition_data';   // Future