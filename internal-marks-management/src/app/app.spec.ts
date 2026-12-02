import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { httpErrorInterceptor } from './core/interceptors/http-error.interceptor';

describe('App Navigation & Rendering', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor, httpErrorInterceptor])),
        provideHttpClientTesting()
      ]
    }).compileComponents();
  });

  function flushAllPending(httpMock: HttpTestingController): void {
    const reqs = httpMock.match(() => true);
    for (const req of reqs) {
      req.flush([]);
    }
  }

  it('renders every module route without runtime errors', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);

    const routeExpectations: Array<[string, string]> = [
      ['/dashboard', 'Your campus, at a glance.'],
      ['/students', 'Student Directory'],
      ['/faculty', 'Faculty Management'],
      ['/subjects', 'Subject Management'],
      ['/assignments', 'Faculty–Subject Assignments'],
      ['/assessments', 'Internal Assessments'],
      ['/internal-marks', 'Internal Marks Management'],
      ['/audit-history', 'Internal Marks Audit History']
    ];

    fixture.detectChanges();

    for (const [url, expectedHeading] of routeExpectations) {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      flushAllPending(httpMock);
      await fixture.whenStable();
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent || '';
      expect(text).toContain(expectedHeading);
    }
  });
});
