import { fireEvent, render, screen } from '@testing-library/react-native';

import EditItemScreen from '@/app/items/edit';
import { createItem, getItem, listItems } from '@/db/items-repository';
import { createRoom } from '@/db/rooms-repository';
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

describe('furniture form', () => {
  it('asks for a name and saves nothing without one', async () => {
    const db = await setUpScreen();
    await render(<EditItemScreen />);
    await fireEvent.press(await screen.findByText('Add furniture'));

    expect(screen.getByText('Give it a name')).toBeTruthy();
    expect(await listItems(db)).toEqual([]);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('flags a measurement it cannot read', async () => {
    const db = await setUpScreen();
    await render(<EditItemScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Name'), 'Sofa');
    await fireEvent.changeText(screen.getByLabelText('Width'), 'wide');
    await fireEvent.press(screen.getByText('Add furniture'));

    expect(screen.getByText('Not a valid length')).toBeTruthy();
    expect(await listItems(db)).toEqual([]);
  });

  it('adds furniture with its room and measurements, then opens it', async () => {
    const db = await setUpScreen();
    const room = await createRoom(db, 'Living room');
    await render(<EditItemScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Name'), ' Sofa ');
    await fireEvent.press(screen.getByText('Living room'));
    await fireEvent.changeText(screen.getByLabelText('Width'), '200');
    await fireEvent.changeText(screen.getByLabelText('Depth'), '90 cm');
    await fireEvent.changeText(screen.getByLabelText('Tags'), 'big, blue');
    await fireEvent.press(screen.getByText('Add furniture'));

    const [item] = await listItems(db);
    expect(item).toMatchObject({
      name: 'Sofa',
      roomId: room,
      widthMm: 2000,
      depthMm: 900,
      heightMm: null,
      tags: ['big', 'blue'],
    });
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/items/[id]',
      params: { id: item.id },
    });
  });

  it('shows saved values in imperial and keeps them when saved unchanged', async () => {
    const db = await setUpScreen({}, { units: 'imperial' });
    const id = await createItem(db, {
      roomId: null,
      name: 'Desk',
      locationDetail: '',
      notes: '',
      tags: [],
      widthMm: 1200,
      depthMm: 600,
      heightMm: null,
      canOverlap: false,
      floorCovering: false,
      pieceType: null,
      shape: 'rect',
      extraWidthMm: null,
      extraDepthMm: null,
    });
    setParams({ id: String(id) });
    await render(<EditItemScreen />);

    expect((await screen.findByLabelText('Name')).props.value).toBe('Desk');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Standing desk');
    await fireEvent.press(screen.getByText('Save'));

    // Inches are rounded for display, but an untouched field keeps the exact millimetres.
    expect(await getItem(db, id)).toMatchObject({
      name: 'Standing desk',
      widthMm: 1200,
      depthMm: 600,
    });
    expect(router.back).toHaveBeenCalled();
  });

  it('says so when the furniture no longer exists', async () => {
    await setUpScreen({ id: '404' });
    await render(<EditItemScreen />);
    expect(await screen.findByText('Furniture not found')).toBeTruthy();
  });
});
