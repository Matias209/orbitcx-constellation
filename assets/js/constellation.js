/* =========================================================
   CONSTELLATION — Páginas
   ---------------------------------------------------------
   Cómo funciona (igual que el resto de la suite):

   1. Cada página HTML tiene <body data-page="...">.
   2. Este archivo lee ese atributo y llama a la función que
      dibuja esa página.
   3. Las cuentas del puntaje están en constellation-puntaje.js;
      acá solo se arma la pantalla y se conectan los clics.

   Las piezas de pantalla (tarjetas, tablas, barras) vienen de
   orbitcx-ui/v2. Ver orbitcx-ui/patrones.html.

   Orden del archivo:
     1. Utilidades de pantalla (barras, constelación)
     2. Lista de páginas (arma el menú)
     3. Ranking
     4. Ficha del agente
     5. Reglas
     6. Cargar datos
     7. Arranque
   ========================================================= */


/* =========================================================
   1. UTILIDADES DE PANTALLA
   ========================================================= */

const esc = OrbitCX.esc;
const icono = OrbitCX.icono;
const contenido = () => document.getElementById('contenido');
const parametrosUrl = () => new URLSearchParams(location.search);

/* 'actual' o 'anterior', según la URL (?mes=anterior). */
function mesElegido() {
  return parametrosUrl().get('mes') === 'anterior' ? 'anterior' : 'actual';
}

