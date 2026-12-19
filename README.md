# NCP/ANU/NOCH/AL HIKMA MAHA VIDYALAYA — School Website & Management Portal

- **Tamil:** வ.ம.மா/அநு/நொச்/அல் ஹிக்மா மகா வித்தியாலயம்
- **English:** NCP/ANU/NOCH/AL HIKMA MAHA VIDYALAYA
- **Sinhala:** උ.මැ.ප./අනු/නොච්/අල් හික්මා මහා විද්යාලය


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


```bash
npm test
```
