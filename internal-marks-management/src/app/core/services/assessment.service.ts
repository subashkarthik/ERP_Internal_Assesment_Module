import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateAssessmentRequest, InternalAssessment } from '../../shared/models/erp.models';
import { ApiConfigService } from './api-config.service';

@Injectable({ providedIn: 'root' })
export class AssessmentService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);
  private readonly endpoint = '/api/v1/internal-assessments';

  getAll(): Observable<InternalAssessment[]> {
    return this.http.get<InternalAssessment[]>(this.api.url(this.endpoint));
  }

  getById(id: number): Observable<InternalAssessment> {
    return this.http.get<InternalAssessment>(this.api.url(`${this.endpoint}/${id}`));
  }

  create(payload: CreateAssessmentRequest): Observable<InternalAssessment> {
    return this.http.post<InternalAssessment>(this.api.url(this.endpoint), payload);
  }

  createBulk(payload: CreateAssessmentRequest[]): Observable<InternalAssessment[]> {
    return this.http.post<InternalAssessment[]>(this.api.url(`${this.endpoint}/bulk`), payload);
  }

  update(id: number, payload: CreateAssessmentRequest): Observable<InternalAssessment> {
    return this.http.put<InternalAssessment>(this.api.url(`${this.endpoint}/${id}`), payload);
  }

  submit(id: number): Observable<InternalAssessment> {
    return this.http.post<InternalAssessment>(this.api.url(`${this.endpoint}/${id}/submit`), {});
  }

  lock(id: number): Observable<InternalAssessment> {
    return this.http.post<InternalAssessment>(this.api.url(`${this.endpoint}/${id}/lock`), {});
  }

  unlock(id: number): Observable<InternalAssessment> {
    return this.http.post<InternalAssessment>(this.api.url(`${this.endpoint}/${id}/unlock`), {});
  }
}
