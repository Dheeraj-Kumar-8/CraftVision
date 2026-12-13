# CraftVision

AI-assisted pottery marketplace: customers browse and customise pottery, artisans manage requests.
This build adds a redesigned **Explore Pottery** page (28-model catalogue) and the Phase 2 interface: background videos, a redesigned login, and a custom-request form with contact details, delivery address and private reference images.

## Requirements
- Node.js 20.19+ (required by Vite 8)
- MongoDB (local or Atlas) for the backend

## Setup
```bash
# backend
cd backend
cp .env.example .env        # then fill in the values
npm install
npm start                   # http://localhost:5000

# frontend (second terminal)
cd frontend
cp .env.example .env        # set VITE_GOOGLE_CLIENT_ID
npm install
npm run dev                 # http://localhost:5173 (Vite proxies /api and /uploads to :5000)
```
Other frontend commands: `npm run build`, `npm run preview`, `npm run lint`.

## Phase 2 notes
| Area | Location |
|---|---|
| Background video component | `frontend/src/components/BackgroundVideo.jsx` |
| Videos and posters | `frontend/public/videos/`, `frontend/public/images/video-posters/` |
| Request form, upload, request details | `frontend/src/components/request/` |
| Server validation and privacy rules | `backend/utils/requestData.js`, `backend/utils/referenceImages.js` |
| Private image endpoint | `GET /api/requests/:id/images/:imageId` |

**Database migration:** none. `notes`, `contact`, `referenceImages` and `artisanId` are optional, so old records keep working.

**Upload storage:** reference images are written to `backend/private_uploads/references/` (or `PRIVATE_UPLOAD_DIR`). They are not served by `/uploads`. Put this folder on persistent disk and back it up; hosts with temporary filesystems lose it on redeploy.

**Who sees customer details**
| Viewer | Specs, notes, images | Phone and address |
|---|---|---|
| The customer (own requests only) | Yes | Yes |
| Any artisan, before the request is accepted | Yes | No |
| The artisan who marked it *In Progress* (or analysed it first) | Yes | Yes |
| Other artisans, after that | No notes or images | No |
| Demo artisan, on a real customer's request | No notes or images | No |

## Google sign-in
The server verifies the Google access token itself (issued to this app, verified email). `GOOGLE_CLIENT_ID` in `backend/.env` must equal `VITE_GOOGLE_CLIENT_ID` in `frontend/.env`, and the server must be able to reach Google.

If an earlier version was ever exposed to other people, change `JWT_SECRET`: that signs everyone out, including anyone who obtained a token through the old flaw.

## Security issues that existed before this work (fix before going live)
- **Email registration does not confirm the address.** Someone can register another person's email with their own password, and keeps that password if the owner later uses Google sign-in.
- **Anyone can register as an artisan** and accept a pending request to see its contact details. Add artisan verification.
- **The demo customer login is public**, so do not enter real details while using it.
- Files under `/uploads` (artisan images) are public.

## AI features are placeholders
Defect detection and quality score are **random values**, price prediction is a **fixed formula**, and CraftAI replies are **templated**. See `runDefectAnalysis` and `runPricePrediction` in `backend/routes/artisan.js`; no YOLO11 or XGBoost model is loaded.

## Explore Pottery – how it works
| Area | Location |
|---|---|
| Product catalogue (single source of truth) | `frontend/src/data/potteryCatalogue.js` |
| Page, grid, filters, search | `frontend/src/components/explore/` |
| Images | `frontend/public/images/pottery/<product-id>/view-01..05.webp` |

**Adding a product:** add 5 WebP files under `public/images/pottery/<id>/` and one `make(...)` entry in the catalogue. Categories, type filters, counts, search and gallery update automatically.

**Customize** passes the selected model into the existing *Request Design* form (product type, material, colour, pattern, style) and records the model id in the form's notes field, e.g. `ref: terracotta-kulhad-cups`.

**Artisan-uploaded products** from the existing `/customer/gallery` API are still shown after the 28 catalogue models.

## Known data limitations (please read)
- The supplied ZIPs contain **25 design variations per model, not different angles** of one piece, so the 5 photos in each gallery are labelled "photo N of 5" and the modal states they are design variations.
- Source images are ~150–200 px square, so zoom is soft. Replace files in `public/images/pottery/<id>/` with higher-resolution ones using the same names; no code change needed.
- Descriptions, tags and colours are inferred from the photos. No prices were provided, so cards show **Request Quote**.
- A 29th archive (`OCT_generated_44k_100`) was not one of the 28 models and was not used.
- Product names/categories/descriptions are translated by the existing language feature; tags and detail values stay English.
- Static images are served by Vite/your host; for production set long-lived `Cache-Control` on `/images/pottery/*` (file names are stable).
