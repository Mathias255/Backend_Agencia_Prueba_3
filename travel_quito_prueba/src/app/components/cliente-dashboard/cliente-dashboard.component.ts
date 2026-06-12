import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-cliente-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './cliente-dashboard.component.html',
  styleUrl: './cliente-dashboard.component.css'
})
export class ClienteDashboardComponent implements OnInit {
  private apiService = inject(ApiService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  protected username = signal<string>('Cliente');
  protected packages = signal<any[]>([]);
  protected isLoading = signal<boolean>(false);
  protected isSubmitting = signal<boolean>(false);
  protected errorMessage = signal<string | null>(null);
  protected successMessage = signal<string | null>(null);
  protected isFallbackLoaded = signal<boolean>(false);

  // Modal State
  protected showModal = signal<boolean>(false);
  protected selectedPaquete = signal<any | null>(null);
  protected useExistingClient = signal<boolean>(true);

  // Form for booking
  protected bookingForm = this.fb.group({
    nombre: ['Maria Gomez', [Validators.required, Validators.minLength(3)]],
    pasaporte: ['1722334455', [Validators.required]],
    nacionalidad: ['Ecuatoriana', [Validators.required]],
    email: ['maria@travel.com', [Validators.required, Validators.email]]
  });

  // Seeded mock packages as fallback in case API returns CORS or 403
  private mockPackages = [
    { id: 1, nombre: 'Islas Galapagos Premium', destino: 'Galapagos', precio: 1250.00, duracionDias: 5, cupoMax: 10 },
    { id: 2, nombre: 'Centro Historico de Quito y Mitad del Mundo', destino: 'Quito', precio: 150.00, duracionDias: 1, cupoMax: 30 },
    { id: 3, nombre: 'Aventura Cotopaxi y Baños de Agua Santa', destino: 'Cotopaxi', precio: 450.00, duracionDias: 3, cupoMax: 15 },
    { id: 4, nombre: 'Selva Amazonica Yasuni', destino: 'Yasuni', precio: 800.00, duracionDias: 4, cupoMax: 8 }
  ];

  ngOnInit(): void {
    // Check Authentication
    const token = this.apiService.getToken();
    const role = this.apiService.getRole();
    if (!token || !role || role.toUpperCase() !== 'CLIENTE') {
      this.router.navigate(['/login']);
      return;
    }
    
    this.username.set(this.apiService.getUsername() || 'Cliente');
    this.loadPackages();
  }

  loadPackages(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.isFallbackLoaded.set(false);

    this.apiService.getPaquetes().subscribe({
      next: (data) => {
        this.isLoading.set(false);
        if (data && data.length > 0) {
          this.packages.set(data);
        } else {
          // If empty array, we can still load mock data
          this.packages.set(this.mockPackages);
          this.isFallbackLoaded.set(true);
        }
      },
      error: (err) => {
        console.warn('API error loading packages, using mock fallback packages...', err);
        this.isLoading.set(false);
        // Fallback to local copy so the UI is fully interactive
        this.packages.set(this.mockPackages);
        this.isFallbackLoaded.set(true);
      }
    });
  }

  openBookingModal(paquete: any): void {
    this.selectedPaquete.set(paquete);
    this.successMessage.set(null);
    this.errorMessage.set(null);
    this.showModal.set(true);
    
    // Default to existing client "Maria Gomez" (ID: 1)
    this.useExistingClient.set(true);
    this.toggleClientInputs(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.selectedPaquete.set(null);
  }

  onToggleClientType(useExisting: boolean): void {
    this.useExistingClient.set(useExisting);
    if (useExisting) {
      this.bookingForm.setValue({
        nombre: 'Maria Gomez',
        pasaporte: '1722334455',
        nacionalidad: 'Ecuatoriana',
        email: 'maria@travel.com'
      });
      this.toggleClientInputs(true);
    } else {
      this.bookingForm.setValue({
        nombre: '',
        pasaporte: '',
        nacionalidad: '',
        email: ''
      });
      this.toggleClientInputs(false);
    }
  }

  private toggleClientInputs(disable: boolean): void {
    // If using existing client, we disable inputs because they are pre-filled database values
    const fields = ['nombre', 'pasaporte', 'nacionalidad', 'email'];
    fields.forEach(field => {
      if (disable) {
        this.bookingForm.get(field)?.disable();
      } else {
        this.bookingForm.get(field)?.enable();
      }
    });
  }

  onBook(): void {
    if (this.bookingForm.invalid && !this.useExistingClient()) {
      this.errorMessage.set('Por favor, completa correctamente todos los datos del cliente.');
      return;
    }

    const pkg = this.selectedPaquete();
    if (!pkg) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    // Build reservation payload
    let clienteData: any = {};
    if (this.useExistingClient()) {
      // Use existing client (id: 1) seeded in database to prevent TransientObjectException
      clienteData = {
        id: 1,
        nombre: 'Maria Gomez',
        pasaporte: '1722334455',
        nacionalidad: 'Ecuatoriana',
        email: 'maria@travel.com'
      };
    } else {
      // Create new client object
      const formVal = this.bookingForm.getRawValue();
      clienteData = {
        nombre: formVal.nombre,
        pasaporte: formVal.pasaporte,
        nacionalidad: formVal.nacionalidad,
        email: formVal.email
      };
    }

    // Refined payload to include mandatory Agente and full datetime format
    const payload = {
      cliente: { id: clienteData.id || 1 },
      paquete: { id: pkg.id },
      agente: { id: 1 }, // Added default agent (ID 1) as required by the schema
      fechaReserva: new Date().toISOString().slice(0, 19), // Use YYYY-MM-DDTHH:mm:ss
      totalPagado: pkg.precio,
      estado: 'CONFIRMADA'
    };

    this.apiService.crearReserva(payload).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.successMessage.set(`¡Reserva confirmada con éxito! ID de reserva: ${res.id}.`);
        
        // Decrement cupo in UI list locally to reflect changes
        this.packages.update(pkgs => pkgs.map(p => {
          if (p.id === pkg.id) {
            return { ...p, cupoMax: p.cupoMax - 1 };
          }
          return p;
        }));
        
        setTimeout(() => this.closeModal(), 3000);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        console.error('Error al crear reserva:', err);
        
        if (err.status === 400 || err.status === 500) {
          // Check for specific backend error message
          const backendError = err.error?.message || (typeof err.error === 'string' ? err.error : null);
          
          if (backendError) {
            this.errorMessage.set(backendError);
          } else {
            this.errorMessage.set(
              this.useExistingClient() 
                ? 'Error al crear la reserva en el servidor. Verifique si el ID del paquete o cliente existen.' 
                : 'Error: El servidor no admite registrar nuevos clientes directamente sin cascada. Intente usando el "Cliente Existente".'
            );
          }
        } else {
          this.errorMessage.set('No se pudo establecer conexión con el servidor REST.');
        }
      }
    });
  }

  logout(): void {
    this.apiService.clearSession();
    this.router.navigate(['/login']);
  }
}
