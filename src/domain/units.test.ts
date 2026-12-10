import { formatDimensions, formatLength, lengthText, parseLength, readLength } from './units';

describe('formatLength', () => {
  it('formats metric as centimetres', () => {
    expect(formatLength(1850, 'metric')).toBe('185 cm');
    expect(formatLength(925, 'metric')).toBe('92.5 cm');
  });

  it('formats imperial as feet and inches', () => {
    expect(formatLength(1854, 'imperial')).toBe('6′ 1″');
    expect(formatLength(267, 'imperial')).toBe('10.5″');
    expect(formatLength(1829, 'imperial')).toBe('6′');
  });

  it('formats a footprint', () => {
    expect(formatDimensions(2000, 900, 'metric')).toBe('200 × 90 cm');
    expect(formatDimensions(2000, 900, 'metric', 800)).toBe('200 × 90 × 80 cm');
    expect(formatDimensions(2000, 900, 'metric', null)).toBe('200 × 90 cm');
  });
});

describe('parseLength', () => {
  it.each([
    ['180', 1800],
    ['180 cm', 1800],
    ['1.8m', 1800],
    ['1,8 m', 1800],
    ['25mm', 25],
  ])('metric %p -> %p mm', (input, mm) => {
    expect(parseLength(input, 'metric')).toBe(mm);
  });

  it.each([
    ['70', 1778],
    ['70in', 1778],
    [`5'10"`, 1778],
    ['5ft 10in', 1778],
    [`6'`, 1829],
  ])('imperial %p -> %p mm', (input, mm) => {
    expect(parseLength(input, 'imperial')).toBe(mm);
  });

  it.each(['', 'abc', '-5', '5 km'])('rejects %p', (input) => {
    expect(parseLength(input, 'metric')).toBeNull();
  });

  it('rejects junk in imperial', () => {
    expect(parseLength('abc', 'imperial')).toBeNull();
    expect(parseLength('', 'imperial')).toBeNull();
  });

  it('round-trips through formatting', () => {
    expect(parseLength(formatLength(1234, 'metric'), 'metric')).toBe(1234);
  });
});

describe('readLength', () => {
  it('treats empty as null and unchanged text as the stored value', () => {
    expect(readLength(' ', 123, 'metric')).toEqual({ mm: null, valid: true });
    expect(readLength(lengthText(1234, 'imperial'), 1234, 'imperial')).toEqual({
      mm: 1234,
      valid: true,
    });
    expect(readLength('80', 1234, 'metric')).toEqual({ mm: 800, valid: true });
    expect(readLength('abc', null, 'metric')).toEqual({ mm: null, valid: false });
  });
});
