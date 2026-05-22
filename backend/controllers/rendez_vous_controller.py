"""Controller de prise de rendez-vous cote patient."""

from flask import Blueprint, request, jsonify
from middlewares.auth_middleware import require_auth
from services import rendez_vous_service

rdv_bp = Blueprint('rendez_vous', __name__, url_prefix='/api/rendez-vous')


@rdv_bp.post('')
@require_auth
def create_rdv():
    data = request.get_json(silent=True) or {}
    try:
        return jsonify(rendez_vous_service.create_rdv(request.user_id, data)), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@rdv_bp.get('')
@require_auth
def list_my_rdv():
    return jsonify(rendez_vous_service.list_my_rdv(request.user_id)), 200
