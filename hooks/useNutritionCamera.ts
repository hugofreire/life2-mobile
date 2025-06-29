import React, { useState, useEffect } from 'react';
import { Platform, Alert } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { router } from 'expo-router';
import { CameraState, NutritionCameraHookReturn, MealImageData, NutritionAnalysisRequest } from '@/types/nutrition';
import { NutritionStorageService } from '@/services/nutritionStorage';
import { useChat } from '@/hooks/useChat';
import { config } from '@/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Custom hook for nutrition camera functionality
 * Handles camera permissions, image capture, storage, and chat integration
 */
export function useNutritionCamera(userId: string): NutritionCameraHookReturn {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [cameraState, setCameraState] = useState<CameraState>({
    isVisible: false,
    isLoading: false,
    hasPermission: null,
    capturedImage: null,
    error: null,
  });

  // Debug camera state changes
  React.useEffect(() => {
    console.log('🎯 Camera state changed:', cameraState);
  }, [cameraState]);

  const { sendMessage, sendMessageWithImages, startNewConversation, currentConversation } = useChat();

  /**
   * Send image to chat for OCR analysis
   */
  const sendImageToChat = async (imageBase64: string, message: string) => {
    try {
      // Check image size and determine transmission method
      const imageSizeKB = Math.round(imageBase64.length / 1024);
      const imageSizeMB = Math.round(imageSizeKB / 1024 * 100) / 100;
      console.log(`📊 Image size: ${imageSizeKB}KB (${imageSizeMB}MB)`);
      
      if (imageBase64.length > 500000) { // 500KB limit - use HTTP upload
        console.log(`🔄 Image too large for WebSocket (${imageSizeMB}MB). Using HTTP upload + reference...`);
        await sendImageViaHttpUpload(imageBase64, message);
      } else {
        console.log(`✅ Image small enough (${imageSizeMB}MB). Using direct WebSocket transmission...`);
        await sendMessageWithImages(message, [{
          base64: imageBase64,
          mimeType: 'image/jpeg'
        }], currentConversation);
      }
    } catch (error) {
      console.error('Error sending image to chat:', error);
      // Fallback to text-only message
      await sendMessage(message, currentConversation);
    }
  };

  /**
   * Upload image via HTTP and send reference via WebSocket
   */
  const sendImageViaHttpUpload = async (imageBase64: string, message: string) => {
    try {
      console.log('📤 Uploading image via HTTP...');
      
      // Get auth token
      const authToken = await AsyncStorage.getItem('authToken');
      if (!authToken) {
        throw new Error('No auth token available');
      }

      // Upload image to backend
      const uploadResponse = await fetch(`${config.API_URL}/api/chat/upload-image`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          image: imageBase64,
          mimeType: 'image/jpeg'
        }),
      });

      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.status}`);
      }

      const uploadResult = await uploadResponse.json();
      const imageId = uploadResult.data.imageId;
      
      console.log('✅ Image uploaded successfully, ID:', imageId);

      // Send message with image reference via WebSocket
      await sendMessage(`${message}\n\n[IMAGE_REF:${imageId}]`, currentConversation);
      
    } catch (error) {
      console.error('❌ HTTP upload failed:', error);
      // Fallback to direct WebSocket (might fail but worth trying)
      console.log('🔄 Falling back to direct WebSocket transmission...');
      await sendMessageWithImages(message, [{
        base64: imageBase64,
        mimeType: 'image/jpeg'
      }], currentConversation);
    }
  };

  // Request camera permissions on mount
  useEffect(() => {
    requestPermissions();
  }, []);

  /**
   * Request all necessary permissions
   */
  const requestPermissions = async (): Promise<boolean> => {
    try {
      let cameraPermissionResult;
      let mediaLibraryPermission;

      if (Platform.OS === 'web') {
        // Web: Use image picker as fallback
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        cameraPermissionResult = { status };
        mediaLibraryPermission = { status };
      } else {
        // Native: Request camera and media library permissions
        if (!cameraPermission?.granted) {
          cameraPermissionResult = await requestCameraPermission();
        } else {
          cameraPermissionResult = cameraPermission;
        }
        mediaLibraryPermission = await MediaLibrary.requestPermissionsAsync();
      }

      const hasPermission = Platform.OS === 'web' 
        ? cameraPermissionResult.status === 'granted' && mediaLibraryPermission.status === 'granted'
        : cameraPermissionResult.granted && mediaLibraryPermission.status === 'granted';

      setCameraState(prev => ({ ...prev, hasPermission }));

      if (!hasPermission) {
        Alert.alert(
          'Permissions Required',
          'Camera and photo library access are required to capture and save meal photos.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => {
              // On iOS, this would open settings
              // On Android, we could use Linking.openSettings()
            }},
          ]
        );
      }

      return hasPermission;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      setCameraState(prev => ({ 
        ...prev, 
        hasPermission: false,
        error: 'Failed to request permissions'
      }));
      return false;
    }
  };

  /**
   * Open camera modal
   */
  const openCamera = async () => {
    console.log('🚀 openCamera called');
    const hasPermission = await requestPermissions();
    console.log('🔐 Permission check result:', hasPermission);
    if (!hasPermission) {
      console.log('❌ No permission - camera will not open');
      return;
    }

    console.log('✅ Opening camera modal');
    setCameraState(prev => ({ 
      ...prev, 
      isVisible: true,
      error: null 
    }));
  };

  /**
   * Close camera modal
   */
  const closeCamera = () => {
    console.log('🚪 closeCamera called - forcing modal closed');
    setCameraState({
      isVisible: false,
      isLoading: false,
      hasPermission: cameraState.hasPermission, // Keep permission state
      capturedImage: null,
      error: null 
    });
  };

  

  /**
   * Process captured image: save to storage and integrate with chat
   */
  const processCapturedImage = async (imageUri: string, imageBase64?: string): Promise<MealImageData | null> => {
    try {
      setCameraState(prev => ({ ...prev, isLoading: true }));

      // Save the meal image data
      const mealData = await NutritionStorageService.saveMealImage(
        imageUri,
        userId,
        undefined,
        undefined,
        imageBase64
      );

      // Create new conversation and send image for OCR analysis
      if (imageBase64) {
        console.log('🚀 Creating new conversation for food image analysis...');
        startNewConversation();
        
        // Navigate to chat screen
        console.log('🧭 Attempting to navigate to /chat...');
        try {
          router.replace('/chat');
          console.log('✅ router.replace(/chat) called successfully');
        } catch (error) {
          console.error('❌ Navigation error:', error);
        }
        
        // Send image with OCR request - increase delay for iOS
        setTimeout(async () => {
          console.log('⏰ Timeout triggered - about to send image to chat...');
          try {
            await sendImageToChat(imageBase64, 'Please analyze this food image and provide OCR of any text visible, along with nutritional information including calories, macronutrients, and food identification.');
            console.log('✅ sendImageToChat completed successfully');
          } catch (error) {
            console.error('❌ Error sending image to chat:', error);
          }
        }, 2000); // Increased delay for iOS navigation
      }

      closeCamera();
      return mealData;
    } catch (error) {
      console.error('Error processing captured image:', error);
      setCameraState(prev => ({ 
        ...prev, 
        error: 'Failed to process image. Please try again.'
      }));
      Alert.alert(
        'Processing Error',
        'There was an error processing your photo. Please try again.',
        [{ text: 'OK' }]
      );
      return null;
    } finally {
      setCameraState(prev => ({ ...prev, isLoading: false }));
    }
  };

  return {
    cameraState,
    openCamera,
    closeCamera,
    processCapturedImage,
    requestPermissions,
    resetCameraHook: () => {
      console.log('🔄 FORCING COMPLETE HOOK RESET - clearing all state');
      setCameraState({
        isVisible: false,
        isLoading: false,
        hasPermission: null, // Force permission re-check
        capturedImage: null,
        error: null,
      });
      // Note: cameraPermission from useCameraPermissions will be reset on next permission check
    },
  };
}