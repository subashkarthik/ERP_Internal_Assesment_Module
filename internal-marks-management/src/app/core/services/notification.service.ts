import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: number;
  type: ToastType;
  title: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  readonly toasts = signal<ToastMessage[]>([]);

  show(type: ToastType, title: string, message: string, durationMs = 4500): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, type, title, message }]);
    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  success(message: string, title = 'Success'): void {
    this.show('success', title, message, 4000);
  }

  error(message: string, title = 'Error'): void {
    this.show('error', title, message, 6000);
  }

  warning(message: string, title = 'Warning'): void {
    this.show('warning', title, message, 5000);
  }

  info(message: string, title = 'Info'): void {
    this.show('info', title, message, 4000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
