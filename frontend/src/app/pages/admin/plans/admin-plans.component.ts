import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminSidebarComponent } from '../../../shared/admin-sidebar/admin-sidebar.component';
import { TopbarComponent } from '../../../shared/topbar/topbar.component';
import { AdminService, MealPlanTemplate } from '../../../services/admin.service';

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MEALS = ['petit_dej', 'dej', 'collation', 'diner'];

@Component({
  selector: 'app-admin-plans',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminSidebarComponent, TopbarComponent],
  templateUrl: './admin-plans.component.html',
  styleUrl: './admin-plans.component.css'
})
export class AdminPlansComponent implements OnInit, OnDestroy {
  @HostBinding('class.admin-host') hostClass = true;

  templates: MealPlanTemplate[] = [];
  loading = true;
  error = '';

  modalOpen = false;
  editing: MealPlanTemplate | null = null;
  form: any = this._emptyForm();

  readonly jours = JOURS;
  readonly meals = MEALS;
  readonly objectifs = ['perte_poids', 'prise_masse', 'equilibre', 'maintien'];
  readonly mealLabels: Record<string, string> = {
    petit_dej: 'Petit-déjeuner', dej: 'Déjeuner', collation: 'Collation', diner: 'Dîner'
  };

  constructor(private admin: AdminService) {}

  ngOnInit() {
    document.body.classList.add('has-shell');
    this.load();
  }
  ngOnDestroy() {
    document.body.classList.remove('has-shell');
  }

  private _emptyForm() {
    const contenu: any = {};
    for (const j of JOURS) {
      contenu[j] = {};
      for (const m of MEALS) contenu[j][m] = '';
    }
    return { nom: '', objectif: 'equilibre', description: '', kcal_total: 0, contenu };
  }

  load() {
    this.loading = true;
    this.admin.listTemplates().subscribe({
      next: (rows) => { this.templates = rows; this.loading = false; },
      error: (err) => { this.error = err.error?.error ?? 'Erreur'; this.loading = false; }
    });
  }

  openCreate() {
    this.editing = null;
    this.form = this._emptyForm();
    this.modalOpen = true;
  }

  openEdit(t: MealPlanTemplate) {
    this.editing = t;
    const contenu: any = this._emptyForm().contenu;
    for (const j of JOURS) {
      for (const m of MEALS) {
        contenu[j][m] = t.contenu?.[j]?.[m] || '';
      }
    }
    this.form = {
      nom: t.nom,
      objectif: t.objectif || 'equilibre',
      description: t.description || '',
      kcal_total: t.kcal_total || 0,
      contenu,
    };
    this.modalOpen = true;
  }

  close() { this.modalOpen = false; }

  save() {
    if (this.editing) {
      this.admin.updateTemplate(this.editing.id, this.form).subscribe({
        next: () => { this.close(); this.load(); },
        error: (err) => alert(err.error?.error ?? 'Erreur')
      });
    } else {
      this.admin.createTemplate(this.form).subscribe({
        next: () => { this.close(); this.load(); },
        error: (err) => alert(err.error?.error ?? 'Erreur')
      });
    }
  }

  remove(t: MealPlanTemplate) {
    if (!confirm(`Supprimer le template « ${t.nom} » ?`)) return;
    this.admin.deleteTemplate(t.id).subscribe(() => this.load());
  }
}
