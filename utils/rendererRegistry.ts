import React from 'react';
import { AIFunctionType } from '../types/aiFunctionResults';
import { WorkoutDataRenderer } from '../components/chat/messages/renderers/WorkoutDataRenderer';
import { FallbackRenderer } from '../components/chat/messages/renderers/FallbackRenderer';

export type RendererComponent = React.ComponentType<{
  functionName: AIFunctionType;
  rawData: any;
  conversationId: string;
}>;

export class RendererRegistry {
  private static renderers = new Map<string, RendererComponent>();
  
  static register(functionName: AIFunctionType, renderer: RendererComponent) {
    this.renderers.set(functionName, renderer);
  }
  
  static getRenderer(functionName: AIFunctionType): RendererComponent {
    return this.renderers.get(functionName) || FallbackRenderer as any;
  }
  
  static initialize() {
    // Register WorkoutTemplates renderer only (Phase 2 focus)
    this.register('get_workout_templates', WorkoutDataRenderer);
    // Future: Other workout functions, sleep, nutrition, supplement renderers
  }
}