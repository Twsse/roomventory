import { act, fireEvent, render, screen } from '@testing-library/react-native';

import ListsScreen from '@/app/(tabs)/lists';
import { setUpScreen, tearDownScreen } from '@/testing/screen-test-utils';

type Utils = typeof import('@/testing/screen-test-utils');
jest.mock(
  'expo-router',
  () => jest.requireActual<Utils>('@/testing/screen-test-utils').expoRouterMock,
);
jest.mock(
  '@/db/database-provider',
  () => jest.requireActual<Utils>('@/testing/screen-test-utils').dbMock,
);

afterEach(tearDownScreen);

describe('sample home offer', () => {
  it('fills an empty app and then gets out of the way', async () => {
    await setUpScreen();
    await render(<ListsScreen />);
    expect(await screen.findByText('No lists yet')).toBeTruthy();

    await fireEvent.press(screen.getByText('Load sample home'));

    expect(await screen.findByText('Lightbulbs')).toBeTruthy();
    expect(screen.getByText('Tech')).toBeTruthy();
    expect(screen.queryByText('Load sample home')).toBeNull();
  });

  it('is not offered once there is anything of your own', async () => {
    const db = await setUpScreen();
    await db.execAsync(`INSERT INTO rooms (name) VALUES ('Hall')`);
    await render(<ListsScreen />);
    expect(await screen.findByText('No lists yet')).toBeTruthy();
    // Let the check for an empty home finish before looking for the offer.
    await act(async () => {});
    expect(screen.queryByText('Load sample home')).toBeNull();
  });
});
