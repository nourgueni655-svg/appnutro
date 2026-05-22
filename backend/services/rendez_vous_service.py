"""Service de prise de rendez-vous cote patient."""

from __future__ import annotations
from datetime import datetime, time
from models import db
from models.patient import Patient
from models.nutritionniste import Nutritionniste
from models.rendez_vous import RendezVous
from services import notification_service


def _parse_date(s):
    return datetime.strptime(s, '%Y-%m-%d').date()


def _parse_time(s):
    parts = str(s).split(':')
    return time(int(parts[0]), int(parts[1]) if len(parts) > 1 else 0)


CONSULTATION_DUREE_MIN = 30  # duree fixe d'une consultation


def _minutes(t) -> int:
    return t.hour * 60 + t.minute


def create_rdv(user_id: int, data: dict) -> dict:
    """Le patient connecte cree une demande de RDV (statut 'en_attente')."""
    patient = Patient.query.filter_by(id_user=user_id).first()
    if not patient:
        raise ValueError('Profil patient introuvable')

    nutri = Nutritionniste.query.first()
    if not nutri:
        raise ValueError('Aucun nutritionniste disponible')

    if not data.get('date_rendez_vous') or not data.get('heure'):
        raise ValueError('Date et heure requises')

    d = _parse_date(data['date_rendez_vous'])
    h = _parse_time(data['heure'])

    # Une consultation dure 30 min : on bloque tout chevauchement.
    # (un RDV annule libere le creneau)
    same_day = RendezVous.query.filter(
        RendezVous.id_nutritionniste == nutri.id_nutritionniste,
        RendezVous.date_rendez_vous == d,
        RendezVous.statut != 'annule',
    ).all()
    if any(abs(_minutes(r.heure) - _minutes(h)) < CONSULTATION_DUREE_MIN
           for r in same_day if r.heure):
        raise ValueError('Ce créneau chevauche un rendez-vous existant '
                         '(consultation de 30 min)')

    rdv = RendezVous(
        id_patient=patient.id_patient,
        id_nutritionniste=nutri.id_nutritionniste,
        date_rendez_vous=d,
        heure=h,
        statut='en_attente',
    )
    db.session.add(rdv)
    db.session.commit()

    # Notifie le nutritionniste de la nouvelle demande
    user = patient.user
    nom = f"{user.prenom} {user.nom}" if user else 'Un patient'
    notification_service.create(
        nutri.id_user, 'Nouvelle demande de rendez-vous',
        f"{nom} demande un rendez-vous le {d} à {h.strftime('%H:%M')}. "
        f"À confirmer ou refuser.",
        'warning', '/admin/rendez-vous')

    return rdv.to_dict()


def list_my_rdv(user_id: int) -> list:
    """Liste les rendez-vous du patient connecte."""
    patient = Patient.query.filter_by(id_user=user_id).first()
    if not patient:
        return []
    rows = (RendezVous.query
            .filter_by(id_patient=patient.id_patient)
            .order_by(RendezVous.date_rendez_vous.desc(), RendezVous.heure.desc())
            .all())
    return [r.to_dict() for r in rows]
