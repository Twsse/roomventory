import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { isHomeEmpty, loadSampleHome } from '@/db/sample-home';
import { useFocusQuery } from '@/db/use-focus-query';
import { AppText, Button, Card, showError } from '@/ui';

/**
 * Offers to fill a completely empty app with the sample home, so a first visit shows what
 * the app does. Shown under each tab's empty state; hidden as soon as anything exists.
 */
export function SampleHomeOffer({ onLoaded }: { onLoaded: () => Promise<void> }) {
  const db = useDb();
  const { data: empty, reload } = useFocusQuery(useCallback(() => isHomeEmpty(db), [db]));
  const [loading, setLoading] = useState(false);

  if (!empty) return null;

  async function load() {
    setLoading(true);
    try {
      await loadSampleHome(db);
      await Promise.all([reload(), onLoaded()]);
    } catch (error) {
      showError('Could not load the sample home', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <AppText variant="heading">Just looking around?</AppText>
      <AppText muted>
        Load a sample home with a furnished living room, kitchen and bedroom, a few layouts to
        compare and some lists. You can edit or delete all of it.
      </AppText>
      <View style={styles.action}>
        <Button
          label={loading ? 'Loading…' : 'Load sample home'}
          onPress={load}
          disabled={loading}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  action: { alignItems: 'flex-start' },
});
