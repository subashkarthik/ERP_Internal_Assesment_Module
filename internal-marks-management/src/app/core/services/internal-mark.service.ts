import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateInternalMarkRequest,
  InternalMark,
  InternalMarkAuditResponse,
  UpdateInternalMarkRequest
} from '../../shared/models/erp.models';
import { ApiConfigService } from './api-config.service';

@Injectable({ providedIn: 'root' })
export class InternalMarkService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);
  private readonly endpoint = '/api/v1/internal-marks';

  getAll(): Observable<InternalMark[]> {
    return this.http.get<InternalMark[]>(this.api.url(this.endpoint));
  }

  getByStudent(studentId: number): Observable<InternalMark[]> {
    return this.http.get<InternalMark[]>(this.api.url(`${this.endpoint}/student/${studentId}`));
  }

  getByAssessment(assessmentId: number): Observable<InternalMark[]> {
    return this.http.get<InternalMark[]>(
      this.api.url(`${this.endpoint}/assessment/${assessmentId}`)
    );
  }

  getStudentAssessmentMark(
    assessmentId: number,
    studentId: number,
    suppressNotFoundToast = true
  ): Observable<InternalMark> {
    const headers = suppressNotFoundToast
      ? new HttpHeaders({ 'X-Suppress-Error-Toast': 'true' })
      : undefined;
    return this.http.get<InternalMark>(
      this.api.url(`${this.endpoint}/assessment/${assessmentId}/student/${studentId}`),
      { headers }
    );
  }

  create(payload: CreateInternalMarkRequest): Observable<InternalMark> {
    return this.http.post<InternalMark>(this.api.url(this.endpoint), payload);
  }

  createBulk(payload: CreateInternalMarkRequest[]): Observable<InternalMark[]> {
    return this.http.post<InternalMark[]>(this.api.url(`${this.endpoint}/bulk`), payload);
  }

  update(markId: number, payload: UpdateInternalMarkRequest): Observable<InternalMark> {
    return this.http.put<InternalMark>(this.api.url(`${this.endpoint}/${markId}`), payload);
  }

  getAuditHistory(markId: number, suppressErrorToast = false): Observable<InternalMarkAuditResponse[]> {
    const headers = suppressErrorToast
      ? new HttpHeaders({ 'X-Suppress-Error-Toast': 'true' })
      : undefined;
    return this.http.get<InternalMarkAuditResponse[]>(
      this.api.url(`${this.endpoint}/${markId}/audit-history`),
      { headers }
    );
  }
}
