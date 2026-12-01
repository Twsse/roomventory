import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';

import { headerTitleStyle, IconButton, spacing, useTheme } from '@/ui';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabIcon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    // Tint colours come from our theme, which only uses plain strings.
    return <Ionicons name={name} color={color as string} size={size} />;
  }
  return TabIcon;
}

/** Search and Settings live in every tab's header, keeping the tab bar to the core features. */
function HeaderActions() {
  return (
    <View style={styles.headerActions}>
      <IconButton icon="search-outline" label="Search" onPress={() => router.push('/search')} />
      <IconButton
        icon="settings-outline"
        label="Settings"
        onPress={() => router.push('/settings')}
      />
    </View>
  );
}

export default function TabLayout() {
  const colors = useTheme();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        // Otherwise Android pushes the tab bar up above the keyboard, covering the page.
        tabBarHideOnKeyboard: true,
        headerRight: HeaderActions,
        headerTitleStyle,
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Furniture', tabBarIcon: tabIcon('bed-outline') }}
      />
      <Tabs.Screen
        name="planner"
        options={{ title: 'Planner', tabBarIcon: tabIcon('grid-outline') }}
      />
      <Tabs.Screen name="lists" options={{ title: 'Lists', tabBarIcon: tabIcon('list-outline') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', marginRight: spacing.sm },
});
