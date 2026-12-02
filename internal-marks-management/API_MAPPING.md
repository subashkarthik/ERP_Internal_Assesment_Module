# ES College ERP — Backend API Mapping Document

> Analyzed from Spring Boot project: `C:\Users\subas\git\ERP_Springboot_Sprint1\ES_College_ERP`
> Base URL: `http://localhost:8080`
> Angular Dev Proxy: `/api/**` -> `http://localhost:8080` (`proxy.conf.json`, because the Spring Boot controllers currently do not emit `Access-Control-Allow-Origin` headers)

---

## 1. Architecture & Global Conventions

- **Framework**: Spring Boot 4.1.2 (Spring WebMVC, Spring Data JPA, Jakarta Bean Validation, PostgreSQL)
- **Authentication / Security**: No Spring Security / JWT endpoints exist in the current backend project. (`auth.interceptor.ts` and `auth.guard.ts` are prepared in Angular as non-blocking scaffolds ready for future JWT integration.)
- **Global Error Response (`GlobalExceptionHandler`)**:
  All handled errors (`400`, `404`, `409`) return JSON:
  ```json
  {
    "timestamp": "2026-12-01T14:50:00.123456",
    "status": 400,
    "error": "Bad Request",
    "message": "Human-readable error or validation message",
    "path": "/api/v1/..."
  }
  ```
  - `404 Not Found`: `ResourceNotFoundException`
  - `409 Conflict`: `DuplicateResourceException`
  - `400 Bad Request`: `MethodArgumentNotValidException` (first field error `"<field>: <defaultMessage>"`) or `IllegalArgumentException` (business rule failures)
  - Note: `GET /api/v1/internal-marks/assessment/{assessmentId}/student/{studentId}` returns `404` with empty body when not found.

---

## 2. Discovered Backend Modules & Endpoints

### Module A: Faculty Management (`InternalFacultyController`)
Base path: `/api/v1/internal-faculties`

| Method | Endpoint | Request Body / Params | Response (`200` / `201`) | Business Rules & Validation |
|---|---|---|---|---|
| `POST` | `/api/v1/internal-faculties` | `CreateFacultyRequest` | `201` `InternalFaculty` | `employeeNumber` trimmed & uppercased; unique check (`409`); `email` lowercased; `active = true` |
| `POST` | `/api/v1/internal-faculties/bulk` | `CreateFacultyRequest[]` | `201` `InternalFaculty[]` | Creates each faculty sequentially in one transaction |
| `GET` | `/api/v1/internal-faculties` | — | `200` `InternalFaculty[]` | Returns all faculty records |
| `GET` | `/api/v1/internal-faculties/active` | — | `200` `InternalFaculty[]` | Returns `active == true` |
| `GET` | `/api/v1/internal-faculties/{id}` | Path `id: Long` | `200` `InternalFaculty` | `404` if not found |
| `GET` | `/api/v1/internal-faculties/employee-number/{employeeNumber}` | Path `employeeNumber: String` | `200` `InternalFaculty` | Normalized uppercase; `404` if not found |
| `GET` | `/api/v1/internal-faculties/department/{departmentName}` | Path `departmentName: String` | `200` `InternalFaculty[]` | Exact trimmed department match |
| `PUT` | `/api/v1/internal-faculties/{id}` | `CreateFacultyRequest` | `200` `InternalFaculty` | Checks duplicate `employeeNumber` excluding self (`409`) |
| `PUT` | `/api/v1/internal-faculties/{id}/deactivate` | — | `200` `InternalFaculty` | `400` if already inactive |
| `PUT` | `/api/v1/internal-faculties/{id}/activate` | — | `200` `InternalFaculty` | `400` if already active |

**DTO (`CreateFacultyRequest`)**:
- `employeeNumber` (`@NotBlank`, max 30)
- `facultyName` (`@NotBlank`, max 100)
- `departmentName` (`@NotBlank`, max 100)
- `designation` (optional, max 100)
- `email` (`@NotBlank`, `@Email`, max 100)
- `phoneNumber` (optional, regex `^[0-9+\- ]{7,15}$`)

**Entity (`InternalFaculty`)**: `id`, `employeeNumber`, `facultyName`, `departmentName`, `designation`, `email`, `phoneNumber`, `active`, `createdAt`.

---

### Module B: Student Management (`InternalStudentController` — Additional Backend Module)
Base path: `/api/v1/internal-students`

