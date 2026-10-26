import type { ScrollViewProps } from 'react-native';

/**
 * Props for every scrollable page, so inputs are never hidden behind the on-screen keyboard:
 * - iOS: the scroll view insets itself by the keyboard and scrolls the focused input into view.
 * - Android: Screen shrinks itself by the part the keyboard covers (useKeyboardOverlap), and
 *   the native scroll view then keeps the focused input in view.
 * - Web: browsers handle the keyboard themselves.
 * Taps on buttons work while the keyboard is open, and dragging the page dismisses it.
 */
export const keyboardAwareScrollProps: ScrollViewProps = {
  automaticallyAdjustKeyboardInsets: true,
  keyboardShouldPersistTaps: 'handled',
  keyboardDismissMode: 'interactive',
};
