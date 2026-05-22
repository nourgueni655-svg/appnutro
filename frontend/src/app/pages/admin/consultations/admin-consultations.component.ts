import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminSidebarComponent } from '../../../shared/admin-sidebar/admin-sidebar.component';
import { TopbarComponent } from '../../../shared/topbar/topbar.component';
import { AdminService, ConsultationRow, RdvRow } from '../../../services/admin.service';

@Component({
  selector: 'app-admin-consultations',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminSidebarComponent, TopbarComponent],
  templateUrl: './admin-consultations.component.html',
  styleUrl: './admin-consultations.component.css'
})
export class AdminConsultationsComponent implements OnInit, OnDestroy {
  @HostBinding('class.admin-host') hostClass = true;

  consultations: ConsultationRow[] = [];
  rdvList: RdvRow[] = [];

  modalOpen = false;
  editing: ConsultationRow | null = null;

  form: any = {
    id_rendez_vous: '',
    date_consultation: '',
    poids: '',
    tension_arterielle: '',
    glycemie: '',
    diagnostic: '',
    remarque: '',
  };

  loading = true;
  error = '';

  constructor(private admin: AdminService, private route: ActivatedRoute) {}

  ngOnInit() {
    document.body.classList.add('has-shell');
    this.load();
    this.admin.listRdv({ statut: 'confirme' }).subscribe(rows => {
      this.rdvList = rows;
      const idRdv = this.route.snapshot.queryParamMap.get('id_rdv');
      if (idRdv) this.openCreate(Number(idRdv));
    });
  }
  ngOnDestroy() {
    document.body.classList.remove('has-shell');
  }

  load() {
    this.loading = true;
    this.admin.listConsultations().subscribe({
      next: (rows) => { this.consultations = rows; this.loading = false; },
      error: (err) => { this.error = err.error?.error ?? 'Erreur'; this.loading = false; }
    });
  }

  getRdv(id: number): RdvRow | undefined { return this.rdvList.find(r => r.id_rendez_vous === id); }

  openCreate(idRdv?: number) {
    this.editing = null;
    this.form = {
      id_rendez_vous: idRdv ?? '',
      date_consultation: new Date().toISOString().split('T')[0],
      poids: '', tension_arterielle: '', glycemie: '', diagnostic: '', remarque: '',
    };
    this.modalOpen = true;
  }

  openEdit(c: ConsultationRow) {
    this.editing = c;
    this.form = { ...c };
    this.modalOpen = true;
  }

  close() { this.modalOpen = false; }

  save() {
    const body: any = { ...this.form };
    if (this.editing) {
      this.admin.updateConsultation(this.editing.id_consultation, body).subscribe({
        next: () => { this.close(); this.load(); },
        error: (err) => alert(err.error?.error ?? 'Erreur')
      });
    } else {
      this.admin.createConsultation(body).subscribe({
        next: () => { this.close(); this.load(); },
        error: (err) => alert(err.error?.error ?? 'Erreur')
      });
    }
  }
}
