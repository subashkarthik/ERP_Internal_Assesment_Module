export interface ApiErrorResponse {
  timestamp?: string;
  status: number;
  error: string;
  message: string;
  path?: string;
}

// ==========================================
// 1. Faculty Management
// ==========================================
export interface InternalFaculty {
  id: number;
  employeeNumber: string;
  facultyName: string;
  departmentName: string;
  designation?: string | null;
  email: string;
  phoneNumber?: string | null;
  active: boolean;
  createdAt: string;
}

export interface CreateFacultyRequest {
  employeeNumber: string;
  facultyName: string;
  departmentName: string;
  designation?: string | null;
  email: string;
  phoneNumber?: string | null;
}

// ==========================================
// 2. Student Management
// ==========================================
export interface InternalStudent {
  id: number;
  registerNumber: string;
  studentName: string;
  departmentName: string;
  currentYear: number;
  semester: number;
  section?: string | null;
  email?: string | null;
  active: boolean;
  createdAt: string;
}

export interface CreateStudentRequest {
  registerNumber: string;
  studentName: string;
  departmentName: string;
  currentYear: number;
  semester: number;
  section?: string | null;
  email?: string | null;
}

// ==========================================
// 3. Subject Management
// ==========================================
export interface InternalSubject {
  id: number;
  subjectCode: string;
  subjectName: string;
  departmentName: string;
  semester: number;
  credits: number;
  maxMarks: number;
  active: boolean;
  createdAt: string;
}

export interface CreateSubjectRequest {
  subjectCode: string;
  subjectName: string;
  departmentName: string;
  semester: number;
  credits: number;
  maxMarks: number;
}

// ==========================================
// 4. Faculty-Subject Assignment
// ==========================================
export interface FacultySubjectAssignment {
  id: number;
  faculty: InternalFaculty;
  subject: InternalSubject;
  active: boolean;
  assignedAt: string;
}

export interface CreateFacultySubjectAssignmentRequest {
  facultyId: number;
  subjectId: number;
}

// ==========================================
// 5. Internal Assessment Management
// ==========================================
export type AssessmentStatus = 'DRAFT' | 'SUBMITTED' | 'LOCKED';

export interface InternalAssessment {
  id: number;
  assessmentName: string;
  assessmentType: string;
  academicYearId: number;
  semesterId: number;
  subjectId: number;
  maxMarks: number;
  assessmentDate?: string | null;
  status: AssessmentStatus;
  submittedAt?: string | null;
  lockedAt?: string | null;
  createdAt: string;
}

export interface CreateAssessmentRequest {
  assessmentName: string;
  assessmentType: string;
  academicYearId: number;
  semesterId: number;
  subjectId: number;
  maxMarks: number;
  assessmentDate?: string | null;
}

// ==========================================
// 6. Internal Marks & Audit History
// ==========================================
export type AttendanceStatus = 'PRESENT' | 'ABSENT';

export interface InternalMark {
  id: number;
  assessment: InternalAssessment;
  studentId: number;
  marksObtained: number | null;
  attendanceStatus: AttendanceStatus;
  remarks?: string | null;
  enteredBy: number;
  createdAt: string;
  updatedAt?: string | null;
}

export interface CreateInternalMarkRequest {
  assessmentId: number;
  studentId: number;
  marksObtained: number | null;
  attendanceStatus: AttendanceStatus;
  remarks?: string | null;
  enteredBy: number;
}

export interface UpdateInternalMarkRequest {
  marksObtained: number | null;
  attendanceStatus: AttendanceStatus;
  remarks?: string | null;
  modifiedBy: number;
  reason: string;
}

export interface InternalMarkAuditResponse {
  id: number;
  internalMarkId: number;
  oldMarks: number | null;
  newMarks: number | null;
  oldAttendanceStatus?: string | null;
  newAttendanceStatus?: string | null;
  oldRemarks?: string | null;
  newRemarks?: string | null;
  modifiedBy: number;
  reason: string;
  modifiedAt: string;
}

// ==========================================
// UI Lookup Constants (for AcademicYearId & SemesterId)
// ==========================================
export interface AcademicYearOption {
  id: number;
  label: string;
}

export const ACADEMIC_YEAR_OPTIONS: AcademicYearOption[] = [
  { id: 1, label: 'AY 2024-2025' },
  { id: 2, label: 'AY 2025-2026' },
  { id: 3, label: 'AY 2026-2027' },
  { id: 4, label: 'AY 2027-2028' }
];

export const SEMESTER_OPTIONS: number[] = [1, 2, 3, 4, 5, 6, 7, 8];

export const ASSESSMENT_TYPES: string[] = [
  'INTERNAL',
  'MIDTERM',
  'QUIZ',
  'ASSIGNMENT',
  'LAB',
  'MODEL_EXAM'
];

export const COMMON_DEPARTMENTS: string[] = [
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Data Science',
  'Mathematics'
];
