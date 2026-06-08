import { test, expect } from '@playwright/test';
import { BookerApiClient } from '../../src/api/BookerApiClient';
import { ADMIN_CREDENTIALS, INVALID_CREDENTIALS } from '../../src/utils/testData';

/**
 * Auth endpoint tests
 *
 * Risk rationale: Authentication is the gateway to all privileged operations.
 * A broken or bypassable auth endpoint is critical severity — it allows
 * unauthenticated users to mutate or delete any booking.
 */
test.describe('POST /auth — Token Generation', () => {
  let client: BookerApiClient;

  test.beforeEach(({ request }) => {
    client = new BookerApiClient(request);
  });

  test('returns a token for valid admin credentials', async () => {
    const token = await client.createToken(
      ADMIN_CREDENTIALS.username,
      ADMIN_CREDENTIALS.password
    );
    expect(token).toBeTruthy();
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(5);
  });

  test('returns "Bad credentials" for invalid username/password', async ({ request }) => {
    const res = await request.post('https://restful-booker.herokuapp.com/auth', {
      data: INVALID_CREDENTIALS,
      headers: { 'Content-Type': 'application/json' },
    });
    // API returns 200 but with reason field on bad credentials — known behaviour
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.reason).toBe('Bad credentials');
  });

  test('returns a usable token (can authenticate a protected request)', async () => {
    const token = await client.createToken();

    // Create a booking then delete it with the token to verify it works end-to-end
    const created = await client.createBooking({
      firstname: 'Auth',
      lastname: 'Test',
      totalprice: 99,
      depositpaid: false,
      bookingdates: { checkin: '2025-10-01', checkout: '2025-10-02' },
    });

    const status = await client.deleteBooking(created.bookingid);
    expect(status).toBe(201); // Restful Booker returns 201 on successful delete
  });

  test('rejects empty body gracefully', async ({ request }) => {
    const res = await request.post('https://restful-booker.herokuapp.com/auth', {
      data: {},
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.reason).toBe('Bad credentials');
  });
});
