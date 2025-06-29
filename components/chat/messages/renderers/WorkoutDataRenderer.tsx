import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WorkoutTemplatesCard } from '../../cards/WorkoutTemplatesCard';
import { FallbackRenderer } from './FallbackRenderer';
import { AIFunctionType } from '../../../../types/aiFunctionResults';

interface WorkoutDataRendererProps {
  functionName: AIFunctionType;
  rawData: any;
}

export const WorkoutDataRenderer: React.FC<WorkoutDataRendererProps> = ({ 
  functionName, 
  rawData 
}) => {
  const renderContent = () => {
    switch (functionName) {
      case 'get_workout_templates':
        return <WorkoutTemplatesCard data={rawData} />;
      default:
        return <FallbackRenderer data={rawData} functionName={functionName} />;
    }
  };
  
  return (
    <View style={styles.rendererContainer}>
      {renderContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  rendererContainer: {
    marginVertical: 4,
  },
});