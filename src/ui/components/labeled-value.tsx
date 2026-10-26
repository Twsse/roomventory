import { StyleSheet, View } from 'react-native';

import { AppText } from './app-text';

/** A read-only "label above value" pair for detail screens. */
export function LabeledValue({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.root}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 2 },
});
