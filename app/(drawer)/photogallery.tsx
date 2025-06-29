import React from 'react';
import { StyleSheet, TouchableOpacity, FlatList, Image } from 'react-native';
import { Text, View } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { usePhotoGalleryCamera } from '@/hooks/usePhotoGalleryCamera';
import { PhotoGalleryCameraModal } from '@/components/photogallery/CameraModal';

export default function PhotoGalleryScreen() {
  const { isVisible, photos, openCamera, closeCamera, takePicture } = usePhotoGalleryCamera();

  const renderItem = ({ item }) => (
    <Image source={{ uri: item.uri }} style={styles.photo} />
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={openCamera} style={styles.cameraButton}>
        <FontAwesome name="camera" size={24} color="white" />
      </TouchableOpacity>
      <FlatList
        data={photos}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={3}
      />
      <PhotoGalleryCameraModal
        visible={isVisible}
        onClose={closeCamera}
        onTakePicture={takePicture}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  cameraButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 50,
    position: 'absolute',
    bottom: 32,
    right: 32,
    zIndex: 1,
  },
  photo: {
    width: 100,
    height: 100,
    margin: 8,
  },
});
