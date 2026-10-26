import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { keyboardAwareScrollProps } from '../keyboard';
import { spacing } from '../theme';

type Props = {
  /** The list column. */
  list: ReactNode;
  /** The detail column, e.g. the selected item. */
  detail: ReactNode;
};

/**
 * Side-by-side list and detail for tablet/desktop, each column scrolling on its own.
 * Place inside `<Screen scroll={false} wide>`; on phones show the list alone instead.
 */
export function SplitView({ list, detail }: Props) {
  return (
    <View style={styles.row}>
      <ScrollView
        {...keyboardAwareScrollProps}
        style={styles.list}
        contentContainerStyle={styles.column}>
        {list}
      </ScrollView>
      <ScrollView
        {...keyboardAwareScrollProps}
        style={styles.detail}
        contentContainerStyle={styles.column}>
        {detail}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', gap: spacing.md },
  list: { flex: 2 },
  detail: { flex: 3 },
  column: { gap: spacing.md, paddingBottom: spacing.md },
});
