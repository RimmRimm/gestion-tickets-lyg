from pymongo import MongoClient
import os
from dotenv import load_dotenv

# Cargar configuración
load_dotenv()

# Conectar a MongoDB
mongo_uri = os.getenv('MONGO_URI', 'mongodb://localhost:27017/')
client = MongoClient(mongo_uri)
db = client['gestion_tickets_lyg']

# Datos de prueba
tickets_falsos = [
    {
        "titulo": "Dispensadora no enfría",
        "descripcion": "La máquina PM-2024-001 está entregando bebida a temperatura ambiente.",
        "prioridad": "alta",
        "estado": "abierto",
        "usuario": "Juan Técnico"
    },
    {
        "titulo": "Fuga de jarabe",
        "descripcion": "Se detecta mancha pegajosa bajo la unidad en el casino.",
        "prioridad": "media",
        "estado": "en_progreso",
        "usuario": "María Cliente"
    },
    {
        "titulo": "Pantalla apagada",
        "descripcion": "El display de la máquina no enciende, pero sí dispensa.",
        "prioridad": "baja",
        "estado": "resuelto",
        "usuario": "Admin"
    }
]

# Borrar datos viejos (para no duplicar) e insertar nuevos
db.tickets.delete_many({}) 
db.tickets.insert_many(tickets_falsos)

print("✅ ¡Datos insertados correctamente! Ahora tienes 3 tickets en la base de datos.")