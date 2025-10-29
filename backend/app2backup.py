from flask import Flask, jsonify
from flask_cors import CORS
from flask_migrate import Migrate
from config import config
from models import db
import os

def create_app(config_name='default'):
    """Factory para crear la aplicación Flask"""
    
    app = Flask(__name__)
    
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
    
    # Ruta raíz
    @app.route('/')
    def index():
        return jsonify({
            'message': 'Sistema de Registro de Incidencias - API',
            'version': '1.0.0',
            'status': 'online'
        })
    
    # Manejador de errores
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Recurso no encontrado'}), 404
    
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
