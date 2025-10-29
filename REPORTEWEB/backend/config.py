import os
from pathlib import Path

# Directorio base del proyecto
BASE_DIR = Path(__file__).parent

class Config:
    """Configuración base de la aplicación"""
    
    # Clave secreta para sesiones (genera una segura en producción)
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-change-in-production'
    
    # Configuración de SQLite
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or \
        f'sqlite:///{BASE_DIR / "incidencias.db"}'
    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Configuración de CORS (permitir todos los orígenes en desarrollo)
    CORS_HEADERS = 'Content-Type'
    
    # Configuración de uploads
    UPLOAD_FOLDER = BASE_DIR / 'uploads'
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max upload
    
    # Zona horaria
    TIMEZONE = 'America/Lima'
    
    # Paginación
    ITEMS_PER_PAGE = 20

class DevelopmentConfig(Config):
    """Configuración para desarrollo"""
    DEBUG = True
    SQLALCHEMY_ECHO = True  # Mostrar queries SQL en consola

class ProductionConfig(Config):
    """Configuración para producción"""
    DEBUG = False
    SQLALCHEMY_ECHO = False
    
    # En producción, asegúrate de setear SECRET_KEY como variable de entorno
    SECRET_KEY = os.environ.get('SECRET_KEY')

# Seleccionar configuración según el entorno
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
