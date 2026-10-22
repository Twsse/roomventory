import { EmptyState, Screen } from '@/ui';

export default function RoomsScreen() {
  return (
    <Screen scroll={false}>
      <EmptyState title="No rooms yet" message="Add rooms to organise items and plan layouts." />
    </Screen>
  );
}
