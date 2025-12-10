from pymongo import MongoClient
import os
from dotenv import load_dotenv

load_dotenv()
client = MongoClient(os.getenv('MONGO_URI', 'mongodb://localhost:27017/'))
db = client['gestion_tickets_lyg']

# Usuarios con contraseñas SEGURAS (Cumplen: Mayúscula + Min 6 caracteres)
usuarios_seguros = [
    {
        "nombre": "Rodrigo",
        "password": "Admin123",  # <--- Cumple la norma
        "rol": "admin"
    },
    {
        "nombre": "Juan",
        "password": "Tecnico123", # <--- Cumple la norma
        "rol": "tecnico"
    },
    {
        "nombre": "CocaCola",
        "password": "Cliente123", # <--- Cumple la norma
        "rol": "cliente"
    }
]

# 1. Borramos los usuarios viejos (los de claves débiles)
db.usuarios.delete_many({})

# 2. Creamos los nuevos
db.usuarios.insert_many(usuarios_seguros)

print("✅ ¡Base de datos actualizada!")
print("nuevas credenciales seguras creadas.")