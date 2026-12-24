import { expect, test } from 'bun:test';
import { MutationObserver, QueryClient, onlineManager } from '@tanstack/react-query';
import { applicationQueryOptions } from '../lib/query-options';
import { ApiRequestError } from '../lib/request-error';

test('an offline mutation fails immediately and is not queued or resent on reconnection', async () => {
  const client = new QueryClient({ defaultOptions: applicationQueryOptions });
  let attempts = 0;
  onlineManager.setOnline(false);
  try {
    const mutation = new MutationObserver(client, {
      mutationFn: async () => {
        attempts++;
        throw new ApiRequestError('offline');
      },
    });
    await expect(mutation.mutate()).rejects.toThrow('offline');
    expect(mutation.getCurrentResult().isPaused).toBe(false);
    onlineManager.setOnline(true);
    await Promise.resolve();
    expect(attempts).toBe(1);
  } finally {
    onlineManager.setOnline(true);
    client.clear();
  }
});