/* Nombre del mes: "Noviembre" o el del mes anterior. */
function nombreDelMes(cualMes) {
  const fecha = new Date();
  if (cualMes === 'anterior') fecha.setMonth(fecha.getMonth() - 1);
  const nombre = fecha.toLocaleString('es-UY', { month: 'long' });
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

/* Barra fina con los puntos de un componente. */
function barraPuntos(puntos, maximo, color) {
  return `<div class="ox-bar" style="--w: ${(puntos / maximo) * 100}%; --c: ${color}"><i></i></div>`;
}

/* Posición de cada estrella dentro del dibujo (viewBox 200 x 130). */
const POSICIONES = {
  tickets:  { x: 28,  y: 88 },
  atencion: { x: 68,  y: 36 },
  calidad:  { x: 112, y: 70 },
  ventas:   { x: 150, y: 26 },
  tmo:      { x: 176, y: 96 }
};
/* Qué estrellas se unen con una línea. */
const LINEAS = [['tickets', 'atencion'], ['atencion', 'calidad'], ['calidad', 'ventas'], ['calidad', 'tmo']];

/* Dibuja la constelación de un agente, como un mapa estelar:
   cada estrella es un componente del puntaje, es más grande y
   brilla más cuantos más puntos tiene. */
function constelacion(puntaje, { etiquetas = false, clase = '' } = {}) {
  const lineas = LINEAS.map(([a, b]) =>
    `<line x1="${POSICIONES[a].x}" y1="${POSICIONES[a].y}" x2="${POSICIONES[b].x}" y2="${POSICIONES[b].y}"/>`).join('');

  const estrellas = puntaje.componentes.map(({ componente, puntos }) => {
    const brillo = puntos / componente.max; // de 0 a 1
    const { x, y } = POSICIONES[componente.id];
    const radio = 1.6 + brillo * 2.6;
    return `
      <g style="color: ${componente.color}">
        <title>${esc(componente.nombre)}: ${puntos} de ${componente.max}</title>
        <circle cx="${x}" cy="${y}" r="${(radio * 3.2).toFixed(1)}" fill="currentColor" opacity="${(0.04 + brillo * 0.12).toFixed(2)}"/>
        <circle cx="${x}" cy="${y}" r="${radio.toFixed(1)}" fill="currentColor" opacity="${(0.45 + brillo * 0.55).toFixed(2)}"/>
        <circle cx="${x}" cy="${y}" r="${(radio * 0.4).toFixed(1)}" fill="var(--ox-white)" opacity="${(0.3 + brillo * 0.6).toFixed(2)}"/>
        ${etiquetas ? `<text x="${x}" y="${(y + radio + 13).toFixed(1)}" text-anchor="middle">${esc(componente.nombre)}</text>` : ''}
      </g>`;
  }).join('');

  return `<svg class="cs-constelacion ${clase}" viewBox="0 0 200 ${etiquetas ? 140 : 125}" role="img" aria-label="Constelación del puntaje">
    <g class="cs-lineas">${lineas}</g>${estrellas}</svg>`;
}

/* Nivel del agente (ej: "Supernova"), con el color del semáforo. */
function etiquetaNivel(puntaje) {
  return `<span class="cs-nivel" style="--c: ${puntaje.color}">${esc(puntaje.nivel.nombre)}</span>`;
}

function linkFicha(idAgente, cualMes) {
  return `agente.html?id=${encodeURIComponent(idAgente)}${cualMes === 'anterior' ? '&mes=anterior' : ''}`;
}

async function copiar(texto, boton) {
  // El texto original del botón se guarda una sola vez. Si se guardara
  // en cada clic, un doble clic tomaría "Copiado" como original y el
  // botón quedaría trabado en ese texto.
  if (!boton.dataset.original) boton.dataset.original = boton.innerHTML;
  try {
    await navigator.clipboard.writeText(texto);
    boton.textContent = 'Copiado';
  } catch (error) {
    boton.textContent = 'No se pudo copiar';
  }
  setTimeout(() => { boton.innerHTML = boton.dataset.original; }, 1600);
}


/* =========================================================
   2. LISTA DE PÁGINAS
   icon: nombre de un ícono de orbitcx-ui (ver OrbitCX.iconos)
   ========================================================= */

const PAGINAS = [
  { id: 'ranking', archivo: 'index.html',  icon: 'trofeo',   titulo: 'Ranking',      enMenu: true },
  { id: 'carga',   archivo: 'carga.html',  icon: 'subir',    titulo: 'Cargar datos', enMenu: true },
  { id: 'reglas',  archivo: 'reglas.html', icon: 'reglas',   titulo: 'Reglas',       enMenu: true },
  { id: 'agente',  archivo: 'agente.html', icon: 'estrella', titulo: 'Ficha',        enMenu: false }
];

function armarMenu() {
  OrbitCX.shell({
    module: 'constellation',
    title: 'Constellation',
    org: `${CONSTELLATION.empresa}, rendimiento del equipo`,
    nav: PAGINAS.filter(p => p.enMenu).map(p => ({ icon: p.icon, label: p.titulo, href: p.archivo }))
  });
}

function armarEncabezado(titulo, bajada, acciones = '') {
  document.getElementById('encabezado').innerHTML = `
    <button class="ox-btn ox-btn-secondary ox-menu-btn" type="button" data-ox-menu>${icono('menu')}Menú</button>
    <div class="ox-page-head">
      <div>
        <h1>${esc(titulo)}</h1>
        <p>${esc(bajada)}</p>
      </div>
      ${acciones ? `<div class="ox-row">${acciones}</div>` : ''}
    </div>`;
}

function pestaniasDeMes(cualMes, pagina) {
  return `
    <div class="ox-tabs" style="justify-self: start">
      <a class="ox-tab ${cualMes === 'actual' ? 'is-active' : ''}" href="${pagina}">${esc(nombreDelMes('actual'))} (en curso)</a>
      <a class="ox-tab ${cualMes === 'anterior' ? 'is-active' : ''}" href="${pagina}${pagina.includes('?') ? '&' : '?'}mes=anterior">${esc(nombreDelMes('anterior'))}</a>
    </div>`;
}


/* =========================================================
   3. RANKING
   ========================================================= */

function paginaRanking() {
  const cualMes = mesElegido();
  const ranking = armarRanking(cualMes);
  armarEncabezado('Ranking', `Cada agente es una estrella: su brillo sale de sus resultados de ${nombreDelMes(cualMes).toLowerCase()}.`,
    `<button class="ox-btn ox-btn-secondary" type="button" id="copiarMensaje">${icono('copiar')}Copiar mensaje para el equipo</button>`);

  return `
    ${pestaniasDeMes(cualMes, 'index.html')}

    <div class="cs-podio">
      ${ranking.slice(0, 3).map(({ agente, puntaje }, i) => `
        <a class="ox-card cs-podio-lugar cs-lugar-${i + 1}" href="${linkFicha(agente.id, cualMes)}">
          <span class="cs-puesto">Puesto ${i + 1}</span>
          ${constelacion(puntaje)}
          <b class="cs-nombre">${esc(agente.nombre)}</b>
          <span class="cs-total">${puntaje.total}<small> puntos</small></span>
          ${etiquetaNivel(puntaje)}
        </a>`).join('')}
    </div>

    <div class="ox-table-wrap">
      <table class="ox-table cs-tabla">
        <thead><tr><th>Puesto</th><th>Agente</th>
          ${CONSTELLATION.componentes.map(c => `<th>${esc(c.nombre)} <span class="cs-maximo">de ${c.max}</span></th>`).join('')}
          <th>Total</th><th>Nivel</th></tr></thead>
        <tbody>
          ${ranking.map(({ agente, puntaje }, i) => `
            <tr>
              <td class="ox-muted">${i + 1}</td>
              <td><a class="cs-agente" href="${linkFicha(agente.id, cualMes)}">${constelacion(puntaje, { clase: 'is-mini' })}${esc(agente.nombre)}</a></td>
              ${puntaje.componentes.map(({ componente, puntos }) => {
                const alerta = componente.id === 'tmo' && puntaje.alertas.length;
                return `<td><div class="cs-celda">${barraPuntos(puntos, componente.max, componente.color)}<span>${puntos}${alerta ? `<span class="cs-alerta-icono" title="TMO menor a 1:30">${icono('alerta')}</span>` : ''}</span></div></td>`;
              }).join('')}
              <td><b class="cs-total-tabla">${puntaje.total}</b></td>
              <td>${etiquetaNivel(puntaje)}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="cs-nota">Toque un agente para ver su ficha. El ícono de alerta marca un TMO menor a 1:30: solo avisa, no resta puntos.
      Color del nivel: verde desde ${CONSTELLATION.semaforo.verde} puntos, ámbar desde ${CONSTELLATION.semaforo.amarillo} y rojo por debajo.</p>`;
}

/* Texto del ranking listo para pegar en el grupo del equipo. */
function mensajeParaElEquipo(cualMes) {
  const MEDALLAS = ['🥇', '🥈', '🥉'];
  const filas = armarRanking(cualMes).map(({ agente, puntaje }, i) =>
    `${MEDALLAS[i] || `${i + 1}.`} ${agente.nombre}: ${puntaje.total} puntos (${puntaje.nivel.nombre})`);
  return `*Constellation: ranking de ${nombreDelMes(cualMes)}*\n\n${filas.join('\n')}\n\n¡Gracias, equipo!`;
}

function activarRanking() {
  document.getElementById('copiarMensaje').addEventListener('click', evento =>
    copiar(mensajeParaElEquipo(mesElegido()), evento.currentTarget));
}


/* =========================================================
   4. FICHA DEL AGENTE
   ========================================================= */

function paginaAgente() {
  const cualMes = mesElegido();
  const idAgente = parametrosUrl().get('id');
  const agente = agentePorId(idAgente);

  if (!agente) {
    armarEncabezado('Agente no encontrado', 'Revise el link o vuelva al ranking.');
    return `<a class="ox-btn ox-btn-secondary" href="index.html" style="justify-self: start">${icono('anterior')}Volver al ranking</a>`;
  }

  const ranking = armarRanking(cualMes);
  const puesto = ranking.findIndex(fila => fila.agente.id === idAgente) + 1;
  const { puntaje } = ranking[puesto - 1];
  armarEncabezado(agente.nombre, `Puesto ${puesto} de ${ranking.length} en ${nombreDelMes(cualMes).toLowerCase()}${cualMes === 'actual' ? ', mes en curso' : ''}.`,
    `<a class="ox-btn ox-btn-secondary" href="index.html${cualMes === 'anterior' ? '?mes=anterior' : ''}">${icono('anterior')}Ranking</a>`);

  // Evolución: las 4 semanas de ejemplo + el puntaje de ahora
  const semanas = CONSTELLATION.evolucion[idAgente] || [];
  const evolucion = cualMes === 'actual' ? [...semanas.map((total, i) => ({ etiqueta: `Semana ${i + 1}`, total })), { etiqueta: 'Ahora', total: puntaje.total }] : [];

  return `
    ${pestaniasDeMes(cualMes, `agente.html?id=${encodeURIComponent(idAgente)}`)}

    <div class="cs-ficha">
      <section class="ox-card cs-ficha-estrella">
        ${constelacion(puntaje, { etiquetas: true, clase: 'is-grande' })}
        <div class="cs-total">${puntaje.total}<small> de 100</small></div>
        ${etiquetaNivel(puntaje)}
        ${puntaje.alertas.length ? `<ul class="ox-list cs-alertas">${puntaje.alertas.map(alerta => `<li class="ox-item" style="--c: var(--ox-warn)"><small>${esc(alerta)}</small></li>`).join('')}</ul>` : ''}
      </section>

      <section class="ox-card is-solid">
        <div class="ox-card-head"><h3>De dónde sale cada punto</h3><a href="reglas.html">Ver reglas</a></div>
        <div class="cs-desglose">
          ${puntaje.componentes.map(({ componente, puntos, detalle }) => `
            <div class="cs-componente">
              <div class="cs-componente-cabeza"><i class="cs-punto" style="--c: ${componente.color}"></i><b>${esc(componente.nombre)}</b><span class="ox-chip">${esc(componente.fuente)}</span>
                <span class="cs-componente-puntos">${puntos} de ${componente.max}</span></div>
              ${barraPuntos(puntos, componente.max, componente.color)}
              <small>${esc(detalle)}</small>
            </div>`).join('')}
        </div>
      </section>
    </div>

    ${evolucion.length ? `
      <section class="ox-card">
        <div class="ox-card-head"><h3>Evolución del mes</h3><small class="ox-muted">Puntaje total por semana</small></div>
        <div class="cs-evolucion">
          ${evolucion.map(punto => `
            <div class="cs-evolucion-columna">
              <b>${punto.total}</b>
              <i style="height: ${punto.total}%; --c: ${colorSegunTotal(punto.total)}"></i>
              <small>${esc(punto.etiqueta)}</small>
            </div>`).join('')}
        </div>
      </section>` : ''}`;
}


/* =========================================================
   5. REGLAS
   Se arma sola a partir de constellation-data.js: si cambia
   un tramo allá, cambia acá.
   ========================================================= */

function paginaReglas() {
  armarEncabezado('Reglas', 'Cómo se calcula el puntaje. Total sobre 100 puntos.');

  // Una sola barra dividida según el peso de cada componente
  const reparto = CONSTELLATION.componentes.map(c =>
    `<i style="width: ${c.max}%; --c: ${c.color}" title="${esc(c.nombre)}: ${c.max} puntos"></i>`).join('');
  const leyenda = CONSTELLATION.componentes.map(c =>
    `<span><i class="cs-punto" style="--c: ${c.color}"></i>${esc(c.nombre)} <b>${c.max}</b></span>`).join('');

  return `
    <section class="ox-card">
      <div class="ox-card-head"><h3>Cuánto pesa cada parte</h3></div>
      <div class="cs-reparto" aria-hidden="true">${reparto}</div>
      <div class="cs-leyenda">${leyenda}</div>
    </section>

    <div class="ox-grid" style="--min: 280px">
      ${CONSTELLATION.componentes.map(componente => `
        <section class="ox-card is-solid">
          <div class="ox-card-head"><h3><i class="cs-punto" style="--c: ${componente.color}"></i>${esc(componente.nombre)}</h3><span class="ox-chip">${componente.max} puntos</span></div>
          <p class="cs-nota cs-explicacion">${esc(componente.explicacion)} Fuente: ${esc(componente.fuente)}.</p>
          <table class="cs-tramos">
            <tbody>${componente.tramos.map(t => `<tr><td>${esc(t.texto)}</td><td>${t.puntos}</td></tr>`).join('')}</tbody>
          </table>
        </section>`).join('')}

      <section class="ox-card is-solid">
        <div class="ox-card-head"><h3>Niveles</h3></div>
        <table class="cs-tramos">
          <tbody>${CONSTELLATION.niveles.map((nivel, i) => {
            const hasta = i === 0 ? '' : ` a ${CONSTELLATION.niveles[i - 1].desde - 1}`;
            return `<tr><td>${esc(nivel.nombre)}</td><td>${nivel.desde}${hasta}</td></tr>`;
          }).join('')}</tbody>
        </table>
        <p class="cs-nota">Color del nivel: <span style="color: var(--ox-ok)">verde desde ${CONSTELLATION.semaforo.verde}</span>,
          <span style="color: var(--ox-warn)">ámbar desde ${CONSTELLATION.semaforo.amarillo}</span> y <span style="color: var(--ox-danger)">rojo por debajo</span>.</p>
      </section>
    </div>`;
}


/* =========================================================
   6. CARGAR DATOS
   ========================================================= */

const OPCIONES_CRITERIO = [
  { valor: 20, texto: 'Cumple' },
  { valor: 10, texto: 'En parte' },
  { valor: 0,  texto: 'No cumple' }
];

function cuandoSeTrajo(fechaISO) {
  if (!fechaISO) return 'Todavía no se trajo.';
  const fecha = new Date(fechaISO);
  return `Última vez: ${fecha.toLocaleDateString('es-UY')} a las ${fecha.toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit' })}.`;
}

/* Tarjeta de un módulo de la suite del que se traen datos. */
function tarjetaFuente({ nombre, nombreIcono, color, disponible, texto, textoFaltante, fecha, idBoton }) {
  return `
    <section class="ox-card cs-fuente">
      <div class="ox-card-head"><h3><span class="cs-fuente-icono" style="--c: ${color}">${icono(nombreIcono)}</span>${esc(nombre)}</h3></div>
      <p class="cs-nota">${esc(disponible ? texto : textoFaltante)}</p>
      <small class="ox-muted">${esc(cuandoSeTrajo(fecha))}</small>
      <button class="ox-btn ox-btn-secondary" type="button" id="${idBoton}" ${disponible ? '' : 'disabled'}>${icono('descargar')}Traer de ${esc(nombre)}</button>
    </section>`;
}

function paginaCarga() {
  armarEncabezado('Cargar datos', `Datos de ${nombreDelMes('actual').toLowerCase()}. El mes anterior está cerrado y no se edita.`);
  const mes = leerMesActual();
  const opcionesAgente = CONSTELLATION.agentes.map(a => `<option value="${esc(a.id)}">${esc(a.nombre)}</option>`).join('');

  return `
    <div id="avisoCarga"></div>

    <div class="ox-grid" style="--min: 300px">
      ${tarjetaFuente({
        nombre: 'Comet', nombreIcono: 'ticket', color: 'var(--ox-comet)', disponible: hayComet(), idBoton: 'traerComet', fecha: mes.traidoDeComet,
        texto: hayComet() ? `${ticketsDeComet().total} tickets resueltos en los últimos 30 días. Se suman a los del resto del mes.` : '',
        textoFaltante: 'No se encontró Comet: la carpeta orbitcx-comet tiene que estar al lado de esta.'
      })}
      ${tarjetaFuente({
        nombre: 'Mission Control', nombreIcono: 'llamadas', color: 'var(--ox-mission)', disponible: hayMissionControl(), idBoton: 'traerMission', fecha: mes.traidoDeMission,
        texto: '% de atención y TMO del mes, del ranking de Llamadas.',
        textoFaltante: 'No se encontró Mission Control: la carpeta orbitcx-mission-control tiene que estar al lado de esta.'
      })}
    </div>

    <div class="ox-grid" style="--min: 340px">
      <form class="ox-card is-solid" id="formCalidad">
        <div class="ox-card-head"><h3>Nueva evaluación de calidad</h3><span class="cs-total-chico"><span id="totalCalidad">100</span> puntos</span></div>
        <div class="ox-field"><label for="calAgente">Agente</label><select id="calAgente">${opcionesAgente}</select></div>
        <div class="cs-criterios">
          ${CONSTELLATION.criteriosCalidad.map((criterio, i) => `
            <div class="ox-field"><label for="crit${i}">${esc(criterio)}</label>
              <select id="crit${i}" data-criterio>${OPCIONES_CRITERIO.map(o => `<option value="${o.valor}">${esc(o.texto)} (${o.valor})</option>`).join('')}</select></div>`).join('')}
        </div>
        <button class="ox-btn ox-btn-primary" type="submit">Guardar evaluación</button>
      </form>

      <section class="ox-card is-solid">
        <div class="ox-card-head"><h3>Evaluaciones del mes</h3></div>
        <table class="cs-tramos cs-evaluaciones">
          <thead><tr><th>Agente</th><th>Evaluaciones</th><th>Promedio</th></tr></thead>
          <tbody>${CONSTELLATION.agentes.map(a => {
            const notas = mes.agentes[a.id].calidad;
            return `<tr><td>${esc(a.nombre)}</td>
              <td>${notas.map(n => `<span class="ox-chip">${n}</span>`).join(' ') || '–'}</td>
              <td>${notas.length ? formatoNumero(promedioDe(notas)) : '–'}</td></tr>`;
          }).join('')}</tbody>
        </table>
      </section>
    </div>

    <form class="ox-card is-solid" id="formVentas">
      <div class="ox-card-head"><h3>Ventas y retenciones</h3><button class="ox-btn ox-btn-primary is-small" type="submit">Guardar</button></div>
      <div class="cs-tabla-ventas"><table class="cs-tramos">
        <thead><tr><th>Agente</th><th>Ventas cerradas</th><th>Bajas retenidas</th><th>Gestionó toda su lista</th></tr></thead>
        <tbody>${CONSTELLATION.agentes.map(a => {
          const datos = mes.agentes[a.id];
          return `<tr data-agente="${esc(a.id)}"><td>${esc(a.nombre)}</td>
            <td><input class="ox-input cs-numero" type="number" min="0" data-campo="ventas" value="${datos.ventas}" aria-label="Ventas de ${esc(a.nombre)}"></td>
            <td><input class="ox-input cs-numero" type="number" min="0" data-campo="retenciones" value="${datos.retenciones}" aria-label="Retenciones de ${esc(a.nombre)}"></td>
            <td><input class="cs-check" type="checkbox" data-campo="listaCompleta" ${datos.listaCompleta ? 'checked' : ''} aria-label="${esc(a.nombre)} gestionó toda su lista"></td></tr>`;
        }).join('')}</tbody>
      </table></div>
    </form>

    <div class="ox-row" style="justify-content: flex-end">
      <button class="ox-btn ox-btn-ghost is-small" type="button" id="restaurar">${icono('recargar')}Restaurar datos de ejemplo</button>
    </div>`;
}

function avisoCarga(mensaje) {
  document.getElementById('avisoCarga').innerHTML = `
    <div class="ox-item cs-aviso" style="--c: var(--ox-ok)">${icono('check')}<span>${esc(mensaje)}</span><a href="index.html">Ver el ranking</a></div>`;
}

function activarCarga() {
  // Recarga la página y muestra un aviso arriba
  const listo = mensaje => { iniciar(); avisoCarga(mensaje); };

  document.getElementById('traerComet').addEventListener('click', () => {
    if (traerDeComet()) listo('Tickets actualizados desde Comet.');
  });
  document.getElementById('traerMission').addEventListener('click', () => {
    if (traerDeMissionControl()) listo('Atención y TMO actualizados desde Mission Control.');
  });

  // El total de la evaluación se actualiza a medida que se eligen los criterios
  const criterios = () => [...document.querySelectorAll('[data-criterio]')];
  const totalCalidad = () => criterios().reduce((suma, campo) => suma + Number(campo.value), 0);
  criterios().forEach(campo => campo.addEventListener('change', () => {
    document.getElementById('totalCalidad').textContent = totalCalidad();
  }));

  document.getElementById('formCalidad').addEventListener('submit', evento => {
    evento.preventDefault();
    const idAgente = document.getElementById('calAgente').value;
    const puntaje = totalCalidad();
    actualizarAgente(idAgente, datos => datos.calidad.push(puntaje));
    listo(`Evaluación de ${puntaje} guardada para ${nombreDeAgente(idAgente)}.`);
  });

  document.getElementById('formVentas').addEventListener('submit', evento => {
    evento.preventDefault();
    document.querySelectorAll('#formVentas tr[data-agente]').forEach(fila => {
      const campo = nombre => fila.querySelector(`[data-campo="${nombre}"]`);
      actualizarAgente(fila.dataset.agente, datos => {
        datos.ventas = Number(campo('ventas').value) || 0;
        datos.retenciones = Number(campo('retenciones').value) || 0;
        datos.listaCompleta = campo('listaCompleta').checked;
      });
    });
    listo('Ventas y retenciones guardadas.');
  });

  document.getElementById('restaurar').addEventListener('click', () => {
    restaurarDatosDeEjemplo();
    listo('Se restauraron los datos de ejemplo.');
  });
}


/* =========================================================
   7. ARRANQUE
   ========================================================= */

const RENDER = {
  ranking: { dibujar: paginaRanking, activar: activarRanking },
  agente:  { dibujar: paginaAgente },
  reglas:  { dibujar: paginaReglas },
  carga:   { dibujar: paginaCarga, activar: activarCarga }
};

function iniciar() {
  const render = RENDER[document.body.dataset.page];

  // Cada "dibujar" arma su encabezado, por eso va antes del menú
  contenido().innerHTML = render.dibujar();
  armarMenu();
  if (render.activar) render.activar();

  document.getElementById('pie').textContent =
    `Constellation v${CONSTELLATION.version}. ${CONSTELLATION.empresa} es una empresa ficticia: todos los datos son de ejemplo y se guardan solo en este navegador. Imagen de fondo generada con IA.`;
}

iniciar();
