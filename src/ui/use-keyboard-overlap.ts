import { useEffect, useState, type RefObject } from 'react';
import { Keyboard, Platform, type KeyboardEvent, type ViewInstance } from 'react-native';

/**
 * How many pixels of `ref`'s view the on-screen keyboard covers, or 0 when it is closed.
 *
 * Needed on Android, where apps draw edge-to-edge and the window no longer shrinks for the
 * keyboard. Measuring in window coordinates keeps it correct below headers and above tab
 * bars. iOS is handled natively by the scroll view (see keyboard.ts), and web browsers
 * handle the keyboard themselves, so this stays 0 there.
 */
export function useKeyboardOverlap(ref: RefObject<ViewInstance | null>): number {
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (event: KeyboardEvent) => {
      const keyboardTop = event.endCoordinates.screenY;
      ref.current?.measureInWindow((_x, y, _width, height) => {
        setOverlap(Math.max(0, y + height - keyboardTop));
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ref]);

  return overlap;
}
