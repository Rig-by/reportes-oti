from reportlab.lib.pagesizes import letter
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas
from io import BytesIO
from datetime import datetime

def generar_pdf_incidente(incidente):
    """
    Generar PDF del formulario de incidente
    Retorna un objeto BytesIO con el PDF
    """
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    # Márgenes
    ml = 1.5 * cm  # margen izquierdo
    mr = width - 1.5 * cm  # margen derecho
    y = height - 2 * cm
    
    # ==================== CABECERA ====================
    c.rect(ml, 2 * cm, mr - ml, height - 4 * cm, stroke=1, fill=0)
    
    # Logo/Texto izquierda
    c.setFont('Helvetica-Bold', 8)
    c.drawString(ml + 0.3 * cm, y, 'FACULTAD')
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'DE')
    c.drawString(ml + 0.3 * cm, y - 0.6 * cm, 'TECNOLOGÍA')
    c.drawString(ml + 0.3 * cm, y - 0.9 * cm, 'INFORMÁTICA')
    
    # Título centro
    c.setFont('Helvetica-Bold', 11)
    c.drawCentredString(width / 2, y - 0.3 * cm, 'FORMATO REGISTRO DE INCIDENTES')
    
    # Modelo derecha
    c.setFont('Helvetica', 9)
    c.drawRightString(mr - 0.3 * cm, y - 0.3 * cm, 'MODELO V.02')
    
    y -= 1.5 * cm
    c.line(ml, y, mr, y)
    y -= 0.5 * cm
    
    # ==================== N° ATENCIÓN, FECHA, HORA ====================
    c.line(ml + 5 * cm, y, ml + 5 * cm, y + 1 * cm)
    c.line(ml + 11 * cm, y, ml + 11 * cm, y + 1 * cm)
    
    c.setFont('Helvetica-Bold', 8)
    c.drawString(ml + 0.3 * cm, y + 0.5 * cm, 'N° ATENCIÓN')
    c.drawString(ml + 5.3 * cm, y + 0.5 * cm, 'FECHA DEL INCIDENTE')
    c.drawString(ml + 11.3 * cm, y + 0.5 * cm, 'HORA')
    
    c.setFont('Helvetica', 10)
    c.drawString(ml + 0.3 * cm, y + 0.1 * cm, str(incidente.n_atencion))
    c.drawString(ml + 5.3 * cm, y + 0.1 * cm, incidente.fecha_incidente.strftime('%d/%m/%Y'))
    c.drawString(ml + 11.3 * cm, y + 0.1 * cm, incidente.hora.strftime('%H:%M'))
    
    c.line(ml, y, mr, y)
    y -= 0.5 * cm
    
    # ==================== DATOS DEL USUARIO ====================
    c.setFont('Helvetica-Bold', 8)
    c.rect(ml, y - 0.4 * cm, mr - ml, 0.4 * cm, fill=0)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'DATOS DEL USUARIO')
    y -= 0.4 * cm
    
    # Filas de datos
    c.setFont('Helvetica', 8)
    
    # Código y DNI
    c.line(ml, y - 0.5 * cm, mr, y - 0.5 * cm)
    c.line(ml + 11 * cm, y, ml + 11 * cm, y - 0.5 * cm)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'CÓDIGO DEL TRABAJADOR')
    c.drawString(ml + 6 * cm, y - 0.3 * cm, incidente.codigo_trabajador or '')
    c.drawString(ml + 11.3 * cm, y - 0.3 * cm, 'DNI:')
    c.drawString(ml + 13 * cm, y - 0.3 * cm, incidente.dni or '')
    y -= 0.5 * cm
    
    # Nombre
    c.line(ml, y - 0.5 * cm, mr, y - 0.5 * cm)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'NOMBRE DE USUARIO')
    c.drawString(ml + 6 * cm, y - 0.3 * cm, incidente.nombre_usuario or '')
    y -= 0.5 * cm
    
    # Oficina
    c.line(ml, y - 0.5 * cm, mr, y - 0.5 * cm)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'OFICINA')
    c.drawString(ml + 6 * cm, y - 0.3 * cm, incidente.oficina or '')
    y -= 0.5 * cm
    
    # Sede
    c.line(ml, y - 0.5 * cm, mr, y - 0.5 * cm)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'SEDE')
    c.drawString(ml + 6 * cm, y - 0.3 * cm, incidente.sede or '')
    y -= 0.5 * cm
    
    # ==================== INFORMACIÓN DEL INCIDENTE ====================
    c.line(ml, y - 0.4 * cm, mr, y - 0.4 * cm)
    c.setFont('Helvetica-Bold', 8)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'INFORMACIÓN CON RESPECTO AL INCIDENTE')
    y -= 0.4 * cm
    
    c.line(ml + 4 * cm, y, ml + 4 * cm, y - 2 * cm)
    
    c.setFont('Helvetica', 8)
    c.drawString(ml + 0.3 * cm, y - 0.4 * cm, f'TIPO: {incidente.tipo_incidente or "No especificado"}')
    
    # Descripción
    c.setFont('Helvetica-Bold', 7)
    c.drawString(ml + 4.3 * cm, y - 0.3 * cm, 'Descripción:')
    c.setFont('Helvetica', 8)
    
    # Dividir descripción en líneas
    descripcion = incidente.descripcion_incidente or ''
    max_ancho = 70
    lineas_desc = [descripcion[i:i+max_ancho] for i in range(0, len(descripcion), max_ancho)]
    y_desc = y - 0.7 * cm
    for linea in lineas_desc[:3]:  # Máximo 3 líneas
        c.drawString(ml + 4.3 * cm, y_desc, linea)
        y_desc -= 0.3 * cm
    
    c.line(ml, y - 2 * cm, mr, y - 2 * cm)
    y -= 2 * cm
    
    # ==================== PERSONAL ASIGNADO ====================
    c.line(ml, y - 0.4 * cm, mr, y - 0.4 * cm)
    c.setFont('Helvetica-Bold', 8)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'DATOS DEL PERSONAL ASIGNADO')
    y -= 0.4 * cm
    
    c.line(ml, y - 0.5 * cm, mr, y - 0.5 * cm)
    c.setFont('Helvetica', 8)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'PERSONAL ASIGNADO')
    c.drawString(ml + 6 * cm, y - 0.3 * cm, incidente.personal_asignado_nombres or '')
    y -= 0.5 * cm
    
    # Prioridad
    c.line(ml, y - 0.5 * cm, mr, y - 0.5 * cm)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, f'PRIORIDAD: {incidente.prioridad or "Media"}')
    y -= 0.5 * cm
    
    # ==================== DATOS DE RESOLUCIÓN ====================
    c.line(ml, y - 0.4 * cm, mr, y - 0.4 * cm)
    c.setFont('Helvetica-Bold', 8)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'DATOS DE RESOLUCIÓN')
    y -= 0.4 * cm
    
    c.line(width / 2, y, width / 2, y - 3 * cm)
    
    # Solución
    c.setFont('Helvetica-Bold', 7)
    c.drawString(ml + 0.3 * cm, y - 0.3 * cm, 'Detalle de solución:')
    c.setFont('Helvetica', 8)
    
    solucion = incidente.detalle_solucion or 'Pendiente'
    lineas_sol = [solucion[i:i+50] for i in range(0, len(solucion), 50)]
    y_sol = y - 0.7 * cm
    for linea in lineas_sol[:4]:
        c.drawString(ml + 0.3 * cm, y_sol, linea)
        y_sol -= 0.3 * cm
    
    c.rect(ml, y - 3 * cm, (mr - ml) / 2, 2.6 * cm)
    
    # Observaciones
    c.setFont('Helvetica-Bold', 7)
    c.drawString(width / 2 + 0.3 * cm, y - 0.3 * cm, 'Observaciones:')
    c.setFont('Helvetica', 8)
    
    observaciones = incidente.observaciones or 'Ninguna'
    lineas_obs = [observaciones[i:i+50] for i in range(0, len(observaciones), 50)]
    y_obs = y - 0.7 * cm
    for linea in lineas_obs[:4]:
        c.drawString(width / 2 + 0.3 * cm, y_obs, linea)
        y_obs -= 0.3 * cm
    
    c.rect(width / 2, y - 3 * cm, (mr - ml) / 2, 2.6 * cm)
    
    y -= 3 * cm
    
    # Firma
    c.line(width / 2 + 2 * cm, y - 0.5 * cm, mr - 1 * cm, y - 0.5 * cm)
    c.setFont('Helvetica', 7)
    c.drawCentredString(width / 2 + 4 * cm, y - 0.8 * cm, 'Firma del usuario')
    c.drawString(width / 2 + 0.3 * cm, y - 1.2 * cm, f'Celular: {incidente.celular_encargado or ""}')
    
    # Finalizar PDF
    c.showPage()
    c.save()
    
    buffer.seek(0)
    return buffer
