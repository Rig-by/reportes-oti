from flask import Flask, jsonify, send_from_directory

from flask_cors import CORS
from flask_migrate import Migrate
from config import config
from models import db
import os


def create_app(config_name='default'):
    """Factory para crear la aplicación Flask"""
    
    app = Flask(__name__, static_folder='../frontend', static_url_path='')
    
    # Cargar configuración
    app.config.from_object(config[config_name])
    
    # Inicializar extensiones
    db.init_app(app)
    CORS(app)
    migrate = Migrate(app, db)
    
    # Crear tablas si no existen
    with app.app_context():
        db.create_all()
    
    # Registrar blueprints (rutas)
    from routes.incidentes import incidentes_bp
    from routes.sync import sync_bp
    
    app.register_blueprint(incidentes_bp, url_prefix='/api')
    app.register_blueprint(sync_bp, url_prefix='/api')
    
    # ========== RUTAS FRONTEND ==========
    
    @app.route('/')
    def index():
        """Servir el frontend"""
        return send_from_directory('../frontend', 'index.html')
    
    @app.route('/<path:path>')
    def serve_static(path):
        """Servir archivos estáticos del frontend"""
        if os.path.exists(os.path.join('../frontend', path)):
            return send_from_directory('../frontend', path)
        else:
            # Si no existe, redirigir a index (para rutas SPA)
            return send_from_directory('../frontend', 'index.html')
    
    # ========== MANEJADORES DE ERRORES ==========
    
    @app.errorhandler(404)
    def not_found(error):
        # Si es una petición API, devolver JSON
        if '/api/' in str(error):
            return jsonify({'error': 'Recurso no encontrado'}), 404
        # Si no, servir el frontend
        return send_from_directory('../frontend', 'index.html')
    
    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return jsonify({'error': 'Error interno del servidor'}), 500
    
    return app


if __name__ == '__main__':
    # Obtener configuración del entorno
    env = os.environ.get('FLASK_ENV', 'development')
    app = create_app(env)
    
    # Ejecutar servidor
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=(env == 'development'))
