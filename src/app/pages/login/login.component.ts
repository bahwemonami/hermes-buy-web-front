import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { Lock } from 'lucide-angular';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { ThemeToggleComponent } from '../../ui/theme-toggle/theme-toggle.component';
import { LanguageSelectComponent } from '../../ui/language-select/language-select.component';
import { AppLucideIconsModule } from '../../ui/icons/app-lucide-icons.module';
import { TranslatePipe } from '../../ui/translate.pipe';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ThemeToggleComponent,
    LanguageSelectComponent,
    AppLucideIconsModule,
    TranslatePipe,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  err = '';
  busy = false;
  readonly LockIcon = Lock;
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  form = this.fb.group({ username: ['admin', Validators.required], password: ['', Validators.required] });
  onSubmit() {
    if (this.form.invalid) return;
    this.busy = true;
    this.err = '';
    this.auth.login(this.form.value.username!, this.form.value.password!).subscribe({
      next: (r) => {
        this.auth.setToken(r.access_token);
        this.router.navigate(['/app']);
      },
      error: (e) => {
        this.err = e.error?.detail || this.i18n.t('login.fail');
        this.busy = false;
      },
      complete: () => (this.busy = false),
    });
  }
}
