from flask import Flask, jsonify, request, send_file
from pymongo import MongoClient
from bson.objectid import ObjectId
from flask_cors import CORS
import os
from dotenv import load_dotenv
from datetime import datetime  # Para manejar fechas y horas
import pandas as pd            # Para Excel
from io import BytesIO         # Para manejar archivos en memoria
from reportlab.lib.pagesizes import letter # Para PDF
from reportlab.pdfgen import canvas
from reportlab.lib import colors
import re

# Cargar variables de entorno
load_dotenv()

app = Flask(__name__)
CORS(app) # Habilita conexiones desde React

# Conexión a MongoDB
mongo_uri = os.getenv('MONGO_URI', 'mongodb://localhost:27017/')
client = MongoClient(mongo_uri)
db = client['gestion_tickets_lyg']

# ==========================================
# RUTAS DE USUARIOS Y LOGIN
# ==========================================

@app.route('/api/login', methods=['POST'])
def login():
    datos = request.json
    # Buscamos usuario y contraseña (texto plano para este prototipo)
    usuario = db.usuarios.find_one({
        "nombre": datos.get('usuario'), 
        "password": datos.get('password')
    })
    
    if usuario:
        return jsonify({
            "exito": True, 
            "usuario": {
                "nombre": usuario['nombre'], 
                "rol": usuario['rol']
            }
        })
    return jsonify({"exito": False, "mensaje": "Credenciales incorrectas"}), 401

@app.route('/api/usuarios', methods=['POST'])
def crear_usuario():
    datos = request.json
    nombre = datos.get('nombre')
    password = datos.get('password')
    rol = datos.get('rol')

    # 1. Validar que vengan los datos
    if not nombre or not password or not rol:
        return jsonify({"exito": False, "mensaje": "Faltan datos"}), 400

    # --- NUEVAS VALIDACIONES DE SEGURIDAD ---
    if len(password) < 6:
        return jsonify({"exito": False, "mensaje": "La contraseña debe tener mínimo 6 caracteres"}), 400

    if not re.search(r"[A-Z]", password):
        return jsonify({"exito": False, "mensaje": "La contraseña debe tener al menos una Mayúscula"}), 400
    # ----------------------------------------

    # 2. Verificar si ya existe
    if db.usuarios.find_one({"nombre": nombre}):
        return jsonify({"exito": False, "mensaje": "El usuario ya existe"}), 400

    # 3. Crear usuario
    nuevo_usuario = {
        "nombre": nombre,
        "password": password,
        "rol": rol
    }
    db.usuarios.insert_one(nuevo_usuario)

    return jsonify({"exito": True, "mensaje": "Usuario creado exitosamente"})

# ==========================================
# RUTAS DE TICKETS (CRUD + FECHAS)
# ==========================================

@app.route('/api/tickets', methods=['GET'])
def obtener_tickets():
    tickets = []
    # Ordenamos por fecha de creación descendente (lo más nuevo arriba)
    for doc in db.tickets.find().sort("fecha_creacion", -1):
        doc['_id'] = str(doc['_id'])
        tickets.append(doc)
    return jsonify(tickets)

@app.route('/api/tickets', methods=['POST'])
def crear_ticket():
    datos = request.json
    nuevo_ticket = {
        "titulo": datos.get('titulo'),
        "descripcion": datos.get('descripcion'),
        "prioridad": datos.get('prioridad', 'media'),
        "estado": "abierto",
        "usuario": datos.get('usuario', 'anonimo'),
        "notas": [],
        # Guardamos la fecha y hora exacta de creación
        "fecha_creacion": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "fecha_cierre": None 
    }
    resultado = db.tickets.insert_one(nuevo_ticket)
    return jsonify({"mensaje": "Ticket creado", "id": str(resultado.inserted_id)})

@app.route('/api/tickets/<id>', methods=['PUT'])
def actualizar_ticket(id):
    datos = request.json
    
    cambios = {
        'estado': datos.get('estado'),
        'reporte_final': datos.get('reporte_final')
    }
    
    # Si el estado cambia a 'resuelto', guardamos la fecha de cierre
    if datos.get('estado') == 'resuelto':
        cambios['fecha_cierre'] = datetime.now().strftime("%Y-%m-%d %H:%M")

    # Eliminamos claves con valor None para no borrar datos accidentalmente
    cambios = {k: v for k, v in cambios.items() if v is not None}
    
    db.tickets.update_one({'_id': ObjectId(id)}, {'$set': cambios})
    return jsonify({"mensaje": "Ticket actualizado"})

@app.route('/api/tickets/<id>', methods=['DELETE'])
def eliminar_ticket(id):
    db.tickets.delete_one({'_id': ObjectId(id)})
    return jsonify({"mensaje": "Ticket eliminado"})

# ==========================================
# RUTAS DE DETALLES (NOTAS Y MÁQUINAS)
# ==========================================

# --- RUTA MEJORADA: AGREGAR AL HISTORIAL ---
@app.route('/api/tickets/<id>/notas', methods=['POST'])
def agregar_nota(id):
    data = request.json
    
    # Creamos un objeto estructurado con fecha automática
    nueva_entrada = {
        "usuario": data.get('usuario', 'Anónimo'),
        "mensaje": data.get('nota'),
        "fecha": datetime.now().strftime("%d-%m %H:%M"), # Ej: 10-12 14:30
        "tipo": "comentario"
    }
    
    # Guardamos en una lista nueva llamada 'historial'
    db.tickets.update_one(
        {'_id': ObjectId(id)}, 
        {'$push': {'historial': nueva_entrada}}
    )
    return jsonify({"mensaje": "Historial actualizado"})

