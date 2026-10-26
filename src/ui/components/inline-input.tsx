import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../theme';
import { Button } from './button';
import { TextField } from './text-field';

type Props = {
  /** The saved value; the field shows it until the user starts typing. */
  value?: string;
  placeholder?: string;
  buttonLabel: string;
  onSubmit: (text: string) => Promise<void>;
};

/** A text field with a button beside it, for adding or renaming things by name. */
export function InlineInput({ value = '', placeholder, buttonLabel, onSubmit }: Props) {
  // null until the user edits, so a changed `value` (e.g. after a rename) shows through.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? value;
  const canSubmit = text.trim() !== '' && text.trim() !== value.trim();

  async function submit() {
    if (!canSubmit) return;
    await onSubmit(text.trim());
    setDraft(null);
  }

  return (
    <View style={styles.row}>
      <TextField
        containerStyle={styles.grow}
        placeholder={placeholder}
        value={text}
        onChangeText={setDraft}
        onSubmitEditing={submit}
        returnKeyType="done"
      />
      <Button label={buttonLabel} onPress={submit} disabled={!canSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  grow: { flex: 1 },
});
