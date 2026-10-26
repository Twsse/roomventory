import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

export type PhotoSource = 'camera' | 'library';

const options: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  // Photos are for recognising things, not printing; this keeps storage (and web DB) small.
  quality: 0.6,
  // Web stores photos in the database, so it needs the image data itself.
  base64: Platform.OS === 'web',
};

/** Opens the camera or photo library; resolves to null if cancelled or not permitted. */
export async function pickPhoto(source: PhotoSource): Promise<ImagePicker.ImagePickerAsset | null> {
  if (source === 'camera' && Platform.OS !== 'web') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera access needed', 'Allow camera access in Settings to take photos.');
      return null;
    }
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? null : (result.assets[0] ?? null);
}
