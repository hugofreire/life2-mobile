// Nutrition Camera Feature Types
// Implementation based on frontend-nutrition-tasks.md requirements

export interface MealImageData {
  id: string;
  userId: string;
  date: string; // ISO format (YYYY-MM-DD)
  timestamp: number; // Unix timestamp
  imageUri: string;
  imageBase64?: string;
  location?: string;
  notes?: string;
}

export interface NutritionAnalysisRequest {
  action: 'analyze_food_image';
  data: {
    meal_info: MealImageData;
    request: string;
  };
}

export interface CameraState {
  isVisible: boolean;
  isLoading: boolean;
  hasPermission: boolean | null;
  capturedImage: string | null;
  error: string | null;
}

export interface NutritionCameraHookReturn {
  cameraState: CameraState;
  openCamera: () => void;
  closeCamera: () => void;
  processCapturedImage: (imageUri: string, imageBase64?: string) => Promise<MealImageData | null>;
  requestPermissions: () => Promise<boolean>;
  resetCameraHook: () => void;
}

// Storage keys for AsyncStorage
export const STORAGE_KEYS = {
  MEAL_IMAGES: 'meal_images',
  MEAL_IMAGE_PREFIX: 'meal_image_',
} as const;

// Camera component props
export interface CameraModalProps {
  visible: boolean;
  onClose: () => void;
  onImageCaptured: (imageUri: string, base64?: string) => void;
  onError: (error: string) => void;
}

export interface ImagePreviewProps {
  imageUri: string;
  onConfirm: () => void;
  onRetake: () => void;
  isProcessing: boolean;
}