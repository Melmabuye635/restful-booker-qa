# DECISIONS.md — Architectural Choices & Reflections

## Tooling Choice: TypeScript + Playwright

The brief lists TypeScript and Playwright as preferred. I chose them without hesitation because:

- **Single tool for both API and UI** — Playwright's `APIRequestContext` is a first-class HTTP client. No need for a separate REST library (like RestSharp or Axios) just for API tests. One runner, one config, one report.
- **TypeScript everywhere** — catches shape mismatches between test data and API responses at compile time, not at 2am in CI.
- **Built-in parallelism and retry logic** — important for a shared environment where transient failures are expected.

---

## API vs UI split

I chose to implement **both** (the bonus option) because the two layers exercise different risk surfaces:

- **API tests** are fast, deterministic, and test the contract directly. They're the safety net.
- **UI tests** exercise the integration — form validation, navigation state, rendering bugs — things you can't catch at the API layer alone.

---

## Page Object Model

Each page/feature gets a Page Object class in `src/ui/`. This was deliberate:

- Tests read like plain English (`loginPage.loginAsAdmin()`) rather than a soup of selectors.
- When a selector changes (and it will), there's exactly one place to fix it.
- The objects don't contain assertions — assertions live in the test files, keeping responsibilities clear.

---

## Test data factory (`buildBooking`)

Rather than static JSON fixtures, I used a factory with `overrides`. Benefits:

- Each test only expresses what's *different* about its data, reducing noise.
- Adding a new required field to the `Booking` type breaks every test at compile time — you can't silently miss it.

---

## What I'd Do With More Time

1. **Calendar booking flow** — The date-range drag select needs careful viewport setup and is the highest-value missing UI test. I'd add a dedicated test using `page.mouse.move/down/up` at fixed coordinates on a fixed-resolution viewport.

2. **Response schema validation** — I'm asserting on specific fields, but not validating the full response shape. I'd add a lightweight JSON Schema or Zod validation step on `POST /booking` and `GET /booking/:id` responses.

3. **Data isolation** — Currently tests may observe other users' data in the shared environment. I'd add a test-specific prefix to names (e.g. `QA_RUN_<uuid>_Jane`) and filter assertions accordingly.

4. **Allure reporting** — The HTML reporter is good enough, but Allure gives trend graphs over time. Worth adding if this were a longer-running project.

5. **Environment config** — Base URLs are currently in `playwright.config.ts`. I'd externalise them to a `.env` file so the same suite can run against staging, UAT, and prod without code changes.

6. **More negative API cases** — SQL injection in name fields, extremely long strings, Unicode in names, negative prices. The current suite covers the critical path; a full regression suite would go deeper.
