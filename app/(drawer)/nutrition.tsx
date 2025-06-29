import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, ScrollView, View as RNView, Alert, Image } from 'react-native';
import { Text, View } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useNutritionCamera } from '@/hooks/useNutritionCamera';
import { SimpleCameraModal } from '@/components/nutrition/SimpleCameraModal';

interface MealData {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  color: string;
  image: string;
}

interface DayNutrition {
  date: Date;
  meals: MealData[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

const sampleMeals: MealData[] = [
  {
    id: '1',
    name: 'Breakfast',
    calories: 420,
    protein: 25,
    carbs: 50,
    fat: 28,
    color: '#4CAF50',
    image: '🥣'
  },
  {
    id: '2',
    name: 'Lunch',
    calories: 650,
    protein: 45,
    carbs: 50,
    fat: 28,
    color: '#2196F3',
    image: '🥗'
  },
  {
    id: '3',
    name: 'Dinner',
    calories: 700,
    protein: 30,
    carbs: 95,
    fat: 25,
    color: '#FF9800',
    image: '🍝'
  },
  {
    id: '4',
    name: 'Snack',
    calories: 160,
    protein: 12,
    carbs: 30,
    fat: 4,
    color: '#9C27B0',
    image: '🍎'
  }
];

const formatWeekday = (date: Date) => {
  return date.toLocaleDateString('en-US', { weekday: 'long' });
};

const formatFullDate = (date: Date) => {
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
};

export default function NutritionScreen() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [meals, setMeals] = useState(sampleMeals);
  const [cameraModalKey, setCameraModalKey] = useState(0); // Key to force CameraModal remount
  
  // Camera functionality
  const userId = 'demo-user'; // TODO: Get from auth context
  const {
    cameraState,
    openCamera,
    closeCamera,
    processCapturedImage,
    resetCameraHook,
  } = useNutritionCamera(userId);

  const goToPreviousDay = () => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() - 1);
      return newDate;
    });
  };

  const goToNextDay = () => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + 1);
      return newDate;
    });
  };

  const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
  const totalProtein = meals.reduce((sum, meal) => sum + meal.protein, 0);
  const totalCarbs = meals.reduce((sum, meal) => sum + meal.carbs, 0);
  const totalFat = meals.reduce((sum, meal) => sum + meal.fat, 0);

  const getProgressBarWidth = (current: number, max: number) => {
    return Math.min((current / max) * 100, 100);
  };

  const renderMacroBar = (protein: number, carbs: number, fat: number) => {
    const total = protein + carbs + fat;
    const proteinPercent = (protein / total) * 100;
    const carbsPercent = (carbs / total) * 100;
    const fatPercent = (fat / total) * 100;

    return (
      <View style={styles.macroBar}>
        <View style={[styles.macroSegment, { width: `${proteinPercent}%`, backgroundColor: '#4CAF50' }]} />
        <View style={[styles.macroSegment, { width: `${carbsPercent}%`, backgroundColor: '#2196F3' }]} />
        <View style={[styles.macroSegment, { width: `${fatPercent}%`, backgroundColor: '#FF9800' }]} />
      </View>
    );
  };

  // Camera handlers
  const handleCameraPress = () => {
    console.log('🎯 About to open camera - forcing complete reset');
    
    // CRITICAL: Reset hook state before opening camera
    resetCameraHook();
    
    // Force component remount
    setCameraModalKey(prevKey => prevKey + 1);
    
    // Small delay to ensure state reset completes
    setTimeout(() => {
      console.log('🎯 Opening camera after reset');
      openCamera();
    }, 100);
  };

  const handleImageCaptured = async (imageUri: string, base64?: string) => {
    console.log('✅ Processing captured meal photo...');
    const mealData = await processCapturedImage(imageUri, base64);
    
    if (mealData) {
      const newMeal: MealData = {
        id: mealData.id,
        name: 'New Meal',
        calories: 350, // Mocked data
        protein: 20,
        carbs: 30,
        fat: 15,
        color: '#8A2BE2', // A new color for captured meals
        image: mealData.imageUri, // Use the captured image URI
      };
      
      setMeals(prevMeals => [newMeal, ...prevMeals]);
    }
  };

  const handleCameraError = (error: string) => {
    Alert.alert('Camera Error', error, [{ text: 'OK' }]);
  };

  return (
    <View style={styles.container}>
      {/* Header with day navigation */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goToPreviousDay} style={styles.navButton}>
          <FontAwesome name="chevron-left" size={20} color="#666" />
        </TouchableOpacity>
        
        <View style={styles.dateContainer}>
          <Text style={styles.dateText}>{formatWeekday(currentDate)}</Text>
          <Text style={styles.dateSubtext}>{formatFullDate(currentDate)}</Text>
        </View>
        
        <TouchableOpacity onPress={goToNextDay} style={styles.navButton}>
          <FontAwesome name="chevron-right" size={20} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Daily Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Daily Total: {totalCalories} kcal</Text>
        <View style={styles.macroRow}>
          <View style={styles.macroItem}>
            <Text style={styles.macroLabel}>P {totalProtein} g</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroLabel}>C {totalCarbs} g</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroLabel}>F {totalFat} g</Text>
          </View>
        </View>
        {renderMacroBar(totalProtein, totalCarbs, totalFat)}
      </View>

      {/* Meals List */}
      <ScrollView style={styles.mealsContainer} showsVerticalScrollIndicator={false}>
        {meals.map((meal) => (
          <TouchableOpacity key={meal.id} style={styles.mealCard}>
            <View style={styles.mealImageContainer}>
              {meal.image.startsWith('file://') ? (
                <Image source={{ uri: meal.image }} style={styles.mealImage} />
              ) : (
                <Text style={styles.mealImageText}>{meal.image}</Text>
              )}
            </View>
            
            <View style={styles.mealContent}>
              <View style={styles.mealHeader}>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.mealCalories}>{meal.calories} kcal</Text>
              </View>
              
              {renderMacroBar(meal.protein, meal.carbs, meal.fat)}
              
              <View style={styles.macroRow}>
                <View style={styles.macroItem}>
                  <Text style={styles.macroValue}>P {meal.protein} g</Text>
                </View>
                <View style={styles.macroItem}>
                  <Text style={styles.macroValue}>C {meal.carbs} g</Text>
                </View>
                <View style={styles.macroItem}>
                  <Text style={styles.macroValue}>F {meal.fat} g</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.actionButton}>
          <FontAwesome name="microphone" size={24} color="#666" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton}>
          <FontAwesome name="comment" size={24} color="#666" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[
            styles.actionButton,
            cameraState.isLoading && styles.actionButtonLoading
          ]}
          onPress={() => {
            console.log('🔥 BUTTON TOUCHED! This should always appear if button works');
            handleCameraPress();
          }}
          disabled={cameraState.isLoading}
          activeOpacity={0.7}
        >
          <FontAwesome 
            name="camera" 
            size={24} 
            color={cameraState.isLoading ? "#999" : "#007AFF"} 
          />
        </TouchableOpacity>
      </View>

      {/* Simple Camera Modal - Like Photo Gallery */}
      {cameraState.isVisible && (
        <SimpleCameraModal
          visible={cameraState.isVisible}
          onClose={closeCamera}
          onCapture={handleImageCaptured}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  navButton: {
    padding: 10,
  },
  dateContainer: {
    alignItems: 'center',
  },
  dateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  dateSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  summaryCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  mealsContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  mealCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mealImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  mealImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  mealImageText: {
    fontSize: 30,
  },
  mealContent: {
    flex: 1,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealName: {
    fontSize: 18,
    fontWeight: '600',
  },
  mealCalories: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
  },
  macroBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
  },
  macroSegment: {
    height: '100%',
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroItem: {
    flex: 1,
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  macroValue: {
    fontSize: 12,
    color: '#666',
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  actionButton: {
    padding: 12,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
  },
  actionButtonLoading: {
    opacity: 0.6,
  },
});