| Method | Endpoint | Request Body / Params | Response (`200` / `201`) | Business Rules & Validation |
|---|---|---|---|---|
| `POST` | `/api/v1/internal-students` | `CreateStudentRequest` | `201` `InternalStudent` | `registerNumber` trimmed & uppercased; unique check (`409`); `active = true` |
| `POST` | `/api/v1/internal-students/bulk` | `CreateStudentRequest[]` | `201` `InternalStudent[]` | Creates multiple students in one transaction |
| `GET` | `/api/v1/internal-students` | — | `200` `InternalStudent[]` | Returns all students |
| `GET` | `/api/v1/internal-students/active` | — | `200` `InternalStudent[]` | Returns `active == true` |
| `GET` | `/api/v1/internal-students/{id}` | Path `id: Long` | `200` `InternalStudent` | `404` if not found |
| `GET` | `/api/v1/internal-students/register-number/{registerNumber}` | Path `registerNumber: String` | `200` `InternalStudent` | Normalized uppercase; `404` if not found |
| `GET` | `/api/v1/internal-students/department/{departmentName}` | Path `departmentName: String` | `200` `InternalStudent[]` | Filter by department |
| `GET` | `/api/v1/internal-students/semester/{semester}` | Path `semester: Integer` | `200` `InternalStudent[]` | Filter by semester |
| `PUT` | `/api/v1/internal-students/{id}` | `CreateStudentRequest` | `200` `InternalStudent` | Checks duplicate `registerNumber` excluding self (`409`) |
| `PUT` | `/api/v1/internal-students/{id}/deactivate` | — | `200` `InternalStudent` | `400` if already inactive |
| `PUT` | `/api/v1/internal-students/{id}/activate` | — | `200` `InternalStudent` | `400` if already active |

**DTO (`CreateStudentRequest`)**:
- `registerNumber` (`@NotBlank`, max 30)
- `studentName` (`@NotBlank`, max 100)
- `departmentName` (`@NotBlank`, max 100)
- `currentYear` (`@NotNull`, min 1, max 4)
- `semester` (`@NotNull`, min 1, max 8)
- `section` (optional, max 10)
- `email` (optional, `@Email`, max 100)

**Entity (`InternalStudent`)**: `id`, `registerNumber`, `studentName`, `departmentName`, `currentYear`, `semester`, `section`, `email`, `active`, `createdAt`.

---

### Module C: Subject Management (`InternalSubjectController`)
Base path: `/api/v1/internal-subjects`

| Method | Endpoint | Request Body / Params | Response (`200` / `201`) | Business Rules & Validation |
|---|---|---|---|---|
| `POST` | `/api/v1/internal-subjects` | `CreateSubjectRequest` | `201` `InternalSubject` | `subjectCode` trimmed & uppercased; unique check (`409`); `active = true` |
| `POST` | `/api/v1/internal-subjects/bulk` | `CreateSubjectRequest[]` | `201` `InternalSubject[]` | Rejects empty list (`400`), in-request duplicates (`409`), existing codes (`409`) |
| `GET` | `/api/v1/internal-subjects` | — | `200` `InternalSubject[]` | Returns all subjects |
| `GET` | `/api/v1/internal-subjects/active` | — | `200` `InternalSubject[]` | Returns `active == true` |
| `GET` | `/api/v1/internal-subjects/{id}` | Path `id: Long` | `200` `InternalSubject` | `404` if not found |
| `GET` | `/api/v1/internal-subjects/code/{subjectCode}` | Path `subjectCode: String` | `200` `InternalSubject` | Normalized uppercase; `404` if not found |
| `GET` | `/api/v1/internal-subjects/department/{departmentName}` | Path `departmentName: String` | `200` `InternalSubject[]` | Filter by department |
| `GET` | `/api/v1/internal-subjects/semester/{semester}` | Path `semester: Integer` | `200` `InternalSubject[]` | Filter by semester |
| `PUT` | `/api/v1/internal-subjects/{id}` | `CreateSubjectRequest` | `200` `InternalSubject` | Checks duplicate `subjectCode` excluding self (`409`) |
| `PUT` | `/api/v1/internal-subjects/{id}/deactivate` | — | `200` `InternalSubject` | `400` if already inactive |
| `PUT` | `/api/v1/internal-subjects/{id}/activate` | — | `200` `InternalSubject` | `400` if already active |

**DTO (`CreateSubjectRequest`)**:
- `subjectCode` (`@NotBlank`, max 30)
- `subjectName` (`@NotBlank`, max 150)
- `departmentName` (`@NotBlank`, max 100)
- `semester` (`@NotNull`, 1..8)
- `credits` (`@NotNull`, 1..10)
- `maxMarks` (`@NotNull`, 1..1000)

