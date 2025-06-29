import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { CameraView } from 'expo-camera';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { CameraModalProps } from '@/types/nutrition';

/**
 * Camera Modal Component
 * Full-screen modal for capturing food images
 * Includes camera preview, capture button, and controls
 */
export function CameraModal({ 
  visible, 
  onClose, 
  onImageCaptured, 
  onError 
}: CameraModalProps) {
  const colorScheme = useColorScheme();
  const [cameraRef, setCameraRef] = React.useState<CameraView | null>(null);
  const [isReady, setIsReady] = React.useState(false);
  const [isCapturing, setIsCapturing] = React.useState(false);
  const [flashMode, setFlashMode] = React.useState<'off' | 'on' | 'auto'>('off');

  const theme = Colors[colorScheme ?? 'light'];

  // Reset camera states when modal opens/closes
  React.useEffect(() => {
    if (visible) {
      // Reset states when modal opens
      setIsReady(false);
      setIsCapturing(false);
    }
  }, [visible]);

  /**
   * Handle camera ready state
   */
  const onCameraReady = () => {
    setIsReady(true);
  };

  /**
   * Capture photo
   */
  const takePicture = async () => {
    if (!cameraRef || !isReady || isCapturing) {
      return;
    }

    try {
      setIsCapturing(true);
      
      if (Platform.OS === 'web') {
        // Web fallback: Use image picker instead
        onError('Camera not available on web. Please use the gallery picker.');
        return;
      }

      const photo = await cameraRef.takePictureAsync({
        quality: 0.3, // Lower quality for AI analysis (smaller file size)
        base64: true, // Enable base64 for AI analysis
        skipProcessing: false,
      });

      console.log('📷 Photo captured successfully');

      if (photo?.uri) {
        onImageCaptured(photo.uri, photo.base64);
      } else {
        throw new Error('No image captured');
      }
    } catch (error) {
      console.error('Error taking picture:', error);
      onError('Failed to capture image. Please try again.');
    } finally {
      setIsCapturing(false);
    }
  };

  /**
   * Toggle flash mode
   */
  const toggleFlash = () => {
    setFlashMode(current => {
      const modes: Array<'off' | 'on' | 'auto'> = ['off', 'on', 'auto'];
      const currentIndex = modes.indexOf(current);
      return modes[(currentIndex + 1) % modes.length];
    });
  };

  /**
   * Handle close with confirmation if needed
   */
  const handleClose = () => {
    if (isCapturing) {
      Alert.alert(
        'Cancel Capture?',
        'Photo capture is in progress. Are you sure you want to cancel?',
        [
          { text: 'Continue', style: 'cancel' },
          { text: 'Cancel', style: 'destructive', onPress: onClose },
        ]
      );
    } else {
      onClose();
    }
  };

  if (Platform.OS === 'web') {
    // Web: Show simplified interface since camera isn't available
    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <FontAwesome name="times" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: theme.text }]}>
              Camera Not Available
            </Text>
            <View style={styles.headerSpacer} />
          </View>
          
          <View style={styles.webFallbackContainer}>
            <FontAwesome name="camera" size={80} color={theme.tabIconDefault} />
            <Text style={[styles.webFallbackText, { color: theme.text }]}>
              Camera is not available on web.
            </Text>
            <Text style={[styles.webFallbackSubtext, { color: theme.tabIconDefault }]}>
              The camera will work on mobile devices.
            </Text>
            
            <TouchableOpacity 
              style={[styles.webFallbackButton, { backgroundColor: theme.tint }]}
              onPress={handleClose}
            >
              <Text style={[styles.webFallbackButtonText, { color: 'white' }]}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <FontAwesome name="times" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.title}>Capture Meal</Text>
          <TouchableOpacity onPress={toggleFlash} style={styles.flashButton}>
            <FontAwesome 
              name={flashMode === 'off' ? 'flash' : flashMode === 'on' ? 'flash' : 'magic'} 
              size={24} 
              color={flashMode === 'off' ? 'rgba(255,255,255,0.6)' : 'white'} 
            />
          </TouchableOpacity>
        </View>

        {/* Camera Preview */}
        {visible && (
          <View style={styles.cameraContainer}>
            <CameraView
              ref={setCameraRef}
              style={styles.camera}
              facing="back"
              flash={flashMode}
              onCameraReady={onCameraReady}
            >
              {/* Grid Overlay */}
              <View style={styles.gridOverlay}>
                <View style={styles.gridLine} />
                <View style={[styles.gridLine, styles.gridLineVertical]} />
                <View style={[styles.gridLine, styles.gridLineHorizontal]} />
                <View style={[styles.gridLine, styles.gridLineVertical, styles.gridLineRight]} />
              </View>
            </CameraView>
          </View>
        )}

        {/* Controls */}
        <View style={styles.controls}>
          <View style={styles.controlsInner}>
            {/* Gallery Button (placeholder) */}
            <TouchableOpacity style={styles.galleryButton} disabled>
              <FontAwesome name="image" size={24} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>

            {/* Capture Button */}
            <TouchableOpacity
              style={[
                styles.captureButton,
                isCapturing && styles.captureButtonDisabled
              ]}
              onPress={takePicture}
              disabled={!isReady || isCapturing}
            >
              {isCapturing ? (
                <ActivityIndicator color="white" size="large" />
              ) : (
                <View style={styles.captureButtonInner} />
              )}
            </TouchableOpacity>

            {/* Flip Camera Button (placeholder) */}
            <TouchableOpacity style={styles.flipButton} disabled>
              <FontAwesome name="refresh" size={24} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </View>

          {/* Instructions */}
          <Text style={styles.instructionText}>
            Position your food in the center and tap to capture
          </Text>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  flashButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerSpacer: {
    width: 40,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  camera: {
    flex: 1,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  gridLine: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  gridLineVertical: {
    width: 1,
    height: '100%',
    left: '33.33%',
  },
  gridLineHorizontal: {
    height: 1,
    width: '100%',
    top: '33.33%',
  },
  gridLineRight: {
    left: '66.66%',
  },
  controls: {
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingBottom: 20,
  },
  controlsInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    paddingVertical: 20,
  },
  galleryButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  captureButtonDisabled: {
    opacity: 0.6,
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  flipButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instructionText: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  
  // Web fallback styles
  webFallbackContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  webFallbackText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 20,
    textAlign: 'center',
  },
  webFallbackSubtext: {
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 20,
  },
  webFallbackButton: {
    marginTop: 30,
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  webFallbackButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});