import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { authGuard } from './core/guards/auth.guard';
import { RegistroComponent } from './pages/registro/registro.component';
import { roleGuard } from './core/guards/role.guard';
import { ColaboradorPanelComponent } from './pages/colaborador/colaborador-panel.component';
import { AdminPanelComponent } from './pages/admin/admin-panel.component';

export const routes: Routes = [
  { path: '', component: LoginComponent, pathMatch: 'full' },
  { path: 'login', redirectTo: '', pathMatch: 'full' },
  { path: 'registro', component: RegistroComponent },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['cliente'] }
  },
  {
    path: 'mis-expedientes',
    component: DashboardComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['cliente'] }
  },
  {
    path: 'colaborador',
    component: ColaboradorPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['colaborador'] }
  },
  {
    path: 'colaborador/usuarios',
    component: ColaboradorPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['colaborador'] }
  },
  {
    path: 'colaborador/procesos',
    component: ColaboradorPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['colaborador'] }
  },
  {
    path: 'colaborador/procesos/:clientId',
    component: ColaboradorPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['colaborador'] }
  },
  {
    path: 'admin',
    component: AdminPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'] }
  },
  {
    path: 'admin/clientes',
    component: AdminPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'] }
  },
  {
    path: 'admin/codigos',
    component: AdminPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'] }
  },
  {
    path: 'admin/estadisticas',
    component: AdminPanelComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'] }
  },
  { path: '**', redirectTo: '' }
];
