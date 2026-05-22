import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminSidebarComponent } from '../../../shared/admin-sidebar/admin-sidebar.component';
import { TopbarComponent } from '../../../shared/topbar/topbar.component';
import { AdminService, RdvRow, PatientRow } from '../../../services/admin.service';

@Component({
  selector: 'app-admin-rdv',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminSidebarComponent, TopbarComponent],
  templateUrl: './admin-rdv.component.html',
  styleUrl: './admin-rdv.component.css'
})
export class AdminRdvComponent implements OnInit, OnDestroy {
  @HostBinding('class.admin-host') hostClass = true;

  rdv: RdvRow[] = [];
  filter: 'tous' | 'en_attente' | 'confirme' | 'annule' = 'tous';
  loading = true;
  error = '';

  // Formulaire « Nouveau rendez-vous »
  showCreate = false;
  creating = false;
  createError = '';
  form = { date_rendez_vous: '', heure: '', statut: 'confirme' };

  // Tous les rendez-vous (non filtrés) pour détecter les créneaux occupés
  allRdv: RdvRow[] = [];

  // Créneaux proposés (comme la prise de RDV côté patient)
  morningSlots   = ['08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30'];
  afternoonSlots = ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];

  // Dropdown patient avec recherche combinée
  patients: PatientRow[] = [];
  selectedPatient: PatientRow | null = null;
  patientQuery = '';
  patientDropdownOpen = false;

  constructor(private admin: AdminService) {}

  ngOnInit() {
    document.body.classList.add('has-shell');
    this.load();
  }
  ngOnDestroy() {
    document.body.classList.remove('has-shell');
  }

  load() {
    this.loading = true;
    const filters = this.filter === 'tous' ? {} : { statut: this.filter };
    this.admin.listRdv(filters).subscribe({
      next: (rows) => { this.rdv = rows; this.loading = false; },
      error: (err) => { this.error = err.error?.error ?? 'Erreur'; this.loading = false; }
    });
  }

  setFilter(f: typeof this.filter) { this.filter = f; this.load(); }

  setStatus(r: RdvRow, statut: string) {
    this.admin.updateRdvStatus(r.id_rendez_vous, statut).subscribe(() => this.load());
  }

  remove(r: RdvRow) {
    if (!confirm('Supprimer ce rendez-vous ?')) return;
    this.admin.deleteRdv(r.id_rendez_vous).subscribe(() => this.load());
  }

  // ---------- Modal « Nouveau rendez-vous » ----------

  openCreate() {
    this.createError = '';
    this.form = { date_rendez_vous: '', heure: '', statut: 'confirme' };
    this.selectedPatient = null;
    this.patientQuery = '';
    this.patientDropdownOpen = false;
    this.showCreate = true;
    if (this.patients.length === 0) {
      this.admin.listPatients().subscribe({
        next: (rows) => { this.patients = rows; },
        error: () => {}
      });
    }
    // Charge tous les RDV pour détecter les créneaux déjà réservés
    this.admin.listRdv({}).subscribe({
      next: (rows) => { this.allRdv = rows; },
      error: () => {}
    });
  }

  /** Durée fixe d'une consultation, en minutes. */
  readonly CONSULT_DURATION = 30;

  private toMinutes(hhmm: string): number {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + (m || 0);
  }

  /** Vrai si le créneau est déjà occupé par un RDV non annulé (consultation de 30 min). */
  slotTaken(heure: string): boolean {
    if (!this.form.date_rendez_vous) return false;
    const target = this.toMinutes(heure);
    return this.allRdv.some(r =>
      r.statut !== 'annule' &&
      r.date_rendez_vous === this.form.date_rendez_vous &&
      !!r.heure &&
      Math.abs(this.toMinutes(r.heure) - target) < this.CONSULT_DURATION
    );
  }

  selectSlot(heure: string) {
    if (this.slotTaken(heure)) return;
    this.form.heure = heure;
  }

  /** À chaque changement de date, on réinitialise le créneau choisi. */
  onDateChange() {
    this.form.heure = '';
  }

  closeCreate() {
    if (this.creating) return;
    this.showCreate = false;
  }

  patientLabel(p: PatientRow): string {
    return `${p.user?.prenom ?? ''} ${p.user?.nom ?? ''}`.trim();
  }

  get filteredPatients(): PatientRow[] {
    const q = this.patientQuery.trim().toLowerCase();
    if (!q) return this.patients;
    return this.patients.filter(p => {
      const u = p.user;
      const hay = `${u?.prenom ?? ''} ${u?.nom ?? ''} ${u?.email ?? ''} ${u?.telephone ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }

  onPatientInput() {
    this.patientDropdownOpen = true;
    // Si le texte ne correspond plus au patient choisi, on déselectionne
    if (this.selectedPatient && this.patientQuery !== this.patientLabel(this.selectedPatient)) {
      this.selectedPatient = null;
    }
  }

  selectPatient(p: PatientRow) {
    this.selectedPatient = p;
    this.patientQuery = this.patientLabel(p);
    this.patientDropdownOpen = false;
  }

  closeDropdown() {
    // léger délai pour laisser le clic sur une option se déclencher
    setTimeout(() => { this.patientDropdownOpen = false; }, 150);
  }

  submitCreate() {
    this.createError = '';
    if (!this.selectedPatient) {
      this.createError = 'Veuillez sélectionner un patient dans la liste.';
      return;
    }
    if (!this.form.date_rendez_vous || !this.form.heure) {
      this.createError = 'Veuillez renseigner la date et l\'heure.';
      return;
    }
    if (this.slotTaken(this.form.heure)) {
      this.createError = 'Ce créneau est déjà réservé. Choisissez un autre horaire.';
      return;
    }

    this.creating = true;
    this.admin.createRdv({
      id_patient: this.selectedPatient.id_patient,
      date_rendez_vous: this.form.date_rendez_vous,
      heure: this.form.heure,
      statut: this.form.statut,
    }).subscribe({
      next: () => {
        this.creating = false;
        this.showCreate = false;
        this.load();
      },
      error: (err) => {
        this.creating = false;
        this.createError = err.error?.error ?? 'Une erreur est survenue. Veuillez réessayer.';
      }
    });
  }
}