**Entity (`InternalSubject`)**: `id`, `subjectCode`, `subjectName`, `departmentName`, `semester`, `credits`, `maxMarks`, `active`, `createdAt`.

---

### Module D: Faculty–Subject Assignment (`FacultySubjectAssignmentController`)
Base path: `/api/v1/faculty-subject-assignments`

| Method | Endpoint | Request Body / Params | Response (`200` / `201`) | Business Rules & Validation |
|---|---|---|---|---|
| `POST` | `/api/v1/faculty-subject-assignments` | Query params `facultyId`, `subjectId` | `201` `FacultySubjectAssignment` | Both faculty & subject must exist (`404`) and be active (`400`); duplicate pair rejected (`400`) |
| `POST` | `/api/v1/faculty-subject-assignments/bulk` | `CreateFacultySubjectAssignmentRequest[]` | `201` `FacultySubjectAssignment[]` | Rejects empty list, in-batch duplicates, existing pairs, inactive faculty/subject |
| `GET` | `/api/v1/faculty-subject-assignments` | — | `200` `FacultySubjectAssignment[]` | All assignments with nested `faculty` and `subject` |
| `GET` | `/api/v1/faculty-subject-assignments/active` | — | `200` `FacultySubjectAssignment[]` | Active assignments only |
| `GET` | `/api/v1/faculty-subject-assignments/faculty/{facultyId}` | Path `facultyId: Long` | `200` `FacultySubjectAssignment[]` | Assignments for a faculty |
| `GET` | `/api/v1/faculty-subject-assignments/subject/{subjectId}` | Path `subjectId: Long` | `200` `FacultySubjectAssignment[]` | Assignments for a subject |
| `PUT` | `/api/v1/faculty-subject-assignments/{id}/deactivate` | Path `id: Long` | `200` `FacultySubjectAssignment` | Sets `active = false` (`404` if not found). Note: no activate endpoint exists in backend. |

**DTO (`CreateFacultySubjectAssignmentRequest`)**: `facultyId` (`@NotNull`, `@Positive`), `subjectId` (`@NotNull`, `@Positive`).
**Entity (`FacultySubjectAssignment`)**: `id`, `faculty: InternalFaculty`, `subject: InternalSubject`, `active`, `assignedAt`.

---

### Module E: Internal Assessment Management (`InternalAssessmentController`)
Base path: `/api/v1/internal-assessments`

| Method | Endpoint | Request Body / Params | Response (`200` / `201`) | Business Rules & Validation |
|---|---|---|---|---|
| `POST` | `/api/v1/internal-assessments` | `CreateAssessmentRequest` | `201` `InternalAssessment` | Initial status is `"DRAFT"` |
| `POST` | `/api/v1/internal-assessments/bulk` | `CreateAssessmentRequest[]` | `201` `InternalAssessment[]` | Rejects empty list (`400`) |
| `GET` | `/api/v1/internal-assessments` | — | `200` `InternalAssessment[]` | All assessments |
| `GET` | `/api/v1/internal-assessments/{id}` | Path `id: Long` | `200` `InternalAssessment` | `404` if not found |
| `PUT` | `/api/v1/internal-assessments/{id}` | `CreateAssessmentRequest` | `200` `InternalAssessment` | Only `DRAFT` assessments can be updated (`400` otherwise) |
| `POST` | `/api/v1/internal-assessments/{id}/submit` | — | `200` `InternalAssessment` | Only `DRAFT` assessments with at least 1 mark entry can be submitted -> `SUBMITTED` |
| `POST` | `/api/v1/internal-assessments/{id}/lock` | — | `200` `InternalAssessment` | Only `SUBMITTED` assessments can be locked -> `LOCKED` |
| `POST` | `/api/v1/internal-assessments/{id}/unlock` | — | `200` `InternalAssessment` | Only `LOCKED` assessments can be unlocked -> resets to `DRAFT`, clears `lockedAt` and `submittedAt` |

**DTO (`CreateAssessmentRequest`)**:
- `assessmentName` (`@NotBlank`, max 100)
- `assessmentType` (`@NotBlank`, max 50)
- `academicYearId` (`@NotNull`)
- `semesterId` (`@NotNull`)
- `subjectId` (`@NotNull`)
- `maxMarks` (`@NotNull`, `@DecimalMin("0.01")`)
- `assessmentDate` (optional `LocalDate` `YYYY-MM-DD`)