@app.route('/api/maquinas', methods=['GET'])
def obtener_maquinas():
    maquinas = []
    for doc in db.maquinas.find():
        doc['_id'] = str(doc['_id'])
        maquinas.append(doc)
    return jsonify(maquinas)

# --- RUTAS PARA GESTIÓN DE MÁQUINAS (ADMIN) ---

@app.route('/api/maquinas', methods=['POST'])
def crear_maquina():
    datos = request.json
    # Validamos datos mínimos
    if not datos.get('codigo') or not datos.get('modelo'):
        return jsonify({"mensaje": "Faltan datos"}), 400
    
    db.maquinas.insert_one(datos)
    return jsonify({"mensaje": "Máquina agregada exitosamente"})

@app.route('/api/maquinas/<id>', methods=['DELETE'])
def eliminar_maquina(id):
    db.maquinas.delete_one({'_id': ObjectId(id)})
    return jsonify({"mensaje": "Máquina eliminada"})

# ==========================================
# RUTAS DE REPORTES (EXCEL Y PDF)
# ==========================================

@app.route('/api/reporte/excel', methods=['GET'])
def exportar_excel():
    cliente = request.args.get('cliente')
    filtro = {'usuario': cliente} if cliente and cliente != "todos" else {}
    
    tickets = list(db.tickets.find(filtro))
    datos_excel = []

    for t in tickets:
        rep = t.get('reporte_final', {})
        datos_excel.append({
            "ID Ticket": str(t['_id']),
            "Fecha Creación": t.get('fecha_creacion', '-'),
            "Fecha Cierre": t.get('fecha_cierre', 'Pendiente'),
            "Cliente": t.get('usuario', 'Anónimo'),
            "Máquina": t.get('titulo', ''),
            "Falla Reportada": t.get('descripcion', ''),
            "Prioridad": t.get('prioridad', ''),
            "Estado Actual": t.get('estado', ''),
            "Técnico Responsable": rep.get('tecnico', '-'),
            "Conclusión Técnica": rep.get('conclusion', '-'),
            "Repuestos Utilizados": rep.get('repuestos_usados', '-'),
            "Observación": rep.get('observacion', '-')
        })

    # Crear el archivo Excel en memoria
    df = pd.DataFrame(datos_excel)
    output = BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Reporte LyG')
    
    output.seek(0)
    
    nombre_archivo = f"Reporte_{cliente if cliente else 'General'}.xlsx"
    return send_file(output, download_name=nombre_archivo, as_attachment=True)

@app.route('/api/reporte/pdf', methods=['GET'])
def exportar_pdf():
    cliente = request.args.get('cliente')
    filtro = {'usuario': cliente} if cliente and cliente != "todos" else {}
    tickets = list(db.tickets.find(filtro))

    # Configuración inicial del PDF
    buffer = BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    y = height - 50 # Posición vertical inicial (arriba)

    # Título del PDF
    p.setFont("Helvetica-Bold", 16)
    titulo = f"Reporte de Gestión LyG - {cliente if cliente and cliente != 'todos' else 'General'}"
    p.drawString(50, y, titulo)
    y -= 30
    
    p.setFont("Helvetica", 10)
    p.drawString(50, y, f"Fecha de emisión: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
    y -= 40

    # Iterar sobre los tickets
    for t in tickets:
        # Si se acaba la hoja, crear nueva página
        if y < 120: 
            p.showPage()
            y = height - 50
            p.setFont("Helvetica", 10)

        # Dibujar línea separadora
        p.setStrokeColor(colors.grey)
        p.line(50, y, width-50, y)
        y -= 20
        
        # Datos del Ticket
        p.setFont("Helvetica-Bold", 12)
        estado_icon = "✅" if t.get('estado') == 'resuelto' else "⚠️"
        p.drawString(50, y, f"{estado_icon} {t.get('titulo')} [{t.get('estado').upper()}]")
        
        # Fechas a la derecha
        p.setFont("Helvetica", 9)
        p.drawRightString(width-50, y, f"Creado: {t.get('fecha_creacion', '-')}")
        if t.get('fecha_cierre'):
            y -= 12
            p.drawRightString(width-50, y, f"Cerrado: {t.get('fecha_cierre')}")
        
        y -= 20
        p.setFont("Helvetica", 10)
        p.drawString(50, y, f"Cliente: {t.get('usuario')} | Prioridad: {t.get('prioridad').upper()}")
        y -= 15
        p.drawString(50, y, f"Falla: {t.get('descripcion')[:90]}...") # Cortamos texto muy largo
        
        # Datos Técnicos (si existen)
        rep = t.get('reporte_final')
        if rep:
            y -= 20
            p.setFillColor(colors.darkblue)
            p.setFont("Helvetica-Oblique", 9)
            p.drawString(70, y, f"» Técnico: {rep.get('tecnico')} | Conclusión: {rep.get('conclusion')}")
            y -= 12
            p.drawString(70, y, f"» Repuestos: {rep.get('repuestos_usados')}")
            y -= 12
            p.drawString(70, y, f"» Obs: {rep.get('observacion')[:100]}")
            p.setFillColor(colors.black)
            p.setFont("Helvetica", 10)
        
        y -= 30 # Espacio antes del siguiente ticket

    p.save()
    buffer.seek(0)
    
    nombre_archivo = f"Reporte_{cliente if cliente else 'General'}.pdf"
    return send_file(buffer, download_name=nombre_archivo, as_attachment=True, mimetype='application/pdf')

if __name__ == '__main__':
    app.run(debug=True, port=5000)