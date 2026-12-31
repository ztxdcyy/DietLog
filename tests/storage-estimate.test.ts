import { afterEach, expect, it, vi } from 'vitest';
import { getStorageEstimate } from '../src/storage/getStorageEstimate';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('returns null when navigator.storage is unavailable', async () => {
  vi.stubGlobal('navigator', {});
  expect(await getStorageEstimate()).toBeNull();
});

it('returns null when estimate() is missing', async () => {
  vi.stubGlobal('navigator', { storage: {} });
  expect(await getStorageEstimate()).toBeNull();
});

it('passes through usage and quota when available', async () => {
  vi.stubGlobal('navigator', {
    storage: { estimate: async () => ({ usage: 1234, quota: 5678 }) },
  });
  expect(await getStorageEstimate()).toEqual({ usage: 1234, quota: 5678 });
});

it('returns null when estimate() throws', async () => {
  vi.stubGlobal('navigator', {
    storage: {
      estimate: async () => {
        throw new Error('boom');
      },
    },
  });
  expect(await getStorageEstimate()).toBeNull();
});
