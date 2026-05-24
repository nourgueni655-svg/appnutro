import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

export type SidebarKey = 'appointment' | 'records' | 'plan' | 'tracking' | 'notifications' | 'profile';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() active: SidebarKey = 'records';

  unreadCount = 0;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private auth: AuthService,
    private router: Router,
    private notifService: NotificationService,
  ) {}

  ngOnInit() {
    this.loadUnread();
    this.pollTimer = setInterval(() => this.loadUnread(), 30_000);
  }

  ngOnDestroy() {
    if (this.pollTimer) clearInterval(this.pollTimer);
  }

  private loadUnread() {
    if (!this.auth.token) return;
    this.notifService.unreadCount().subscribe({
      next: (res) => (this.unreadCount = res.count),
      error: () => {},
    });
  }

  get displayCount(): string {
    return this.unreadCount > 9 ? '9+' : String(this.unreadCount);
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
