import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateFacultySubjectAssignmentRequest,
  FacultySubjectAssignment
} from '../../shared/models/erp.models';
import { ApiConfigService } from './api-config.service';

@Injectable({ providedIn: 'root' })
export class AssignmentService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);
  private readonly endpoint = '/api/v1/faculty-subject-assignments';

  getAll(): Observable<FacultySubjectAssignment[]> {
    return this.http.get<FacultySubjectAssignment[]>(this.api.url(this.endpoint));
  }

  getActive(): Observable<FacultySubjectAssignment[]> {
    return this.http.get<FacultySubjectAssignment[]>(this.api.url(`${this.endpoint}/active`));
  }

  getByFaculty(facultyId: number): Observable<FacultySubjectAssignment[]> {
    return this.http.get<FacultySubjectAssignment[]>(
      this.api.url(`${this.endpoint}/faculty/${facultyId}`)
    );
  }

  getBySubject(subjectId: number): Observable<FacultySubjectAssignment[]> {
    return this.http.get<FacultySubjectAssignment[]>(
      this.api.url(`${this.endpoint}/subject/${subjectId}`)
    );
  }

  assign(facultyId: number, subjectId: number): Observable<FacultySubjectAssignment> {
    const params = new HttpParams()
      .set('facultyId', facultyId.toString())
      .set('subjectId', subjectId.toString());
    return this.http.post<FacultySubjectAssignment>(this.api.url(this.endpoint), {}, { params });
  }

  assignBulk(
    payload: CreateFacultySubjectAssignmentRequest[]
  ): Observable<FacultySubjectAssignment[]> {
    return this.http.post<FacultySubjectAssignment[]>(
      this.api.url(`${this.endpoint}/bulk`),
      payload
    );
  }

  deactivate(id: number): Observable<FacultySubjectAssignment> {
    return this.http.put<FacultySubjectAssignment>(
      this.api.url(`${this.endpoint}/${id}/deactivate`),
      {}
    );
  }
}
