# Restful Booker — QA Tech Challenge

TypeScript + Playwright test framework covering both the **API** (Restful Booker) and **UI** (automationintesting.online) targets.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Install Playwright browsers (Chromium only needed)
npx playwright install chromium

# 3. Run everything
npm test

# Run only API tests
npm run test:api

# Run only UI tests
npm run test:ui

# Run with HTML report (opens after run)
npm run test:report && npm run report:open
```



---

## Project Structure

```


---

## Test Scenarios & Prioritisation

### API Tests

| Scenario | Type | Priority | Rationale |
|----------|------|----------|-----------|
| `/ping` returns 201 | Positive | P0 | Smoke — confirms service is up |
| Valid credentials return token | Positive | P0 | All mutations need a token |
| Invalid credentials return `Bad credentials` | Negative | P0 | Auth must not be bypassable |
| Empty body on auth returns bad credentials | Negative | P1 | Boundary case |
| `GET /booking` returns list | Positive | P0 | Core read flow |
| `POST /booking` creates and persists correctly | Positive | P0 | Core write flow |
| `GET /booking/:id` returns correct booking | Positive | P0 | Read-by-ID |
| Filter by name returns only matching bookings | Positive | P1 | Search usability |
| Filter by date range returns expected results | Positive | P1 | Search usability |
| `PUT /booking/:id` full update with token | Positive | P0 | Mutation correctness |
| `PUT /booking/:id` without token returns 403 | Negative | P0 | Auth enforcement |
| `PUT /booking/:id` non-existent ID | Negative | P1 | Error handling |
| `PATCH /booking/:id` only updates specified fields | Positive | P1 | Partial update correctness |
| `DELETE /booking/:id` with token removes booking | Positive | P0 | Delete flow |
| `DELETE /booking/:id` without token returns 403 | Negative | P0 | Auth enforcement |
| Missing required field on create returns error | Negative | P1 | Input validation |
| Checkout before checkin is accepted | Negative | P1 | Date logic (bug candidate) |

### UI Tests

| Scenario | Type | Priority | Rationale |
|----------|------|----------|-----------|
| Admin login — valid credentials redirect | Positive | P0 | Admin access |
| Admin login — invalid credentials handled | Negative | P0 | Auth hardening |
| Password field masks input | Positive | P1 | Security basic |
| Rooms list displays on admin panel | Positive | P0 | Admin core view |
| Create a room — appears in list | Positive | P0 | Primary admin workflow |
| Room creation requires a name | Negative | P1 | Validation |
| Room type dropdown has all types | Positive | P1 | Data integrity |
| Guest page loads with rooms visible | Positive | P0 | User-facing availability |
| "Book this room" opens booking panel | Positive | P0 | Core guest flow |
| Contact form — valid submission succeeds | Positive | P1 | Communication feature |
| Contact form — empty submission shows errors | Negative | P1 | Validation |
| Contact form — invalid email triggers validation | Negative | P1 | Input hygiene |

---

## Bug Report

### BUG-001: Missing Required Fields Return 500 Instead of 400

**Endpoint:** `POST /booking`  
**Steps:** Send a booking payload without `firstname`.  
**Expected:** `400 Bad Request` with a descriptive validation message.  
**Actual:** `500 Internal Server Error` (unhandled exception leaks to client).  
**Severity:** Medium — exposes server internals, poor API contract.

---

### BUG-002: Checkout Date Before Checkin Is Accepted

**Endpoint:** `POST /booking`  
**Steps:** Create a booking with `checkin: 2025-12-10` and `checkout: 2025-12-01`.  
**Expected:** `400 Bad Request` — logically invalid date range should be rejected.  
**Actual:** Booking is created successfully with status `200`.  
**Severity:** Medium — corrupt data can enter the system; downstream UI may behave unexpectedly.

---

### BUG-003: DELETE Returns 201 Instead of 204

**Endpoint:** `DELETE /booking/:id`  
**Steps:** Delete any existing booking with a valid token.  
**Expected:** `204 No Content` (REST convention for successful delete with no body).  
**Actual:** `201 Created` — semantically incorrect status code.  
**Severity:** Low — functional but breaks REST contracts; could confuse API consumers.

---

## CI / Reporting

A GitHub Actions workflow (`.github/workflows/tests.yml`) runs on every push and PR.

- HTML report uploaded as a workflow artifact (14-day retention).
- JUnit XML uploaded for any CI tooling that consumes it.
- PR comments automatically summarise pass/fail counts.

To run the HTML report locally after a test run:

```bash
npm run report:open
```

---

## Assumptions & Known Limitations

- **Shared environment:** `restful-booker.herokuapp.com` and `automationintesting.online` are public shared apps. Flaky results caused by other users' concurrent activity are expected occasionally. The suite is designed to create and clean up its own data where possible.
- **Heroku cold starts:** The API app sleeps after inactivity. The first test run of the day may be slow; retry once if `/ping` times out.
- **Calendar interaction:** The booking calendar requires drag-to-select. Full date-range selection tests would need a fixed-resolution viewport and are deferred to avoid false flakiness — noted as an extension area in `DECISIONS.md`.
- **Admin password:** Hardcoded as `password` for the UI (the site default) and `password123` for the API. These match the published defaults of the respective demo apps.
