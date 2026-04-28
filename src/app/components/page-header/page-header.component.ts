import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * En-tête de page unifié : titre, sous-titre, zone d’actions (projetion).
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="page-header" [class.page-header--tight]="tight">
      <div>
        <h1 class="page-title">{{ title }}</h1>
        @if (subtitle) {
          <p class="page-subtitle">{{ subtitle }}</p>
        }
      </div>
      <div class="page-header__actions">
        <ng-content select="[headerActions]"></ng-content>
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle?: string;
  @Input() tight = false;
}
