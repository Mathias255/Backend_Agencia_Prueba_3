import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  constructor(private router: Router) {}

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  protected features = [
    {
      icon: '🗺️',
      title: 'Destinos Únicos',
      desc: 'Explora Galápagos, Cotopaxi, Amazonía y el corazón de Quito con expertos locales.'
    },
    {
      icon: '🔒',
      title: 'Reservas Seguras',
      desc: 'Sistema de autenticación JWT y cifrado de extremo a extremo para cada transacción.'
    },
    {
      icon: '⚡',
      title: 'Confirmación Inmediata',
      desc: 'Tu reserva se procesa en tiempo real con control de cupos automático.'
    },
    {
      icon: '🤝',
      title: 'Red de Agentes IATA',
      desc: 'Trabajamos con agentes certificados IATA para garantizar la mejor experiencia.'
    }
  ];

  protected destinations = [
    { name: 'Islas Galápagos', tag: 'Más Popular', price: 'desde $1,250', emoji: '🐢' },
    { name: 'Cotopaxi & Baños', tag: 'Aventura', price: 'desde $450', emoji: '🏔️' },
    { name: 'Selva Amazónica', tag: 'Naturaleza', price: 'desde $800', emoji: '🌿' },
    { name: 'Centro Histórico', tag: 'Cultura', price: 'desde $150', emoji: '🏛️' },
  ];
}
