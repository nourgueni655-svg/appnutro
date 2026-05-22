import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService, AppNotification } from '../../services/notification.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topbar.component.html'
})
export class TopbarComponent implements OnInit {
  @Input() userName = '';
  @Input() userRole = 'Patient';
  @Input() initials = '';

  notifications: AppNotification[] = [];
  unreadCount = 0;
  panelOpen = false;

  constructor(
    private auth: AuthService,
    private notif: NotificationService,
    private router: Router
  ) {}

  ngOnInit() {
    const user = this.auth.currentUser;
    if (user) {
      if (!this.userName) this.userName = `${user.prenom} ${user.nom}`;
      if (!this.initials) this.initials = (user.prenom[0] + user.nom[0]).toUpperCase();
    }
    this.loadNotifications();
  }

  loadNotifications() {
    this.notif.list().subscribe({
      next: (rows) => {
        this.notifications = rows;
        this.unreadCount = rows.filter(n => !n.lu).length;
      },
      error: () => {}
    });
  }

  togglePanel() {
    this.panelOpen = !this.panelOpen;
  }

  openNotification(n: AppNotification) {
    if (!n.lu) {
      this.notif.markRead(n.id).subscribe(() => {
        n.lu = true;
        this.unreadCount = this.notifications.filter(x => !x.lu).length;
      });
    }
    this.panelOpen = false;
    if (n.lien) this.router.navigateByUrl(n.lien);
  }

  markAll() {
    this.notif.markAllRead().subscribe(() => {
      this.notifications.forEach(n => n.lu = true);
      this.unreadCount = 0;
    });
  }

  seeAll() {
    this.panelOpen = false;
    this.router.navigate(['/notifications']);
  }
}
