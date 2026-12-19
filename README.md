# NCP/ANU/NOCH/AL HIKMA MAHA VIDYALAYA — School Website & Management Portal

- **Tamil:** வ.ம.மா/அநு/நொச்/அல் ஹிக்மா மகா வித்தியாலயம்
- **English:** NCP/ANU/NOCH/AL HIKMA MAHA VIDYALAYA
- **Sinhala:** උ.මැ.ප./අනු/නොච්/අල් හික්මා මහා විද්යාලය
- **School Motto:** `DUTY FIRST` (Est. 1959)

## Features

- **Public School Website (`/`)**
  - Displays the official school name in Tamil, English, and Sinhala alongside the school crest and motto (`DUTY FIRST`), plus an interface language switcher (`EN` / `தமிழ்` / `සිංහල`).
  - **Vision & Mission**: Displays a management-editable placeholder until Vision & Mission statements are added by school management.
  - **School Events & Multi-Image Gallery**: Category filters, search, and interactive lightbox gallery for multiple photos per event.
  - **Exam Papers Repository**: Search & filter by Grade, Term, and Medium (Tamil / English / Sinhala) with download tracking.
  - **Staff Directory**: Categorized into Administration, Academic, and Non-Academic staff.
  - **School Achievements**: Filterable academic, sports, co-curricular, cultural, and institutional honors.
  - **Official Uniform Specifications**: Displays the Boys and Girls uniform specification charts with zoom view.

- **School Management Portal (`/admin.html`)**
  - Add, edit, and delete **School Events** with **multiple event image uploads** and captions.
  - Upload and manage **Exam Papers** (PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, or images).
  - Add, edit, and delete **Staff Information** with profile photos.
  - Add, edit, and delete **School Achievements** with images.
  - Add or update **Vision & Mission** (English, Tamil, Sinhala), Notice Banner, Principal's Message, and Contact Info anytime.

## Running Locally

Requires **Node.js >= 24** (uses built-in `node:sqlite` locally, or Supabase when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set).

```bash
npm start
```

- Public Website: `http://localhost:3000/`
- Management Portal: `http://localhost:3000/admin.html`
- Default Management Credentials:
  - Username: `admin`
  - Password: set via the `ADMIN_DEFAULT_PASSWORD` environment variable (if not set locally, a one-time random password is generated and printed in the server startup logs; change anytime inside the **Security & Password** tab).

## Free Cloud Hosting with Supabase + Render

1. **Set up Supabase (Database + File Storage):**
   - Create a free project at [supabase.com](https://supabase.com).
   - Open **SQL Editor** -> paste and run the contents of `supabase/schema.sql`.
   - Go to **Project Settings → API** and copy:
     - **Project URL** (`SUPABASE_URL`)
     - **`service_role` secret key** (`SUPABASE_SERVICE_ROLE_KEY` — keep this secret on the server only!).
   - *(The server automatically creates the public `school-media` storage bucket and seeds the initial school profile & admin account on first startup.)*

2. **Push this repository to GitHub.**

3. **Deploy on Render (Free Web Service):**
   - Sign in at [render.com](https://render.com) → **New + → Blueprint** (uses `render.yaml`) OR **New + → Web Service** connected to your GitHub repo.
   - Set **Node Version** to `24` (picked up automatically from `.node-version` / `render.yaml`).
   - Add Environment Variables in Render:
     - `SUPABASE_URL`: your Supabase Project URL
     - `SUPABASE_SERVICE_ROLE_KEY`: your Supabase `service_role` key
     - `SUPABASE_BUCKET`: `school-media`
     - `ADMIN_DEFAULT_PASSWORD`: *(set your own strong management password before first launch)*
   - Set **Start Command** to `npm start` and **Health Check Path** to `/api/health`.
   - Once deployed, visit `https://your-app.onrender.com/api/health` — it should report `"storage":"supabase"`.

## Running Tests

```bash
npm test
```
