/**
 * Fisher-Yates shuffle algorithm
 * Creates a new shuffled array without mutating the original
 */
export function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Draw a specified number of items from an array
 * Returns the drawn items and the remaining array
 */
export function draw<T>(
  array: T[],
  count: number
): { drawn: T[]; remaining: T[] } {
  const drawn = array.slice(0, count);
  const remaining = array.slice(count);
  return { drawn, remaining };
}
