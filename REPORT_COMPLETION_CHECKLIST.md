# RESCUE AI Project Report — Completion & Verification Checklist

## 1. Completed Deliverables
- [x] **RESCUE_AI_Project_Report.docx** — Full editable A4 Microsoft Word report (Calibri typography, Roman + Arabic section numbering, Cover/Title/Bonafide/Acknowledgement/Abstract/TOC/LOT/LOF/Abbreviations, Chapters 1–9, Appendices A–E, References).
- [x] **RESCUE_AI_Project_Report.pdf** — Printable A4 PDF matching the complete layout with verified page numbers.
- [x] **RESCUE_AI_Diagrams/** — 11 high-resolution UML, DFD, ER, Flowchart, and System Architecture PNG diagrams:
  - `Fig_5_1_Context_Level_Diagram.png`
  - `Fig_5_2_DFD_Level_0.png`
  - `Fig_5_3_DFD_Level_1.png`
  - `Fig_5_4_DFD_Level_2.png`
  - `Fig_5_5_Use_Case_Diagram.png`
  - `Fig_5_6_ER_Diagram.png`
  - `Fig_5_7_Activity_Diagram.png`
  - `Fig_5_8_Sequence_Diagram.png`
  - `Fig_5_9_System_Flowchart.png`
  - `Fig_5_10_Emergency_Workflow.png`
  - `Fig_6_1_System_Architecture.png`
- [x] **RESCUE_AI_Screenshots/** — 14 genuine screenshots captured from the live running `http://localhost:3000` + `http://localhost:5000` application (`01_login_page.png` through `14_admin_client_details.png`).
- [x] **RESCUE_AI_Report_Assets/** — `bwu_logo.png` (official Brainware University logo converted from uploaded asset) and `rescue_ai_logo.png`.

---

## 2. Editable Placeholders Left for Student / University Completion
The following personal or administrative details were **not fabricated** and remain clearly marked as placeholders in both `RESCUE_AI_Project_Report.docx` and `RESCUE_AI_Project_Report.pdf`:
- [x] **Department Name:** `DEPARTMENT OF COMPUTATIONAL SCIENCES` (Cover Page, Title Page, Bonafide Certificate, and Acknowledgement).
- [x] **Submission Month & Year:** `December & 2026` (Title Page; Year of Graduation placeholder removed from Cover Page).
- [x] **Student Codes, Registration Numbers & Roll Numbers Completed** on Cover Page, Title Page, and Acknowledgement:
  1. Sourhik Chatterjee — `BWU/BCA/24/418` | Reg: `24103003179 of 2024-2025` | Roll: `24103460394`
  2. Ankita Das — `BWU/BCA/24/424` | Reg: `24103003185 of 2024-2025` | Roll: `24103460400`
  3. Bibek Sarkar — `BWU/BCA/24/430` | Reg: `24103003191 of 2024-2025` | Roll: `24103460406`
  4. Sriparna Dutta — `BWU/BCA/24/412` | Reg: `24103003173 of 2024-2025` | Roll: `24103460388`
  5. Arnab Chokrobarty — `BWU/BCA/24/473` | Reg: `24103003234 of 2024-2025` | Roll: `24103460448`
- [x] **Project Supervisor / Mentor Name:** `Dr. Suvankar Barai` (Bonafide Certificate & Acknowledgement).
- [ ] **Supervisor Academic Designation:** `<<Academic Designation Placeholder>>` (e.g., Assistant Professor / Associate Professor).
- [x] **Head of Department Name:** `Dr. Jayanta Aich` (Bonafide Certificate & Acknowledgement).
- [x] **Official Brainware University Emblem:** Integrated official uploaded Brainware University logo (`RESCUE_AI_Report_Assets/bwu_logo.png`) on Cover Page, Title Page, and Bonafide Certificate.

---

## 3. Pending Handwritten Signatures
- [ ] **Head of Department Signature** on the Bonafide Certificate.
- [ ] **Supervisor Signature** on the Bonafide Certificate.
- [ ] **All 5 Student Signatures + Student Codes** on the Acknowledgement Page (required by Brainware University guideline Section 3).

---

## 4. Environment-Dependent / Unimplemented Features (Documented Honestly)
- **Live Government Dispatch (100/101/108/112):** Not connected; explicitly labelled as an academic project demonstration and simulated dispatch portal.
- **Standalone Frontend Country-Wise Emergency Directory Page:** Backend endpoint `GET /api/emergency-numbers` and `EMERGENCY_NUMBERS_SEED` (India, US, UK, EU) are implemented; the frontend `/contacts` route manages personal ICE contacts while department hotlines appear on department cards and SOS Status.
- **Cloud Persistence & Paid API Keys:** Code is implemented for MongoDB Atlas (`MONGODB_URI`), Google Maps Platform (`GOOGLE_MAPS_SERVER_API_KEY`, `VITE_GOOGLE_MAPS_JS_KEY`), and Gemini/OpenAI (`GEMINI_API_KEY` / `OPENAI_API_KEY`). In the local environment without cloud keys, the app runs via `demoStore.js`, OpenStreetMap Overpass/OSRM fallback, and rule-based AI triage fallback.

---

## 5. Pending Verification / Testing
- [ ] **Live MongoDB Atlas Persistence Test:** Pending configuration of `MONGODB_URI` in `server/.env`.
- [ ] **Live Google Maps Billing API Test:** Pending live `GOOGLE_MAPS_SERVER_API_KEY` & `VITE_GOOGLE_MAPS_JS_KEY` (mocked Places/Routes matrix + live OSM fallback passed).
- [ ] **Outdoor Mobile Hardware GPS Test:** Headless browser testing used granted simulated coordinates (`22.667, 88.3411`); outdoor Android/iOS field accuracy check remains pending.
