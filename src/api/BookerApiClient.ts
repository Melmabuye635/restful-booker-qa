import { APIRequestContext, expect } from '@playwright/test';

export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: {
    checkin: string;
    checkout: string;
  };
  additionalneeds?: string;
}

export interface BookingResponse {
  bookingid: number;
  booking: Booking;
}

export interface TokenResponse {
  token: string;
}

/**
 * Thin wrapper around Playwright's APIRequestContext.
 * Keeps test files clean and makes base URL / auth changes in one place.
 */
export class BookerApiClient {
  private token: string | null = null;

  constructor(private readonly request: APIRequestContext) {}

  // ── Auth ────────────────────────────────────────────────────────────────────

  async createToken(username = 'admin', password = 'password123'): Promise<string> {
    const res = await this.request.post('/auth', {
      data: { username, password },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status(), 'Token creation should succeed').toBe(200);
    const body = (await res.json()) as TokenResponse;
    expect(body.token, 'Response must contain a token').toBeTruthy();
    this.token = body.token;
    return body.token;
  }

  // ── Bookings ─────────────────────────────────────────────────────────────────

  async getAllBookingIds(): Promise<{ bookingid: number }[]> {
    const res = await this.request.get('/booking');
    expect(res.status()).toBe(200);
    return res.json();
  }

  async getBookingById(id: number): Promise<Booking> {
    const res = await this.request.get(`/booking/${id}`, {
      headers: { Accept: 'application/json' },
    });
    expect(res.status()).toBe(200);
    return res.json();
  }

  async createBooking(booking: Booking): Promise<BookingResponse> {
    const res = await this.request.post('/booking', {
      data: booking,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    });
    expect(res.status()).toBe(200);
    return res.json();
  }

  async updateBooking(id: number, booking: Booking): Promise<Booking> {
    const res = await this.request.put(`/booking/${id}`, {
      data: booking,
      headers: this.authHeaders(),
    });
    expect(res.status()).toBe(200);
    return res.json();
  }

  async partialUpdateBooking(id: number, partial: Partial<Booking>): Promise<Booking> {
    const res = await this.request.patch(`/booking/${id}`, {
      data: partial,
      headers: this.authHeaders(),
    });
    expect(res.status()).toBe(200);
    return res.json();
  }

  async deleteBooking(id: number): Promise<number> {
    const res = await this.request.delete(`/booking/${id}`, {
      headers: this.authHeaders(),
    });
    return res.status();
  }

  async getBookingsByName(firstname: string, lastname: string): Promise<{ bookingid: number }[]> {
    const res = await this.request.get(`/booking?firstname=${firstname}&lastname=${lastname}`);
    expect(res.status()).toBe(200);
    return res.json();
  }

  async getBookingsByDates(checkin: string, checkout: string): Promise<{ bookingid: number }[]> {
    const res = await this.request.get(`/booking?checkin=${checkin}&checkout=${checkout}`);
    expect(res.status()).toBe(200);
    return res.json();
  }

  async ping(): Promise<number> {
    const res = await this.request.get('/ping');
    return res.status();
  }

  // ── Raw (for negative tests) ─────────────────────────────────────────────────

  async rawPost(path: string, data: unknown, headers?: Record<string, string>) {
    return this.request.post(path, {
      data,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    });
  }

  async rawDelete(path: string, headers?: Record<string, string>) {
    return this.request.delete(path, { headers });
  }

  async rawPut(path: string, data: unknown, headers?: Record<string, string>) {
    return this.request.put(path, {
      data,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  private authHeaders(): Record<string, string> {
    if (!this.token) throw new Error('No auth token — call createToken() first');
    return {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Cookie: `token=${this.token}`,
    };
  }

  getToken(): string | null {
    return this.token;
  }
}
