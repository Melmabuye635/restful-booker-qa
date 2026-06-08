import { test, expect } from '@playwright/test';
import { BookerApiClient, Booking } from '../../src/api/BookerApiClient';
import { buildBooking } from '../../src/utils/testData';

/**
 * Booking CRUD tests
 *
 * Risk rationale: The booking lifecycle (create → read → update → delete) is
 * the core business function. Regressions here directly impact engineers
 * being able to reserve accommodation. Covered flows:
 *   - Happy path CRUD
 *   - Partial update (PATCH) correctness
 *   - Filter/search by name and dates
 *   - Auth enforcement on mutating endpoints
 *   - Input boundary / negative cases
 */
test.describe('Booking API — CRUD lifecycle', () => {
  let client: BookerApiClient;
  let createdBookingId: number;

  test.beforeEach(async ({ request }) => {
    client = new BookerApiClient(request);
    await client.createToken();
  });

  test.afterEach(async () => {
    // Best-effort cleanup to avoid polluting shared test data
    if (createdBookingId) {
      await client.deleteBooking(createdBookingId).catch(() => {/* already deleted */});
      createdBookingId = 0;
    }
  });

  // ── GET /booking ─────────────────────────────────────────────────────────────

  test('GET /booking — returns array of booking IDs', async () => {
    const ids = await client.getAllBookingIds();
    expect(Array.isArray(ids)).toBe(true);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids[0]).toHaveProperty('bookingid');
  });

  test('GET /booking?firstname&lastname — filters by name', async () => {
    const booking = buildBooking({ firstname: 'Unique', lastname: 'FilterTest' });
    const created = await client.createBooking(booking);
    createdBookingId = created.bookingid;

    const results = await client.getBookingsByName('Unique', 'FilterTest');
    const ids = results.map((r) => r.bookingid);
    expect(ids).toContain(createdBookingId);
  });

  test('GET /booking?checkin&checkout — filters by date range', async () => {
    const booking = buildBooking({
      bookingdates: { checkin: '2025-11-01', checkout: '2025-11-07' },
    });
    const created = await client.createBooking(booking);
    createdBookingId = created.bookingid;

    const results = await client.getBookingsByDates('2025-10-30', '2025-11-10');
    const ids = results.map((r) => r.bookingid);
    expect(ids).toContain(createdBookingId);
  });

  // ── POST /booking ─────────────────────────────────────────────────────────────

  test('POST /booking — creates a booking and returns ID + payload', async () => {
    const booking = buildBooking();
    const response = await client.createBooking(booking);

    createdBookingId = response.bookingid;

    expect(response.bookingid).toBeGreaterThan(0);
    expect(response.booking.firstname).toBe(booking.firstname);
    expect(response.booking.lastname).toBe(booking.lastname);
    expect(response.booking.totalprice).toBe(booking.totalprice);
    expect(response.booking.depositpaid).toBe(booking.depositpaid);
    expect(response.booking.bookingdates.checkin).toBe(booking.bookingdates.checkin);
    expect(response.booking.bookingdates.checkout).toBe(booking.bookingdates.checkout);
  });

  test('POST /booking — persists correctly (GET returns same data)', async () => {
    const booking = buildBooking({ additionalneeds: 'Late checkout' });
    const created = await client.createBooking(booking);
    createdBookingId = created.bookingid;

    const fetched = await client.getBookingById(createdBookingId);
    expect(fetched.additionalneeds).toBe('Late checkout');
    expect(fetched.totalprice).toBe(booking.totalprice);
  });

  test('POST /booking — missing required field (firstname) returns 500', async ({ request }) => {
    // BUG CANDIDATE: ideally returns 400 with a validation message
    const res = await client.rawPost(
      '/booking',
      {
        lastname: 'NoFirst',
        totalprice: 100,
        depositpaid: true,
        bookingdates: { checkin: '2025-09-01', checkout: '2025-09-03' },
      }
    );
    // API currently returns 500 for missing fields — logged as defect
    expect([400, 500]).toContain(res.status());
  });

  test('POST /booking — checkout before checkin is accepted (potential bug)', async () => {
    // BUG CANDIDATE: date logic should reject checkout < checkin
    const booking = buildBooking({
      bookingdates: { checkin: '2025-12-10', checkout: '2025-12-01' },
    });
    const created = await client.createBooking(booking);
    createdBookingId = created.bookingid;

    // Noting that the API accepts logically invalid dates without error
    expect(created.bookingid).toBeGreaterThan(0);
  });

  // ── PUT /booking/:id ──────────────────────────────────────────────────────────

  test('PUT /booking/:id — full update with valid token', async () => {
    const original = buildBooking();
    const created = await client.createBooking(original);
    createdBookingId = created.bookingid;

    const updated = buildBooking({ firstname: 'UpdatedFirst', totalprice: 999 });
    const result = await client.updateBooking(createdBookingId, updated);

    expect(result.firstname).toBe('UpdatedFirst');
    expect(result.totalprice).toBe(999);
  });

  test('PUT /booking/:id — returns 403 without auth token', async () => {
    const booking = buildBooking();
    const created = await client.createBooking(booking);
    createdBookingId = created.bookingid;

    const res = await client.rawPut(`/booking/${createdBookingId}`, buildBooking());
    expect(res.status()).toBe(403);
  });

  test('PUT /booking/:id — returns 405 for non-existent ID', async () => {
    const res = await client.rawPut(
      '/booking/999999999',
      buildBooking(),
      { Cookie: `token=${client.getToken()}`, 'Content-Type': 'application/json', Accept: 'application/json' }
    );
    expect([404, 405]).toContain(res.status());
  });

  // ── PATCH /booking/:id ────────────────────────────────────────────────────────

  test('PATCH /booking/:id — partial update changes only specified fields', async () => {
    const original = buildBooking({ firstname: 'Before', totalprice: 100 });
    const created = await client.createBooking(original);
    createdBookingId = created.bookingid;

    const patched = await client.partialUpdateBooking(createdBookingId, {
      firstname: 'After',
    });

    expect(patched.firstname).toBe('After');
    expect(patched.totalprice).toBe(100); // unchanged
    expect(patched.lastname).toBe(original.lastname); // unchanged
  });

  // ── DELETE /booking/:id ───────────────────────────────────────────────────────

  test('DELETE /booking/:id — removes booking with valid token', async () => {
    const booking = buildBooking();
    const created = await client.createBooking(booking);
    const id = created.bookingid;

    const deleteStatus = await client.deleteBooking(id);
    expect(deleteStatus).toBe(201); // Restful Booker quirk: 201 not 204

    // Verify the booking is gone
    const res = await (
      await import('@playwright/test')
    ).request.newContext({ baseURL: 'https://restful-booker.herokuapp.com' });
    const getRes = await res.get(`/booking/${id}`, { headers: { Accept: 'application/json' } });
    expect(getRes.status()).toBe(404);
    await res.dispose();
  });

  test('DELETE /booking/:id — returns 403 without auth token', async () => {
    const booking = buildBooking();
    const created = await client.createBooking(booking);
    createdBookingId = created.bookingid;

    const res = await client.rawDelete(`/booking/${createdBookingId}`);
    expect(res.status()).toBe(403);
  });
});
