import React, { useRef, useState } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
  Text,
} from 'react-native';
import { CameraView } from 'expo-camera';
import { FontAwesome } from '@expo/vector-icons';

interface SimpleCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (uri: string, base64?: string) => void;
}

export function SimpleCameraModal({ visible, onClose, onCapture }: SimpleCameraModalProps) {
  const cameraRef = useRef<CameraView>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const takePicture = async () => {
    if (!cameraRef.current || isCapturing) return;

    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.1, // Very low quality for WebSocket transmission (was 0.3, but 1.15MB still too large)
        base64: true,
      });

      if (photo?.uri) {
        onCapture(photo.uri, photo.base64);
        onClose();
      }
    } catch (error) {
      console.error('Error taking picture:', error);
    } finally {
      setIsCapturing(false);
    }
  };

  if (Platform.OS === 'web') {
    // Web platform: Allow browsing for image files
    const browseForImage = () => {
      console.log('🖱️ browseForImage function called');
      try {
        console.log('📱 Setting capturing state to true');
        setIsCapturing(true);
        
        console.log('🔧 Creating file input element');
        // Create hidden file input
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';
        
        console.log('🎯 Setting up file input event handlers');
        input.onchange = (event) => {
          console.log('📁 File input change event triggered');
          const file = (event.target as HTMLInputElement).files?.[0];
          if (file) {
            console.log('📸 File selected:', file.name, file.size, 'bytes');
            // Convert file to base64
            const reader = new FileReader();
            reader.onload = () => {
              console.log('🔄 FileReader load completed');
              const base64data = reader.result as string;
              // Extract the base64 part (remove data:image/...;base64, prefix)
              const base64 = base64data.split(',')[1];
              
              console.log('📸 Image selected:', {
                name: file.name,
                size: file.size,
                type: file.type,
                base64Length: base64.length
              });
              
              // Call onCapture with the selected image data
              onCapture(base64data, base64);
              onClose();
              
              // Clean up the input element after processing
              console.log('🧹 Removing input from body after file processing');
              if (document.body.contains(input)) {
                document.body.removeChild(input);
              }
            };
            reader.onerror = (error) => {
              console.error('❌ Error reading file:', error);
              setIsCapturing(false);
              // Clean up on error
              if (document.body.contains(input)) {
                document.body.removeChild(input);
              }
            };
            console.log('🔄 Starting FileReader.readAsDataURL');
            reader.readAsDataURL(file);
          } else {
            console.log('❌ No file selected');
            setIsCapturing(false);
            // Clean up if no file selected
            if (document.body.contains(input)) {
              document.body.removeChild(input);
            }
          }
        };
        
        input.oncancel = () => {
          console.log('❌ File selection cancelled');
          setIsCapturing(false);
          // Clean up on cancel
          if (document.body.contains(input)) {
            document.body.removeChild(input);
          }
        };
        
        // Trigger file browser
        console.log('🚀 Appending input to body and triggering click');
        document.body.appendChild(input);
        
        // Use setTimeout to ensure the input is in DOM before triggering click
        setTimeout(() => {
          console.log('🎯 Triggering file input click');
          input.click();
        }, 10);
        
      } catch (error) {
        console.error('💥 Error browsing for image:', error);
        setIsCapturing(false);
      }
    };

    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={onClose}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <FontAwesome name="times" size={28} color="white" />
            </TouchableOpacity>
          </View>

          <View style={styles.webContainer}>
            <TouchableOpacity
              style={[styles.webButton, isCapturing && styles.captureButtonDisabled]}
              onPress={browseForImage}
              disabled={isCapturing}
            >
              <FontAwesome name="image" size={40} color="white" />
              <Text style={styles.webButtonText}>
                {isCapturing ? 'Processing...' : 'Browse Food Image'}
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
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Simple header with just close button */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <FontAwesome name="times" size={28} color="white" />
          </TouchableOpacity>
        </View>

        {/* Camera view */}
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
        />

        {/* Single capture button */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[styles.captureButton, isCapturing && styles.captureButtonDisabled]}
            onPress={takePicture}
            disabled={isCapturing}
          >
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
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
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 1,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  camera: {
    flex: 1,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'white',
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureButtonInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'white',
  },
  webContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'black',
  },
  webButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  webButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 10,
  },
});