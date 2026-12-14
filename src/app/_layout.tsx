import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DatabaseProvider } from '@/db/database-provider';
import { PhotoCleanup } from '@/features/photos/photo-cleanup';
import { SettingsProvider } from '@/features/settings/settings-context';
import { fonts, headerTitleStyle, IconButton, palette } from '@/ui';

export { AppErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

// Deep links and page reloads open with the tabs underneath, so there is a screen to go
// back to and the header keeps its back arrow.
export const unstable_settings = { anchor: '(tabs)' };

/** The tab a screen belongs to, for when there is no history to go back through. */
function homeFor(routeName: string): '/' | '/lists' | '/planner' {
  if (routeName.startsWith('layouts') || routeName.startsWith('rooms')) return '/planner';
  if (routeName.startsWith('lists') || routeName.startsWith('entries')) return '/lists';
  return '/';
}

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
      card: colors.bar,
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
              screenOptions={({ navigation, route }) => ({
                headerBackButtonDisplayMode: 'minimal',
                headerTitleStyle,
                // Fallback for when the anchor isn't applied (e.g. on web during development):
                // without history, a back arrow still leads to the screen's tab.
                ...(navigation.canGoBack()
                  ? {}
                  : {
                      headerLeft: () => (
                        <IconButton
                          icon="arrow-back"
                          label="Back"
                          onPress={() => router.replace(homeFor(route.name))}
                        />
                      ),
                    }),
              })}>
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
