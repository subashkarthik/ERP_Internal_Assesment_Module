import { environment } from '../../../environments/environment';

export const API_BASE_URL = environment.apiBaseUrl;

export const API_ENDPOINTS = {
  faculties: `${API_BASE_URL}/api/v1/internal-faculties`,
  students: `${API_BASE_URL}/api/v1/internal-students`,
  subjects: `${API_BASE_URL}/api/v1/internal-subjects`,
  assignments: `${API_BASE_URL}/api/v1/faculty-subject-assignments`,
  assessments: `${API_BASE_URL}/api/v1/internal-assessments`,
  marks: `${API_BASE_URL}/api/v1/internal-marks`
} as const;
