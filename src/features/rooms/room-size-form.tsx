import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Room } from '@/db/rooms-repository';
import { lengthHint, lengthText, readLength } from '@/domain/units';
import { useSettings } from '@/features/settings/settings-context';
import { AppText, Button, Card, spacing, TextField } from '@/ui';

type Props = {
  room: Room;
  onSave: (widthMm: number | null, lengthMm: number | null) => Promise<void>;
};

/** The room's floor size, which the layout planner needs. */
export function RoomSizeForm({ room, onSave }: Props) {
  const { settings } = useSettings();
  const units = settings.units;
  // null until the user edits a field, so the saved size shows through after saving.
  const [width, setWidth] = useState<string | null>(null);
  const [length, setLength] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const widthText = width ?? lengthText(room.widthMm, units);
  const lengthValue = length ?? lengthText(room.lengthMm, units);
  const parsedWidth = readLength(widthText, room.widthMm, units);
  const parsedLength = readLength(lengthValue, room.lengthMm, units);
  const changed = width !== null || length !== null;

  function error(parsed: { mm: number | null; valid: boolean }) {
    return showErrors && (!parsed.valid || parsed.mm === 0) ? 'Not a valid length' : null;
  }

  async function save() {
    const valid = [parsedWidth, parsedLength].every((p) => p.valid && p.mm !== 0);
    if (!valid) {
      setShowErrors(true);
      return;
    }
    await onSave(parsedWidth.mm, parsedLength.mm);
    setWidth(null);
    setLength(null);
    setShowErrors(false);
  }

  return (
    <Card>
      <AppText variant="heading">Size</AppText>
      <View style={styles.row}>
        <TextField
          containerStyle={styles.grow}
          label="Width"
          value={widthText}
          onChangeText={setWidth}
          error={error(parsedWidth)}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          containerStyle={styles.grow}
          label="Length"
          value={lengthValue}
          onChangeText={setLength}
          error={error(parsedLength)}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      <View style={styles.footer}>
        <AppText variant="caption" muted style={styles.grow}>
          Width runs left to right on the plan, length top to bottom. {lengthHint(units)}
        </AppText>
        <Button label="Save size" onPress={save} disabled={!changed} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
});
