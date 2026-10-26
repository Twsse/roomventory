import { Alert, Platform } from 'react-native';

/**
 * Asks the user to confirm a destructive action. Uses the native alert on iOS/Android and
 * `window.confirm` on web, where multi-button alerts are not supported.
 */
export function confirmDestructive(
  title: string,
  message: string,
  action: string,
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: action, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
