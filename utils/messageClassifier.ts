import { Message } from '../types/chat';
import { AIFunctionResult, AIFunctionType } from '../types/aiFunctionResults';

export class MessageClassifier {
  static isAIFunctionResult(data: any): data is AIFunctionResult {
    return data?.type === 'function_results' && 
           Array.isArray(data?.results) &&
           data.results.length > 0;
  }
  
  static extractFunctionType(functionName: string): AIFunctionType {
    // Map function names to types
    return functionName as AIFunctionType;
  }
  
  static createAIFunctionMessage(
    data: AIFunctionResult, 
    conversationId: string
  ): Message {
    // Create properly typed Message with AI function result
    const firstResult = data.results[0]; // For now, handle first result
    
    return {
      id: `ai-func-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      conversationId,
      content: '', // AI function results don't have text content
      role: 'assistant',
      timestamp: new Date(data.timestamp),
      messageType: 'ai_function_result',
      aiFunctionResult: {
        type: 'function_results',
        functionName: firstResult.functionName,
        results: firstResult.result,
        timestamp: new Date(data.timestamp),
        conversationId
      }
    };
  }
}