import { BottomTabBarHeightContext } from 'expo-router/js-tabs';
import { useContext, useRef, type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { keyboardAwareScrollProps } from '../keyboard';
import { maxContentWidth, maxSplitWidth, spacing } from '../theme';
import { useKeyboardOverlap } from '../use-keyboard-overlap';
import { useTheme } from '../use-theme';
import { WaveBackdrop } from './wave-backdrop';

type Props = PropsWithChildren<{
  scroll?: boolean;
  /** Use the wider max width meant for side-by-side list/detail layouts. */
  wide?: boolean;
}>;

/**
 * Page container: themed background with a faint wave pattern, centred column capped at
 * maxContentWidth.
 *
 * Keeps content clear of system UI on every platform: the bottom safe area (Android
 * navigation bar, iPhone home indicator) on screens without a tab bar, and the on-screen
 * keyboard, so the focused input and the buttons below it can always be reached.
 */
export function Screen({ children, scroll = true, wide }: Props) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  // Defined only inside the tab navigator, whose tab bar already sits above the safe area.
  const inTabs = useContext(BottomTabBarHeightContext) !== undefined;
  const rootRef = useRef<ViewInstance>(null);
  const keyboardOverlap = useKeyboardOverlap(rootRef);

  const padding = {
    paddingBottom: spacing.md + (inTabs ? 0 : insets.bottom),
    paddingLeft: spacing.md + insets.left,
    paddingRight: spacing.md + insets.right,
  };
  const content = (
    <View style={[styles.content, padding, wide && { maxWidth: maxSplitWidth }]}>{children}</View>
  );
  return (
    <View
      ref={rootRef}
      style={[styles.root, { backgroundColor: colors.background, paddingBottom: keyboardOverlap }]}>
      <WaveBackdrop />
      {scroll ? (
        <ScrollView {...keyboardAwareScrollProps} contentContainerStyle={styles.scroll}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1 },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
});
