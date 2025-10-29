from flask import Blueprint, request, jsonify, send_file
from models import db, Incidente, PersonalTecnico, Usuario  # ← Agregar Usuario

from datetime import datetime, time
from models import db, Incidente, PersonalTecnico
from sqlalchemy import or_, and_
import uuid  # ← AGREGAR ESTA LÍNEA
import io
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

incidentes_bp = Blueprint('incidentes', __name__)

@incidentes_bp.route('/incidentes', methods=['GET'])
def listar_incidentes():
    """
    Listar todos los incidentes con filtros opcionales
    Query params: estado, prioridad, page, per_page, search
    """
    try:
        # Parámetros de paginación
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        
        # Filtros
        estado = request.args.get('estado')
        prioridad = request.args.get('prioridad')
        search = request.args.get('search')
        
        # Query base
        query = Incidente.query
        
        # Aplicar filtros
        if estado:
            query = query.filter_by(estado=estado)
        if prioridad:
            query = query.filter_by(prioridad=prioridad)
        if search:
            query = query.filter(
                or_(
                    Incidente.n_atencion == search,
                    Incidente.nombre_usuario.ilike(f'%{search}%'),
                    Incidente.descripcion_incidente.ilike(f'%{search}%')
                )
            )
        
        # Ordenar por más reciente
        query = query.order_by(Incidente.created_at.desc())
        
        # Paginar
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        return jsonify({
            'incidentes': [i.to_dict() for i in pagination.items],
            'total': pagination.total,
            'page': page,
            'pages': pagination.pages,
            'per_page': per_page
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@incidentes_bp.route('/incidentes/<id>', methods=['GET'])
def obtener_incidente(id):
    """Obtener un incidente específico por ID"""
    try:
        incidente = Incidente.query.get_or_404(id)
        return jsonify(incidente.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 404

@incidentes_bp.route('/incidentes', methods=['POST'])
def crear_incidente():
    """Crear un nuevo incidente"""
    try:
        print("\n" + "="*50)
        print("📥 RECIBIENDO DATOS PARA CREAR INCIDENTE")
        print("="*50)
        
        data = request.get_json()
        print(f"📦 Datos recibidos: {data}")
        
        # Validar campos requeridos
        if not data.get('fecha_incidente'):
            return jsonify({'error': 'Fecha del incidente es requerida'}), 400
        
        if not data.get('descripcion_incidente'):
            return jsonify({'error': 'Descripción del incidente es requerida'}), 400

        print("✅ Validación básica pasada")

        # Crear el incidente
        nuevo_incidente = Incidente()
        
        # Campos básicos
        print("📝 Asignando campos básicos...")
        nuevo_incidente.id = data.get('id', str(uuid.uuid4()))
        nuevo_incidente.fecha_incidente = datetime.fromisoformat(data['fecha_incidente']).date()
        
        print("📝 Asignando campos básicos...")
        nuevo_incidente.id = data.get('id', str(uuid.uuid4()))

        # Fecha
        nuevo_incidente.fecha_incidente = datetime.strptime(data['fecha_incidente'], '%Y-%m-%d').date()

        # Hora
        if data.get('hora'):
            try:
                nuevo_incidente.hora = datetime.fromisoformat(data['hora']).time()
            except ValueError:
                nuevo_incidente.hora = datetime.strptime(data['hora'], '%H:%M').time()

        nuevo_incidente.nombre_usuario = data.get('nombre_usuario', '')
        nuevo_incidente.oficina = data.get('oficina', '')
        nuevo_incidente.sede = data.get('sede', 'C.U.')
        nuevo_incidente.tipo_incidente = data.get('tipo_incidente', 'Otro')
        nuevo_incidente.descripcion_incidente = data.get('descripcion_incidente', '')
        nuevo_incidente.personal_asignado_nombres = data.get('personal_asignado_nombres', '')
        nuevo_incidente.prioridad = data.get('prioridad', 'Media')
        nuevo_incidente.detalle_solucion = data.get('detalle_solucion', '')
        nuevo_incidente.observaciones = data.get('observaciones', '')
        nuevo_incidente.celular_encargado = data.get('celular_encargado', '')
        nuevo_incidente.client_id = data.get('client_id', str(uuid.uuid4()))

        print("✅ Campos asignados")




        
        nuevo_incidente.nombre_usuario = data.get('nombre_usuario', '')
        nuevo_incidente.oficina = data.get('oficina', '')
        nuevo_incidente.sede = data.get('sede', 'C.U.')
        nuevo_incidente.tipo_incidente = data.get('tipo_incidente', 'Otro')
        nuevo_incidente.descripcion_incidente = data.get('descripcion_incidente', '')
        nuevo_incidente.personal_asignado_nombres = data.get('personal_asignado_nombres', '')
        nuevo_incidente.prioridad = data.get('prioridad', 'Media')
        nuevo_incidente.detalle_solucion = data.get('detalle_solucion', '')
        nuevo_incidente.observaciones = data.get('observaciones', '')
        nuevo_incidente.celular_encargado = data.get('celular_encargado', '')
        nuevo_incidente.client_id = data.get('client_id', str(uuid.uuid4()))
        
        print("✅ Campos asignados")

        # Guardar en la base de datos
        print("💾 Guardando en la base de datos...")
        db.session.add(nuevo_incidente)
        db.session.commit()
        
        print(f"✅ Incidente guardado con N° {nuevo_incidente.n_atencion}")
        print("="*50 + "\n")

        return jsonify({
            'success': True,
            'incidente': nuevo_incidente.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        print("\n" + "="*50)
        print("❌ ERROR AL CREAR INCIDENTE")
        print("="*50)
        print(f"Error: {str(e)}")
        print(f"Tipo: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        print("="*50 + "\n")
        
        return jsonify({
            'error': str(e),
            'type': type(e).__name__
        }), 500

    """Crear un nuevo incidente"""
    try:
        data = request.json
        
        # Validar datos requeridos
        if not data.get('descripcion_incidente'):
            return jsonify({'error': 'La descripción del incidente es requerida'}), 400
        
        # Crear incidente desde dict
        incidente = Incidente.from_dict(data)
        
        # Guardar en DB
        db.session.add(incidente)
        db.session.commit()
        
        return jsonify({
            'message': 'Incidente creado exitosamente',
            'incidente': incidente.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@incidentes_bp.route('/incidentes/<id>', methods=['PUT'])
def actualizar_incidente(id):
    """Actualizar un incidente existente"""
    try:
        data = request.json
        print(f"📝 Recibiendo actualización para incidente {id}")
        print(f"📦 Datos recibidos: {data}")
        
        # Buscar incidente
        incidente = Incidente.query.get(id)
        if not incidente:
            return jsonify({'error': 'Incidente no encontrado'}), 404
        
        # Actualizar campos permitidos
        campos_actualizables = [
            'fecha_incidente', 'hora', 'codigo_trabajador', 'dni',
            'nombre_usuario', 'oficina', 'sede', 'tipo_incidente',
            'descripcion_incidente', 'personal_asignado_nombres',
            'prioridad', 'detalle_solucion', 'observaciones',
            'celular_encargado'
        ]
        
        for campo in campos_actualizables:
            if campo in data:
                valor = data[campo]
                
                # Convertir fechas
                if campo == 'fecha_incidente' and valor:
                    try:
                        if isinstance(valor, str):
                            setattr(incidente, campo, datetime.fromisoformat(valor).date())
                        else:
                            setattr(incidente, campo, valor)
                    except Exception as e:
                        print(f"❌ Error al parsear fecha: {valor}, error: {e}")
                        continue
                
                # Convertir horas
                elif campo == 'hora' and valor:
                    try:
                        if isinstance(valor, str):
                            # Puede venir como "10:45" o "10:45:00"
                            if len(valor.split(':')) == 2:
                                setattr(incidente, campo, datetime.strptime(valor, '%H:%M').time())
                            else:
                                setattr(incidente, campo, datetime.strptime(valor, '%H:%M:%S').time())
                        else:
                            setattr(incidente, campo, valor)
                    except Exception as e:
                        print(f"❌ Error al parsear hora: {valor}, error: {e}")
                        continue
                
                # Otros campos
                else:
                    setattr(incidente, campo, valor)
        
        # Actualizar timestamp
        incidente.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        print(f"✅ Incidente {id} actualizado correctamente")
        
        return jsonify({
            'mensaje': 'Incidente actualizado exitosamente',
            'incidente': incidente.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌❌❌ ERROR al actualizar incidente: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@incidentes_bp.route('/incidentes/<id>', methods=['DELETE'])
def eliminar_incidente(id):
    """Eliminar un incidente"""
    try:
        incidente = Incidente.query.get_or_404(id)
        db.session.delete(incidente)
        db.session.commit()
        
        return jsonify({'message': 'Incidente eliminado exitosamente'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# ========== ENDPOINTS AUXILIARES ==========

@incidentes_bp.route('/usuarios', methods=['GET'])
def listar_usuarios():
    """Listar todos los usuarios para dropdown"""
    try:
        usuarios = Usuario.query.all()
        return jsonify([u.to_dict() for u in usuarios]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@incidentes_bp.route('/personal', methods=['GET'])
def listar_personal():
    """Listar personal técnico para dropdown"""
    try:
        personal = PersonalTecnico.query.filter_by(activo=True).all()
        return jsonify([p.to_dict() for p in personal]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@incidentes_bp.route('/dashboard/stats', methods=['GET'])
def obtener_estadisticas():
    """Obtener estadísticas para el dashboard"""
    try:
        
        
        # Por prioridad
        alta = Incidente.query.filter_by(prioridad='Alta').count()
        media = Incidente.query.filter_by(prioridad='Media').count()
        baja = Incidente.query.filter_by(prioridad='Baja').count()
        
        return jsonify({
            'total': total,
            'por_prioridad': {
                'alta': alta,
                'media': media,
                'baja': baja
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Agregar al final de backend/routes/incidentes.py

from utils.pdf_generator import generar_pdf_incidente
from flask import send_file

@incidentes_bp.route('/incidentes/<id>/pdf', methods=['GET'])
def descargar_pdf_incidente(id):
    """Generar y descargar PDF de un incidente"""
    try:
        incidente = Incidente.query.get_or_404(id)
        pdf_buffer = generar_pdf_incidente(incidente)
        
        return send_file(
            pdf_buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=f'incidente_{incidente.n_atencion}.pdf'
        )
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    
@incidentes_bp.route('/personal', methods=['POST'])
def crear_personal():
    """Crear nuevo personal técnico"""
    try:
        data = request.json
        
        nuevo_personal = PersonalTecnico(
            nombre=data['nombre'],
            email=data.get('email'),
            especialidad=data.get('especialidad'),
            activo=data.get('activo', True)
        )
        
        db.session.add(nuevo_personal)
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Personal creado exitosamente',
            'personal': {
                'id': nuevo_personal.id,
                'nombre': nuevo_personal.nombre,
                'email': nuevo_personal.email,
                'especialidad': nuevo_personal.especialidad,
                'activo': nuevo_personal.activo
            }
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@incidentes_bp.route('/personal/<int:id>', methods=['GET'])
def obtener_personal(id):
    """Obtener un personal técnico específico"""
    try:
        personal = PersonalTecnico.query.get_or_404(id)
        return jsonify({
            'id': personal.id,
            'nombre': personal.nombre,
            'email': personal.email,
            'especialidad': personal.especialidad,
            'activo': personal.activo
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 404

@incidentes_bp.route('/personal/<int:id>', methods=['PUT'])
def actualizar_personal(id):
    """Actualizar personal técnico"""
    try:
        personal = PersonalTecnico.query.get_or_404(id)
        data = request.json
        
        if 'nombre' in data:
            personal.nombre = data['nombre']
        if 'email' in data:
            personal.email = data['email']
        if 'especialidad' in data:
            personal.especialidad = data['especialidad']
        if 'activo' in data:
            personal.activo = data['activo']
        
        db.session.commit()
        
        return jsonify({
            'mensaje': 'Personal actualizado exitosamente',
            'personal': {
                'id': personal.id,
                'nombre': personal.nombre,
                'email': personal.email,
                'especialidad': personal.especialidad,
                'activo': personal.activo
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@incidentes_bp.route('/personal/<int:id>', methods=['DELETE'])
def eliminar_personal(id):
    """Eliminar personal técnico"""
    try:
        personal = PersonalTecnico.query.get_or_404(id)
        db.session.delete(personal)
        db.session.commit()
        
        return jsonify({'mensaje': 'Personal eliminado exitosamente'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
