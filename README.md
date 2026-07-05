# Flood Damage Assessment – Madison County

A mobile-friendly field data collection app for assessing flood damage to chicken
farms in Madison County, NC. Built for Ceres to digitize the paper-based
assessment process, with a specific focus on the fact that **assessors have no
reliable internet access until they return to their hotel**.

## Business requirements

For each site visited, the assessor captures:

- Latitude and Longitude
- Address
- Condition of the farm (Good / Moderate / Bad)
- Total number of chickens
- Photos of the farm

## Additional features implemented

- **Fully offline capture.** Every field above works with zero network
  connectivity — the whole app shell, form, and data storage run entirely on
  the device (installable PWA + IndexedDB).
- **GPS auto-capture** with a "Use Current GPS Location" button (falls back to
  manual lat/long entry if GPS is unavailable, e.g. indoors).
- **Camera-first photo capture** (`capture="environment"`) so a phone opens
  straight to the camera, plus multi-photo support per site.
- **Assessor name remembered on-device** so it isn't retyped on every visit.
- **Visual sync status per record** (Pending / Syncing / Synced / Error) so an
  assessor can see at a glance what still needs to reach the server.
- **Automatic + manual sync.** Sync kicks off automatically the moment the
  device regains connectivity (e.g. hotel wifi) and can also be triggered
  manually from the toolbar.
- **Duplicate-safe retries.** Every sync write is an idempotent upsert keyed on
  a client-generated ID, so a dropped connection mid-sync can be retried
  freely without ever creating duplicate records.
- **Per-photo sync**, independent of the parent record, so a partially
  uploaded batch of photos only has to resume the photos that didn't make it.
- **"Server Records" view** — a consolidated, read-only view of everything
  synced from every assessor's device, giving municipality/office staff a
  simple reporting dashboard once online.

## Architecture

```
┌─────────────────────────────┐        (only when online, e.g. at hotel)
│   Angular PWA (frontend)    │ ───────────────────────────────┐
│                              │                                 │
│  IndexedDB (source of truth  │                                 ▼
│  on-device: assessments +    │                     ┌───────────────────────┐
│  photos as Blobs, tagged     │                     │  ASP.NET Core Web API │
│  with a sync status)         │                     │  (backend)            │
│                              │                     │                       │
│  Service Worker caches the   │                     │  Idempotent upsert    │
│  app shell for full offline  │                     │  endpoints keyed on   │
│  use, including on first     │                     │  client-generated Id  │
│  load if previously visited  │                     └───────────┬───────────┘
└─────────────────────────────┘                                 │
                                                                  ▼
                                                     ┌───────────────────────┐
                                                     │   SQL Server           │
                                                     │  (Assessments, Photos) │
                                                     └───────────────────────┘
```

### Why offline-first, not "online with a retry queue"

Given the connectivity constraint, the client cannot treat the server as the
source of truth during the day — it has to be able to create, edit, and browse
records with the network entirely absent. So IndexedDB is the primary datastore
on the device; the API is purely a sync target. This also means the list/detail
screens never show a loading spinner waiting on a network call during the
field day.

### Why the client generates the record ID

Each assessment/photo gets a `crypto.randomUUID()` on the device at capture
time, and that same ID is the server's primary key. This makes every sync
write a **create-or-update keyed on that ID** (`PUT /api/assessments/{id}`),
which is what makes retries safe: if wifi at the hotel drops mid-sync, running
sync again just re-sends the same records with the same IDs — no duplicate
rows, no server-generated ID to reconcile back to the device.

### Why photos sync as a separate step from the assessment record

`PUT /api/assessments/{id}` uploads only the metadata (fast, small, likely to
succeed even on a poor connection). Photos then upload one at a time via
`POST /api/assessments/{id}/photos`, each tagged with its own client-generated
ID. If the connection drops after 2 of 5 photos upload, the next sync attempt
only re-sends the 3 that didn't make it (already-uploaded photo IDs are
no-ops on the server). Bundling everything into one large multipart request
would mean a single dropped upload forces a full re-upload of every photo.

### Why photos are stored as `varbinary(max)` in SQL Server rather than a blob store

For the scope of this assessment (a small number of farms, a handful of
photos each), storing photo bytes directly in the `Photos` table keeps the
whole stack to two moving parts (API + SQL Server) with no extra
infrastructure to provision or explain in a demo. At real production scale
(many sites, many high-res photos), the natural next step is to swap the
`Photo.Data` column for a blob store (e.g. Azure Blob Storage / S3) and keep
only the URL in SQL — the API surface (`POST/GET .../photos`) wouldn't need to
change, only `PhotosController`'s implementation.

### Why the "Server Records" view is separate from "My Assessments"

"My Assessments" reads only from IndexedDB and is guaranteed to work offline —
it's what an assessor uses all day in the field. "Server Records" reads from
the API and is only meaningful once online; it's the reporting view for
municipality/office staff who want to see everything submitted across every
assessor's device, not just this one phone's local drafts.

## Assumptions

- **Single active assessor per device.** Each phone/tablet is used by one
  assessor at a time; there's no concept of multi-user login. If Ceres needs
  per-assessor accounts and permissions, an auth layer would sit in front of
  the API (out of scope here).
- **No cross-device merge conflicts.** Because each device only edits records
  it created (client-generated IDs), two devices never contend for the same
  record, so no conflict-resolution UI is needed.
- **A record is immutable once synced.** Deleting a draft is only allowed
  before it reaches "Synced" status (protects the assessment as an audit
  trail once submitted). Editing after sync is still allowed and re-syncs as
  an update.
