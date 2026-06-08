import { test, expect } from '@playwright/test';
import { BookerApiClient } from '../../src/api/BookerApiClient';

/**
 * Health check tests
 *
 * Risk rationale: If the service is down or degraded, all other tests are
 * meaningless. Running health checks first gives fast signal in CI.
 */
test.describe('GET /ping — Health Check', () => {
  test('returns 201 when service is up', async ({ request }) => {
    const client = new BookerApiClient(request);
    const status = await client.ping();
    expect(status).toBe(201);
  });
});
