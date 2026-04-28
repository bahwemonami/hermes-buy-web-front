import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/theme.service';
import { ToastStackComponent } from './ui/toast-stack/toast-stack.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastStackComponent],
  template: `<router-outlet /><app-toast-stack />`,
})
export class AppComponent {
  constructor() {
    inject(ThemeService);
  }
}
