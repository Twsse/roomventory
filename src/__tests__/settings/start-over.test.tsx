import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { isHomeEmpty, loadSampleHome } from '@/db/sample-home';
import { StartOverCard } from '@/features/settings/start-over-card';
import { setUpScreen, tearDownScreen } from '@/testing/screen-test-utils';

type Utils = typeof import('@/testing/screen-test-utils');
jest.mock(
  '@/db/database-provider',
  () => jest.requireActual<Utils>('@/testing/screen-test-utils').dbMock,
);
// Photo files live on the device; here only the database matters.
jest.mock('@/features/photos/photo-storage', () => ({ deleteUnreferencedPhotoFiles: jest.fn() }));

afterEach(tearDownScreen);

/** Answers the next confirmation dialog by pressing the button with this style. */
function answer(style: 'destructive' | 'cancel') {
  jest.spyOn(Alert, 'alert').mockImplementationOnce((_title, _message, buttons) => {
    buttons?.find((button) => button.style === style)?.onPress?.();
  });
}

describe('start over', () => {
  it('deletes everything once confirmed', async () => {
    const db = await setUpScreen();
    await loadSampleHome(db);
    await render(<StartOverCard />);

    answer('destructive');
    await fireEvent.press(screen.getByText('Delete everything'));

    expect(await isHomeEmpty(db)).toBe(true);
    expect(await screen.findByText(/Everything was deleted/)).toBeTruthy();
  });

  it('keeps everything when cancelled', async () => {
    const db = await setUpScreen();
    await loadSampleHome(db);
    await render(<StartOverCard />);

    answer('cancel');
    await fireEvent.press(screen.getByText('Delete everything'));

    expect(await isHomeEmpty(db)).toBe(false);
    expect(screen.queryByText(/Everything was deleted/)).toBeNull();
  });
});
