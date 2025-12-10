import React, { useEffect, useState } from 'react';
import './App.css'; 
import Login from './Login';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';

const LISTA_REPUESTOS = ["Bomba de jarabe", "Bomba de agua", "Manguera inenverg", "Codo", "Oring", "Valvula led"];
const LISTA_CONCLUSION = ["Equipo ok", "Vision preventiva", "Posible baja"];

function App() {
  const [usuarioSesion, setUsuarioSesion] = useState(null);
  
  // VISTAS: 'tickets' (defecto) o 'inventario' (nuevo)
  const [vistaActual, setVistaActual] = useState('tickets');

  const [tickets, setTickets] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  
  // Estados Tickets
  const [nuevoTicket, setNuevoTicket] = useState({ maquina: '', descripcion: '', prioridad: 'media' });
  const [nuevoComentario, setNuevoComentario] = useState({}); 
  const [idTicketEditando, setIdTicketEditando] = useState(null);
  const [cantidadRepuestos, setCantidadRepuestos] = useState(0);
  const [repuestosSeleccionados, setRepuestosSeleccionados] = useState({});
  const [conclusionFinal, setConclusionFinal] = useState('Equipo ok');
  const [observacionTecnica, setObservacionTecnica] = useState(''); 
  
  // Estados Admin
  const [filtroCliente, setFiltroCliente] = useState('todos');
  const [mostrarFormUsuario, setMostrarFormUsuario] = useState(false);
  const [nuevoUsuarioData, setNuevoUsuarioData] = useState({ nombre: '', password: '', rol: 'tecnico' });

  // NUEVO: Estados para Crear Máquina
  const [nuevaMaquina, setNuevaMaquina] = useState({ codigo: '', modelo: '', ubicacion: '' });

  useEffect(() => {
    if (usuarioSesion) {
      cargarTickets();
      cargarMaquinas();
      const intervalo = setInterval(cargarTickets, 5000); 
      return () => clearInterval(intervalo);
    }
  }, [usuarioSesion]);

  const cargarTickets = () => fetch('http://127.0.0.1:5000/api/tickets').then(res => res.json()).then(data => setTickets(data));
  const cargarMaquinas = () => fetch('http://127.0.0.1:5000/api/maquinas').then(res => res.json()).then(data => setMaquinas(data));

  const esAdmin = usuarioSesion?.rol === 'admin';
  const esTecnico = usuarioSesion?.rol === 'tecnico';
  const esCliente = usuarioSesion?.rol === 'cliente';

  const ticketsVisibles = esCliente 
    ? tickets.filter(t => t.usuario === usuarioSesion.nombre)
    : tickets;

  // --- CÁLCULOS GRÁFICOS ---
  const totalTickets = tickets.length;
  const resueltos = tickets.filter(t => t.estado === 'resuelto').length;
  const pendientes = totalTickets - resueltos;
  const datosEstado = [{ name: 'Resueltos', value: resueltos }, { name: 'Pendientes', value: pendientes }];
  const COLORES_ESTADO = ['#27ae60', '#f39c12'];
  const conteoPrioridad = { baja: 0, media: 0, alta: 0, critica: 0 };
  tickets.forEach(t => { if (conteoPrioridad[t.prioridad] !== undefined) conteoPrioridad[t.prioridad]++; });
  const datosPrioridad = [
    { name: 'Baja', cantidad: conteoPrioridad.baja }, { name: 'Media', cantidad: conteoPrioridad.media },
    { name: 'Alta', cantidad: conteoPrioridad.alta }, { name: 'Crítica', cantidad: conteoPrioridad.critica },
  ];

  // --- FUNCIONES ---

  const manejarEnvio = (e) => {
    e.preventDefault();
    if (!nuevoTicket.maquina) return alert("Selecciona una máquina");
    fetch('http://127.0.0.1:5000/api/tickets', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: `Falla en ${nuevoTicket.maquina}`, descripcion: nuevoTicket.descripcion, prioridad: nuevoTicket.prioridad, usuario: usuarioSesion.nombre })
    }).then(() => { cargarTickets(); setNuevoTicket({ maquina: '', descripcion: '', prioridad: 'media' }); alert("Ticket creado correctamente"); });
  };

  // --- NUEVA: CREAR MÁQUINA ---
  const crearMaquina = (e) => {
    e.preventDefault();
    if (!nuevaMaquina.codigo || !nuevaMaquina.modelo) return alert("Faltan datos de la máquina");
    fetch('http://127.0.0.1:5000/api/maquinas', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevaMaquina)
    }).then(() => { cargarMaquinas(); setNuevaMaquina({ codigo: '', modelo: '', ubicacion: '' }); alert("✅ Máquina agregada al inventario"); });
  };

  // --- NUEVA: ELIMINAR MÁQUINA ---
  const eliminarMaquina = (id) => {
    if(!window.confirm("¿Seguro que deseas dar de baja esta máquina?")) return;
    fetch(`http://127.0.0.1:5000/api/maquinas/${id}`, { method: 'DELETE' }).then(() => cargarMaquinas());
  };

  const enviarComentario = (id) => {
    const texto = nuevoComentario[id]; if (!texto) return;
    fetch(`http://127.0.0.1:5000/api/tickets/${id}/notas`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nota: texto, usuario: usuarioSesion.nombre })
    }).then(() => { cargarTickets(); setNuevoComentario({ ...nuevoComentario, [id]: '' }); });
  };

  const crearNuevoUsuario = (e) => {
    e.preventDefault();
    const { nombre, password } = nuevoUsuarioData;
    if (!nombre || !password) return alert("Faltan datos");
    if (password.length < 6) return alert("⚠️ Clave muy corta (mínimo 6)");
    if (!/[A-Z]/.test(password)) return alert("⚠️ Falta una mayúscula");

    fetch('http://127.0.0.1:5000/api/usuarios', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevoUsuarioData)
    }).then(res => res.json()).then(data => {
      if (data.exito) { alert("✅ Usuario creado: " + nombre); setNuevoUsuarioData({ nombre: '', password: '', rol: 'tecnico' }); setMostrarFormUsuario(false); } 
      else { alert("❌ Error: " + data.mensaje); }
    });
  };

  const eliminarTicket = (id) => { if(window.confirm("¿Borrar ticket?")) fetch(`http://127.0.0.1:5000/api/tickets/${id}`, { method: 'DELETE' }).then(() => cargarTickets()); };

  const guardarReporteYFinalizar = (id) => {
    const reporte = { tecnico: usuarioSesion.nombre, repuestos_usados: Object.values(repuestosSeleccionados).join(", ") || "Ninguno", conclusion: conclusionFinal, observacion: observacionTecnica || "Sin observaciones", fecha: new Date().toLocaleDateString() };
    fetch(`http://127.0.0.1:5000/api/tickets/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estado: 'resuelto', reporte_final: reporte }) }).then(() => { cargarTickets(); setIdTicketEditando(null); });
  };

  if (!usuarioSesion) return <Login alIngresar={(datos) => setUsuarioSesion(datos)} />;

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div className="logo-area"><h2>LyG SERVICE</h2><span style={{fontSize:'12px', color:'#777'}}>Solutions Partner</span></div>
        <div className="user-info"><div>Hola, <strong>{usuarioSesion.nombre}</strong></div><span className="user-role">{usuarioSesion.rol}</span></div>
        
        {/* MENÚ DE NAVEGACIÓN */}
        <div style={{display:'flex', flexDirection:'column', gap:'10px', marginBottom:'20px'}}>
          <button onClick={() => setVistaActual('tickets')} className={`btn ${vistaActual==='tickets' ? 'btn-primary' : ''}`} style={{justifyContent:'flex-start', background: vistaActual==='tickets'?'#e60012':'transparent', border:'1px solid #444'}}>📋 Tickets</button>
          {esAdmin && <button onClick={() => setVistaActual('inventario')} className={`btn ${vistaActual==='inventario' ? 'btn-primary' : ''}`} style={{justifyContent:'flex-start', background: vistaActual==='inventario'?'#e60012':'transparent', border:'1px solid #444'}}>⚙️ Inventario</button>}
        </div>

        <button onClick={() => setUsuarioSesion(null)} className="btn-logout">⏻ Cerrar Sesión</button>
        <div style={{marginTop: 'auto', fontSize: '11px', color: '#555', textAlign: 'center'}}>&copy; 2025 LyG System v4.0</div>
      </aside>

      <main className="main-content">
        <h1>{vistaActual === 'tickets' ? 'Tablero de Gestión' : 'Inventario de Máquinas'}</h1>

        {/* --- VISTA: INVENTARIO (Solo Admin) --- */}
        {vistaActual === 'inventario' && esAdmin && (
          <div>
            {/* Formulario Agregar Máquina */}
            <div className="form-section">
              <h3>⚙️ Registrar Nuevo Equipo</h3>
              <form onSubmit={crearMaquina} style={{display:'flex', gap:'10px', flexWrap:'wrap'}}>
                <input type="text" placeholder="Código (Ej: PM-2025)" style={{flex:1}} value={nuevaMaquina.codigo} onChange={e => setNuevaMaquina({...nuevaMaquina, codigo: e.target.value})} required />
                <input type="text" placeholder="Modelo" style={{flex:2}} value={nuevaMaquina.modelo} onChange={e => setNuevaMaquina({...nuevaMaquina, modelo: e.target.value})} required />
                <input type="text" placeholder="Ubicación" style={{flex:2}} value={nuevaMaquina.ubicacion} onChange={e => setNuevaMaquina({...nuevaMaquina, ubicacion: e.target.value})} required />
                <button type="submit" className="btn btn-success">➕ Agregar</button>
              </form>
            </div>

            {/* Lista de Máquinas */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(250px, 1fr))', gap:'20px'}}>
              {maquinas.map(maq => (
                <div key={maq._id} className="card" style={{borderLeft:'5px solid #3498db'}}>
                  <div style={{display:'flex', justifyContent:'space-between'}}>
                    <h4 style={{margin:0}}>{maq.codigo}</h4>
                    <button onClick={() => eliminarMaquina(maq._id)} style={{background:'transparent', border:'none', cursor:'pointer'}}>❌</button>
                  </div>
                  <p style={{margin:'10px 0', fontWeight:'bold', fontSize:'16px'}}>{maq.modelo}</p>
                  <p style={{color:'#666', fontSize:'14px'}}>📍 {maq.ubicacion}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- VISTA: TICKETS (La original) --- */}
        {vistaActual === 'tickets' && (
          <>
            {esAdmin && (
              <>
                <div className="admin-toolbar">
                  <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
                    <strong>📊 Admin:</strong>
                    <select value={filtroCliente} onChange={(e) => setFiltroCliente(e.target.value)} style={{padding:'8px', borderRadius:'4px', border:'none', color:'#333'}}><option value="todos">Reporte Global</option>{[...new Set(tickets.map(t => t.usuario))].map(c => <option key={c} value={c}>{c}</option>)}</select>
                  </div>
                  <div style={{display:'flex', gap:'10px'}}>
                    <button onClick={() => setMostrarFormUsuario(!mostrarFormUsuario)} className="btn btn-action" style={{backgroundColor:'#f39c12', color:'white'}}>{mostrarFormUsuario ? 'Cancelar' : '➕ Usuario'}</button>
                    <button onClick={() => window.open(`http://127.0.0.1:5000/api/reporte/excel?cliente=${filtroCliente}`)} className="btn btn-action btn-success">📥 Excel</button>
                    <button onClick={() => window.open(`http://127.0.0.1:5000/api/reporte/pdf?cliente=${filtroCliente}`)} className="btn btn-action" style={{backgroundColor:'#e74c3c', color:'white'}}>📄 PDF</button>
                  </div>
                </div>

                {/* Dashboard Gráfico */}
                <div style={{display: 'flex', gap: '20px', marginBottom: '40px', flexWrap: 'wrap'}}>
                  <div style={{flex: 1, minWidth: '200px', display:'flex', flexDirection:'column', gap:'15px'}}>
                    <div className="kpi-card" style={{borderLeft: '5px solid #3498db'}}><h3>Total</h3><div className="kpi-number">{totalTickets}</div></div>
                    <div className="kpi-card" style={{borderLeft: '5px solid #27ae60'}}><h3>Resueltos</h3><div className="kpi-number">{resueltos}</div></div>
                    <div className="kpi-card" style={{borderLeft: '5px solid #f39c12'}}><h3>Pendientes</h3><div className="kpi-number">{pendientes}</div></div>
                  </div>
                  <div className="chart-container"><h4 style={{textAlign:'center', marginBottom:'10px'}}>Prioridad</h4><ResponsiveContainer width="100%" height={200}><BarChart data={datosPrioridad}><XAxis dataKey="name" style={{fontSize:'12px'}} /><Tooltip /><Bar dataKey="cantidad" fill="#8884d8">{datosPrioridad.map((entry, index) => (<Cell key={`cell-${index}`} fill={index === 3 ? '#e74c3c' : '#3498db'} />))}</Bar></BarChart></ResponsiveContainer></div>
                  <div className="chart-container"><h4 style={{textAlign:'center', marginBottom:'10px'}}>Estado</h4><ResponsiveContainer width="100%" height={200}><PieChart><Pie data={datosEstado} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">{datosEstado.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORES_ESTADO[index % COLORES_ESTADO.length]} />))}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
                </div>

                {mostrarFormUsuario && (
                  <div className="form-section" style={{borderLeft: '5px solid #f39c12'}}><h3>👤 Nuevo Usuario</h3><form onSubmit={crearNuevoUsuario} style={{display: 'flex', gap: '15px'}}><input type="text" placeholder="Usuario" required onChange={(e) => setNuevoUsuarioData({...nuevoUsuarioData, nombre: e.target.value})} /><input type="text" placeholder="Clave (Min 6 + Mayús)" required onChange={(e) => setNuevoUsuarioData({...nuevoUsuarioData, password: e.target.value})} /><select onChange={(e) => setNuevoUsuarioData({...nuevoUsuarioData, rol: e.target.value})}><option value="tecnico">Técnico</option><option value="cliente">Cliente</option><option value="admin">Administrador</option></select><button type="submit" className="btn btn-success">Guardar</button></form></div>
                )}
              </>
            )}

            <section className="form-section">
              <h3>📝 Reportar Incidencia</h3>
              <form onSubmit={manejarEnvio}>
                <div className="form-group"><select onChange={(e) => setNuevoTicket({...nuevoTicket, maquina: e.target.value})} required><option value="">-- Seleccionar Equipo --</option>{maquinas.map(maq => <option key={maq._id} value={`${maq.codigo} (${maq.modelo})`}>{maq.codigo} - {maq.modelo}</option>)}</select></div>
                <div className="form-group"><textarea placeholder="Descripción..." onChange={(e) => setNuevoTicket({...nuevoTicket, descripcion: e.target.value})} required style={{height: '60px'}} /></div>
                <div className="form-group" style={{display:'flex', gap:'10px'}}><select onChange={(e) => setNuevoTicket({...nuevoTicket, prioridad: e.target.value})} style={{flex:1}}><option value="media">Prioridad Media</option><option value="alta">Prioridad Alta</option><option value="critica">Prioridad Crítica</option></select><button type="submit" className="btn btn-primary">Generar Ticket</button></div>
              </form>
            </section>

            <section>
              {ticketsVisibles.length === 0 ? <p style={{color:'#777', textAlign:'center'}}>No hay tickets activos.</p> : ticketsVisibles.map((ticket) => (
                <div key={ticket._id} className={`card ${ticket.estado === 'resuelto' ? 'resolved' : 'open'}`}>
                  <div className="card-header"><div><h3 className="card-title">{ticket.titulo} {ticket.estado === 'resuelto' && '✅'}</h3><div style={{fontSize: '12px', color: '#888', marginTop: '5px', display:'flex', gap:'10px'}}><span>📅 Creado: {ticket.fecha_creacion || '---'}</span>{ticket.fecha_cierre && <span style={{color: '#27ae60', fontWeight:'bold'}}>🏁 Cerrado: {ticket.fecha_cierre}</span>}</div></div>{esAdmin && <button onClick={() => eliminarTicket(ticket._id)} className="btn-danger">Eliminar</button>}</div>
                  <p className="card-desc"><strong>Problema:</strong> {ticket.descripcion}</p>
                  
                  {/* Historial */}
                  <div style={{marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '10px'}}><strong style={{fontSize:'13px', color:'#555'}}>💬 Historial:</strong><div style={{backgroundColor: '#f8f9fa', padding: '10px', borderRadius: '8px', marginTop: '10px', maxHeight:'200px', overflowY:'auto', marginBottom:'10px'}}>{(!ticket.historial || ticket.historial.length === 0) && <span style={{fontSize:'12px', color:'#aaa'}}>Sin movimientos.</span>}{ticket.historial && ticket.historial.map((item, i) => (<div key={i} style={{marginBottom:'8px', fontSize:'13px', borderBottom:'1px solid #eee', paddingBottom:'5px'}}><span style={{fontWeight:'bold', color: item.usuario === usuarioSesion.nombre ? '#e60012' : '#333'}}>{item.usuario}</span><span style={{color:'#999', fontSize:'11px', marginLeft:'8px'}}>{item.fecha}</span><div style={{color:'#555', marginTop:'2px'}}>{item.mensaje}</div></div>))}</div>{ticket.estado !== 'resuelto' && (<div style={{display:'flex', gap:'10px'}}><input type="text" placeholder="Comentar..." value={nuevoComentario[ticket._id] || ''} onChange={(e) => setNuevoComentario({...nuevoComentario, [ticket._id]: e.target.value})} style={{fontSize:'13px', padding:'8px'}} /><button onClick={() => enviarComentario(ticket._id)} className="btn" style={{backgroundColor:'#34495e', color:'white', padding:'5px 15px', fontSize:'12px'}}>Enviar</button></div>)}</div>
                  
                  {ticket.reporte_final && (<div className="report-box"><strong>📄 INFORME TÉCNICO:</strong><div style={{marginTop:'5px', color:'#555'}}><div>👨‍🔧 <strong>Técnico:</strong> {ticket.reporte_final.tecnico}</div><div>⚙️ <strong>Repuestos:</strong> {ticket.reporte_final.repuestos_usados}</div><div>📊 <strong>Conclusión:</strong> {ticket.reporte_final.conclusion}</div><div style={{marginTop:'8px', fontStyle:'italic'}}>"{ticket.reporte_final.observacion}"</div></div></div>)}
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', borderTop:'1px solid #eee', paddingTop:'15px' }}><div style={{display:'flex', gap:'10px', alignItems:'center'}}><span className={`badge ${ticket.prioridad}`}>{ticket.prioridad}</span><span style={{fontSize:'12px', color:'#999'}}>Por: {ticket.usuario}</span></div>{!esCliente && ticket.estado !== 'resuelto' && idTicketEditando !== ticket._id && <button onClick={() => {setIdTicketEditando(ticket._id); setCantidadRepuestos(0); setRepuestosSeleccionados({}); setConclusionFinal('Equipo ok'); setObservacionTecnica('');}} className="btn btn-action btn-success">Finalizar Trabajo</button>}{esCliente && ticket.estado !== 'resuelto' && <span style={{color:'#3498db', fontWeight:'bold'}}>En revisión</span>}</div>
                  
                  {idTicketEditando === ticket._id && (<div style={{marginTop:'20px', padding:'20px', backgroundColor:'#f8f9fa', border:'1px solid #ddd', borderRadius:'8px'}}><h4 style={{marginTop:0}}>📋 Informe de Cierre</h4><div className="form-group"><label>Cant. Repuestos:</label><select value={cantidadRepuestos} onChange={(e) => setCantidadRepuestos(Number(e.target.value))}><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></div>{Array.from({ length: cantidadRepuestos }).map((_, i) => (<div key={i} className="form-group"><select onChange={(e) => setRepuestosSeleccionados({...repuestosSeleccionados, [i]: e.target.value})} defaultValue=""><option disabled>-- Repuesto #{i+1} --</option>{LISTA_REPUESTOS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>))}<div className="form-group"><label>Estado:</label><select value={conclusionFinal} onChange={(e) => setConclusionFinal(e.target.value)}>{LISTA_CONCLUSION.map(c => <option key={c} value={c}>{c}</option>)}</select></div><div className="form-group"><textarea value={observacionTecnica} onChange={(e) => setObservacionTecnica(e.target.value)} placeholder="Observación..." style={{height:'80px'}} /></div><div style={{display:'flex', gap:'10px'}}><button onClick={() => guardarReporteYFinalizar(ticket._id)} className="btn btn-success" style={{flex:1}}>Guardar</button><button onClick={() => setIdTicketEditando(null)} className="btn" style={{backgroundColor:'#ccc'}}>Cancelar</button></div></div>)}
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;