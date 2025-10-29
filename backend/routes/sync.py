from flask import Blueprint, request, jsonify
from models import db, Incidente
from datetime import datetime

sync_bp = Blueprint('sync', __name__)

@sync_bp.route('/sync', methods=['POST'])
def sincronizar_incidentes():
    """
    Endpoint principal para sincronización offline->online
    Recibe un array de incidentes desde IndexedDB del cliente
    """
    try:
        data = request.json
        incidentes_cliente = data.get('incidentes', [])
        
        if not incidentes_cliente:
            return jsonify({'error': 'No hay incidentes para sincronizar'}), 400
        
        resultados = {
            'exitosos': [],
            'actualizados': [],
            'conflictos': [],
            'errores': []
        }
        
        for item in incidentes_cliente:
            try:
                # Verificar si ya existe por client_id
                client_id = item.get('client_id')
                
                if not client_id:
                    resultados['errores'].append({
                        'item': item,
                        'error': 'client_id faltante'
                    })
                    continue
                
                # Buscar incidente existente
                incidente_existente = Incidente.query.filter_by(client_id=client_id).first()
                
                if incidente_existente:
                    # Ya existe, verificar si es más reciente
                    timestamp_cliente = datetime.fromisoformat(item['updated_at'])
                    
                    if timestamp_cliente > incidente_existente.updated_at:
                        # Actualizar con datos del cliente (más reciente)
                        actualizar_incidente_desde_dict(incidente_existente, item)
                        db.session.commit()
                        
                        resultados['actualizados'].append({
                            'client_id': client_id,
                            'server_id': incidente_existente.id,
                            'n_atencion': incidente_existente.n_atencion
                        })
                    else:
                        # Conflicto: servidor tiene versión más reciente
                        resultados['conflictos'].append({
                            'client_id': client_id,
                            'mensaje': 'Servidor tiene versión más reciente',
                            'datos_servidor': incidente_existente.to_dict()
                        })
                else:
                    # Nuevo incidente, crear
                    nuevo_incidente = Incidente.from_dict(item)
                    nuevo_incidente.synced = True  # Marcar como sincronizado
                    
                    db.session.add(nuevo_incidente)
                    db.session.commit()
                    
                    resultados['exitosos'].append({
                        'client_id': client_id,
                        'server_id': nuevo_incidente.id,
                        'n_atencion': nuevo_incidente.n_atencion
                    })
                    
            except Exception as e:
                db.session.rollback()
                resultados['errores'].append({
                    'item': item,
                    'error': str(e)
                })
        
        return jsonify({
            'mensaje': 'Sincronización completada',
            'resultados': resultados,
            'total_procesados': len(incidentes_cliente)
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@sync_bp.route('/sync/status', methods=['GET'])
def estado_sincronizacion():
    """
    Obtener estado de sincronización del servidor
    Retorna incidentes no sincronizados del servidor
    """
    try:
        # Incidentes modificados recientemente (últimas 24 horas)
        from datetime import timedelta
        hace_24h = datetime.utcnow() - timedelta(hours=24)
        
        incidentes_recientes = Incidente.query.filter(
            Incidente.updated_at >= hace_24h
        ).order_by(Incidente.updated_at.desc()).all()
        
        return jsonify({
            'total': len(incidentes_recientes),
            'incidentes': [i.to_dict() for i in incidentes_recientes]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@sync_bp.route('/sync/pull', methods=['GET'])
def descargar_cambios():
    """
    Pull: Descargar cambios del servidor al cliente
    Usado cuando el cliente vuelve online para actualizar su IndexedDB
    """
    try:
        # Timestamp del último sync del cliente (opcional)
        ultimo_sync = request.args.get('since')
        
        query = Incidente.query
        
        if ultimo_sync:
            # Solo enviar incidentes modificados después del último sync
            fecha_ultimo_sync = datetime.fromisoformat(ultimo_sync)
            query = query.filter(Incidente.updated_at >= fecha_ultimo_sync)
        
        incidentes = query.order_by(Incidente.updated_at.desc()).all()
        
        return jsonify({
            'total': len(incidentes),
            'incidentes': [i.to_dict() for i in incidentes],
            'timestamp_servidor': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def actualizar_incidente_desde_dict(incidente, data):
    """Helper: Actualizar incidente existente con datos del dict"""
    campos_actualizables = [
        'descripcion_incidente', 'tipo_incidente', 'prioridad',
        'personal_asignado_nombres', 'detalle_solucion', 
        'observaciones', 'estado', 'celular_encargado'
    ]
    
    for campo in campos_actualizables:
        if campo in data:
            setattr(incidente, campo, data[campo])
    
    # Actualizar timestamp
    incidente.updated_at = datetime.utcnow()
    incidente.synced = True

