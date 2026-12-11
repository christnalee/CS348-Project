## AI Usage

- **AI Tools Used:** Google Gemini.
- **Tasks Assisted With:**
  - Drafting initial SQLAlchemy table models (`Flight`, `Reservation`, `Vacation`) and SQL DDL statements.
  - Scaffolding Flask REST API endpoints for CRUD operations and filtered report aggregation.
  - Structuring React state management and fetch calls in `App.jsx`.
  - Suggesting index placement and `try/except` rollback patterns for Stage 3.
- **Verification and Modification:**
  - Inspected `data.db` locally using SQLite CLI/DB Browser to verify table creation, primary keys, foreign key `ON DELETE SET NULL` behavior, and index creation.
  - Modified the initial schema to add a `duration` integer attribute to `vacations` so the report endpoint could compute average trip length alongside total trip counts.
  - Tested every endpoint (`POST`, `PUT`, `DELETE`, `GET`) via the React UI and verified that filtered reports update accurately after modifying records.