**Entity (`InternalAssessment`)**: `id`, `assessmentName`, `assessmentType`, `academicYearId`, `semesterId`, `subjectId`, `maxMarks`, `assessmentDate`, `status` (`DRAFT` | `SUBMITTED` | `LOCKED`), `submittedAt`, `lockedAt`, `createdAt`.

---

### Module F: Internal Marks & Audit History (`InternalMarkController`)
Base path: `/api/v1/internal-marks`

| Method | Endpoint | Request Body / Params | Response (`200` / `201`) | Business Rules & Validation |
|---|---|---|---|---|
| `POST` | `/api/v1/internal-marks` | `CreateInternalMarkRequest` | `201` `InternalMark` | Student must exist & be `active`; assessment must be `DRAFT`; unique `(assessmentId, studentId)` (`409`); `attendanceStatus` in `{PRESENT, ABSENT}`; if `PRESENT`, `0 <= marksObtained <= assessment.maxMarks` |
| `POST` | `/api/v1/internal-marks/bulk` | `CreateInternalMarkRequest[]` | `201` `InternalMark[]` | Rejects empty list, duplicate `(assessmentId, studentId)` in payload or DB (`400`/`409`) |
| `GET` | `/api/v1/internal-marks` | — | `200` `InternalMark[]` | All marks with nested `assessment` |
| `GET` | `/api/v1/internal-marks/student/{studentId}` | Path `studentId: Long` | `200` `InternalMark[]` | All marks for student |
| `GET` | `/api/v1/internal-marks/assessment/{assessmentId}` | Path `assessmentId: Long` | `200` `InternalMark[]` | All marks for assessment |
| `GET` | `/api/v1/internal-marks/assessment/{assessmentId}/student/{studentId}` | Path `assessmentId`, `studentId` | `200` `InternalMark` or `404` | Specific student assessment mark |
| `PUT` | `/api/v1/internal-marks/{markId}` | `UpdateInternalMarkRequest` | `200` `InternalMark` | Student must be active; assessment must be `DRAFT`; if `ABSENT`, `marksObtained` forced to `null`; writes `InternalMarkAudit` record |
| `GET` | `/api/v1/internal-marks/{markId}/audit-history` | Path `markId: Long` | `200` `InternalMarkAuditResponse[]` | Ordered by `modifiedAt` descending; `404` if `markId` doesn't exist |

**DTOs**:
- `CreateInternalMarkRequest`: `assessmentId` (`@NotNull`, `@Positive`), `studentId` (`@NotNull`, `@Positive`), `marksObtained` (nullable `BigDecimal`), `attendanceStatus` (`@NotBlank`, max 20), `remarks` (max 255), `enteredBy` (`@NotNull`, `@Positive`).
- `UpdateInternalMarkRequest`: `marksObtained`, `attendanceStatus` (`@NotBlank`), `remarks` (max 255), `modifiedBy` (`@NotNull`, `@Positive`), `reason` (`@NotBlank`, max 500).
- `InternalMarkAuditResponse`: `id`, `internalMarkId`, `oldMarks`, `newMarks`, `oldAttendanceStatus`, `newAttendanceStatus`, `oldRemarks`, `newRemarks`, `modifiedBy`, `reason`, `modifiedAt`.

---

## 3. Missing / Unimplemented Backend Endpoints (Documented Explicitly)

1. **No dedicated Academic Year or Semester master API** (`/api/v1/academic-years`, `/api/v1/semesters` do not exist). Assessments use numeric `academicYearId` and `semesterId`. Frontend provides sensible Academic Year options (mapped to IDs `1..5`) and Semesters (`1..8`), plus manual ID support.
2. **No global Audit History endpoint** (`GET /api/v1/internal-marks/audit-history` does not exist; only per-mark `GET /api/v1/internal-marks/{markId}/audit-history`). Frontend aggregates audit history by querying marks and fetching per-mark audit records on demand or across loaded marks cleanly.
3. **No DELETE endpoints** exist on any controller (only soft `activate`/`deactivate` on Faculty, Student, Subject, and `deactivate` on Assignment).
4. **No Assignment Re-activation endpoint** (`/api/v1/faculty-subject-assignments/{id}/activate` does not exist; only `/deactivate`).
5. **No Dashboard Aggregate endpoint**: Dashboard KPIs, status summaries, faculty assignment counts, and recent activities are computed dynamically from `/api/v1/internal-students`, `/api/v1/internal-faculties`, `/api/v1/internal-subjects`, `/api/v1/faculty-subject-assignments`, `/api/v1/internal-assessments`, and `/api/v1/internal-marks`.
6. **No Authentication / Login endpoints**: Auth guard and JWT interceptor are prepared cleanly without blocking access.
