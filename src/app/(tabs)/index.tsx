import { EmptyState, Screen } from '@/ui';

export default function InventoryScreen() {
  return (
    <Screen scroll={false}>
      <EmptyState
        title="No items yet"
        message="Your household items, measurements and photos will appear here."
      />
    </Screen>
  );
}
