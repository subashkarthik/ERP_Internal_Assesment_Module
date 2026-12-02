import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateStudentRequest, InternalStudent } from '../../shared/models/erp.models';
import { ApiConfigService } from './api-config.service';

@Injectable({ providedIn: 'root' })
export class StudentService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);
  private readonly endpoint = '/api/v1/internal-students';

  getAll(): Observable<InternalStudent[]> {
    return this.http.get<InternalStudent[]>(this.api.url(this.endpoint));
  }

  getActive(): Observable<InternalStudent[]> {
    return this.http.get<InternalStudent[]>(this.api.url(`${this.endpoint}/active`));
  }

  getById(id: number): Observable<InternalStudent> {
    return this.http.get<InternalStudent>(this.api.url(`${this.endpoint}/${id}`));
  }

  getByRegisterNumber(registerNumber: string): Observable<InternalStudent> {
    return this.http.get<InternalStudent>(
      this.api.url(`${this.endpoint}/register-number/${encodeURIComponent(registerNumber)}`)
    );
  }

  getByDepartment(departmentName: string): Observable<InternalStudent[]> {
    return this.http.get<InternalStudent[]>(
      this.api.url(`${this.endpoint}/department/${encodeURIComponent(departmentName)}`)
    );
  }

  getBySemester(semester: number): Observable<InternalStudent[]> {
    return this.http.get<InternalStudent[]>(this.api.url(`${this.endpoint}/semester/${semester}`));
  }

  create(payload: CreateStudentRequest): Observable<InternalStudent> {
    return this.http.post<InternalStudent>(this.api.url(this.endpoint), payload);
  }

  createBulk(payload: CreateStudentRequest[]): Observable<InternalStudent[]> {
    return this.http.post<InternalStudent[]>(this.api.url(`${this.endpoint}/bulk`), payload);
  }

  update(id: number, payload: CreateStudentRequest): Observable<InternalStudent> {
    return this.http.put<InternalStudent>(this.api.url(`${this.endpoint}/${id}`), payload);
  }

  deactivate(id: number): Observable<InternalStudent> {
    return this.http.put<InternalStudent>(this.api.url(`${this.endpoint}/${id}/deactivate`), {});
  }

  activate(id: number): Observable<InternalStudent> {
    return this.http.put<InternalStudent>(this.api.url(`${this.endpoint}/${id}/activate`), {});
  }
}
