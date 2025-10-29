"""
Script para inicializar la base de datos con datos de ejemplo
Ejecutar con: python init_db.py
"""

from app import create_app, db
from models import Usuario, PersonalTecnico, Incidente
from datetime import datetime, date, time

def init_database():
    """Inicializar base de datos con datos de ejemplo"""
    
    app = create_app()
    
    with app.app_context():
        # Eliminar tablas existentes y recrear
        print("Eliminando tablas existentes...")
        db.drop_all()
        
        print("Creando tablas nuevas...")
        db.create_all()
        
        # Crear usuarios de ejemplo
        print("\nCreando usuarios...")
        usuarios = [
            Usuario(codigo='1040101', nombre='Genaro Quispe Chura', dni='1321312', 
                   oficina='EPA', celular='955600526'),
            Usuario(codigo='70463182', nombre='Melissa Bravo Montesinos', dni='70463182',
                   oficina='Comision Permanente de Fiscalizacion', celular=''),
            Usuario(codigo='1140104', nombre='Wiliam Cutipa Quispe', dni='41291825',
                   oficina='Biblioteca Especializada F.CC.BB.', celular='976248872')
        ]
        
        for usuario in usuarios:
            db.session.add(usuario)
        
        # Crear personal técnico
        print("Creando personal técnico...")
        personal = [
            PersonalTecnico(nombre='Lizbeth Cecilia Apaza Quispe', 
                          email='lizbeth@unap.edu.pe', especialidad='Redes'),
            PersonalTecnico(nombre='Ilma Magda Mamani Mamani',
                          email='ilma@unap.edu.pe', especialidad='Software'),
            PersonalTecnico(nombre='Rigoberto Aquisi Accha',
                          email='rigoberto@unap.edu.pe', especialidad='Hardware')
        ]
        
        for p in personal:
            db.session.add(p)
        
        db.session.commit()
        
        # Crear incidentes de ejemplo (uno por uno para evitar conflictos)
        print("Creando incidentes de ejemplo...")
        
        # Incidente 1
        inc1 = Incidente(
            fecha_incidente=date(2025, 9, 22),
            hora=time(10, 20),
            codigo_trabajador='1040101',
            dni='1321312',
            nombre_usuario='Genaro Quispe Chura',
            oficina='EPA',
            sede='C.U.',
            tipo_incidente='Software',
            descripcion_incidente='Falla de Conexion a Internet por cable',
            personal_asignado_nombres='Lizbeth Cecilia Apaza Quispe, Ilma Magda Mamani Mamani, Rigoberto Aquisi Accha',
            prioridad='Baja',
            detalle_solucion='Se verifico la conexion a Internet, falta instalacion de UPS en los laboratorios por tanto la conectividad solo es mediante WIFI.',
            celular_encargado='955600526',
            
        )
        db.session.add(inc1)
        db.session.commit()
        print(f"  ✓ Incidente N° {inc1.n_atencion} creado")
        
        # Incidente 2
        inc2 = Incidente(
            fecha_incidente=date(2025, 10, 10),
            hora=time(10, 0),
            codigo_trabajador='70463182',
            nombre_usuario='Melissa Bravo Montesinos',
            oficina='Comision Permanente de Fiscalizacion',
            sede='C.U.',
            tipo_incidente='Hardware',
            descripcion_incidente='Habilitacion de un punto de Internet donde no se reconocia la VLAN',
            personal_asignado_nombres='Rigoberto Aquisi Accha, Lizbeth Cecilia Apaza Quispe',
            prioridad='Media',
            detalle_solucion='Se realizo la revision correcta y la habilitacion de la VLAN',
            
        )
        db.session.add(inc2)
        db.session.commit()
        print(f"  ✓ Incidente N° {inc2.n_atencion} creado")
        
        # Incidente 3
        inc3 = Incidente(
            fecha_incidente=date(2025, 10, 16),
            hora=time(10, 45),
            codigo_trabajador='1140104',
            dni='41291825',
            nombre_usuario='Wiliam Cutipa Quispe',
            oficina='Biblioteca Especializada F.CC.BB.',
            sede='C.U.',
            tipo_incidente='Hardware',
            descripcion_incidente='Habilitacion de Internet, Falla de perdida de paquetes, PC de biblioteca sin configuracion IP estatica',
            personal_asignado_nombres='Rigoberto Aquisi Accha, Lizbeth Cecilia Apaza Quispe',
            prioridad='Media',
            detalle_solucion='Se realizo la configuracion de IP estatica, Revision de gabinete, depuracion',
            observaciones='',
            celular_encargado='976248872',
           
        )
        db.session.add(inc3)
        db.session.commit()
        print(f"  ✓ Incidente N° {inc3.n_atencion} creado")
        
        print("\n✅ Base de datos inicializada exitosamente!")
        print(f"- {len(usuarios)} usuarios creados")
        print(f"- {len(personal)} técnicos creados")
        print("- 3 incidentes de ejemplo creados")

if __name__ == '__main__':
    init_database()
