from app import create_app, db
from models import PersonalTecnico

LISTA_PERSONAL = [
    "Rigoberto Aquisi Accha",
    "Rodrigo Favio Castillo Barrionuevo",
    "David Huichi Calderon",
    "Lizbeth Cecilia Apaza Quispe",
    "Ilma Magda Mamani Mamani",
    "Lisbet Yamira Quenta Anco",
    "Nelyda Ayde Condori Condori",
    "Rosmery Luna Turpo"
]

def inicializar_personal():
    """Inicializar la lista de personal técnico en la base de datos"""
    app = create_app()
    
    with app.app_context():
        print("🚀 Inicializando personal técnico...")
        
        # Verificar si ya existen
        count_existente = PersonalTecnico.query.count()
        
        if count_existente > 0:
            print(f"⚠️ Ya existen {count_existente} practicantes en la base de datos")
            respuesta = input("¿Deseas agregar de todas formas? (s/n): ")
            if respuesta.lower() != 's':
                print("❌ Operación cancelada")
                return
        
        # Agregar personal
        agregados = 0
        for nombre in LISTA_PERSONAL:
            # Verificar si ya existe
            existe = PersonalTecnico.query.filter_by(nombre=nombre).first()
            
            if not existe:
                nuevo_personal = PersonalTecnico(
                    nombre=nombre,
                    email=None,
                    especialidad="Practicante OTI",
                    activo=True
                )
                db.session.add(nuevo_personal)
                agregados += 1
                print(f"  ✅ Agregado: {nombre}")
            else:
                print(f"  ⏭️  Ya existe: {nombre}")
        
        db.session.commit()
        
        print(f"\n✅ Proceso completado: {agregados} practicantes agregados")
        print(f"📊 Total en la base de datos: {PersonalTecnico.query.count()}")

if __name__ == '__main__':
    inicializar_personal()
