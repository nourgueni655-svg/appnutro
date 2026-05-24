from flask import Flask, jsonify
from flask_cors import CORS
from flask_bcrypt import Bcrypt
from werkzeug.exceptions import HTTPException
from config import Config
from models import db
from models.user import User
from models.patient import Patient
from models.nutritionniste import Nutritionniste
from models.rendez_vous import RendezVous
from models.disponibilite import Disponibilite
from models.consultation import Consultation
from models.notification import Notification
from controllers.auth_controller import auth_bp, init_oauth
from controllers.chatbot_controller import chatbot_bp
from controllers.appointment_controller import appointment_bp
from controllers.consultation_controller import consultation_bp
from controllers.admin_controller import admin_bp
from controllers.notification_controller import notification_bp
from services.auth_service import bcrypt


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.secret_key = app.config['SECRET_KEY']

    db.init_app(app)
    bcrypt.init_app(app)

    CORS(app, resources={r'/api/*': {
        'origins': [app.config['FRONTEND_URL']],
        'supports_credentials': True,
    }})

    init_oauth(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(chatbot_bp)
    app.register_blueprint(appointment_bp)
    app.register_blueprint(consultation_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(notification_bp)

    # Create tables on first run (requires MySQL to be running)
    with app.app_context():
        try:
            db.create_all()
        except Exception as e:
            app.logger.error(f"DB init error: {e}")

    # Return JSON on all errors so Flask-CORS can inject the CORS headers
    @app.errorhandler(Exception)
    def handle_exception(e):
        if isinstance(e, HTTPException):
            return jsonify({'error': e.description}), e.code
        app.logger.error(f"Unhandled error: {e}", exc_info=True)
        return jsonify({'error': 'Erreur interne du serveur'}), 500

    return app


app = create_app()

if __name__ == '__main__':
    app.run(debug=True, port=5000)
