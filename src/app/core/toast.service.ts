import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: number;
  text: string;
  variant: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly messages = signal<ToastMessage[]>([]);
  private seq = 0;

  success(text: string, durationMs = 4200): void {
    this.push(text, 'success', durationMs);
  }

  error(text: string, durationMs = 6200): void {
    this.push(text, 'error', durationMs);
  }

  info(text: string, durationMs = 4200): void {
    this.push(text, 'info', durationMs);
  }

  private push(text: string, variant: ToastMessage['variant'], durationMs: number): void {
    const id = ++this.seq;
    this.messages.update((list) => [...list, { id, text, variant }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }

  dismiss(id: number): void {
    this.messages.update((list) => list.filter((m) => m.id !== id));
  }
}
