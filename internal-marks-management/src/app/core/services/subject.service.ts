import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateSubjectRequest, InternalSubject } from '../../shared/models/erp.models';
import { ApiConfigService } from './api-config.service';

@Injectable({ providedIn: 'root' })
export class SubjectService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);
  private readonly endpoint = '/api/v1/internal-subjects';

  getAll(): Observable<InternalSubject[]> {
    return this.http.get<InternalSubject[]>(this.api.url(this.endpoint));
  }

  getActive(): Observable<InternalSubject[]> {
    return this.http.get<InternalSubject[]>(this.api.url(`${this.endpoint}/active`));
  }

  getById(id: number): Observable<InternalSubject> {
    return this.http.get<InternalSubject>(this.api.url(`${this.endpoint}/${id}`));
  }

  getByCode(subjectCode: string): Observable<InternalSubject> {
    return this.http.get<InternalSubject>(
      this.api.url(`${this.endpoint}/code/${encodeURIComponent(subjectCode)}`)
    );
  }

  getByDepartment(departmentName: string): Observable<InternalSubject[]> {
    return this.http.get<InternalSubject[]>(
      this.api.url(`${this.endpoint}/department/${encodeURIComponent(departmentName)}`)
    );
  }

  getBySemester(semester: number): Observable<InternalSubject[]> {
    return this.http.get<InternalSubject[]>(this.api.url(`${this.endpoint}/semester/${semester}`));
  }

  create(payload: CreateSubjectRequest): Observable<InternalSubject> {
    return this.http.post<InternalSubject>(this.api.url(this.endpoint), payload);
  }

  createBulk(payload: CreateSubjectRequest[]): Observable<InternalSubject[]> {
    return this.http.post<InternalSubject[]>(this.api.url(`${this.endpoint}/bulk`), payload);
  }

  update(id: number, payload: CreateSubjectRequest): Observable<InternalSubject> {
    return this.http.put<InternalSubject>(this.api.url(`${this.endpoint}/${id}`), payload);
  }

  deactivate(id: number): Observable<InternalSubject> {
    return this.http.put<InternalSubject>(this.api.url(`${this.endpoint}/${id}/deactivate`), {});
  }

  activate(id: number): Observable<InternalSubject> {
    return this.http.put<InternalSubject>(this.api.url(`${this.endpoint}/${id}/activate`), {});
  }
}
