import { describe, it, expect } from 'vitest';
import { shuffle, draw } from './shuffle';

describe('shuffle', () => {
  it('should maintain the same number of elements', () => {
    const original = [1, 2, 3, 4, 5];
    const shuffled = shuffle(original);
    expect(shuffled.length).toBe(original.length);
  });

  it('should contain all original elements', () => {
    const original = [1, 2, 3, 4, 5];
    const shuffled = shuffle(original);
    expect(shuffled.sort()).toEqual(original.sort());
  });

  it('should not mutate the original array', () => {
    const original = [1, 2, 3, 4, 5];
    const originalCopy = [...original];
    shuffle(original);
    expect(original).toEqual(originalCopy);
  });

  it('should produce different orderings over multiple shuffles', () => {
    const original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const results = new Set<string>();

    for (let i = 0; i < 20; i++) {
      results.add(shuffle(original).join(','));
    }

    // With 10 elements and 20 shuffles, we should get multiple unique orderings
    expect(results.size).toBeGreaterThan(1);
  });

  it('should handle empty arrays', () => {
    const result = shuffle([]);
    expect(result).toEqual([]);
  });

  it('should handle single element arrays', () => {
    const result = shuffle([1]);
    expect(result).toEqual([1]);
  });
});

describe('draw', () => {
  it('should draw the specified number of elements', () => {
    const array = [1, 2, 3, 4, 5];
    const { drawn, remaining } = draw(array, 2);

    expect(drawn).toEqual([1, 2]);
    expect(remaining).toEqual([3, 4, 5]);
  });

  it('should handle drawing all elements', () => {
    const array = [1, 2, 3];
    const { drawn, remaining } = draw(array, 3);

    expect(drawn).toEqual([1, 2, 3]);
    expect(remaining).toEqual([]);
  });

  it('should handle drawing zero elements', () => {
    const array = [1, 2, 3];
    const { drawn, remaining } = draw(array, 0);

    expect(drawn).toEqual([]);
    expect(remaining).toEqual([1, 2, 3]);
  });

  it('should handle drawing more elements than available', () => {
    const array = [1, 2];
    const { drawn, remaining } = draw(array, 5);

    expect(drawn).toEqual([1, 2]);
    expect(remaining).toEqual([]);
  });

  it('should not mutate the original array', () => {
    const original = [1, 2, 3, 4, 5];
    const originalCopy = [...original];
    draw(original, 2);
    expect(original).toEqual(originalCopy);
  });
});
