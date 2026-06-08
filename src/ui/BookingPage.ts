import { Page, Locator, expect } from '@playwright/test';

export interface GuestDetails {
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
}

/**
 * Page Object for the public-facing booking page (guest view)
 */
export class BookingPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/');
    await expect(this.page.locator('.hotel-description')).toBeVisible({ timeout: 15_000 });
  }

  async openBookingCalendar(roomIndex = 0) {
    const bookButtons = this.page.locator('button:has-text("Book this room")');
    await bookButtons.nth(roomIndex).click();
  }

  async fillGuestDetails(details: GuestDetails) {
    // The booking form fields are inside the booking panel
    await this.page.locator('.firstname').fill(details.firstname);
    await this.page.locator('.lastname').fill(details.lastname);
    await this.page.locator('.email').fill(details.email);
    await this.page.locator('.phone').fill(details.phone);
  }

  async getSuccessMessage(): Promise<Locator> {
    return this.page.locator('.booking-confirmation, h3:has-text("Booking Successful!")');
  }

  async getErrorMessages(): Promise<string[]> {
    const errors = this.page.locator('.alert-danger p, .alert p');
    const texts: string[] = [];
    const count = await errors.count();
    for (let i = 0; i < count; i++) {
      const text = await errors.nth(i).textContent();
      if (text) texts.push(text.trim());
    }
    return texts;
  }

  async submitBooking() {
    await this.page.locator('button:has-text("Book")').last().click();
  }

  async cancelBooking() {
    await this.page.locator('button:has-text("Cancel")').last().click();
  }

  async isRoomVisible(): Promise<boolean> {
    return this.page.locator('.hotel-room-info').first().isVisible();
  }

  async getContactForm() {
    return {
      name: this.page.locator('#name'),
      email: this.page.locator('#email'),
      phone: this.page.locator('#phone'),
      subject: this.page.locator('#subject'),
      description: this.page.locator('#description'),
      submitButton: this.page.locator('#submitContact'),
    };
  }

  async submitContactForm(details: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    description: string;
  }) {
    const form = await this.getContactForm();
    await form.name.fill(details.name);
    await form.email.fill(details.email);
    await form.phone.fill(details.phone);
    await form.subject.fill(details.subject);
    await form.description.fill(details.description);
    await form.submitButton.click();
  }
}
