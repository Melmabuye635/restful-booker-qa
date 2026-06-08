import { Page, Locator, expect } from '@playwright/test';

export type RoomType = 'Single' | 'Twin' | 'Double' | 'Family' | 'Suite';

export interface RoomDetails {
  name: string;
  type: RoomType;
  accessible: boolean;
  price: string;
  amenities?: string[];
}

/**
 * Page Object for the Rooms management section of the admin panel
 */
export class RoomsAdminPage {
  readonly page: Page;

  // Create room form
  readonly roomNameInput: Locator;
  readonly roomTypeSelect: Locator;
  readonly accessibleSelect: Locator;
  readonly roomPriceInput: Locator;
  readonly createRoomButton: Locator;

  // Amenity checkboxes
  readonly wifiCheckbox: Locator;
  readonly tvCheckbox: Locator;
  readonly radioCheckbox: Locator;
  readonly refreshmentsCheckbox: Locator;
  readonly safeCheckbox: Locator;
  readonly viewsCheckbox: Locator;

  constructor(page: Page) {
    this.page = page;

    this.roomNameInput = page.locator('#roomName');
    this.roomTypeSelect = page.locator('#type');
    this.accessibleSelect = page.locator('#accessible');
    this.roomPriceInput = page.locator('#roomPrice');
    this.createRoomButton = page.locator('#createRoom');

    this.wifiCheckbox = page.locator('#wifiCheckbox');
    this.tvCheckbox = page.locator('#tvCheckbox');
    this.radioCheckbox = page.locator('#radioCheckbox');
    this.refreshmentsCheckbox = page.locator('#refreshCheckbox');
    this.safeCheckbox = page.locator('#safeCheckbox');
    this.viewsCheckbox = page.locator('#viewsCheckbox');
  }

  async goto() {
    await this.page.goto('/admin/');
    await expect(this.roomNameInput).toBeVisible({ timeout: 10_000 });
  }

  async createRoom(details: RoomDetails) {
    await this.roomNameInput.fill(details.name);
    await this.roomTypeSelect.selectOption(details.type);
    await this.accessibleSelect.selectOption(details.accessible ? 'true' : 'false');
    await this.roomPriceInput.fill(details.price);

    if (details.amenities) {
      for (const amenity of details.amenities) {
        const checkbox = this.page.locator(`#${amenity}Checkbox`);
        if (!(await checkbox.isChecked())) {
          await checkbox.check();
        }
      }
    }

    await this.createRoomButton.click();
  }

  async getRoomCount(): Promise<number> {
    const rooms = this.page.locator('.room-listing');
    return rooms.count();
  }

  async getRoomByName(name: string): Promise<Locator> {
    return this.page.locator(`.room-listing p:has-text("${name}")`).first();
  }

  async deleteRoom(roomId: string) {
    await this.page.locator(`#delete${roomId}`).click();
  }
}
