import React, { useState, useEffect } from 'react';
import { Platform, Alert } from 'react-native';
import { useCameraPermissions, CameraView } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';

export interface Photo {
  id: string;
  uri: string;
}

export function usePhotoGalleryCamera() {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [mediaLibraryPermission, requestMediaLibraryPermission] = MediaLibrary.usePermissions();
  const [isVisible, setIsVisible] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    // Load existing photos from storage
  }, []);

  const requestPermissions = async () => {
    if (cameraPermission?.status !== 'granted') {
      const { status } = await requestCameraPermission();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Camera permission is required to take photos.');
        return false;
      }
    }
    if (mediaLibraryPermission?.status !== 'granted') {
      const { status } = await requestMediaLibraryPermission();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Media library permission is required to save photos.');
        return false;
      }
    }
    return true;
  };

  const openCamera = async () => {
    const hasPermission = await requestPermissions();
    if (hasPermission) {
      setIsVisible(true);
    }
  };

  const closeCamera = () => {
    setIsVisible(false);
  };

  const takePicture = async (cameraRef: React.RefObject<CameraView>) => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync();
      if (photo) {
        const asset = await MediaLibrary.createAssetAsync(photo.uri);
        const newPhoto: Photo = { id: asset.id, uri: asset.uri };
        setPhotos(prevPhotos => [newPhoto, ...prevPhotos]);
        closeCamera();
      }
    }
  };

  return {
    isVisible,
    photos,
    openCamera,
    closeCamera,
    takePicture,
  };
}
