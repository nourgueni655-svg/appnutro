import { Component, HostListener, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService, AppNotification } from '../../services/notification.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.css',
})
export class TopbarComponent implements OnInit, OnDestroy {
  @Input() userName = '';
  @Input() userRole = 'Patient';
  @Input() initials = '';

  notifs: AppNotification[] = [];
  unreadCount = 0;
  panelOpen = false;

  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private auth: AuthService,
    private notifService: NotificationService,
    private router: Router,
  ) {}

  ngOnInit() {
    const user = this.auth.currentUser;
    if (user) {
      if (!this.userName) this.userName = `${user.prenom} ${user.nom}`;
      if (!this.initials) this.initials = (user.prenom[0] + user.nom[0]).toUpperCase();
    }
    this.loadUnreadCount();
    this.pollTimer = setInterval(() => this.loadUnreadCount(), 30_000);
  }

  ngOnDestroy() {
    if (this.pollTimer) clearInterval(this.pollTimer);
  }

  @HostListener('document:click')
  onDocClick() {
    this.panelOpen = false;
  }

  toggleNotifs(event: Event) {
    event.stopPropagation();
    this.panelOpen = !this.panelOpen;
    if (this.panelOpen) this.loadNotifs();
  }

  stopProp(event: Event) {
    event.stopPropagation();
  }

  private loadUnreadCount() {
    if (!this.auth.token) return;
    this.notifService.unreadCount().subscribe({
      next: (res) => (this.unreadCount = res.count),
      error: () => {},
    });
  }

  private loadNotifs() {
    this.notifService.list().subscribe({
      next: (res) => (this.notifs = res),
      error: () => {},
    });
  }

  openNotif(n: AppNotification) {
    if (!n.lu) {
      this.notifService.markRead(n.id).subscribe({
        next: () => {
          n.lu = true;
          this.unreadCount = Math.max(0, this.unreadCount - 1);
        },
        error: () => {},
      });
    }
    this.panelOpen = false;
    if (n.lien) this.router.navigateByUrl(n.lien);
  }

  markAll() {
    this.notifService.markAllRead().subscribe({
      next: () => {
        this.notifs.forEach((n) => (n.lu = true));
        this.unreadCount = 0;
      },
      error: () => {},
    });
  }

  formatTime(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 1) return 'À l\'instant';
    if (diffMin < 60) return `Il y a ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `Il y a ${diffH}h`;
    const diffD = Math.floor(diffH / 24);
    if (diffD === 1) return 'Hier';
    if (diffD < 7) return `Il y a ${diffD} jours`;
    const months = ['jan','fév','mar','avr','mai','jun','jul','aoû','sep','oct','nov','déc'];
    return `${d.getDate()} ${months[d.getMonth()]}`;
  }

  get displayCount(): string {
    return this.unreadCount > 9 ? '9+' : String(this.unreadCount);
  }
}
