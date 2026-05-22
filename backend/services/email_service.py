"""Service d'envoi d'emails via SMTP.

Configuration requise dans le fichier .env :
    SMTP_HOST=smtp.gmail.com
    SMTP_PORT=587
    SMTP_USER=ton-email@gmail.com
    SMTP_PASSWORD=mot-de-passe-application
    SMTP_FROM=ton-email@gmail.com   (optionnel, defaut = SMTP_USER)

Si la config est absente, les emails sont ignores silencieusement
(l'application continue de fonctionner normalement).
"""

import os
import smtplib
import threading
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart


def _config():
    return {
        'host': os.getenv('SMTP_HOST', ''),
        'port': int(os.getenv('SMTP_PORT', 587)),
        'user': os.getenv('SMTP_USER', ''),
        'password': os.getenv('SMTP_PASSWORD', ''),
        'sender': os.getenv('SMTP_FROM') or os.getenv('SMTP_USER', ''),
    }


def is_configured() -> bool:
    c = _config()
    return bool(c['host'] and c['user'] and c['password'])


def _send_sync(to_email, subject, html):
    c = _config()
    if not is_configured() or not to_email:
        print(f"[email] ignore (SMTP non configure ou destinataire vide) -> {to_email}")
        return False
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = c['sender']
        msg['To'] = to_email
        msg.attach(MIMEText(html, 'html', 'utf-8'))

        with smtplib.SMTP(c['host'], c['port'], timeout=15) as server:
            server.starttls()
            server.login(c['user'], c['password'])
            server.sendmail(c['sender'], [to_email], msg.as_string())
        print(f"[email] envoye -> {to_email} ({subject})")
        return True
    except Exception as e:
        print(f"[email] echec -> {to_email}: {e}")
        return False


def send_async(to_email, subject, html):
    """Envoie l'email dans un thread separe pour ne pas bloquer la requete HTTP."""
    threading.Thread(
        target=_send_sync, args=(to_email, subject, html), daemon=True
    ).start()


def _layout(titre, corps, couleur='#4f46e5'):
    return f"""\
<div style="font-family:Arial,Helvetica,sans-serif;background:#f4f5fb;padding:30px;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #ecedf4;">
    <div style="background:{couleur};padding:22px 28px;">
      <div style="color:#ffffff;font-size:20px;font-weight:700;">NutriCare</div>
    </div>
    <div style="padding:28px;">
      <h2 style="margin:0 0 14px;color:#0f1530;font-size:18px;">{titre}</h2>
      <div style="color:#4a5072;font-size:14px;line-height:1.6;">{corps}</div>
    </div>
    <div style="padding:16px 28px;background:#f4f5fb;color:#8a90ad;font-size:11px;">
      NutriCare — Plateforme de nutrition médicale. Ceci est un message automatique.
    </div>
  </div>
</div>"""


def send_rdv_confirme(to_email, prenom, date_str, heure_str):
    corps = (
        f"Bonjour {prenom},<br><br>"
        f"Bonne nouvelle ! Votre rendez-vous du <strong>{date_str}</strong> "
        f"à <strong>{heure_str}</strong> a été <strong>confirmé</strong> "
        f"par votre nutritionniste.<br><br>"
        f"Nous vous attendons. À très bientôt !"
    )
    send_async(to_email, 'Votre rendez-vous a été confirmé',
               _layout('Rendez-vous confirmé', corps, '#10b981'))


def send_rdv_refuse(to_email, prenom, date_str):
    corps = (
        f"Bonjour {prenom},<br><br>"
        f"Nous sommes désolés, votre demande de rendez-vous du "
        f"<strong>{date_str}</strong> n'a pas pu être confirmée.<br><br>"
        f"Merci de bien vouloir <strong>réserver un autre créneau</strong> "
        f"depuis votre espace NutriCare."
    )
    send_async(to_email, 'Votre rendez-vous a été refusé',
               _layout('Rendez-vous refusé', corps, '#ef4444'))
