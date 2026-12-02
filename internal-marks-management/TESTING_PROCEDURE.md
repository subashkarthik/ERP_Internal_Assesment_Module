# ES College ERP — End-to-End Testing Procedure

> Complete step-by-step verification guide for testing the **Angular Frontend** against the **Spring Boot + PostgreSQL Backend**.

---

## Table of Contents
1. [Step 1: Pre-Flight Verification (Servers & DevTools)](#step-1-pre-flight-verification-servers--devtools)
2. [Step 2: Run Automated Tests & Build Check](#step-2-run-automated-tests--build-check)
3. [Step 3: Global UI & Navigation Checks](#step-3-global-ui--navigation-checks)
4. [Step 4: Module-by-Module Functional & Validation Testing](#step-4-module-by-module-functional--validation-testing)
5. [Step 5: Complete Internal Marks & Assessment Lifecycle Test](#step-5-complete-internal-marks--assessment-lifecycle-test)
6. [Step 6: Clean Up Test Records (Optional)](#step-6-clean-up-test-records-optional)

---

## Step 1: Pre-Flight Verification (Servers & DevTools)

1. **Verify Spring Boot is running on port `8080`:**
   - Open `http://localhost:8080/api/v1/internal-assessments` in a browser tab and confirm JSON data is returned.
2. **Verify Angular Dev Server is running:**
   - Open your active dev URL (e.g., `http://localhost:4200` or `http://localhost:65166`, or run `ng serve` inside `D:\InternalAssesment\internal-marks-management`).
   - Confirm `ng serve` uses `proxy.conf.json` (configured in `angular.json`) so `/api/v1/...` requests forward cleanly to `http://localhost:8080`.
3. **Open Chrome DevTools (`F12`):**
   - **Console tab:** Keep open to confirm zero uncaught runtime errors.
   - **Network tab:** Filter by `Fetch/XHR` to verify API status codes (`200`, `201`, `400`, `404`, `409`).

---

## Step 2: Run Automated Tests & Build Check

Run these commands inside `D:\InternalAssesment\internal-marks-management`:

```powershell
.\node_modules\.bin\ng.cmd test --watch=false
.\node_modules\.bin\ng.cmd build
```

- `ng test` verifies all 6 API service contracts, `extractApiErrorMessage`, and route rendering across all 8 modules.
- `ng build` verifies production TypeScript compilation and bundle generation.

---

## Step 3: Global UI & Navigation Checks

| Check | Action | Expected Result |
|---|---|---|
| **Theme Switch** | Click **Dark / Light** in the top navbar and refresh | Theme switches cleanly and persists in `localStorage` |
| **Beginner Tips Toggle** | Click **`? Tips ON / Tips OFF`** in the top navbar | Contextual guide banners appear/hide across all modules |
| **Command Palette (`Ctrl+K`)** | Press `Ctrl+K`, search a student or subject (e.g. `CS301`) | Matching live records appear and navigate on click |
| **Responsive Layout** | Toggle Device Toolbar (`Ctrl+Shift+M`) at `390x844` | Mobile hamburger sidebar opens cleanly and tables scroll horizontally |

---

## Step 4: Module-by-Module Functional & Validation Testing

### A. Dashboard (`/dashboard`)
1. Confirm the **5 KPI cards** match PostgreSQL counts (`Students`, `Faculty`, `Subjects`, `Assessments`, `Marks Entries`).
2. Confirm the **Assessment Lifecycle** SVG donut chart, **Performance & Attendance** card, **Department Footprint** bars, and **Recent Campus Activity** populate with live data.
3. Click **Sync Live Data** and verify all 6 `GET` requests return `200 OK` in the Network tab.

### B. Students (`/students`)
1. **Validation (`400`):** Click **+ Add Student** and submit an empty form &rarr; inline validation errors block submission.
2. **Create (`201`):** Create a student (e.g., `2026TEST01`, `Test Student`, `Computer Science`, Year `2`, Sem `5`, Section `A`, `test01@college.edu`) &rarr; success toast + row appears.
3. **Duplicate Check (`409`):** Try creating `2026TEST01` again &rarr; backend returns `409 Conflict` (`"Student already exists with register number: 2026TEST01"`).
4. **Details Drawer & Edit (`200`):** Click **Details** (slide-over drawer opens via `GET /{id}`), then click **Edit** and update section to `B`.
5. **Deactivate / Activate (`200`):** Click **Deactivate** &rarr; confirm &rarr; status turns `Inactive`. Click **Activate** &rarr; status returns to `Active`.
6. **Bulk Import (`201`):** Click **Bulk Import**, add 2 rows (`2026TEST02`, `2026TEST03`), and submit &rarr; verifies `POST /api/v1/internal-students/bulk`.
7. **Filters & Pagination:** Test pill tabs (`All` / `Active` / `Inactive`), search box, department/semester dropdowns, and page size selector.

### C. Faculty (`/faculty`)
1. **Create (`201`):** Add a faculty member (e.g., `FACTEST01`, `Dr. Test Faculty`, `Computer Science`, `Professor`, `factest01@college.edu`, `9876543210`).
2. **Phone Validation:** Enter invalid phone `abc` &rarr; inline regex error blocks submission.
3. **Duplicate (`409`):** Try creating `FACTEST01` again &rarr; `409 Conflict`.
4. **Details, Edit, Deactivate / Activate:** Verify all three, leaving `FACTEST01` **Active** for subsequent steps.
5. **Bulk Create (`201`):** Test **Bulk Create** with 2 new faculty rows.

### D. Subjects (`/subjects`)
1. **Create (`201`):** Add a subject (e.g., `TST501`, `Software Testing`, `Computer Science`, Sem `5`, Credits `4`, Max Marks `100`).
2. **Duplicate (`409`):** Try creating `TST501` again &rarr; `409 Conflict`.
3. **Details, Edit, Deactivate / Activate, Bulk Create:** Test each action, leaving `TST501` **Active**.

### E. Faculty–Subject Assignments (`/assignments`)
1. **Assign (`201`):** Click **+ Assign Subject**, select `FACTEST01` and `TST501` &rarr; `POST /api/v1/faculty-subject-assignments?facultyId=...&subjectId=...` returns `201`.
2. **Duplicate Rejection (`400`):** Try assigning `FACTEST01` + `TST501` again &rarr; backend returns `400` (`"Faculty already assigned to this subject"`).
3. **Filters:** Test Faculty dropdown, Subject dropdown, and `Active` pill tab.
4. **Bulk Assign & Deactivate:** Test **Bulk Assign** with a fresh pair, then click **Deactivate** on a test assignment and confirm status becomes `Inactive`.

---

## Step 5: Complete Internal Marks & Assessment Lifecycle Test

Follow this exact end-to-end sequence:

### 1. Create `DRAFT` Assessment (`/assessments`)
1. Create `Test Internal 1` (`INTERNAL`, `AY 2024-2025`, `Semester 5`, Subject `TST501`, Max Marks `50`).
2. Confirm status is `DRAFT`.
3. Click **Submit** on this empty assessment &rarr; backend must reject with `400` (`"Cannot submit assessment without student marks"`).

### 2. Single Mark Entry + Business Validations (`/internal-marks`)
1. Click **Marks** on `Test Internal 1` (opens `/internal-marks?assessmentId=...`).
2. Confirm the 4-step workflow stepper highlights Step 2 (**Enter / Edit Marks**).
3. Click **+ Enter Single Mark**:
   - Enter marks `60` (exceeds Max Marks `50`) &rarr; rejected (`Marks must be between 0 and 50`).
   - Select `ABSENT` &rarr; Marks input disables and clears to `null`.
   - Select `PRESENT`, enter `40`, choose `FACTEST01`, and save &rarr; `201 Created`.
4. **Inactive Student Rule:** Deactivate a test student in `/students`, try entering marks for that student &rarr; backend rejects with `400` (`"Inactive student cannot have marks entered or updated"`). Re-activate the student afterward.
5. **Duplicate Mark Rule:** Try entering another mark for the same student and assessment &rarr; backend rejects with `409 Conflict`.

### 3. Bulk Marks Sheet (`/internal-marks`)
1. Under **3. Bulk Marks Entry Sheet**, select 2 unmarked Semester 5 active students (toggle *"Show all active students"* if needed).
2. Set one student to `PRESENT` (marks `44`) and one to `ABSENT`, select Acting Faculty, and click **Submit Selected** &rarr; `POST /api/v1/internal-marks/bulk` returns `201`.

### 4. Edit Mark & Verify Audit Trail
1. Click **Edit** on the `40` mark row &rarr; update to `45`, select **Modified By** faculty, enter reason `"Re-evaluation bonus"`, and save (`PUT /api/v1/internal-marks/{markId}`).
2. Click **Audit** on that row &rarr; modal displays `40 -> 45` with modifier and reason.
3. Open **Audit History** (`/audit-history`) &rarr; confirm the record appears with the `+5` green delta badge.

### 5. Submit &rarr; Lock &rarr; Unlock Workflow
1. In `/internal-marks` (or `/assessments`), click **Submit Assessment** &rarr; status changes to `SUBMITTED`.
2. Confirm **Edit** and **+ Enter Single Mark** buttons are now disabled.
3. Click **Lock Assessment** &rarr; status changes to `LOCKED`.
4. Click **Unlock Assessment** &rarr; confirm &rarr; status resets to `DRAFT`, and marks become editable again.

---

## Step 6: Clean Up Test Records (Optional)

Because the Spring Boot backend uses PostgreSQL without `DELETE` endpoints, you can either:
- Deactivate temporary test records (`2026TEST01`, `FACTEST01`, `TST501`) directly from the UI, **or**
- Remove test rows manually in PostgreSQL (`es_college_erp`) after completing testing.
