import { useEffect } from 'react';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { theme } from '@/constants/theme';

const LANDSCAPE_SCREENS = ['/map-picker', '/campus-map'];

function applyOrientation(landscape: boolean) {
  ScreenOrientation.lockAsync(
    landscape ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP
  ).catch(() => {});
}

export default function RootLayout() {
  const pathname = usePathname();

  useEffect(() => {
    const landscape = LANDSCAPE_SCREENS.some((screen) => pathname.startsWith(screen));
    applyOrientation(landscape);
    const again = setTimeout(() => applyOrientation(landscape), 450);
    return () => clearTimeout(again);
  }, [pathname]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.primary,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: theme.colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ title: 'Create Account', headerShown: true }} />
        <Stack.Screen name="complete-profile" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="anonymous" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="emergency" options={{ title: 'Emergency', presentation: 'modal' }} />
        <Stack.Screen
          name="map-picker"
          options={{ headerShown: false, animation: 'fade', gestureEnabled: false }}
        />
        <Stack.Screen name="campus-map" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Chat with Admin' }} />
        <Stack.Screen name="verify-email" options={{ title: 'Verify Email' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="help" options={{ title: 'Help & FAQ' }} />
        <Stack.Screen name="about" options={{ title: 'About CampusFix' }} />
        <Stack.Screen name="report/[id]" options={{ title: 'Report Details', presentation: 'card' }} />
        <Stack.Screen
          name="new-report"
          options={{ title: 'New Report', presentation: 'modal', gestureEnabled: false, headerShown: false }}
        />
      </Stack>
    </>
  );
}