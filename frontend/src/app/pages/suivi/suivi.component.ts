import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { TopbarComponent } from '../../shared/topbar/topbar.component';
import { ChatbotComponent } from '../../shared/chatbot/chatbot.component';
import { ConsultationService, Consultation } from '../../services/consultation.service';

@Component({
  selector: 'app-suivi',
  standalone: true,
  imports: [CommonModule, SidebarComponent, TopbarComponent, ChatbotComponent],
  templateUrl: './suivi.component.html',
  styleUrl: './suivi.component.css'
})
export class SuiviComponent implements OnInit, OnDestroy {
  @HostBinding('class.dashboard-host') hostClass = true;

  consultations: Consultation[] = [];
  loading = true;
  error = '';

  constructor(private consultationService: ConsultationService) {}

  ngOnInit() {
    document.body.classList.add('has-shell');
    this.consultationService.list().subscribe({
      next: (res) => {
        this.consultations = res.consultations;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Impossible de charger les consultations.';
      }
    });
  }

  ngOnDestroy() {
    document.body.classList.remove('has-shell');
  }

  formatDate(dateStr: string): string {
    const months = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }
}
