// Une el formulario con los escritos. Todo se pinta con textContent: lo que se teclea nunca es HTML.
;(() => {
  'use strict'
  const T = self.Textos
  const $ = (id) => document.getElementById(id)
  const form = $('datos')
  const papel = $('papel')
  const pestanas = [...document.querySelectorAll('[role="tab"]')]
  const quieto = matchMedia('(prefers-reduced-motion: reduce)')
  const CURVA = 'cubic-bezier(.16, 1, .3, 1)'
  const animar = (n, fotogramas, ms) => (quieto.matches ? null : n.animate(fotogramas, { duration: ms, easing: CURVA }))
  const AVISO = getComputedStyle(document.documentElement).getPropertyValue('--aviso').trim() || '#ffdf5e'
  let activo = 'carta'
  let sinDescargar = false

  // Casillas a partir de las mismas listas que usan los escritos.
  const casillas = (destino, nombre, opciones) => {
    for (const [valor, o] of Object.entries(opciones)) {
      const texto = o.s || o
      const l = document.createElement('label')
      const i = document.createElement('input')
      const s = document.createElement('span')
      Object.assign(i, { type: 'checkbox', name: nombre, value: valor })
      s.textContent = texto[0].toUpperCase() + texto.slice(1)
      l.append(i, ' ', s)
      destino.append(l)
    }
  }
  casillas($('lista-datos'), 'datos', T.DATOS)
  casillas($('lista-consecuencias'), 'consecuencias', T.CONSECUENCIAS)
  casillas($('lista-pruebas'), 'pruebas', T.PRUEBAS)

  const dos = (n) => String(n).padStart(2, '0')
  const hoy = () => {
    const f = new Date()
    return f.getFullYear() + '-' + dos(f.getMonth() + 1) + '-' + dos(f.getDate())
  }
  for (const f of form.querySelectorAll('input[type="date"]')) f.max = hoy()

  // La escena de cada diseño escucha estos avisos. La lógica no sabe nada de ella.
  const avisar = (nombre, detail) => dispatchEvent(new CustomEvent('reclama:' + nombre, { detail }))

  // ---------- Portada ----------
  const primera = $('primera')
  const calcar = (d) => avisar('datos', { d, hoy: hoy(), enfocada: document.activeElement === primera, papel: activo })
  primera.addEventListener('input', () => {
    form.elements.entidad.value = primera.value
    sinDescargar = true
    pintar()
  })
  for (const e of ['focus', 'blur']) primera.addEventListener(e, () => calcar(leer()))
  $('empezar').addEventListener('submit', (e) => {
    e.preventDefault()
    irA(0)
    $('escritos').scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' })
    form.elements[primera.value.trim() ? 'relacion' : 'entidad'].focus({ preventScroll: true })
  })

  function leer() {
    const f = new FormData(form)
    const d = Object.fromEntries(f)
    d.datos = f.getAll('datos')
    d.consecuencias = f.getAll('consecuencias')
    d.pruebas = f.getAll('pruebas')
    d.terminada = f.has('terminada')
    d.servicioPublico = f.has('servicioPublico')
    d.hayDano = f.has('hayDano')
    return d
  }

  function mostrarCampos(d) {
    const ver = {
      privada: d.tipo === 'privada',
      publica: d.tipo === 'publica',
      territorial: d.tipo === 'publica' ? d.ambito === 'territorial' : d.servicioPublico,
      duradera: !['', 'ninguna', 'candidatura'].includes(d.relacion),
      conrelacion: !['', 'ninguna'].includes(d.relacion),
      sinaviso: d.aviso === 'no',
      previa: d.previa !== 'no',
      dano: d.hayDano,
      sindano: !d.hayDano,
      danopublico: d.hayDano && d.tipo === 'publica',
    }
    for (const n of form.querySelectorAll('[data-si]')) n.hidden = !ver[n.dataset.si]
    // Solo se ofrecen los documentos que encajan con lo que ha contado.
    for (const i of form.querySelectorAll('[name="pruebas"]')) i.parentElement.hidden = !T.PRUEBAS[i.value].si(d)
  }

  const disponible = (d) => activo !== 'indemnizacion' || T.hayIndemnizacion(d)

  function bloques(d) {
    if (activo === 'carta') return T.carta(d, hoy())
    if (activo === 'guion') return T.guion(d)
    return T.indemnizacion(d, hoy())
  }

  // Cada hueco del papel lleva a la casilla que lo rellena.
  const CASILLA = {
    'nombre y apellidos': 'nombre', 'correo electrónico': 'correo', 'nombre de la entidad': 'entidad', 'nombre del organismo': 'entidad',
    'localidad': 'localidad', 'número': 'dni', 'domicilio': 'domicilio', 'domicilio de la entidad': 'entidadDomicilio',
    'código DIR3 del organismo': 'dir3', 'indica cuál': 'relacion', 'indica cuándo y cómo supiste de la brecha': 'aviso',
    'fecha en que lo supiste': 'fecha', 'explica qué consecuencias temes, según los datos que se hayan filtrado': 'lista-consecuencias',
    'marca en el formulario los documentos que tienes': 'lista-pruebas', 'explica qué daño has sufrido y por qué viene de la brecha': 'dano',
    'fecha del daño': 'danoFecha', 'importe': 'material',
  }

  /** Tramo de «nuevo» que no estaba en «viejo»: lo que se acaba de escribir. */
  function cambio(viejo, nuevo) {
    if (viejo === undefined || viejo === nuevo) return null
    let a = 0
    while (a < viejo.length && a < nuevo.length && viejo[a] === nuevo[a]) a++
    let b = 0
    while (b < viejo.length - a && b < nuevo.length - a && viejo[viejo.length - 1 - b] === nuevo[nuevo.length - 1 - b]) b++
    return nuevo.length - b > a ? [a, nuevo.length - b] : null
  }
  let anterior = { activo: '', textos: [] }

  function pintarPapel(d, escribiendo) {
    const nodos = []
    let mojado = null
    const seguia = anterior.activo === activo && escribiendo
    const textos = []
    if (!disponible(d)) {
      const h = document.createElement('p')
      h.className = 'b-asunto'
      h.textContent = 'Este papel solo sirve si has sufrido un daño'
      const p = document.createElement('p')
      p.className = 'b-p'
      p.textContent = 'Marca «He sufrido un daño y puedo demostrarlo» en el último apartado y explica cuál es, en al menos dos líneas. Si todavía no te ha pasado nada, empieza por la carta.'
      nodos.push(h, p)
    } else {
      for (const [n, { t, s }] of bloques(d).entries()) {
        const p = document.createElement('p')
        p.className = 'b-' + t
        textos.push(s)
        const tramo = seguia ? cambio(anterior.textos[n], s) : null
        let i = 0
        // Los huecos entre corchetes se resaltan para que no pasen desapercibidos.
        for (const trozo of s.split(/(\[[^\]\n]+\])/)) {
          const destino = /^\[[^\]\n]+\]$/.test(trozo) && Object.hasOwn(CASILLA, trozo.slice(1, -1)) && CASILLA[trozo.slice(1, -1)]
          if (destino) {
            const m = document.createElement('button')
            Object.assign(m, { type: 'button', className: 'hueco', textContent: trozo.slice(1, -1) })
            m.dataset.casilla = destino
            p.append(m)
          } else if (trozo) {
            const a = tramo ? Math.max(0, Math.min(trozo.length, tramo[0] - i)) : 0
            const b = tramo ? Math.max(a, Math.min(trozo.length, tramo[1] - i)) : 0
            if (b > a) {
              const m = document.createElement('span')
              m.className = 'tinta-fresca'
              m.textContent = trozo.slice(a, b)
              p.append(trozo.slice(0, a), m, trozo.slice(b))
              mojado = mojado || m
            } else p.append(trozo)
          }
          i += trozo.length
        }
        nodos.push(p)
      }
    }
    anterior = { activo, textos }
    const alto = papel.scrollTop
    papel.replaceChildren(...nodos)
    papel.scrollTop = alto
    // El papel se mueve solo hasta lo que se está escribiendo.
    if (mojado) {
      const r = mojado.getBoundingClientRect()
      const c = papel.getBoundingClientRect()
      if (r.top < c.top + 20 || r.bottom > c.bottom - 40)
        papel.scrollTo({ top: papel.scrollTop + r.top - c.top - c.height * 0.4, behavior: quieto.matches ? 'auto' : 'smooth' })
    }
  }
  papel.addEventListener('click', (e) => {
    const h = e.target.closest('.hueco')
    if (h) enfocar(h.dataset.casilla)
  })

  // ---------- Apartados del formulario ----------
  const apartados = [...form.querySelectorAll('.apartado')]
  const indice = [...form.querySelectorAll('[data-ir]')]
  const nombres = apartados.map((a) => a.querySelector('legend').textContent)
  let paso = 0
  function irA(n, conFoco) {
    const antes = paso
    paso = Math.max(0, Math.min(apartados.length - 1, n))
    apartados.forEach((a, i) => { a.hidden = i !== paso })
    indice.forEach((b, i) => (i === paso ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')))
    $('atras').hidden = !paso
    $('siguiente').textContent = paso === apartados.length - 1 ? 'Revisar los escritos' : 'Siguiente: ' + nombres[paso + 1].toLowerCase()
    if (antes === paso) return
    avisar('apartado', { paso, antes })
    animar(apartados[paso], [{ opacity: 0, transform: `translateX(${paso > antes ? 28 : -28}px)` }, { opacity: 1, transform: 'none' }], 320)
    if (conFoco) {
      const l = apartados[paso].querySelector('legend')
      l.tabIndex = -1
      l.focus({ preventScroll: true })
      if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' })
    }
  }
  function enfocar(id) {
    const n = $(id)
    irA(apartados.indexOf(n.closest('.apartado')))
    const campo = n.matches('input, select, textarea') ? n : n.querySelector('label:not([hidden]) input')
    campo.scrollIntoView({ block: 'center', behavior: quieto.matches ? 'auto' : 'smooth' })
    campo.focus({ preventScroll: true })
    const caja = campo.closest('.campo, .opciones, .marca-campo')
    if (!quieto.matches) caja.animate([{ backgroundColor: AVISO }, { backgroundColor: AVISO, offset: 0.4 }, {}], { duration: 1100, easing: 'ease-out' })
  }
  indice.forEach((b, i) => b.addEventListener('click', () => irA(i, true)))
  $('atras').addEventListener('click', () => irA(paso - 1, true))
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    if (paso < apartados.length - 1) return irA(paso + 1, true)
    $('visor').scrollIntoView({ block: 'nearest', behavior: quieto.matches ? 'auto' : 'smooth' })
    papel.focus({ preventScroll: true })
  })
  function marcarHechos(d) {
    const hay = (k) => !!String(d[k] || '').trim()
    const hechos = [
      hay('entidad') && hay('relacion'),
      hay('aviso') && hay('fecha'),
      d.consecuencias.length > 0 || ['relato', 'preocupa', 'preguntas'].some(hay),
      T.documentos(d, 'indemnizacion').length > 0,
      hay('nombre') && hay('correo') && hay('localidad'),
      T.hayIndemnizacion(d),
    ]
    indice.forEach((b, i) => {
      b.classList.toggle('hecho', hechos[i])
      b.setAttribute('aria-label', b.textContent.trim() + (hechos[i] ? ', relleno' : ''))
    })
  }

  function notas(d) {
    const l = []
    if (activo === 'carta' && d.entidadCorreo) l.push('Envíala a ' + d.entidadCorreo.trim() + '.')
    if (activo === 'guion') {
      const a = T.autoridad(d)
      l.push('Se presenta ante: ' + a.nombre + '.')
      if (d.tipo === 'privada' && a.corto !== 'AEPD') l.push('Es así para los datos ligados a ese servicio público. Para el resto de su actividad, la autoridad es la AEPD.')
      if (T.respuestaEnPlazo(d, hoy())) l.push('La entidad tiene un mes para contestarte. Si todavía no ha pasado, espera o cambia esa respuesta en el formulario.')
      if (!T.acreditado(d)) l.push('Si no puedes acreditar que tus datos están afectados, es probable que no la admitan. Envía antes la carta.')
    }
    if (activo === 'indemnizacion' && T.hayIndemnizacion(d)) {
      if (T.danoAntiguo(d, hoy())) l.push('Ha pasado más de un año desde el daño y puede haber prescrito. Consúltalo con un abogado antes de enviarla.')
      if (d.tipo === 'privada' && (d.relacion === 'laboral' || d.relacion === 'candidatura'))
        l.push('En lo laboral puede corresponder al juzgado de lo social, que tiene reglas y plazos propios. Consúltalo con un abogado o un sindicato.')
      if (d.tipo === 'publica') l.push('Si es una empresa pública, pregunta en el registro a qué órgano se dirige.')
      if (d.tipo === 'publica' && d.relacion === 'laboral' && d.notificacion !== 'electronica')
        l.push('Los empleados públicos tienen que usar la vía electrónica en los trámites relacionados con su puesto.')
      if (T.cuantias(d).moral) l.push('El daño inmaterial también hay que demostrarlo, con informes, mensajes o testigos.')
      l.push('Que la revise un abogado antes de enviarla.')
    }
    const raras = self.Pdf.raras(disponible(d) ? T.aTexto(bloques(d)) : '')
    if (raras.length) l.push('El PDF no puede escribir estos caracteres: ' + raras.slice(0, 8).join(' ') + '. Descarga el Word.')
    return l
  }

  /** Cada ficha enseña cuánto lleva relleno su escrito, aunque no sea el que se está viendo. */
  const pendientes = (d, papel) => (papel === 'indemnizacion' && !T.hayIndemnizacion(d) ? null : T.faltan(d, papel, hoy()).length)
  const DE_INICIO = { carta: pendientes(leer(), 'carta'), guion: pendientes(leer(), 'guion'), indemnizacion: 8 }
  function marcarFichas(d) {
    for (const p of pestanas) {
      const n = pendientes(d, p.dataset.papel)
      const total = DE_INICIO[p.dataset.papel]
      p.style.setProperty('--lleno', n === null ? 0 : Math.max(0, 1 - n / total))
      p.toggleAttribute('data-lista', n === 0)
      p.setAttribute('aria-label', p.textContent.trim() + (n === 0 ? ', completo' : ''))
    }
  }

  let completo = false
  function pintar(escribiendo) {
    const d = leer()
    mostrarCampos(d)
    marcarHechos(d)
    if (primera.value !== d.entidad) primera.value = d.entidad
    calcar(d)
    const a = T.autoridad(d)
    $('t-guion').firstElementChild.textContent = a.corto
    marcarFichas(d)
    pintarPapel(d, escribiendo === true)

    const lista = disponible(d)
    const f = lista ? T.faltan(d, activo, hoy()) : []
    $('faltan').textContent = f.length ? 'Falta ' + T.enumerar(f) + '.' : lista ? 'Está completo. Léelo entero antes de usarlo.' : ''
    $('faltan').className = lista && !f.length ? 'completo' : ''
    const ya = lista && !f.length
    $('sello').hidden = !ya
    if (ya && !completo) avisar('completo', { papel: activo })
    if (ya && !completo)
      animar($('sello'), [
        { opacity: 0, transform: 'rotate(-2deg) scale(2.1)' },
        { opacity: 1, transform: 'rotate(-7deg) scale(.94)', offset: 0.6 },
        { opacity: 1, transform: 'rotate(-7deg) scale(1)' },
      ], 420)
    completo = ya

    const c = $('contador')
    c.hidden = activo !== 'guion'
    if (!c.hidden) {
      const n = T.resumen(d).length
      const mal = a.corto === 'AEPD' && (n > T.RESUMEN_MAX || n < T.RESUMEN_MIN)
      c.className = mal ? 'mal' : ''
      c.textContent = 'Resumen: ' + n + (a.corto === 'AEPD' ? ' de ' + T.RESUMEN_MAX : '') + ' caracteres.' +
        (n > T.RESUMEN_MAX && mal ? ' Acorta tu relato, el formulario no admite más.' : '') +
        (n < T.RESUMEN_MIN && mal ? ' Cuenta algo más, el mínimo son ' + T.RESUMEN_MIN + '.' : '')
    }

    $('notas').replaceChildren(...notas(d).map((s) => Object.assign(document.createElement('li'), { textContent: s })))
    for (const id of ['word', 'pdf', 'copiar']) $(id).disabled = !lista
    $('copiar').lastElementChild.textContent = activo === 'guion' ? 'Copiar resumen' : 'Copiar texto'

    const malo = (v) => d.hayDano && v.trim() !== '' && T.importe(v) === null
    $('error-importe').hidden = !(malo(d.material) || malo(d.moral))
    for (const k of ['material', 'moral']) $(k).setAttribute('aria-invalid', String(malo(d[k])))
  }

  const bloc = $('bloc')
  /** La hoja que se quita sale por un lado y deja ver la que estaba debajo. */
  function apartar(salida) {
    if (quieto.matches) return
    const v = papel.cloneNode(true)
    v.removeAttribute('id')
    v.setAttribute('aria-hidden', 'true')
    v.inert = true
    v.classList.add('volando')
    bloc.append(v)
    v.scrollTop = papel.scrollTop
    v.animate(salida, { duration: 460, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' }).finished.then(() => v.remove(), () => v.remove())
  }

  function elegir(p, conFoco) {
    if (p.dataset.papel === activo) return
    const derecha = pestanas.indexOf(p) > pestanas.findIndex((o) => o.dataset.papel === activo)
    apartar([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: `translate(${derecha ? -34 : 34}%, -5%) rotate(${derecha ? -9 : 9}deg)`, opacity: 0 }])
    activo = bloc.dataset.activo = p.dataset.papel
    $('visor').classList.remove('llama')
    completo = false
    avisar('papel', { papel: activo, derecha })
    for (const o of pestanas) {
      const si = o === p
      o.setAttribute('aria-selected', String(si))
      o.tabIndex = si ? 0 : -1
      if (si) papel.className = 'papel ' + o.className
    }
    papel.setAttribute('aria-labelledby', p.id)
    papel.scrollTop = 0
    $('estado').textContent = ''
    if (conFoco) p.focus()
    pintar()
  }
  pestanas.forEach((p, i) => {
    p.addEventListener('click', () => elegir(p))
    p.addEventListener('keydown', (e) => {
      const salto = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: pestanas.length - 1 }[e.key]
      if (salto === undefined) return
      e.preventDefault()
      elegir(pestanas[(salto + pestanas.length) % pestanas.length], true)
    })
  })

  const TITULOS = { carta: 'carta', guion: 'guion-reclamacion', indemnizacion: 'indemnizacion' }
  function nombreFichero(d, ext) {
    const e = (d.entidad || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
    return [TITULOS[activo], e, hoy()].filter(Boolean).join('-') + '.' + ext
  }
  function bajar(bytes, tipo, nombre) {
    const url = URL.createObjectURL(new Blob([bytes], { type: tipo }))
    const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  function descargar(bytes, tipo, nombre) {
    bajar(bytes, tipo, nombre)
    sinDescargar = false
    $('estado').textContent = 'Descargado: ' + nombre
    avisar('descargado', { papel: activo, nombre })
    apartar([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.4 }, { transform: 'translateY(46%) scale(.86)', opacity: 0 }])
  }
  $('word').addEventListener('click', () => {
    const d = leer()
    descargar(self.Docx.crearDocx(bloques(d)), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', nombreFichero(d, 'docx'))
  })
  $('pdf').addEventListener('click', () => {
    const d = leer()
    const titulo = { carta: 'Solicitud de acceso', guion: 'Guion de reclamación', indemnizacion: 'Reclamación de daños' }[activo]
    descargar(self.Pdf.crearPdf(bloques(d), titulo), 'application/pdf', nombreFichero(d, 'pdf'))
  })
  $('copiar').addEventListener('click', async () => {
    const d = leer()
    try {
      await navigator.clipboard.writeText(activo === 'guion' ? T.resumen(d) : T.aTexto(bloques(d)))
      $('estado').textContent = 'Copiado.'
      sinDescargar = false
    } catch {
      $('estado').textContent = 'El navegador no deja copiar. Selecciona el texto a mano o descarga el Word.'
    }
  })

  form.addEventListener('input', () => {
    sinDescargar = true
    pintar(true)
  })
  form.addEventListener('reset', (e) => {
    if (sinDescargar && !confirm('Se borrará todo lo que has escrito.')) return e.preventDefault()
    sinDescargar = false
    $('estado').textContent = ''
    setTimeout(() => { irA(0); pintar() })
  })
  // Nada se guarda, así que al menos se avisa antes de perderlo.
  addEventListener('beforeunload', (e) => {
    if (sinDescargar) e.preventDefault()
  })

  // ---------- Calendario de plazos ----------
  const entregado = $('entregado')
  const MES = new Intl.DateTimeFormat('es', { month: 'short', timeZone: 'UTC' })
  const HORIZONTE = 12
  // Mientras se teclea, el navegador puede dar años como 0002.
  const dia0 = () => (entregado.value >= '2018-05-25' && entregado.value <= '2100-12-31' ? entregado.value : hoy())
  const vence = (desde, { meses, dias, fijo }) => (fijo ? T.sumarMeses(desde, HORIZONTE) : dias ? T.sumarDias(desde, +dias) : T.sumarMeses(desde, +meses))
  function calendario() {
    const desde = dia0()
    const dia = (iso) => Date.parse(iso + 'T00:00:00Z')
    const largo = dia(T.sumarMeses(desde, HORIZONTE)) - dia(desde)
    const lugar = (iso) => ((dia(iso) - dia(desde)) / largo) * 100 + '%'
    $('meses').replaceChildren(...Array.from({ length: HORIZONTE }, (_, i) => {
      const iso = T.sumarMeses(desde, i)
      const li = document.createElement('li')
      li.textContent = MES.format(dia(iso)).replace('.', '') + (i === 0 || iso.slice(5, 7) === '01' ? '\n' + iso.slice(0, 4) : '')
      li.style.left = lugar(iso)
      return li
    }))
    for (const f of document.querySelectorAll('.barras > li')) {
      const { meses, extra, fijo } = f.dataset
      const fin = vence(desde, f.dataset)
      const tramo = f.querySelector('.tramo')
      tramo.style.setProperty('--fin', lugar(fin))
      tramo.style.setProperty('--extra', extra ? lugar(T.sumarMeses(desde, +meses + +extra)) : '0%')
      tramo.querySelector('b').textContent = fijo || T.fechaLarga(fin) + (extra ? ', o hasta el ' + T.fechaLarga(T.sumarMeses(desde, +meses + +extra)) + ' si lo amplían' : '')
    }
  }
  entregado.value = hoy()
  entregado.addEventListener('input', calendario)
  calendario()
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return
    $('calendario').classList.add('visto')
    o.disconnect()
  }, { rootMargin: '0px 0px -25%' }).observe($('calendario'))

  /** El propio botón dice qué ha pasado y luego vuelve a su texto. */
  function confirmar(boton, texto) {
    const s = boton.querySelector('span')
    boton.dataset.texto = boton.dataset.texto || s.textContent
    s.textContent = $('anuncio').textContent = texto
    clearTimeout(boton.vuelta)
    boton.vuelta = setTimeout(() => { s.textContent = boton.dataset.texto; $('anuncio').textContent = '' }, 3500)
  }
  for (const b of document.querySelectorAll('[data-agenda]')) b.addEventListener('click', () => {
    const fin = vence(dia0(), b.closest('li').dataset)
    bajar(T.agenda(b.dataset.agenda, fin, new Date(), crypto.randomUUID()), 'text/calendar;charset=utf-8', 'plazo-' + b.dataset.agenda + '-' + fin + '.ics')
    confirmar(b, 'Descargado. Ábrelo para guardarlo')
  })
  $('enlace').addEventListener('click', async () => {
    const url = document.querySelector('link[rel="canonical"]').href
    try {
      await navigator.clipboard.writeText(url)
      confirmar($('enlace'), 'Enlace copiado')
    } catch {
      confirmar($('enlace'), url.replace(/^https:\/\/|\/$/g, ''))
    }
  })

  // ---------- Lo que se mueve solo, y solo mientras se ve ----------
  const vigia = new IntersectionObserver((l) => {
    for (const { target: n, isIntersecting: si } of l) {
      n.classList.toggle('a-la-vista', si)
      if (!si || !n.classList.contains('espera')) continue
      n.classList.replace('espera', 'visto')
      // Primero se reparten las hojas. Después, las fichas de detrás empiezan a llamar.
      if (n === $('visor')) setTimeout(() => { if (activo === 'carta') n.classList.add('llama') }, 1600)
    }
  }, { rootMargin: '0px 0px -18%' })
  for (const id of ['promesa', 'visor']) if (!quieto.matches) { $(id).classList.add('espera'); vigia.observe($(id)) }

  // ---------- Los pasos para protegerse. Lo marcado tampoco se guarda ----------
  $('pasos').addEventListener('change', () => {
    const n = $('pasos').querySelectorAll(':checked').length
    $('cuenta').textContent = n === 4 ? 'Los cuatro hechos. Ahora, a reclamar.' : n + ' de 4 pasos'
    $('candadito').firstElementChild.setAttribute('href', n === 4 ? '#i-cerrado' : '#i-abierto')
    dispatchEvent(new CustomEvent('reclama:candado', { detail: n }))
  })

  // ---------- Cabecera ----------
  const menu = $('menu')
  const abrir = (si) => {
    menu.setAttribute('aria-expanded', String(si))
    menu.textContent = si ? 'Cerrar' : 'Menú'
  }
  menu.addEventListener('click', () => abrir(menu.getAttribute('aria-expanded') !== 'true'))
  $('secciones').addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false) })
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { abrir(false); menu.focus() }
  })
  $('secciones').addEventListener('focusout', (e) => {
    if (e.relatedTarget && e.relatedTarget !== menu && !$('secciones').contains(e.relatedTarget)) abrir(false)
  })
  const enlaces = [...document.querySelectorAll('#secciones a')]
  const mirar = new IntersectionObserver((l) => {
    for (const { target, isIntersecting } of l) {
      const a = enlaces.find((x) => x.hash === '#' + target.id)
      if (isIntersecting) a.setAttribute('aria-current', 'true')
      else a.removeAttribute('aria-current')
    }
  }, { rootMargin: '-45% 0px -54%' })
  for (const a of enlaces) mirar.observe(document.querySelector(a.hash))

  // Otra web puede enlazar con la entidad ya puesta: /#entidad=Nombre. Lo que va detrás de # no llega al servidor.
  // Solo admite algo con forma de nombre, para que nadie use el titular para colar un mensaje o un teléfono.
  function traerEntidad() {
    const m = /^#entidad=(.+)/.exec(location.hash)
    if (!m) return
    history.replaceState(null, '', location.pathname)
    let nombre = ''
    try { nombre = decodeURIComponent(m[1].replace(/\+/g, ' ')).normalize('NFC').replace(/\s+/g, ' ').trim() } catch { return }
    if (/^[\p{L}\p{N}][\p{L}\p{N} .,'’&()+/-]{1,79}$/u.test(nombre) && nombre.replace(/\D/g, '').length < 5) form.elements.entidad.value = nombre
  }
  traerEntidad()

  addEventListener('pageshow', () => pintar())
  irA(0)
  pintar()
})()
