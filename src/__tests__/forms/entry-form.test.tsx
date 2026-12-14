import { fireEvent, render, screen } from '@testing-library/react-native';

import EditEntryScreen from '@/app/entries/edit';
import { createEntry, createList, getEntry, listEntries } from '@/db/lists-repository';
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

describe('list entry form', () => {
  it('starts a new entry with the labels its list already uses', async () => {
    const db = await setUpScreen();
    const bulbs = await createList(db, 'Lightbulbs');
    await createEntry(db, {
      listId: bulbs,
      roomId: null,
      name: 'Hall lamp',
      notes: '',
      fields: [
        { label: 'Base', value: 'E27' },
        { label: 'Watts', value: '8' },
      ],
    });
    setParams({ listId: String(bulbs) });
    await render(<EditEntryScreen />);

    expect((await screen.findByLabelText('Field 1 label')).props.value).toBe('Base');
    expect(screen.getByLabelText('Field 2 label').props.value).toBe('Watts');
    expect(screen.getByLabelText('Field 1 value').props.value).toBe('');
  });

  it('adds an entry with its room and filled-in fields, then opens it', async () => {
    const db = await setUpScreen();
    const tech = await createList(db, 'Tech');
    const room = await createRoom(db, 'Office');
    setParams({ listId: String(tech) });
    await render(<EditEntryScreen />);

    await fireEvent.changeText(await screen.findByLabelText('Name'), 'Monitor');
    await fireEvent.press(screen.getByText('Office'));
    await fireEvent.changeText(screen.getByLabelText('Field 1 label'), 'Size');
    await fireEvent.changeText(screen.getByLabelText('Field 1 value'), '27"');
    await fireEvent.press(screen.getByText('Add field'));
    await fireEvent.changeText(screen.getByLabelText('Field 2 label'), 'Unused');
    await fireEvent.press(screen.getByText('Add entry'));

    const [entry] = await listEntries(db, { listId: tech });
    // A row with a label but no value is dropped when saving.
    expect(await getEntry(db, entry.id)).toMatchObject({
      name: 'Monitor',
      roomId: room,
      fields: [{ label: 'Size', value: '27"' }],
    });
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/entries/[id]',
      params: { id: entry.id },
    });
  });

  it('asks for a name and for labels on filled-in values', async () => {
    const db = await setUpScreen();
    const tech = await createList(db, 'Tech');
    setParams({ listId: String(tech) });
    await render(<EditEntryScreen />);

    await fireEvent.changeText(await screen.findByLabelText('Field 1 value'), 'LG C3');
    await fireEvent.press(screen.getByText('Add entry'));

    expect(screen.getByText('Give the entry a name')).toBeTruthy();
    expect(screen.getByText('Add a label')).toBeTruthy();
    expect(await listEntries(db, { listId: tech })).toEqual([]);
  });

  it('tells you to create a list first when there are none', async () => {
    await setUpScreen();
    await render(<EditEntryScreen />);
    expect(await screen.findByText('No lists yet')).toBeTruthy();
  });
});
