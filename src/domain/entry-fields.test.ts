import { cleanFields, parseStoredFields, suggestedLabels } from './entry-fields';

describe('entry fields', () => {
  it('trims and drops fields missing a label or value', () => {
    expect(
      cleanFields([
        { label: ' Base ', value: ' E27 ' },
        { label: 'Wattage', value: '' },
        { label: '', value: 'orphan' },
      ]),
    ).toEqual([{ label: 'Base', value: 'E27' }]);
  });

  it('parses stored JSON and ignores junk', () => {
    expect(parseStoredFields('[{"label":"Model","value":"LG C3"},{"label":1},null]')).toEqual([
      { label: 'Model', value: 'LG C3' },
    ]);
    expect(parseStoredFields('{"label":"x"}')).toEqual([]);
    expect(parseStoredFields('not json')).toEqual([]);
  });

  it('suggests labels by how often they are used in a list', () => {
    expect(
      suggestedLabels([
        [
          { label: 'Base', value: 'E27' },
          { label: 'Wattage', value: '8 W' },
        ],
        [
          { label: 'wattage', value: '5 W' },
          { label: 'Shape', value: 'Candle' },
          { label: 'Wattage', value: 'again' },
        ],
      ]),
    ).toEqual(['Wattage', 'Base', 'Shape']);
    expect(suggestedLabels([])).toEqual([]);
  });
});
