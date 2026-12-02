import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateFacultyRequest, InternalFaculty } from '../../shared/models/erp.models';
import { ApiConfigService } from './api-config.service';

@Injectable({ providedIn: 'root' })
export class FacultyService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);
  private readonly endpoint = '/api/v1/internal-faculties';

  getAll(): Observable<InternalFaculty[]> {
    return this.http.get<InternalFaculty[]>(this.api.url(this.endpoint));
  }

  getActive(): Observable<InternalFaculty[]> {
    return this.http.get<InternalFaculty[]>(this.api.url(`${this.endpoint}/active`));
  }

  getById(id: number): Observable<InternalFaculty> {
    return this.http.get<InternalFaculty>(this.api.url(`${this.endpoint}/${id}`));
  }

  getByEmployeeNumber(employeeNumber: string): Observable<InternalFaculty> {
    return this.http.get<InternalFaculty>(
      this.api.url(`${this.endpoint}/employee-number/${encodeURIComponent(employeeNumber)}`)
    );
  }

  getByDepartment(departmentName: string): Observable<InternalFaculty[]> {
    return this.http.get<InternalFaculty[]>(
      this.api.url(`${this.endpoint}/department/${encodeURIComponent(departmentName)}`)
    );
  }

  create(payload: CreateFacultyRequest): Observable<InternalFaculty> {
    return this.http.post<InternalFaculty>(this.api.url(this.endpoint), payload);
  }

  createBulk(payload: CreateFacultyRequest[]): Observable<InternalFaculty[]> {
    return this.http.post<InternalFaculty[]>(this.api.url(`${this.endpoint}/bulk`), payload);
  }

  update(id: number, payload: CreateFacultyRequest): Observable<InternalFaculty> {
    return this.http.put<InternalFaculty>(this.api.url(`${this.endpoint}/${id}`), payload);
  }

  deactivate(id: number): Observable<InternalFaculty> {
    return this.http.put<InternalFaculty>(this.api.url(`${this.endpoint}/${id}/deactivate`), {});
  }

  activate(id: number): Observable<InternalFaculty> {
    return this.http.put<InternalFaculty>(this.api.url(`${this.endpoint}/${id}/activate`), {});
  }
}
