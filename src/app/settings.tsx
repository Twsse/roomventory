import { useEffect, useState } from 'react';

import { useDb } from '@/db/database-provider';
import { getSchemaVersion } from '@/db/migrations';
import { BackupCard } from '@/features/backup/backup-card';
import type { UnitSystem } from '@/domain/units';
import { formatLength } from '@/domain/units';
import { useSettings } from '@/features/settings/settings-context';
import { StartOverCard } from '@/features/settings/start-over-card';
import { AppText, Card, Screen, SegmentedControl } from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

const unitOptions = [
  { value: 'metric', label: 'Metric' },
  { value: 'imperial', label: 'Imperial' },
] as const;

export default function SettingsScreen() {
  const db = useDb();
  const { settings, updateSetting } = useSettings();
  const [schemaVersion, setSchemaVersion] = useState<number | null>(null);

  useEffect(() => {
    getSchemaVersion(db).then(setSchemaVersion);
  }, [db]);

  return (
    <Screen>
      <Card>
        <AppText variant="heading">Units</AppText>
        <SegmentedControl<UnitSystem>
          options={unitOptions}
          value={settings.units}
          onChange={(units) => updateSetting('units', units)}
        />
        <AppText variant="caption" muted>
          Example: a 2 m sofa is shown as {formatLength(2000, settings.units)}.
        </AppText>
      </Card>
      <BackupCard />
      <StartOverCard />
      <Card>
        <AppText variant="heading">About</AppText>
        <AppText muted>All data is stored on this device. No account or internet needed.</AppText>
        <AppText variant="caption" muted>
          Database schema version: {schemaVersion ?? '…'}
        </AppText>
      </Card>
    </Screen>
  );
}
