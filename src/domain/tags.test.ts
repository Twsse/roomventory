import { formatTags, parseTags, serializeTags } from './tags';

describe('tags', () => {
  it('trims, drops blanks and removes case-insensitive duplicates', () => {
    expect(parseTags(' kitchen, Spare ,, KITCHEN,  power   tools ')).toEqual([
      'kitchen',
      'Spare',
      'power tools',
    ]);
  });

  it('returns no tags for empty input', () => {
    expect(parseTags('')).toEqual([]);
    expect(parseTags(' , ')).toEqual([]);
  });

  it('round-trips through storage', () => {
    const stored = serializeTags(['a', ' b ', 'A']);
    expect(stored).toBe('a,b');
    expect(formatTags(stored)).toBe('a, b');
  });
});
