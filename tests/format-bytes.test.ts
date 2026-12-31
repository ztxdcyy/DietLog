import { expect, it } from 'vitest';
import { formatBytes } from '../src/storage/formatBytes';

it('formats bytes with the right unit', () => {
  expect(formatBytes(0)).toBe('0 B');
  expect(formatBytes(-5)).toBe('0 B');
  expect(formatBytes(512)).toBe('512 B');
  expect(formatBytes(1024)).toBe('1.0 KB');
  expect(formatBytes(1536)).toBe('1.5 KB');
  expect(formatBytes(1048576)).toBe('1.0 MB');
  expect(formatBytes(1048576 * 2.5)).toBe('2.5 MB');
  expect(formatBytes(1073741824)).toBe('1.0 GB');
  expect(formatBytes(1024 ** 4)).toBe('1.0 TB');
});
