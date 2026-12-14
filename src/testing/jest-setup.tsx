import type { Text as TextType } from 'react-native';

// Screens read safe-area insets; the library ships a mock with zero insets for tests.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

// Icon fonts are bundled assets Jest cannot load; draw icons as their name instead.
jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = jest.requireActual<{ Text: typeof TextType }>('react-native');
  const Icon = ({ name }: { name: string }) => <Text>{`[icon:${name}]`}</Text>;
  return { __esModule: true, default: Icon };
});
