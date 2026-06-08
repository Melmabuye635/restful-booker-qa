import { Booking } from '../api/BookerApiClient';

/**
 * Central factory for test data.
 * Using a factory (rather than static fixtures) lets individual tests
 * customise only the fields they care about, keeping tests readable.
 */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'Jane',
    lastname: 'Tester',
    totalprice: 150,
    depositpaid: true,
    bookingdates: {
      checkin: '2025-09-01',
      checkout: '2025-09-05',
    },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

export const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'password123',
} as const;

export const INVALID_CREDENTIALS = {
  username: 'hacker',
  password: 'wrongpassword',
} as const;
