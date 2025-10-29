from datetime import datetime
import re

def validar_dni(dni):
    """Validar formato de DNI peruano (8 dígitos)"""
    if not dni:
        return True  # DNI es opcional
    
    dni_str = str(dni)
    return len(dni_str) == 8 and dni_str.isdigit()

def validar_celular(celular):
    """Validar formato de celular peruano (9 dígitos, empieza con 9)"""
    if not celular:
        return True  # Celular es opcional
    
    celular_str = str(celular).strip()
    return len(celular_str) == 9 and celular_str.startswith('9')

def validar_fecha(fecha_str):
    """Validar formato de fecha ISO (YYYY-MM-DD)"""
    try:
        datetime.fromisoformat(fecha_str)
        return True
    except (ValueError, TypeError):
        return False

def validar_incidente(data):
    """
    Validar datos de un incidente antes de guardar
    Retorna (es_valido: bool, errores: list)
    """
    errores = []
    
    # Campos requeridos
    if not data.get('descripcion_incidente'):
        errores.append('La descripción del incidente es requerida')
    
    if not data.get('fecha_incidente'):
        errores.append('La fecha del incidente es requerida')
    else:
        if not validar_fecha(data['fecha_incidente']):
            errores.append('Formato de fecha inválido')
    
    # Validar DNI si está presente
    if data.get('dni') and not validar_dni(data['dni']):
        errores.append('DNI debe tener 8 dígitos')
    
    # Validar celular si está presente
    if data.get('celular_encargado') and not validar_celular(data['celular_encargado']):
        errores.append('Celular debe tener 9 dígitos y empezar con 9')
    
    # Validar prioridad
    prioridades_validas = ['Baja', 'Media', 'Alta']
    if data.get('prioridad') and data['prioridad'] not in prioridades_validas:
        errores.append(f'Prioridad debe ser una de: {", ".join(prioridades_validas)}')
    
    # Validar tipo de incidente
    tipos_validos = ['Internet', 'Software', 'Hardware', 'Otro']
    if data.get('tipo_incidente') and data['tipo_incidente'] not in tipos_validos:
        errores.append(f'Tipo de incidente debe ser uno de: {", ".join(tipos_validos)}')
    
    return len(errores) == 0, errores

def sanitizar_texto(texto):
    """Limpiar texto de caracteres especiales peligrosos"""
    if not texto:
        return texto
    
    # Remover scripts y tags HTML básicos
    texto_limpio = re.sub(r'<script.*?</script>', '', texto, flags=re.DOTALL | re.IGNORECASE)
    texto_limpio = re.sub(r'<.*?>', '', texto_limpio)
    
    return texto_limpio.strip()
