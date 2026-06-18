import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, timeout } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private pendingLoginFallback: ReturnType<typeof setTimeout> | null = null;
  private pendingDebugTick: ReturnType<typeof setInterval> | null = null;

  loading = false;
  errorMessage = '';
  debugMessage = '';

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  handleSubmit(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.onSubmit();
  }

  onSubmit(): void {
    if (this.loading) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.debugMessage = 'Click recibido. Iniciando solicitud...';
    this.clearLoginFallback();
    this.clearDebugTick();
    let secondsElapsed = 0;
    this.pendingDebugTick = setInterval(() => {
      secondsElapsed += 1;
      this.debugMessage = `Esperando respuesta del login... ${secondsElapsed}s`;
    }, 1000);
    this.pendingLoginFallback = setTimeout(() => {
      this.loading = false;
      this.errorMessage = 'No se recibió respuesta del login. Intenta de nuevo y revisa la consola del navegador.';
      this.debugMessage = 'Timeout visual alcanzado. La UI sigue viva, pero el login no respondió.';
      this.clearDebugTick();
    }, 12000);

    this.authService
      .login(this.form.getRawValue())
      .pipe(
        timeout(10000),
        finalize(() => {
          this.clearLoginFallback();
          this.clearDebugTick();
          this.loading = false;
        })
      )
      .subscribe({
        next: (response) => {
          console.log('Login response', response);
          const targetRoute = this.authService.getHomeRouteForRole(response.user.rol);
          this.debugMessage = `Respuesta recibida. Rol detectado: ${response.user.rol}`;

          if (targetRoute === '/') {
            this.authService.clearSession();
            this.errorMessage = `Rol no soportado para navegación: ${response.user.rol ?? 'sin rol'}`;
            this.debugMessage = 'Se bloqueó la navegación para evitar un bucle del router.';
            return;
          }

          void this.router.navigateByUrl(targetRoute);
        },
        error: (error) => {
          console.error('Login error', error);
          if (error?.name === 'TimeoutError') {
            this.errorMessage = 'El servidor tardo demasiado en responder. Verifica que el backend siga activo.';
            this.debugMessage = 'RxJS timeout disparado a los 10 segundos.';
            return;
          }

          this.errorMessage = error?.error?.message ?? 'No se pudo iniciar sesion';
          this.debugMessage = `Error recibido: ${this.errorMessage}`;
        }
      });
  }

  private clearLoginFallback(): void {
    if (this.pendingLoginFallback) {
      clearTimeout(this.pendingLoginFallback);
      this.pendingLoginFallback = null;
    }
  }

  private clearDebugTick(): void {
    if (this.pendingDebugTick) {
      clearInterval(this.pendingDebugTick);
      this.pendingDebugTick = null;
    }
  }
}
