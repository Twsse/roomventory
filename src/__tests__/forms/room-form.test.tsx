import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import EditRoomScreen from '@/app/rooms/edit';
import { createLayout, getLayout } from '@/db/layouts-repository';
import { createRoom, getRoom, setRoomSize } from '@/db/rooms-repository';
import { router, setParams, setUpScreen, tearDownScreen } from '@/testing/screen-test-utils';

type Utils = typeof import('@/testing/screen-test-utils');
jest.mock(
  'expo-router',
  () => jest.requireActual<Utils>('@/testing/screen-test-utils').expoRouterMock,
);
jest.mock(
  '@/db/database-provider',
  () => jest.requireActual<Utils>('@/testing/screen-test-utils').dbMock,
);
jest.mock(
  '@/features/settings/settings-context',
  () => jest.requireActual<Utils>('@/testing/screen-test-utils').settingsMock,
);

afterEach(tearDownScreen);

/** Sets up a room and renders its edit form. */
async function renderRoom() {
  const db = await setUpScreen();
  const id = await createRoom(db, 'Bedroom');
  await setRoomSize(db, id, 3000, 4000);
  setParams({ id: String(id) });
  await render(<EditRoomScreen />);
  await screen.findByLabelText('Name');
  return { db, id };
}

describe('room form', () => {
  it('starts with the saved name and size', async () => {
    await renderRoom();
    expect(screen.getByLabelText('Name').props.value).toBe('Bedroom');
    expect(screen.getByLabelText('Width').props.value).toBe('300 cm');
    expect(screen.getByLabelText('Length').props.value).toBe('400 cm');
  });

  it('saves name, colour, floor and size together', async () => {
    const { db, id } = await renderRoom();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Guest room');
    await fireEvent.press(screen.getByLabelText('Plum'));
    await fireEvent.press(screen.getByText('Wood'));
    await fireEvent.changeText(screen.getByLabelText('Width'), '3.5 m');
    await fireEvent.press(screen.getByText('Save'));

    expect(await getRoom(db, id)).toMatchObject({
      name: 'Guest room',
      color: 'plum',
      floor: 'wood',
      widthMm: 3500,
      lengthMm: 4000,
    });
    expect(router.back).toHaveBeenCalled();
  });

  it('refuses an empty name or a zero size and keeps the room as it was', async () => {
    const { db, id } = await renderRoom();
    await fireEvent.changeText(screen.getByLabelText('Name'), '  ');
    await fireEvent.changeText(screen.getByLabelText('Length'), '0');
    await fireEvent.press(screen.getByText('Save'));

    expect(screen.getByText('Give it a name')).toBeTruthy();
    expect(screen.getByText('Not a valid length')).toBeTruthy();
    expect(await getRoom(db, id)).toMatchObject({ name: 'Bedroom', lengthMm: 4000 });
    expect(router.back).not.toHaveBeenCalled();
  });

  it('deletes the room and its layouts once confirmed', async () => {
    const { db, id } = await renderRoom();
    const layout = await createLayout(db, id, 'Plan');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });
    await fireEvent.press(screen.getByText('Delete room'));

    expect(alert).toHaveBeenCalledWith(
      'Delete Bedroom?',
      expect.stringContaining('layouts are deleted too'),
      expect.anything(),
      expect.anything(),
    );
    expect(await getRoom(db, id)).toBeNull();
    expect(await getLayout(db, layout)).toBeNull();
    expect(router.dismissTo).toHaveBeenCalledWith('/planner');
  });

  it('keeps the room when deleting is cancelled', async () => {
    const { db, id } = await renderRoom();
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'cancel')?.onPress?.();
    });
    await fireEvent.press(screen.getByText('Delete room'));

    expect(await getRoom(db, id)).not.toBeNull();
    expect(router.dismissTo).not.toHaveBeenCalled();
  });
});
