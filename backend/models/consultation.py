from models import db


class Consultation(db.Model):
    __tablename__ = 'consultation'

    id_consultation    = db.Column(db.Integer, primary_key=True)
    id_rendez_vous     = db.Column(db.Integer, db.ForeignKey('rendez_vous.id_rendez_vous'), nullable=False)
    date_consultation  = db.Column(db.Date)
    poids              = db.Column(db.Numeric(5, 2))
    tension_arterielle = db.Column(db.String(20))
    glycemie           = db.Column(db.String(20))
    diagnostic         = db.Column(db.Text)
    remarque           = db.Column(db.Text)

    def to_dict(self):
        return {
            'id_consultation': self.id_consultation,
            'id_rendez_vous': self.id_rendez_vous,
            'date_consultation': self.date_consultation.isoformat() if self.date_consultation else None,
            'poids': float(self.poids) if self.poids is not None else None,
            'tension_arterielle': self.tension_arterielle,
            'glycemie': self.glycemie,
            'diagnostic': self.diagnostic,
            'remarque': self.remarque,
        }
