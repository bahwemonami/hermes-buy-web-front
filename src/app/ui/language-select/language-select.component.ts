import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../core/i18n.service';
import { APP_LOCALES, type AppLocale } from '../../core/i18n.types';
import { TranslatePipe } from '../translate.pipe';

@Component({
  selector: 'app-language-select',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <label class="sr-only" for="app-lang-select">{{ 'lang.select' | translate }}</label>
    <select
      id="app-lang-select"
      class="lang-select"
      [value]="i18n.locale()"
      (change)="onChange($event)"
      [attr.aria-label]="'lang.select' | translate"
    >
      @for (loc of locales; track loc) {
        <option [value]="loc">{{ 'lang.' + loc | translate }}</option>
      }
    </select>
  `,
  styles: `
    :host {
      display: block;
    }
    .lang-select {
      min-height: 2.5rem;
      padding: 0 2rem 0 0.75rem;
      border-radius: 0.75rem;
      border: 1px solid rgb(var(--color-border));
      background-color: rgb(var(--color-card));
      color: rgb(var(--color-fg));
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
      appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 0.5rem center;
    }
    [data-theme='dark'] .lang-select {
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23a1a1aa' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    }
    .lang-select:hover {
      background-color: rgb(var(--color-muted) / 0.25);
    }
    .lang-select:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px rgb(var(--color-canvas)), 0 0 0 4px rgb(99 102 241);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `,
})
export class LanguageSelectComponent {
  readonly i18n = inject(I18nService);
  readonly locales = APP_LOCALES;

  onChange(ev: Event): void {
    const v = (ev.target as HTMLSelectElement).value as AppLocale;
    this.i18n.setLocale(v);
  }
}
