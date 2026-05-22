import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

const API = 'http://localhost:5000/api/rendez-vous';

export interface RendezVous {
  id_rendez_vous: number;
  id_patient: number;
  id_nutritionniste: number;
  date_rendez_vous: string;
  heure: string;
  statut: 'en_attente' | 'confirme' | 'annule';
}

@Injectable({ providedIn: 'root' })
export class RendezVousService {
  constructor(private http: HttpClient, private auth: AuthService) {}

  private get headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.token ?? ''}` });
  }

  create(body: { date_rendez_vous: string; heure: string }): Observable<RendezVous> {
    return this.http.post<RendezVous>(API, body, { headers: this.headers });
  }

  listMine(): Observable<RendezVous[]> {
    return this.http.get<RendezVous[]>(API, { headers: this.headers });
  }
}
