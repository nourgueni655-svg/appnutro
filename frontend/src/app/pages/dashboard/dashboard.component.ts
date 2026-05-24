import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { TopbarComponent } from '../../shared/topbar/topbar.component';
import { ChatbotComponent } from '../../shared/chatbot/chatbot.component';
import { AuthService } from '../../services/auth.service';
import { AppointmentService, Appointment as RdvApi } from '../../services/appointment.service';

interface DisplayRdv {
  id: number;
  dateLabel: string;
  dayLabel: string;
  heure: string;
  statut: 'en_attente' | 'confirme' | 'annule';
  statusClass: 'ok' | 'info' | 'warn';
  statusLabel: string;
  isNext: boolean;
  isPast: boolean;
}

interface PatientInfo {
  email: string;
  telephone: string;
  ddn: string;
  sexe: string;
  adresse: string;
  objectif: string;
  allergie: string;
  maladie_chronique: string;
  ddc: string;
}

const MONTHS = ['janv','févr','mars','avr','mai','juin','juil','août','sept','oct','nov','déc'];
const DAYS   = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, SidebarComponent, TopbarComponent, ChatbotComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  @HostBinding('class.dashboard-host') hostClass = true;

  activeTab: 'next' | 'past' | 'canceled' = 'next';

  patientName = '';
  patientInitials = '';
  rdvLoading = false;

  info: PatientInfo = {
    email: '', telephone: '', ddn: '', sexe: '',
    adresse: '', objectif: '', allergie: '', maladie_chronique: '', ddc: '',
  };

  private allRdv: DisplayRdv[] = [];
  records: any[] = [];

  constructor(private auth: AuthService, private appointments: AppointmentService) {}

  ngOnInit() {
    document.body.classList.add('has-shell');
    const user = this.auth.currentUser;
    if (user) {
      this.patientName    = `${user.prenom} ${user.nom}`;
      this.patientInitials = (user.prenom[0] + user.nom[0]).toUpperCase();
      this.info.email     = user.email || '';
      this.info.telephone = user.telephone || '';
      if (user.patient) {
        this.info.sexe             = user.patient.sexe || '';
        this.info.adresse          = user.patient.adresse || '';
        this.info.objectif         = user.patient.objectif || '';
        this.info.allergie         = user.patient.allergie || '';
        this.info.maladie_chronique = user.patient.maladie_chronique || '';
      }
    }
    this.loadRdv();
  }

  ngOnDestroy() {
    document.body.classList.remove('has-shell');
  }

  private loadRdv() {
    this.rdvLoading = true;
    this.appointments.list().subscribe({
      next: (res) => {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const mapped = res.appointments.map((r) => this.toDisplay(r, today));
        // mark the next upcoming confirmed/pending appointment
        const nextOne = mapped.find((r) => !r.isPast && r.statut !== 'annule');
        if (nextOne) nextOne.isNext = true;
        this.allRdv = mapped;
        this.rdvLoading = false;
      },
      error: () => { this.rdvLoading = false; },
    });
  }

  private toDisplay(r: RdvApi, today: Date): DisplayRdv {
    const d = new Date(r.date);
    const isPast = d < today;
    let statusClass: 'ok' | 'info' | 'warn';
    let statusLabel: string;
    if (r.statut === 'confirme')    { statusClass = 'ok';   statusLabel = 'Confirmé'; }
    else if (r.statut === 'annule') { statusClass = 'info'; statusLabel = 'Annulé'; }
    else                            { statusClass = 'warn'; statusLabel = 'En attente'; }

    return {
      id: r.id,
      dateLabel: `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`,
      dayLabel:  DAYS[d.getDay()],
      heure:     r.heure,
      statut:    r.statut,
      statusClass,
      statusLabel,
      isNext: false,
      isPast,
    };
  }

  get upcomingRdv(): DisplayRdv[] {
    return this.allRdv.filter((r) => !r.isPast && r.statut !== 'annule');
  }

  get pastRdv(): DisplayRdv[] {
    return this.allRdv.filter((r) => r.isPast && r.statut !== 'annule');
  }

  get cancelledRdv(): DisplayRdv[] {
    return this.allRdv.filter((r) => r.statut === 'annule');
  }

  get activeRdv(): DisplayRdv[] {
    if (this.activeTab === 'next')     return this.upcomingRdv;
    if (this.activeTab === 'past')     return this.pastRdv;
    return this.cancelledRdv;
  }
}
