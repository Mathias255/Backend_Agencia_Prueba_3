import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-agente-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './agente-dashboard.component.html',
  styleUrl: './agente-dashboard.component.css'
})
export class AgenteDashboardComponent implements OnInit {
  private apiService = inject(ApiService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  protected username = signal<string>('Agente');
  protected reservas = signal<any[]>([]);
  protected isLoading = signal<boolean>(false);
  protected errorMessage = signal<string | null>(null);
  protected hasSearched = signal<boolean>(false);

  protected searchForm = this.fb.nonNullable.group({
    agenteId: [1, [Validators.required, Validators.min(1)]],
    soapPassword: ['agente123', [Validators.required, Validators.minLength(4)]]
  });

  ngOnInit(): void {
    // Check Authentication
    const token = this.apiService.getToken();
    const role = this.apiService.getRole();
    if (!token || !role || role.toUpperCase() !== 'AGENTE') {
      this.router.navigate(['/login']);
      return;
    }
    
    this.username.set(this.apiService.getUsername() || 'Agente');
  }

  onSearch(): void {
    if (this.searchForm.invalid) {
      this.errorMessage.set('Por favor, ingresa un ID de Agente válido y la contraseña de seguridad.');
      return;
    }

    const { agenteId, soapPassword } = this.searchForm.getRawValue();
    
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.hasSearched.set(true);
    this.reservas.set([]);

    this.apiService.getReservasPorAgenteSoap(agenteId, soapPassword)
      .then((data) => {
        this.isLoading.set(false);
        this.reservas.set(data);
      })
      .catch((err) => {
        this.isLoading.set(false);
        console.error('SOAP call error:', err);
        
        if (err instanceof Error) {
          // SOAP Fault message or parsing error
          this.errorMessage.set(`Fallo en Servicio SOAP: ${err.message}`);
        } else if (err.status === 404) {
          this.errorMessage.set('Error 404: El servlet SOAP en /ws/ no está respondiendo. Por favor, reinicia el backend.');
        } else if (err.status === 401 || err.status === 403) {
          this.errorMessage.set('Acceso Denegado: Credenciales UsernameToken inválidas.');
        } else {
          this.errorMessage.set('No se pudo establecer conexión con el canal SOAP del servidor.');
        }
      });
  }

  logout(): void {
    this.apiService.clearSession();
    this.router.navigate(['/login']);
  }
}
