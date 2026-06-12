import { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home.component';
import { LoginComponent } from './components/login/login.component';
import { ClienteDashboardComponent } from './components/cliente-dashboard/cliente-dashboard.component';
import { AgenteDashboardComponent } from './components/agente-dashboard/agente-dashboard.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'cliente', component: ClienteDashboardComponent },
  { path: 'agente', component: AgenteDashboardComponent },
  { path: '**', redirectTo: '' }
];