- **A handful of photos per site**, phone-camera resolution — reasonable to
  store inline in SQL Server for this exercise (see above for the production
  alternative).
- **GPS coordinates are assessor-supplied or device-GPS**, not derived from
  the address (no geocoding service call, since that would require
  connectivity in the field anyway).
- **The hotel wifi is treated as "internet regained,"** not a special network
  — the app just reacts to the browser's online/offline events and works
  identically over wifi, cellular data, etc.

## Tech stack

| Layer      | Technology |
|------------|------------|
| Frontend   | Angular 21 (standalone components, signals), Angular Material, installable PWA (`@angular/pwa`), IndexedDB via `idb` |
| Backend    | ASP.NET Core 10 Web API, Entity Framework Core |
| Database   | Microsoft SQL Server (LocalDB for local dev; any SQL Server instance in production) |

## Project structure

```
flood-damage-assessment/
├── backend/
│   └── FloodAssessment.Api/     ASP.NET Core Web API
│       ├── Controllers/          AssessmentsController, PhotosController
│       ├── Models/                Assessment, Photo, FarmCondition
│       ├── Dtos/                  Request/response DTOs
│       ├── Data/                  EF Core DbContext + migrations
│       └── appsettings.json       Connection string, CORS origins
├── frontend/
│   └── src/app/
│       ├── core/
│       │   ├── models/            Shared TS interfaces/enums
│       │   └── services/          DbService (IndexedDB), ApiService, SyncService,
│       │                          GeolocationService, AssessorService
│       ├── features/
│       │   ├── assessment-list/   "My Assessments" (offline-first list)
│       │   ├── assessment-form/   Capture/edit form (GPS + photos)
│       │   ├── assessment-detail/ Record detail + photo gallery
│       │   └── server-records/    Office/reporting view (server data)
│       └── shared/                 Condition chip, sync-status badge
├── database/
│   └── schema.sql                 Generated SQL schema (informational — EF
│                                   migrations are the source of truth)
└── FloodDamageAssessment.sln
```

## Setup instructions

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/) and npm
- SQL Server (LocalDB, which ships with Visual Studio, is enough for local
  dev — or point the connection string at any SQL Server instance)
- Angular CLI: `npm install -g @angular/cli` (or use `npx ng ...`)

### 1. Backend (ASP.NET Core API)

```bash
cd backend/FloodAssessment.Api
dotnet restore
dotnet run
```

On first run the app automatically applies EF Core migrations and creates the
`FloodAssessmentDb` database (see `Program.cs`). By default it connects to
LocalDB:

```
Server=(localdb)\mssqllocaldb;Database=FloodAssessmentDb;Trusted_Connection=True;...
```

To point at a different SQL Server instance, edit
`appsettings.json` → `ConnectionStrings:DefaultConnection` (or override via
`appsettings.Development.json` / the `ConnectionStrings__DefaultConnection`
environment variable).

The API listens on `https://localhost:7082` (and `http://localhost:5081`) by
default, with Swagger UI at `/swagger` in development.

If you'd rather run the migrations by hand instead of relying on
auto-migrate, the equivalent raw SQL is in `database/schema.sql`
(`dotnet ef migrations script` output) — useful for reviewing the schema
without running the app, or for applying it directly with `sqlcmd`.

### 2. Frontend (Angular PWA)

```bash
cd frontend
npm install
npm start   # ng serve, http://localhost:4200
```

The dev server proxies API calls to `https://localhost:7082/api`
(`src/environments/environment.development.ts`). For a production build:

```bash
npm run build
```

This outputs a static, installable PWA to `dist/frontend` — deploy it behind
the same origin as the API (recommended, removes the need for CORS) or update
`environment.ts` → `apiBaseUrl` to point at wherever the API is hosted.

### 3. Using the app

1. Open the app on a phone (or resize a desktop browser to mobile width).
2. Tap **New Site Visit**, fill in the address, tap **Use Current GPS
   Location** (or enter coordinates manually), choose a condition, enter the
   chicken count, and add photos from the camera.
3. Tap **Save Assessment** — this works with the device in airplane mode.
4. Records show a **Pending** badge until synced. Once the device is back
   online (e.g. hotel wifi), sync happens automatically, or tap the sync icon
   in the toolbar to trigger it manually.
5. **Server Records** (bottom nav) shows everything that has reached the
   server, from any device — the office/reporting view.

## API reference

| Method | Route                              | Purpose |
|--------|-------------------------------------|---------|
| GET    | `/api/assessments`                  | List all synced assessments (metadata only) |
| GET    | `/api/assessments/{id}`             | Get one assessment, including photo list |
| PUT    | `/api/assessments/{id}`             | Create-or-update an assessment (idempotent) |
| POST   | `/api/assessments/{id}/photos`      | Upload one photo (multipart/form-data: `photoId`, `file`) — idempotent per `photoId` |
| GET    | `/api/photos/{id}`                  | Fetch raw photo bytes |

## Notes on running this without Git installed

This environment didn't have Git available, so the project wasn't committed
automatically. To publish it:

```bash
cd flood-damage-assessment
git init
git add .
git commit -m "Flood damage assessment app"
git remote add origin <your-github-repo-url>
git push -u origin main
```

`.gitignore` files from the Angular CLI and standard .NET tooling are already
in place (`frontend/.gitignore`, plus `bin/`, `obj/`, `node_modules/` should be
excluded — double check they're ignored before your first commit).
