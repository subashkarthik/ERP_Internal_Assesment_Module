import { Injectable, signal } from '@angular/core';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'primary' | 'danger' | 'warning';
}

interface ConfirmDialogState extends ConfirmDialogOptions {
  resolve: (confirmed: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  readonly state = signal<ConfirmDialogState | null>(null);

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.state.set({
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        variant: 'primary',
        ...options,
        resolve
      });
    });
  }

  respond(result: boolean): void {
    const current = this.state();
    this.state.set(null);
    if (current) {
      current.resolve(result);
    }
  }
}
