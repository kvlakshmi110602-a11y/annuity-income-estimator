# Annuity Income Estimator

A full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer, United States) that estimates lifetime monthly income from a sample annuity premium — across payout options, cost-of-living adjustments, and income start ages.

> **Illustrative sample rates only.** The payout table is invented for learning purposes. This is not a quote, not financial or insurance advice, and uses no real customer or company data.

## What it does

- **Monthly/annual income estimate** from premium, current age, and income start age, using an illustrative payout-rate table (monthly income per $100,000) with linear interpolation between ages.
- **Deferral growth**: the premium compounds at an assumed rate until income starts, so delaying the start age shows both growth and a higher payout rate.
- **Five payout options compared side by side**: life only, life with 10/20 years certain, joint & 100%/75% survivor — each with monthly income, guaranteed minimum total, and survivor income. Guarantees and survivor cover visibly trade against starting income.
- **COLA choices (0%/2%/3%)**: a higher cost-of-living adjustment starts lower; purchasing-power output shows what payments are worth in today's dollars after 10/20 years at an assumed 3% inflation.
- **Break-even age**: when cumulative income first repays the original premium.
- **Longevity totals**: total nominal income received by ages 80/85/90/95.
- **Income-gap check**: desired monthly income minus other income (e.g. Social Security) vs. the estimated annuity income, with coverage %.
- **Start-age sensitivity**: starting now vs. +2 vs. +5 years.
- **Saved scenarios** via REST API (in-memory; resets on restart).
- All money is handled in **integer cents**; domain logic is pure and unit-tested.

## Tech stack

React.js, TypeScript, JavaScript, HTML5, CSS3, Node.js (zero-dependency REST API), REST APIs, WCAG accessibility (labelled controls, `aria-live` results, table captions/scope, visible focus), Jest-style testing (Node test runner), Git/GitHub.

## Architecture / flowchart

```mermaid
flowchart LR
  UI["React + TypeScript UI<br/>accessible form & tables"] -->|POST /api/analyze| API["Node.js REST API<br/>server/server.js"]
  API --> LIB["lib/annuity.js<br/>payout table · options · COLA<br/>break-even · gap · sensitivity"]
  API --> STORE["Saved-scenario store<br/>in-memory via REST"]
  LIB --> TESTS["tests/annuity.test.js<br/>15 tests"]
```

See also [`docs/architecture.svg`](docs/architecture.svg).

## Run it

```bash
npm start        # http://localhost:3027  (PORT env var overrides)
npm test         # 15 tests, Node built-in test runner, no install needed
```

The server has zero runtime dependencies; `public/index.html` is served directly. The React/TypeScript source in `src/` mirrors the same UI for a bundled setup.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Liveness + sample-data flag |
| GET | `/api/default-profile` | Sample starting profile |
| POST | `/api/analyze` | Validate + estimate income, compare options, start-age sensitivity |
| GET / POST | `/api/scenarios` | List / save named scenarios |
| DELETE | `/api/scenarios/:id` | Delete a scenario |

Validation errors return `400` with per-field messages (e.g. income cannot start before current age; COLA must be 0, 2, or 3).

## Contact

vlakshmik1106@gmail.com · Portfolio: https://venkata-lakshmi-kothapalli.netlify.app/
