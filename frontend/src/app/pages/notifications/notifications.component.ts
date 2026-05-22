import { Component, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { AdminSidebarComponent } from '../../shared/admin-sidebar/admin-sidebar.component';
import { TopbarComponent } from '../../shared/topbar/topbar.component';
import { AuthService } from '../../services/auth.service';
import { NotificationService, AppNotification } from '../../services/notification.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, SidebarComponent, AdminSidebarComponent, TopbarComponent],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css'
})
export class NotificationsComponent implements OnInit, OnDestroy {
  isNutritionniste = false;
  notifications: AppNotification[] = [];
  unreadCount = 0;
  loading = true;

  constructor(
    private auth: AuthService,
    private notif: NotificationService,
    private router: Router
  ) {}

  @HostBinding('class.admin-host') get adminHost() { return this.isNutritionniste; }

  ngOnInit() {
    document.body.classList.add('has-shell');
    this.isNutritionniste = this.auth.currentUser?.role === 'nutritionniste';
    this.load();
  }

  ngOnDestroy() {
    document.body.classList.remove('has-shell');
  }

  load() {
    this.loading = true;
    this.notif.list().subscribe({
      next: (rows) => {
        this.notifications = rows;
        this.unreadCount = rows.filter(n => !n.lu).length;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  open(n: AppNotification) {
    if (!n.lu) {
      this.notif.markRead(n.id).subscribe(() => {
        n.lu = true;
        this.unreadCount = this.notifications.filter(x => !x.lu).length;
      });
    }
    if (n.lien) this.router.navigateByUrl(n.lien);
  }

  markAll() {
    this.notif.markAllRead().subscribe(() => {
      this.notifications.forEach(n => n.lu = true);
      this.unreadCount = 0;
    });
  }
}
