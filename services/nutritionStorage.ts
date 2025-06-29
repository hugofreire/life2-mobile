import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { MealImageData, STORAGE_KEYS } from '@/types/nutrition';

/**
 * Nutrition Storage Service
 * Handles local storage of meal images and metadata
 * Supports both native (file system) and web (base64) storage
 */
export class NutritionStorageService {
  /**
   * Generate unique storage key for meal image
   */
  private static generateImageKey(timestamp: number, userId: string): string {
    return `${STORAGE_KEYS.MEAL_IMAGE_PREFIX}${timestamp}_${userId}`;
  }

  /**
   * Save meal image data with permanent storage
   * @param imageUri - Local URI of captured image
   * @param userId - Current user ID
   * @param notes - Optional notes about the meal
   * @param location - Optional location data
   * @returns Promise<MealImageData> - Saved meal data
   */
  static async saveMealImage(
    imageUri: string,
    userId: string,
    notes?: string,
    location?: string,
    providedBase64?: string
  ): Promise<MealImageData> {
    try {
      const timestamp = Date.now();
      const date = new Date(timestamp).toISOString().split('T')[0]; // YYYY-MM-DD
      const imageKey = this.generateImageKey(timestamp, userId);
      
      let finalImageUri = imageUri;
      let imageBase64: string | undefined = providedBase64;

      if (Platform.OS === 'web') {
        // Web: Convert to base64 and store in localStorage (if not provided)
        if (!imageBase64) {
          const response = await fetch(imageUri);
          const blob = await response.blob();
          const base64 = await this.blobToBase64(blob);
          imageBase64 = base64;
        }
        
        // Store base64 in localStorage for web
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(imageKey, imageBase64);
        }
      } else {
        // Native: Save to permanent directory
        const fileExtension = imageUri.split('.').pop() || 'jpg';
        const fileName = `${imageKey}.${fileExtension}`;
        const permanentUri = `${FileSystem.documentDirectory}nutrition_images/${fileName}`;
        
        // Ensure directory exists
        const dirUri = `${FileSystem.documentDirectory}nutrition_images/`;
        const dirInfo = await FileSystem.getInfoAsync(dirUri);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(dirUri, { intermediates: true });
        }
        
        // Copy image to permanent location
        await FileSystem.copyAsync({
          from: imageUri,
          to: permanentUri,
        });
        
        finalImageUri = permanentUri;
      }

      // Create meal data object
      const mealData: MealImageData = {
        id: imageKey,
        userId,
        date,
        timestamp,
        imageUri: finalImageUri,
        imageBase64,
        location,
        notes,
      };

      // Save metadata to AsyncStorage
      await this.saveMealMetadata(mealData);

      return mealData;
    } catch (error) {
      console.error('Error saving meal image:', error);
      throw new Error('Failed to save meal image');
    }
  }

  /**
   * Save meal metadata to AsyncStorage
   */
  private static async saveMealMetadata(mealData: MealImageData): Promise<void> {
    try {
      // Get existing meal images list
      const existingImagesJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_IMAGES);
      const existingImages: MealImageData[] = existingImagesJson 
        ? JSON.parse(existingImagesJson) 
        : [];

      // Add new meal data
      existingImages.push(mealData);

      // Save updated list
      await AsyncStorage.setItem(STORAGE_KEYS.MEAL_IMAGES, JSON.stringify(existingImages));
    } catch (error) {
      console.error('Error saving meal metadata:', error);
      throw error;
    }
  }

  /**
   * Get all meal images for a user
   */
  static async getMealImages(userId: string): Promise<MealImageData[]> {
    try {
      const imagesJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_IMAGES);
      if (!imagesJson) return [];

      const allImages: MealImageData[] = JSON.parse(imagesJson);
      return allImages.filter(image => image.userId === userId);
    } catch (error) {
      console.error('Error getting meal images:', error);
      return [];
    }
  }

  /**
   * Get meal images for a specific date
   */
  static async getMealImagesByDate(userId: string, date: string): Promise<MealImageData[]> {
    try {
      const allImages = await this.getMealImages(userId);
      return allImages.filter(image => image.date === date);
    } catch (error) {
      console.error('Error getting meal images by date:', error);
      return [];
    }
  }

  /**
   * Get image URI for display (handles web base64 conversion)
   */
  static async getImageUri(mealData: MealImageData): Promise<string> {
    if (Platform.OS === 'web' && mealData.imageBase64) {
      return mealData.imageBase64;
    }
    
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      // Fallback: try to get from localStorage
      const base64 = window.localStorage.getItem(mealData.id);
      if (base64) return base64;
    }
    
    return mealData.imageUri;
  }

  /**
   * Delete a meal image and its metadata
   */
  static async deleteMealImage(mealId: string): Promise<void> {
    try {
      // Remove from metadata list
      const imagesJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_IMAGES);
      if (imagesJson) {
        const allImages: MealImageData[] = JSON.parse(imagesJson);
        const updatedImages = allImages.filter(image => image.id !== mealId);
        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_IMAGES, JSON.stringify(updatedImages));
      }

      // Remove file on native platforms
      if (Platform.OS !== 'web') {
        const mealData = await this.getMealById(mealId);
        if (mealData && mealData.imageUri) {
          const fileInfo = await FileSystem.getInfoAsync(mealData.imageUri);
          if (fileInfo.exists) {
            await FileSystem.deleteAsync(mealData.imageUri);
          }
        }
      } else if (typeof window !== 'undefined') {
        // Remove from localStorage on web
        window.localStorage.removeItem(mealId);
      }
    } catch (error) {
      console.error('Error deleting meal image:', error);
      throw error;
    }
  }

  /**
   * Get a specific meal by ID
   */
  private static async getMealById(mealId: string): Promise<MealImageData | null> {
    try {
      const imagesJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_IMAGES);
      if (!imagesJson) return null;

      const allImages: MealImageData[] = JSON.parse(imagesJson);
      return allImages.find(image => image.id === mealId) || null;
    } catch (error) {
      console.error('Error getting meal by ID:', error);
      return null;
    }
  }

  /**
   * Convert blob to base64 (for web)
   */
  private static blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to convert blob to base64'));
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Clear all meal images (for development/testing)
   */
  static async clearAllMealImages(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.MEAL_IMAGES);
      
      if (Platform.OS !== 'web') {
        // Remove nutrition images directory on native
        const dirUri = `${FileSystem.documentDirectory}nutrition_images/`;
        const dirInfo = await FileSystem.getInfoAsync(dirUri);
        if (dirInfo.exists) {
          await FileSystem.deleteAsync(dirUri);
        }
      } else if (typeof window !== 'undefined') {
        // Clear localStorage items on web
        const keys = Object.keys(window.localStorage);
        keys.forEach(key => {
          if (key.startsWith(STORAGE_KEYS.MEAL_IMAGE_PREFIX)) {
            window.localStorage.removeItem(key);
          }
        });
      }
    } catch (error) {
      console.error('Error clearing meal images:', error);
      throw error;
    }
  }
}