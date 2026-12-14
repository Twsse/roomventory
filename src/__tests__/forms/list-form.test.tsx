import { fireEvent, render, screen } from '@testing-library/react-native';

import EditListScreen from '@/app/lists/edit';
import { createList, getList } from '@/db/lists-repository';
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

describe('list form', () => {
  it('renames the list and changes its colour', async () => {
    const db = await setUpScreen();
    const id = await createList(db, 'Tech');
    setParams({ id: String(id) });
    await render(<EditListScreen />);

    expect((await screen.findByLabelText('Name')).props.value).toBe('Tech');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Gadgets');
    await fireEvent.press(screen.getByLabelText('Teal'));
    await fireEvent.press(screen.getByText('Save'));

    expect(await getList(db, id)).toMatchObject({ name: 'Gadgets', color: 'teal' });
    expect(router.back).toHaveBeenCalled();
  });

  it('refuses an empty name', async () => {
    const db = await setUpScreen();
    const id = await createList(db, 'Tech');
    setParams({ id: String(id) });
    await render(<EditListScreen />);
    await fireEvent.changeText(await screen.findByLabelText('Name'), '');
    await fireEvent.press(screen.getByText('Save'));

    expect(screen.getByText('Give it a name')).toBeTruthy();
    expect((await getList(db, id))?.name).toBe('Tech');
  });

  it('says so when the list no longer exists', async () => {
    await setUpScreen({ id: '404' });
    await render(<EditListScreen />);
    expect(await screen.findByText('List not found')).toBeTruthy();
  });
});
