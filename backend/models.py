from datetime import datetime
import uuid
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class Usuario(db.Model):
    """Modelo para empleados/usuarios que reportan incidentes"""
    __tablename__ = 'usuarios'
    
    codigo = db.Column(db.String(20), primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    dni = db.Column(db.String(8), unique=True)
    oficina = db.Column(db.String(100))
    celular = db.Column(db.String(15))
    
    # Relación con incidentes
    incidentes = db.relationship('Incidente', backref='usuario', lazy=True)
    
    def to_dict(self):
        return {
            'codigo': self.codigo,
            'nombre': self.nombre,
            'dni': self.dni,
            'oficina': self.oficina,
            'celular': self.celular
        }

class PersonalTecnico(db.Model):
    """Modelo para personal técnico que resuelve incidentes"""
    __tablename__ = 'personal_tecnico'
    
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True)
    especialidad = db.Column(db.String(50))
    activo = db.Column(db.Boolean, default=True)
    
    # Relación con incidentes asignados
    incidentes_asignados = db.relationship('Incidente', backref='tecnico', lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'nombre': self.nombre,
            'email': self.email,
            'especialidad': self.especialidad,
            'activo': self.activo
        }

class Incidente(db.Model):
    """Modelo principal para registro de incidentes"""
    __tablename__ = 'incidentes'
    
    # ID único (UUID para compatibilidad con sincronización offline)
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Número de atención (se genera automáticamente)
    n_atencion = db.Column(db.Integer, unique=True, nullable=True)
    
    # Información temporal
    fecha_incidente = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    hora = db.Column(db.Time, nullable=False, default=datetime.utcnow().time)
    
    # Información del usuario
    codigo_trabajador = db.Column(db.String(20), db.ForeignKey('usuarios.codigo'))
    dni = db.Column(db.String(8))
    nombre_usuario = db.Column(db.String(100))
    oficina = db.Column(db.String(100))
    sede = db.Column(db.String(50))
    
    # Tipo de incidente
    tipo_incidente = db.Column(db.String(20))
    descripcion_incidente = db.Column(db.Text, nullable=False)
    
    # Asignación y prioridad
    personal_asignado_id = db.Column(db.Integer, db.ForeignKey('personal_tecnico.id'))
    personal_asignado_nombres = db.Column(db.String(300))
    prioridad = db.Column(db.String(10), default='Media')
    
    # Resolución
    fecha_resolucion = db.Column(db.Date)
    detalle_solucion = db.Column(db.Text)
    observaciones = db.Column(db.Text)
    
    # Contacto
    celular_encargado = db.Column(db.String(15))
    
    # Control de sincronización
    client_id = db.Column(db.String(36), unique=True)
    synced = db.Column(db.Boolean, default=True)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __init__(self, **kwargs):
        """Constructor que autogenera n_atencion si no se proporciona"""
        super(Incidente, self).__init__(**kwargs)
        if not self.n_atencion:
            # Obtener el último número de atención y sumarle 1
            ultimo = db.session.query(db.func.max(Incidente.n_atencion)).scalar()
            self.n_atencion = (ultimo or 0) + 1
    
    def to_dict(self):
        """Serializar a diccionario para JSON"""
        return {
            'id': self.id,
            'n_atencion': self.n_atencion,
            'fecha_incidente': self.fecha_incidente.isoformat() if self.fecha_incidente else None,
            'hora': self.hora.isoformat() if self.hora else None,
            'codigo_trabajador': self.codigo_trabajador,
            'dni': self.dni,
            'nombre_usuario': self.nombre_usuario,
            'oficina': self.oficina,
            'sede': self.sede,
            'tipo_incidente': self.tipo_incidente,
            'descripcion_incidente': self.descripcion_incidente,
            'personal_asignado_id': self.personal_asignado_id,
            'personal_asignado_nombres': self.personal_asignado_nombres,
            'prioridad': self.prioridad,
            'fecha_resolucion': self.fecha_resolucion.isoformat() if self.fecha_resolucion else None,
            'detalle_solucion': self.detalle_solucion,
            'observaciones': self.observaciones,
            'celular_encargado': self.celular_encargado,
            'client_id': self.client_id,
            'synced': self.synced,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    @staticmethod
    def from_dict(data):
        """Crear instancia desde diccionario (útil para sincronización)"""
        incidente = Incidente(
            id=data.get('id') or str(uuid.uuid4()),
            fecha_incidente=datetime.fromisoformat(data['fecha_incidente']).date() if data.get('fecha_incidente') else datetime.utcnow().date(),
            hora=datetime.fromisoformat(data['hora']).time() if data.get('hora') else datetime.utcnow().time(),
            codigo_trabajador=data.get('codigo_trabajador'),
            dni=data.get('dni'),
            nombre_usuario=data.get('nombre_usuario'),
            oficina=data.get('oficina'),
            sede=data.get('sede'),
            tipo_incidente=data.get('tipo_incidente'),
            descripcion_incidente=data['descripcion_incidente'],
            personal_asignado_nombres=data.get('personal_asignado_nombres'),
            prioridad=data.get('prioridad', 'Media'),
            detalle_solucion=data.get('detalle_solucion'),
            observaciones=data.get('observaciones'),
            celular_encargado=data.get('celular_encargado'),
            estado=data.get('estado', 'Pendiente'),
            client_id=data.get('client_id'),
            synced=data.get('synced', False)
        )
        # Si viene con n_atencion específico (desde sync), usarlo
        if data.get('n_atencion'):
            incidente.n_atencion = data['n_atencion']
        return incidente
