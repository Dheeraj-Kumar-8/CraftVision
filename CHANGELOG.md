# Changelog

## Phase 2 – cinematic UI and request enhancements
### Added
- `components/BackgroundVideo.jsx`, three silent looping 720p videos with WebP posters.
- `components/request/` – `RequestView`, `ReferenceUpload`, `RequestExtras`, `contactValidation.js`.
- `backend/utils/requestData.js`, `backend/utils/referenceImages.js`, `backend/routes/requestImages.js`.
- `VIDEO_LICENSES.md`, button and form styles (`cv-` prefix) with reduced-motion support.

### Modified
- Customer portal: video background, new Explore hero, card hover effects, one search field per view, new request form, contact details and images in My Requests.
- Artisan portal: video background, request notes / images / contact, empty states, error message on failed status change.
- Login: video panel, role selector, demo cards. Email and demo login handlers are unchanged; Google sign-in now sends only the token. The highlights now read 28 designs / 7 craft types / 7 languages, replacing the "YOLO11" claim because no model is connected.
- Backend: request schema and routes; `server.js` creates `uploads/` if missing and mounts `/api/requests`.

### Fixed
- **Security:** `POST /api/auth/google` trusted the profile sent by the browser, so anyone could sign in as any email address. The server now verifies the Google token and ignores client-supplied profile data.
- Request notes (including the catalogue model reference added by *Customize*) were silently discarded by the backend. They are now saved. Notes on older requests cannot be recovered.

### Behaviour changes
- New requests require full name, phone and address.
- The demo artisan cannot change or analyse a real customer's request that holds private data.
- An artisan no longer receives the customer's account name field for new requests; the form's Full Name is shown.

### Dependencies
None added.

## Explore Pottery enhancement
### Added
- `frontend/src/data/potteryCatalogue.js` – 28-model catalogue, facets, search, customize mapping.
- `frontend/src/components/explore/` – `ExploreView`, `PotteryCard`, `ProductDetailsModal`, `PotteryGallery` (thumbnails, arrows, counter, swipe, keyboard, fullscreen zoom), `SearchBar` (live suggestions), `CategoryFilter`, `EmptyState`, `SafeImage` (lazy load + fallback).
- 140 optimised WebP images in `frontend/public/images/pottery/` (28 models x 5).
- Category filter (Terracotta, Black Clay, Ceramic, Jaipur Blue Pottery) and product-type filter, combined with search; reset button; result count; empty state.
- `README.md`, `CHANGELOG.md`, `backend/.env.example`, `frontend/.env.example`.

### Modified
- `frontend/src/pages/CustomerDashboard.jsx` – removed the Unsplash mock gallery and old `ExploreView`; imports the new one; `handleCustomize` accepts the extra fields (product type, notes).
- `frontend/src/components/CustomerNavbar.jsx` – navbar search now shows from `lg` instead of `sm` (it caused horizontal scroll at 768 px). The Explore page has its own search field synced to the same state.

### Unchanged
Auth, routing, artisan dashboard, Request Design / My Requests, CraftAI, language selection, backend and database.

### Dependencies
None added.
