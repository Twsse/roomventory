import { accentNames, isAccentName, nextAccent, toAccentName } from './colors';

describe('accent colours', () => {
  it('recognises stored names and falls back for unknown ones', () => {
    expect(isAccentName('teal')).toBe(true);
    expect(isAccentName('#ff0000')).toBe(false);
    expect(toAccentName(null)).toBe('sage');
    expect(toAccentName('plum')).toBe('plum');
  });

  it('picks the least-used accent, earliest first on ties', () => {
    expect(nextAccent([])).toBe('terracotta');
    expect(nextAccent(['terracotta', 'ochre'])).toBe('sage');
    expect(nextAccent([...accentNames, 'terracotta'])).toBe('ochre');
    expect(nextAccent(['unknown'])).toBe('terracotta');
  });
});
