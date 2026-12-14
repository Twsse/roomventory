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

/** Tells the user an action failed, keeping them on the screen (e.g. a form keeps its input). */
export function showError(title: string, error: unknown): void {
  console.warn(title, error);
  const message = 'Please try again. If it keeps happening, restart the app.';
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}
