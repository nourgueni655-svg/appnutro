import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminSidebarComponent } from '../../../shared/admin-sidebar/admin-sidebar.component';
import { TopbarComponent } from '../../../shared/topbar/topbar.component';
import {
  AdminService,
  PatientRow,
  ConsultationRow,
  PatientMealPlan,
  MealPlanTemplate
} from '../../../services/admin.service';

@Component({
  selector: 'app-admin-patient-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminSidebarComponent, TopbarComponent],
  templateUrl: './admin-patient-detail.component.html',
  styleUrl: './admin-patient-detail.component.css'
})
export class AdminPatientDetailComponent implements OnInit, OnDestroy {
  @HostBinding('class.admin-host') hostClass = true;

  id!: number;
  patient: PatientRow | null = null;
  consultations: ConsultationRow[] = [];
  plans: PatientMealPlan[] = [];
  templates: MealPlanTemplate[] = [];

  editing = false;
  editPatient: any = { sexe: '', adresse: '', taille: 0, poids_initial: 0, allergie: '', maladie_chronique: '', objectif: '' };

  assignModalOpen = false;
  newPlan = { id_template: '', nom: '', date_debut: '', date_fin: '', notes: '' };

  loading = true;
  error = '';

  constructor(private admin: AdminService, private route: ActivatedRoute) {}

  ngOnInit() {
    document.body.classList.add('has-shell');
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }
  ngOnDestroy() {
    document.body.classList.remove('has-shell');
  }

  load() {
    this.loading = true;
    this.admin.getPatient(this.id).subscribe({
      next: (p) => {
        this.patient = p;
        this.editPatient = {
          sexe: p.sexe || '',
          adresse: p.adresse || '',
          taille: p.taille || 0,
          poids_initial: p.poids_initial || 0,
          allergie: p.allergie || '',
          maladie_chronique: p.maladie_chronique || '',
          objectif: p.objectif || '',
        };
        this.loading = false;
      },
      error: (err) => { this.error = err.error?.error ?? 'Erreur'; this.loading = false; }
    });
    this.admin.listConsultations(this.id).subscribe(rows => this.consultations = rows);
    this.admin.listPatientPlans(this.id).subscribe(rows => this.plans = rows);
    this.admin.listTemplates().subscribe(rows => this.templates = rows);
  }

  saveEdit() {
    this.admin.updatePatient(this.id, this.editPatient).subscribe({
      next: (p) => { this.patient = p; this.editing = false; },
      error: (err) => alert(err.error?.error ?? 'Erreur')
    });
  }

  openAssign() { this.assignModalOpen = true; this.newPlan = { id_template: '', nom: '', date_debut: '', date_fin: '', notes: '' }; }
  closeAssign() { this.assignModalOpen = false; }
  assign() {
    const body: any = {
      id_template: this.newPlan.id_template ? Number(this.newPlan.id_template) : null,
      nom: this.newPlan.nom || undefined,
      date_debut: this.newPlan.date_debut || undefined,
      date_fin: this.newPlan.date_fin || undefined,
      notes: this.newPlan.notes || undefined,
    };
    this.admin.assignPlan(this.id, body).subscribe({
      next: () => { this.closeAssign(); this.load(); },
      error: (err) => alert(err.error?.error ?? 'Erreur')
    });
  }

  deletePlan(p: PatientMealPlan) {
    if (!confirm(`Supprimer le plan « ${p.nom} » ?`)) return;
    this.admin.deletePatientPlan(p.id).subscribe(() => this.load());
  }

  contenuKeys(c: any): string[] { return Object.keys(c || {}); }
  contenuMealKeys(c: any, jour: string): string[] { return Object.keys(c?.[jour] || {}); }
}
