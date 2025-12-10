from pymongo import MongoClient
import os
from dotenv import load_dotenv

load_dotenv()
client = MongoClient(os.getenv('MONGO_URI', 'mongodb://localhost:27017/'))
db = client['gestion_tickets_lyg']

maquinas_falsas = [
    {"codigo": "PM-2024-001", "modelo": "Coca-Cola Freestyle 9000", "ubicacion": "Cine Hoyts La Reina"},
    {"codigo": "PM-2024-002", "modelo": "Dispensadora Clásica 4 Válvulas", "ubicacion": "McDonalds Parque Arauco"},
    {"codigo": "PM-2024-003", "modelo": "Fanta Frozen Machine", "ubicacion": "Fantasilandia - Zona Kids"},
    {"codigo": "PM-2024-004", "modelo": "Post-Mix BarGun", "ubicacion": "Bar The Clinic"},
    {"codigo": "PM-2024-005", "modelo": "Vending Machine Lata", "ubicacion": "Metro Baquedano"}
]

db.maquinas.delete_many({}) # Limpiar anterior
db.maquinas.insert_many(maquinas_falsas)

print("✅ ¡5 Máquinas insertadas en el inventario!")