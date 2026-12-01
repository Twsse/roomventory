import { monogram } from './monogram';

describe('monogram', () => {
  it('uses the first letters of up to two words', () => {
    expect(monogram('Tech')).toBe('T');
    expect(monogram('smart home')).toBe('SH');
    expect(monogram('Living room lamps')).toBe('LR');
    expect(monogram('Kjøkken-utstyr')).toBe('KU');
  });

  it('handles non-Latin letters, digits and odd names', () => {
    expect(monogram('øl')).toBe('Ø');
    expect(monogram('4K TVs')).toBe('4T');
    expect(monogram('  (Shoes) ')).toBe('S');
    expect(monogram('🎮')).toBe('?');
    expect(monogram('')).toBe('?');
  });
});
