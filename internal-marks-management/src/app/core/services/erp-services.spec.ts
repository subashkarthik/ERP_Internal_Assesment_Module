import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { extractApiErrorMessage, httpErrorInterceptor } from '../interceptors/http-error.interceptor';
import { AssessmentService } from './assessment.service';
import { AssignmentService } from './assignment.service';
import { FacultyService } from './faculty.service';
import { InternalMarkService } from './internal-mark.service';
import { StudentService } from './student.service';
import { SubjectService } from './subject.service';

describe('ERP API Services', () => {
  let httpMock: HttpTestingController;
  let facultyService: FacultyService;
  let studentService: StudentService;
  let subjectService: SubjectService;
  let assignmentService: AssignmentService;
  let assessmentService: AssessmentService;
  let markService: InternalMarkService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting()
      ]
    });

    httpMock = TestBed.inject(HttpTestingController);
    facultyService = TestBed.inject(FacultyService);
    studentService = TestBed.inject(StudentService);
    subjectService = TestBed.inject(SubjectService);
    assignmentService = TestBed.inject(AssignmentService);
    assessmentService = TestBed.inject(AssessmentService);
    markService = TestBed.inject(InternalMarkService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls exact Faculty endpoints', () => {
    facultyService.getAll().subscribe();
    expect(httpMock.expectOne('/api/v1/internal-faculties').request.method).toBe('GET');

    facultyService.activate(3).subscribe();
    expect(httpMock.expectOne('/api/v1/internal-faculties/3/activate').request.method).toBe('PUT');

    facultyService.deactivate(3).subscribe();
    expect(httpMock.expectOne('/api/v1/internal-faculties/3/deactivate').request.method).toBe('PUT');
  });

  it('calls exact Student & Subject endpoints', () => {
    studentService.getAll().subscribe();
    expect(httpMock.expectOne('/api/v1/internal-students').request.method).toBe('GET');

    subjectService.createBulk([]).subscribe();
    expect(httpMock.expectOne('/api/v1/internal-subjects/bulk').request.method).toBe('POST');
  });

  it('calls exact Assignment query-param endpoint', () => {
    assignmentService.assign(1, 2).subscribe();
    const req = httpMock.expectOne(
      (r) =>
        r.url === '/api/v1/faculty-subject-assignments' &&
        r.params.get('facultyId') === '1' &&
        r.params.get('subjectId') === '2'
    );
    expect(req.request.method).toBe('POST');
  });

  it('calls exact Assessment lifecycle endpoints', () => {
    assessmentService.submit(5).subscribe();
    expect(httpMock.expectOne('/api/v1/internal-assessments/5/submit').request.method).toBe('POST');

    assessmentService.lock(5).subscribe();
    expect(httpMock.expectOne('/api/v1/internal-assessments/5/lock').request.method).toBe('POST');

    assessmentService.unlock(5).subscribe();
    expect(httpMock.expectOne('/api/v1/internal-assessments/5/unlock').request.method).toBe('POST');
  });

  it('calls exact InternalMark and Audit endpoints', () => {
    markService.getAuditHistory(7).subscribe();
    expect(httpMock.expectOne('/api/v1/internal-marks/7/audit-history').request.method).toBe('GET');
  });

  it('extracts Spring Boot GlobalExceptionHandler message', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: { message: 'Marks cannot exceed maximum marks: 50' }
    });
    expect(extractApiErrorMessage(err)).toBe('Marks cannot exceed maximum marks: 50');
  });
});
