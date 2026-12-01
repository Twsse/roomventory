import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DatabaseProvider } from '@/db/database-provider';
import { PhotoCleanup } from '@/features/photos/photo-cleanup';
import { SettingsProvider } from '@/features/settings/settings-context';
import { fonts, headerTitleStyle, palette } from '@/ui';

export default function RootLayout() {
  // Bundled with the app; on failure the titles fall back to the system font.
  const [fontsLoaded, fontError] = useFonts({ [fonts.display]: Fraunces_600SemiBold });
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = palette[scheme];

  // The view behind every screen (and the page on web): keeps navigation, the keyboard and
  // overscroll from flashing white in dark mode.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navigationTheme}>
        <DatabaseProvider>
          <PhotoCleanup />
          <SettingsProvider>
            {/* Back buttons show just the arrow, as on Android, not the previous route's name. */}
            <Stack
              screenOptions={{
                headerBackButtonDisplayMode: 'minimal',
                headerTitleStyle,
              }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="search" options={{ title: 'Search' }} />
              <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            </Stack>
          </SettingsProvider>
        </DatabaseProvider>
        <StatusBar style="auto" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
