from flask import Flask, request, jsonify, send_from_directory
import psycopg2
import time

app = Flask(__name__)

# 🔌 Conexión a PostgreSQL (con espera)
def get_conn():
    for i in range(10):
        try:
            conn = psycopg2.connect(
                host="db",
                database="tareasdb",
                user="postgres",
                password="postgres"
            )
            print("Conectado a PostgreSQL ✅")
            return conn
        except Exception as e:
            print("Esperando a PostgreSQL... ⏳")
            time.sleep(2)
    raise Exception("No se pudo conectar a la base de datos ❌")

# 🧱 Crear tabla si no existe
def init_db():
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS tareas (
            id SERIAL PRIMARY KEY,
            titulo TEXT
        )
    """)
    conn.commit()
    cur.close()
    conn.close()

# Ejecutar al iniciar
init_db()

# 🏠 Página principal (frontend)
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

# 📄 Servir archivos estáticos (CSS y JS)
@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory('.', filename)

# 🔐 LOGIN (simulado - acepta cualquier usuario)
@app.route('/login', methods=['POST'])
def login():
    data = request.json

    if not data or not data.get("user") or not data.get("password"):
        return jsonify({"error": "No se enviaron datos completos"}), 400

    user = data.get("user")
    return jsonify({"mensaje": "Login exitoso", "user": user})

# ➕ CREATE (Alta de tarea)
@app.route('/tareas', methods=['POST'])
def crear_tarea():
    data = request.json

    if not data or "titulo" not in data:
        return jsonify({"error": "Falta el título"}), 400

    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO tareas (titulo) VALUES (%s)",
        (data['titulo'],)
    )
    conn.commit()
    cur.close()
    conn.close()

    return jsonify({"mensaje": "Tarea creada correctamente"})

# 📋 READ (Consulta de tareas)
@app.route('/tareas', methods=['GET'])
def obtener_tareas():
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT * FROM tareas")
    tareas = cur.fetchall()
    cur.close()
    conn.close()

    return jsonify(tareas)

# ✏️ UPDATE (Modificar tarea)
@app.route('/tareas/<int:id>', methods=['PUT'])
def actualizar_tarea(id):
    data = request.json
    if not data or "titulo" not in data:
        return jsonify({"error": "Falta el nuevo título"}), 400

    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "UPDATE tareas SET titulo = %s WHERE id = %s",
        (data['titulo'], id)
    )
    conn.commit()
    cur.close()
    conn.close()

    return jsonify({"mensaje": "Tarea actualizada correctamente"})

# ❌ DELETE (Borrar tarea)
@app.route('/tareas/<int:id>', methods=['DELETE'])
def eliminar_tarea(id):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM tareas WHERE id = %s", (id,))
    conn.commit()
    cur.close()
    conn.close()

    return jsonify({"mensaje": "Tarea eliminada correctamente"})
# 🚀 Ejecutar servidor
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)