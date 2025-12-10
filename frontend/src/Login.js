import React, { useState } from 'react';

function Login({ alIngresar }) {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const manejarSubmit = (e) => {
    e.preventDefault();
    setError(''); // Limpiar errores previos

    if (!usuario || !password) return setError("Por favor completa ambos campos");
    
    // --- CONEXIÓN REAL AL BACKEND ---
    fetch('http://127.0.0.1:5000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: usuario, password: password })
    })
    .then(res => {
      if (!res.ok) throw new Error("Credenciales inválidas");
      return res.json();
    })
    .then(data => {
      if (data.exito) {
        // Si el backend dice OK, entramos con el rol que viene de la DB
        alIngresar(data.usuario);
      }
    })
    .catch(err => {
      setError("❌ Usuario o contraseña incorrectos");
    });
  };

  return (
    <div style={estiloFondo}>
      <div style={estiloTarjeta}>
        <h2 style={{color: '#333', marginTop: 0}}>🔐 Acceso LyG</h2>
        <p style={{color: '#666', marginBottom: '20px', fontSize: '14px'}}>
          Sistema de Gestión de Incidencias
        </p>
        
        <form onSubmit={manejarSubmit} style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
          
          {/* Campo Usuario */}
          <div style={{textAlign: 'left'}}>
            <label style={{fontSize: '12px', fontWeight: 'bold', color: '#555'}}>Usuario:</label>
            <input 
              type="text" 
              placeholder="Ingrese su usuario" 
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* Campo Password (NUEVO) */}
          <div style={{textAlign: 'left'}}>
            <label style={{fontSize: '12px', fontWeight: 'bold', color: '#555'}}>Contraseña:</label>
            <input 
              type="password" 
              placeholder="Ingrese su clave" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* Mensaje de Error */}
          {error && <div style={{color: 'red', fontSize: '14px', fontWeight: 'bold'}}>{error}</div>}

          <button type="submit" style={botonStyle}>Iniciar Sesión</button>
        </form>
      </div>
    </div>
  );
}

// --- ESTILOS VISUALES ---
const estiloFondo = {
  height: '100vh',
  width: '100vw',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  backgroundColor: '#20232a', 
  position: 'absolute',
  top: 0,
  left: 0
};

const estiloTarjeta = {
  backgroundColor: 'white',
  padding: '40px',
  borderRadius: '12px',
  width: '100%',
  maxWidth: '350px',
  textAlign: 'center',
  boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
};

const inputStyle = {
  width: '100%',
  padding: '12px',
  marginTop: '5px',
  borderRadius: '6px',
  border: '1px solid #ccc',
  fontSize: '16px',
  boxSizing: 'border-box'
};

const botonStyle = {
  padding: '12px',
  backgroundColor: '#0984e3',
  color: 'white',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  fontWeight: 'bold',
  fontSize: '16px',
  marginTop: '10px',
  transition: 'background-color 0.2s'
};

export default Login;