import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private apiService = inject(ApiService);
  private router = inject(Router);

  protected errorMessage = signal<string | null>(null);
  protected isLoading = signal<boolean>(false);

  protected loginForm = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(4)]]
  });

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.errorMessage.set('Por favor, ingresa credenciales válidas.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.apiService.login(this.loginForm.getRawValue()).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res && res.token && res.rol) {
          this.apiService.setToken(res.token);
          this.apiService.setRole(res.rol);
          this.apiService.setUsername(res.username);
          
          // Redirect based on role
          if (res.rol.toUpperCase() === 'CLIENTE') {
            this.router.navigate(['/cliente']);
          } else if (res.rol.toUpperCase() === 'AGENTE') {
            this.router.navigate(['/agente']);
          } else {
            this.errorMessage.set('Rol de usuario no autorizado.');
            this.apiService.clearSession();
          }
        } else {
          this.errorMessage.set('Respuesta de autenticación inválida.');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        console.error('Error de login:', err);
        if (err.status === 403 || err.status === 401) {
          this.errorMessage.set('Usuario o contraseña incorrectos.');
        } else {
          this.errorMessage.set('No se pudo conectar con el servidor de autenticación.');
        }
      }
    });
  }
}
