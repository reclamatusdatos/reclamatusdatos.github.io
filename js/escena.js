// El mundo de letras. Unas decenas de miles de glifos con posición y velocidad propias viven en la tarjeta gráfica:
// cada uno tiene un destino en la figura que toca (el nombre, el sobre, la lupa, el euro, las cifras) y tira hacia él.
// Al bajar la página van cambiando de destino uno a uno, así que las figuras se deshacen y se rehacen en vuelo.
;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const raiz = document.documentElement
  const quieto = matchMedia('(prefers-reduced-motion: reduce)')
  const LETRA = 'Familjen'
  const azar = Math.random

  // ---------- La frase de la portada ----------
  const palabra = $('palabra')
  const frase = $('frase')
  // La portada y la guía comparten este fichero: cada página trae su frase, y las figuras que no tenga se saltan.
  const INICIO = { frase: frase.textContent, palabra: palabra.textContent }
  let nombre = ''
  function ponerNombre(n) {
    nombre = n
    frase.textContent = n ? 'Tus datos salieron de' : INICIO.frase
    palabra.textContent = n || INICIO.palabra
    palabra.classList.toggle('larga', n.length > 9)
  }

  // ---------- El color de la cabecera sigue a la zona que pasa por debajo ----------
  const zonas = [...document.querySelectorAll('[data-zona]')]
  const barra = document.querySelector('.barra')
  let zonaBarra = ''
  function pintarBarra(y) {
    let z = zonas[0]
    for (const s of zonas) if (s.offsetTop <= y + 30) z = s
    if (z.dataset.zona === zonaBarra) return
    zonaBarra = barra.dataset.zona = z.dataset.zona
    const c = getComputedStyle(barra).getPropertyValue('--fondo').trim()
    document.querySelector('meta[name="theme-color"]').content = c
    raiz.style.background = c
  }

  // ---------- Letras que saltan de la casilla al papel (por encima de la página) ----------
  const chispas = (() => {
    const c = $('chispas')
    const x = c.getContext('2d')
    let vivas = []
    let marcha = 0
    let antes = 0
    function cuadro(ahora) {
      const dt = Math.min(0.033, (ahora - antes) / 1000 || 0.016)
      antes = ahora
      const e = Math.min(devicePixelRatio || 1, 1.5)
      if (c.width !== Math.round(innerWidth * e) || c.height !== Math.round(innerHeight * e)) {
        c.width = Math.round(innerWidth * e)
        c.height = Math.round(innerHeight * e)
      }
      x.setTransform(e, 0, 0, e, 0, 0)
      x.clearRect(0, 0, innerWidth, innerHeight)
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      vivas = vivas.filter((p) => (p.t += dt / p.dura) < 1)
      for (const p of vivas) {
        if (p.t < 0) continue
        const t = p.t
        const s = t * t * (3 - 2 * t)
        const u = 1 - s
        const px = u * u * p.x0 + 2 * u * s * p.x1 + s * s * p.x2 + Math.sin(t * 9 + p.f) * p.o * u
        const py = u * u * p.y0 + 2 * u * s * p.y1 + s * s * p.y2 + Math.cos(t * 7 + p.f) * p.o * u
        x.globalAlpha = Math.min(1, t * 9, (1 - t) * 5)
        x.fillStyle = p.c
        x.font = '700 ' + (p.m * (1 + Math.sin(t * Math.PI) * p.g)).toFixed(1) + 'px ' + LETRA
        x.setTransform(e * Math.cos(p.r * u), e * Math.sin(p.r * u), -e * Math.sin(p.r * u), e * Math.cos(p.r * u), px * e, py * e)
        x.fillText(p.l, 0, 0)
      }
      if (vivas.length) marcha = requestAnimationFrame(cuadro)
      else {
        marcha = 0
        x.setTransform(1, 0, 0, 1, 0, 0)
        x.clearRect(0, 0, c.width, c.height)
      }
    }
    return (lista) => {
      if (quieto.matches) return
      vivas = vivas.concat(lista).slice(-420)
      if (!marcha) { antes = performance.now(); marcha = requestAnimationFrame(cuadro) }
    }
  })()
  // Los colores salen de colores.css, para que cambiar de versión no toque este fichero.
  const color = (el, k) => getComputedStyle(el).getPropertyValue('--' + k).trim()
  const TINTES = color(raiz, 'chispas').split(/\s+/)
  const LETRAS = 'abcdefghijklmnopqrstuvwxyz0123456789@.-'
  const visible = (r) => r.bottom > 0 && r.top < innerHeight

  $('datos')?.addEventListener('input', (e) => {
    const campo = e.target
    const caja = campo.matches('[type="checkbox"], [type="radio"]') ? campo.parentElement : campo
    const texto = (e.data || (campo.matches('select') ? campo.selectedOptions[0].textContent : campo.type === 'date' ? campo.value : campo.parentElement.textContent)).replace(/\s/g, '') || LETRAS
    const signos = [...texto] // por caracteres enteros: un emoji ocupa dos posiciones de la cadena
    // app.js pinta el papel en este mismo aviso, así que la tinta fresca se busca después.
    requestAnimationFrame(() => {
      const o = caja.getBoundingClientRect()
      const papel = $('papel').getBoundingClientRect()
      const tinta = document.querySelector('#papel .tinta-fresca')
      let d = tinta ? tinta.getBoundingClientRect() : papel
      if (!visible(papel)) d = { left: innerWidth * 0.2, right: innerWidth * 0.8, top: innerHeight + 20, bottom: innerHeight + 90 }
      else if (d.top > papel.bottom || d.bottom < papel.top) d = papel
      const corto = !!e.data
      const largo = campo.value && corto ? Math.min(o.width - 20, (campo.value.length + 1) * 11) : o.width / 2
      chispas(Array.from({ length: corto ? 12 : 34 }, (_, i) => {
        const x0 = o.left + 14 + (corto ? largo : azar() * o.width * 0.8)
        const y0 = campo.matches('textarea') ? o.top + o.height * 0.5 : o.bottom - 18
        const x2 = d.left + azar() * Math.max(12, d.right - d.left)
        const y2 = d.top + azar() * Math.max(10, d.bottom - d.top)
        return { l: signos[i % signos.length], c: TINTES[(azar() * TINTES.length) | 0], x0, y0, x2, y2, x1: (x0 + x2) / 2 + (azar() - 0.5) * 240, y1: Math.min(y0, y2) - 60 - azar() * 190,
          t: -azar() * 0.25, dura: 0.55 + azar() * 0.45, f: azar() * 6, o: 10 + azar() * 16, m: 13 + azar() * 11, g: 0.5 + azar() * 1.4, r: (azar() - 0.5) * 5 }
      }))
    })
  })
  function rafaga(n, alPie) {
    const r = $('papel').getBoundingClientRect()
    if (!visible(r)) return
    const texto = [...($('papel').textContent.replace(/\s/g, '') || LETRAS)]
    chispas(Array.from({ length: n }, () => {
      const x0 = r.left + azar() * r.width
      const y0 = alPie ? r.bottom - azar() * 60 : r.top + azar() * r.height
      const a = azar() * Math.PI * 2
      const l = 260 + azar() * 520
      return { l: texto[(azar() * texto.length) | 0], c: TINTES[(azar() * TINTES.length) | 0], x0, y0, x1: x0 + Math.cos(a) * l * 0.6, y1: y0 + Math.sin(a) * l * 0.4 - 160, x2: x0 + Math.cos(a) * l, y2: alPie ? innerHeight + 60 : y0 + Math.sin(a) * l * 0.5 + 260,
        t: -azar() * 0.18, dura: 0.9 + azar() * 0.8, f: azar() * 6, o: 20, m: 13 + azar() * 16, g: azar() * 2.4, r: (azar() - 0.5) * 9 }
    }))
  }
  addEventListener('reclama:completo', () => rafaga(170, false))
  addEventListener('reclama:descargado', () => rafaga(230, true))

  // ---------- Lo que dibuja cada figura (rojo: tono, azul: profundidad, alfa: densidad) ----------
  const tinta = (tono, z, a = 1) => `rgba(${Math.round(tono * 255)},0,${Math.round((z * 0.5 + 0.5) * 255)},${a})`
  const redondo = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r) }

  function letrero(x, w, h, texto) {
    const junta = texto === 'www' ? 0.03 : -0.05
    // Se prueban de una a cuatro líneas y se queda la que deja la letra más grande.
    const trozos = texto.split(/\s+/)
    const tope = /^\d/.test(texto) && texto.length < 9 ? 1 : 5
    x.textBaseline = 'alphabetic'
    let mejor = null
    for (let n = 1; n <= Math.min(tope, trozos.length); n++) {
      const total = trozos.join(' ').length
      const lineas = [[]]
      for (const t of trozos) {
        const l = lineas[lineas.length - 1]
        if (l.length && l.join(' ').length + t.length / 2 > total / n && lineas.length < n) lineas.push([t])
        else l.push(t)
      }
      const filas = lineas.map((l) => l.join(' '))
      x.font = '700 100px ' + LETRA
      x.letterSpacing = junta * 100 + 'px'
      const ancho = Math.max(...filas.map((f) => x.measureText(f).width))
      const m = x.measureText('dlpg')
      const alto = 84 * (filas.length - 1) + Math.max(...filas.map((f) => x.measureText(f).actualBoundingBoxAscent)) + x.measureText(filas[filas.length - 1]).actualBoundingBoxDescent
      const cuerpo = Math.min((w / ancho) * 100, (h / alto) * 100, 520)
      if (!mejor || cuerpo > mejor.cuerpo) mejor = { cuerpo, filas, alto: (alto * cuerpo) / 100, m }
    }
    const { cuerpo, filas } = mejor
    x.font = '700 ' + cuerpo + 'px ' + LETRA
    x.letterSpacing = cuerpo * junta + 'px'
    x.fillStyle = tinta(1, 0)
    let y = (h - mejor.alto) / 2 + Math.max(...filas.map((f) => x.measureText(f).actualBoundingBoxAscent))
    for (const f of filas) { x.fillText(f, 0, y); y += cuerpo * 0.84 }
    return { cuerpo, base: (h - mejor.alto) / 2 + Math.max(...filas.map((f) => x.measureText(f).actualBoundingBoxAscent)), sube: x.measureText('d').fontBoundingBoxAscent, baja: x.measureText('d').fontBoundingBoxDescent }
  }

  const FIGURAS = {
    sobre(x, w, h) {
      const l = Math.min(w * 0.94, h * 1.02)
      const a = l * 0.62
      const X = (w - l) / 2
      const Y = h - a - h * 0.03
      const g = l * 0.022
      x.lineJoin = 'round'
      // La carta asoma con sus renglones
      const cx = X + l * 0.12
      const cw = l * 0.76
      const cy = Y - h * 0.36
      x.fillStyle = tinta(1, -0.1, 0.05); redondo(x, cx, cy, cw, h * 0.62, 10); x.fill()
      x.lineWidth = g; x.strokeStyle = tinta(1, -0.1); x.stroke()
      x.fillStyle = tinta(1, 0)
      x.fillRect(cx + cw * 0.1, cy + h * 0.05, cw * 0.34, h * 0.026)
      ;[0.8, 0.72, 0.8, 0.5, 0.78].forEach((q, i) => { x.fillStyle = tinta(i === 3 ? 0 : 0.9, 0, 0.9); x.fillRect(cx + cw * 0.1, cy + h * (0.115 + i * 0.047), cw * q, h * 0.017) })
      // Bolsillo delantero: tapa la carta
      x.save(); x.globalCompositeOperation = 'destination-out'; redondo(x, X, Y, l, a, 14); x.fill(); x.restore()
      x.fillStyle = tinta(0, 0.35, 0.2); redondo(x, X, Y, l, a, 14); x.fill()
      x.lineWidth = g * 1.2; x.strokeStyle = tinta(1, 0.45); x.stroke()
      x.beginPath(); x.moveTo(X + 6, Y + 6); x.lineTo(X + l / 2, Y + a * 0.6); x.lineTo(X + l - 6, Y + 6); x.stroke()
      x.beginPath(); x.moveTo(X + 6, Y + a - 6); x.lineTo(X + l * 0.38, Y + a * 0.46); x.moveTo(X + l - 6, Y + a - 6); x.lineTo(X + l * 0.62, Y + a * 0.46); x.stroke()
    },
    lupa(x, w, h) {
      const l = Math.min(w, h * 1.05)
      const X = (w - l) / 2
      const g = l * 0.02
      x.lineJoin = 'round'
      // Carpeta con pestaña y hojas
      x.fillStyle = tinta(1, -0.5, 0.12); redondo(x, X + l * 0.12, h * 0.05, l * 0.62, h * 0.5, 8); x.fill()
      x.lineWidth = g * 0.9; x.strokeStyle = tinta(1, -0.5); x.stroke()
      ;[0.44, 0.5, 0.3, 0.48].forEach((q, i) => { x.fillStyle = tinta(1, -0.45, 0.85); x.fillRect(X + l * 0.18, h * (0.115 + i * 0.05), l * q, h * 0.016) })
      const c = new Path2D()
      const cy = h * 0.3
      const ch = h * 0.6
      c.moveTo(X + 8, cy + ch); c.lineTo(X + 8, cy - h * 0.055); c.lineTo(X + l * 0.3, cy - h * 0.055); c.lineTo(X + l * 0.36, cy); c.lineTo(X + l * 0.86, cy); c.lineTo(X + l * 0.86, cy + ch); c.closePath()
      x.save(); x.globalCompositeOperation = 'destination-out'; x.fill(c); x.restore()
      x.fillStyle = tinta(0, -0.1, 0.24); x.fill(c)
      x.lineWidth = g * 1.1; x.strokeStyle = tinta(0, 0); x.stroke(c)
      // Lupa delante
      const r = l * 0.235
      const lx = X + l * 0.63
      const ly = h * 0.52
      x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(lx, ly, r * 1.12, 0, 7); x.fill()
      x.lineWidth = l * 0.115; x.lineCap = 'round'; x.beginPath(); x.moveTo(lx + r * 0.8, ly + r * 0.8); x.lineTo(X + l * 0.95, h * 0.94); x.stroke(); x.restore()
      x.lineWidth = l * 0.045; x.strokeStyle = tinta(1, 0.75); x.beginPath(); x.arc(lx, ly, r, 0, 7); x.stroke()
      x.lineCap = 'round'; x.lineWidth = l * 0.075; x.beginPath(); x.moveTo(lx + r * 0.84, ly + r * 0.84); x.lineTo(X + l * 0.94, h * 0.93); x.stroke()
      x.save(); x.beginPath(); x.arc(lx, ly, r * 0.86, 0, 7); x.clip()
      x.font = '700 ' + r * 0.92 + 'px ' + LETRA; x.fillStyle = tinta(0, 0.6); x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '0px'
      x.fillText('DNI', lx, ly + r * 0.03); x.restore()
    },
    acuse(x, w, h) {
      // Un sobre certificado, con su sello y su marca de entregado
      const l = Math.min(w * 0.9, h * 1.45)
      const a = l * 0.6
      const X = 4
      const Y = (h - a) / 2
      const g = l * 0.024
      x.lineJoin = x.lineCap = 'round'
      x.fillStyle = tinta(0, 0, 0.16); redondo(x, X + g, Y, l - g * 2, a, 10); x.fill()
      x.lineWidth = g; x.strokeStyle = tinta(1, 0); x.stroke()
      x.beginPath(); x.moveTo(X + g * 2, Y + g); x.lineTo(X + l / 2, Y + a * 0.56); x.lineTo(X + l - g * 2, Y + g); x.stroke()
      const r = l * 0.17
      const cx = X + l * 0.8
      const cy = Y + a * 0.74
      x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx, cy, r * 1.16, 0, 7); x.fill(); x.restore()
      x.fillStyle = tinta(1, 0.5); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill()
      x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = g * 1.5; x.beginPath(); x.moveTo(cx - r * 0.44, cy + r * 0.04); x.lineTo(cx - r * 0.1, cy + r * 0.38); x.lineTo(cx + r * 0.48, cy - r * 0.34); x.stroke(); x.restore()
    },
    candado(x, w, h, pasos) {
      // El arco baja un poco con cada paso, y con el último encaja en el cuerpo.
      const l = Math.min(w * 0.92, h * 0.86)
      const X = Math.max(4, (w - l) / 2 - w * 0.12)
      const alto = h * 0.5
      const Y = h - alto - 4
      const sube = (1 - pasos / 4) * h * 0.13
      const g = l * 0.125
      const r = l * 0.27
      const cx = X + l / 2
      const cy = Y - h * 0.085 - sube
      x.lineCap = 'butt'
      x.lineWidth = g
      x.strokeStyle = tinta(1, -0.1)
      x.beginPath(); x.moveTo(cx - r, Y + 4); x.lineTo(cx - r, cy); x.arc(cx, cy, r, Math.PI, 0); x.lineTo(cx + r, pasos < 4 ? Y - sube : Y + 4); x.stroke()
      x.fillStyle = tinta(0, 0.3); redondo(x, X, Y, l, alto, l * 0.04); x.fill()
      x.save()
      x.globalCompositeOperation = 'destination-out'
      const m = Y + alto / 2
      if (pasos < 4) {
        x.beginPath(); x.arc(cx, m - alto * 0.1, alto * 0.13, 0, 7); x.fill()
        x.fillRect(cx - alto * 0.055, m - alto * 0.08, alto * 0.11, alto * 0.33)
      } else {
        x.lineWidth = l * 0.095; x.lineCap = x.lineJoin = 'round'
        x.beginPath(); x.moveTo(cx - l * 0.2, m + alto * 0.02); x.lineTo(cx - l * 0.05, m + alto * 0.22); x.lineTo(cx + l * 0.22, m - alto * 0.2); x.stroke()
      }
      x.restore()
    },
    balanza(x, w, h) {
      const l = Math.min(w, h * 1.12)
      const cx = w / 2
      const g = l * 0.032
      x.lineCap = x.lineJoin = 'round'
      x.strokeStyle = tinta(1, 0); x.fillStyle = tinta(1, 0)
      x.lineWidth = g * 1.3
      x.beginPath(); x.moveTo(cx, h * 0.12); x.lineTo(cx, h * 0.9); x.stroke()
      x.beginPath(); x.moveTo(cx - l * 0.19, h * 0.93); x.lineTo(cx + l * 0.19, h * 0.93); x.stroke()
      x.beginPath(); x.arc(cx, h * 0.1, g * 1.3, 0, 7); x.fill()
      // El astil, inclinado: el resultado no está decidido
      const dx = l * 0.36
      const dy = h * 0.075
      x.lineWidth = g; x.beginPath(); x.moveTo(cx - dx, h * 0.24 + dy); x.lineTo(cx + dx, h * 0.24 - dy); x.stroke()
      for (const [q, y0] of [[-1, h * 0.24 + dy], [1, h * 0.24 - dy]]) {
        const px = cx + q * dx
        const r = l * 0.135
        const py = y0 + h * 0.34
        x.lineWidth = g * 0.36; x.strokeStyle = tinta(1, 0, 0.9)
        x.beginPath(); x.moveTo(px - r, py); x.lineTo(px, y0); x.lineTo(px + r, py); x.stroke()
        x.fillStyle = tinta(0, 0.3); x.beginPath(); x.ellipse(px, py, r * 1.12, r * 0.62, 0, 0, Math.PI); x.fill()
        x.lineWidth = g * 0.7; x.strokeStyle = tinta(1, 0.3); x.beginPath(); x.moveTo(px - r * 1.12, py); x.lineTo(px + r * 1.12, py); x.stroke()
      }
    },
    euro(x, w, h) {
      x.font = '700 ' + h * 1.22 + 'px ' + LETRA
      x.letterSpacing = '0px'
      const m = x.measureText('€')
      const e = Math.min(1, (w * 0.98) / m.width)
      x.font = '700 ' + h * 1.22 * e + 'px ' + LETRA
      const n = x.measureText('€')
      x.fillStyle = tinta(1, 0)
      x.fillText('€', (w - n.width) / 2, h / 2 + (n.actualBoundingBoxAscent - n.actualBoundingBoxDescent) / 2)
    },
  }

  // ---------- WebGL ----------
  const lienzo = $('mundo')
  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
  /** Sin WebGL, o si la tarjeta gráfica no puede con esto, la página se queda con sus colores planos. */
  function plana() {
    const alBajar = () => pintarBarra(scrollY)
    addEventListener('reclama:datos', (e) => ponerNombre(e.detail.d.entidad.trim()))
    addEventListener('scroll', alBajar, { passive: true })
    alBajar()
  }
  if (!gl) return plana()

  const RUIDO = `
  vec3 remolino(vec3 p, float t) {
    // Cada componente depende solo de las otras dos: el campo gira sin acumular ni vaciar.
    vec3 a = vec3(sin(p.y * 1.7 + t) + cos(p.z * 1.3 - t * .7), sin(p.z * 1.9 + t * .8) + cos(p.x * 1.5 + t * .6), sin(p.x * 1.6 - t * .9) + cos(p.y * 1.2 + t * .5));
    p = p.yzx * 2.3 + a * .6;
    return a + .55 * vec3(sin(p.y * 1.6 - t * 1.3) + cos(p.z * 1.8 + t), sin(p.z * 1.4 + t * 1.1) + cos(p.x * 1.9 - t), sin(p.x * 1.5 + t * 1.2) + cos(p.y * 1.7 - t * .8));
  }
  float ola(float x, float t, float n) {
    return (sin(x * .0052 + t * .45 + n * 2.) * 20. + sin(x * .0131 - t * .6 + n) * 9. + sin(x * .031 + t * .9) * 3.5);
  }`

  const MOVER = `#version 300 es
  precision highp float;
  in vec4 aPos, aVel, aA, aB, aS;
  uniform float dt, t, uPaso, uSalto, uScroll, uCaudal;
  uniform vec2 uV, uGiroA, uGiroB, uArrastre;
  uniform vec3 uCA, uCB, uFugaA, uFugaB, uAnilloA, uAnilloB;
  uniform vec4 uRaton; uniform vec2 uRatonV;
  uniform float uLado;
  out vec4 vPos, vVel;
  ${RUIDO}
  vec3 girar(vec3 q, vec2 g) {
    float c = cos(g.x), s = sin(g.x); q = vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s);
    c = cos(g.y); s = sin(g.y); return vec3(q.x, q.y * c - q.z * s, q.z * c + q.y * s);
  }
  void main() {
    // Uno de cada nueve no pertenece a ninguna figura: flota por delante y por detrás.
    if (aS.w < .11) {
      float z = mix(-900., 560., aS.z * aS.z * .55 + aS.z * .45);
      float k = 1200. / (1200. - z);
      vec2 b = uV * 1.5 / k;
      vec3 q = vec3(aS.x * b.x + t * (6. + 14. * aS.y), aS.y * b.y - uScroll * .55 - t * (5. + 9. * aS.x), z);
      q.xy = mod(q.xy, b) - b * .5;
      q += remolino(q * .003, t * .3) * 16.;
      vec2 m = q.xy * k - uRaton.xy; float d = length(m) + .01;
      q.xy += m / d * pow(max(0., 1. - d / (uRaton.w * 1.4)), 2.) * 90. * uRaton.z;
      vPos = vec4(q, .55); vVel = vec4(0., 0., 0., aS.x < .5 ? 0. : 1.);
      return;
    }
    float q = smoothstep(aS.x * .72, aS.x * .72 + .28, uPaso);
    bool b = q > .5;
    vec4 o = b ? aB : aA; vec3 centro = b ? uCB : uCA; vec3 fuga = b ? uFugaB : uFugaA; vec3 anillo = b ? uAnilloB : uAnilloA;
    vec3 casa;
    // 0: cara de la figura. 1: sobrante, solo se ve en la fuga y en los viajes. 2: canto, el grosor de la figura.
    float papel = floor(o.w * .5 + .01), tono = o.w - papel * 2., alfa = 1.;
    float suerte = fract(aS.x * 91.37 + aS.z * 13.71);
    bool sobra = papel > .5 && papel < 1.5, sale = suerte < uCaudal;
    if (sobra) alfa = 0.;
    if (anillo.x > .5) {
      vec2 m = anillo.yz + o.y;
      float l = fract(o.x + t * mix(.006, .02, aS.y)) * 4. * (m.x + m.y);
      vec2 q = l < 2. * m.x ? vec2(l - m.x, -m.y) : l < 2. * (m.x + m.y) ? vec2(m.x, l - 2. * m.x - m.y)
        : l < 4. * m.x + 2. * m.y ? vec2(3. * m.x + 2. * m.y - l, m.y) : vec2(-m.x, 4. * m.x + 3. * m.y - l);
      casa = vec3(q + vec2(sin(t * .7 + aS.z * 40.), cos(t * .6 + aS.x * 40.)) * 9., o.z) + centro;
    } else casa = girar(o.xyz, b ? uGiroB : uGiroA) + centro;
    vec3 meta = casa; float rigor = 1.; bool renace = false; float suelta = 0.;
    if (fuga.x > 0.) {
      // La palabra se vacía por un lado: el glifo se suelta, recorre la corriente y vuelve a nacer en su letra.
      float lado = (o.x - fuga.z) / fuga.y;
      float ruido = sin(o.y * .031 + lado * 5.) * .10 + sin(o.y * .083 - t * .5) * .05;
      float L = smoothstep(.45, 1.25, lado + ruido) * .6 + .008;
      if (sobra ? sale : L * fuga.x > aS.z) {
        float ritmo = 1. / (5. + 5. * aS.y);
        float f = fract(t * ritmo + aS.y * 7.13 + aS.x * 3.7), g = fract((t - dt) * ritmo + aS.y * 7.13 + aS.x * 3.7);
        float quieta = sobra ? .03 : mix(.4, .12, L);
        renace = g > f;
        if (f > quieta) {
          float u = (f - quieta) / (1. - quieta); suelta = u;
          float w = 1. - u;
          // Dos de cada tres van en hilos, uno detrás de otro, como renglones que se escapan.
          vec2 n = vec2(fract(aS.x * 41.7), fract(aS.x * 17.3)) - .5;
          float hilo = floor(fract(aS.z * 57.3) * 22.) / 22. - .5;
          if (aS.w > .3) n = vec2(hilo, fract(hilo * 7.7 + .5) - .5) + (n * .012);
          n += vec2(sin(u * 7. + n.y * 9. + t * .6), cos(u * 6. - t * .5 + n.x * 8.)) * .07 * u;
          // Curva: sale por la derecha, cae y cruza hacia la cámara
          float der = max(centro.x + fuga.z + fuga.y, uV.x * .12);
          vec2 p1 = vec2(mix(der, uV.x * .5, .6) + n.x * 260., casa.y - 90. + n.y * 220.);
          vec2 p2 = vec2(uV.x * (.47 + n.x * .22), centro.y + uV.y * .34 + n.y * 190.);
          vec2 p3 = vec2(uV.x * (.06 + n.x * .62) * uLado, uV.y * .5 + 250. + n.y * 120.);
          float cerca = step(.968, aS.w);
          p2 = mix(p2, vec2(uV.x * (.16 + n.x * .3), centro.y + uV.y * (.2 + n.y * .3)), cerca);
          p3 = mix(p3, vec2(-uV.x * .34, uV.y * (.16 + n.y * .5)), cerca);
          vec2 c = w * w * w * casa.xy + 3. * w * w * u * p1 + 3. * w * u * u * p2 + u * u * u * p3;
          float z = (sobra ? mix(-760., 900., fract(suerte * 57.)) : 200.) * u * sqrt(u) + n.x * 160. * u;
          z = mix(z, 620. * u, cerca);
          meta = vec3(c, z); rigor = .32;
          tono = fract(suerte * 37.) < .16 ? 1. : 1. - smoothstep(.0, .16, u); alfa = smoothstep(1., .86, u) * (sobra ? smoothstep(.12, .42, u) : 1.);
        } else alfa = sobra ? 0. : smoothstep(0., .22, f / quieta);
      }
    }
    vec3 pos = aPos.xyz, vel = aVel.xyz;
    if (uSalto > .5 || renace) { vPos = vec4(renace && uSalto < .5 ? casa : meta, renace && uSalto < .5 ? 0. : alfa); vVel = vec4(0., 0., 0., tono); return; }
    pos.y += b ? uArrastre.y : uArrastre.x;
    vec3 dif = meta - pos; float lejos = length(dif);
    // Tras un salto largo de página nadie llega desde más allá de una pantalla y pico: la figura se forma siempre a tiempo.
    float tope = (uV.x + uV.y) * .62;
    if (lejos > tope) { pos = meta - dif / lejos * tope; dif = meta - pos; lejos = tope; }
    if (sobra && sale && suelta == 0.) alfa = smoothstep(50., 320., lejos) * .8;
    float k = mix(46., 130., aS.y) * rigor;
    vec3 ace = dif * k;
    float limite = max(13000., lejos * 26.); float la = length(ace); if (la > limite) ace *= limite / la;
    float viaje = smoothstep(20., 420., lejos);
    ace += remolino(pos * .0042 + aS.z * .35, t * .55) * (viaje * 2600. + suelta * 240. + 5.);
    vec2 m = pos.xy * (1200. / (1200. - pos.z)) - uRaton.xy; float d = length(m) + .01;
    float e = max(0., 1. - d / uRaton.w); e *= e * uRaton.z;
    ace.xy += (m / d * 15000. + vec2(-m.y, m.x) / d * 3600.) * e + uRatonV * e * 9.;
    ace.z += (aS.z - .3) * 7000. * e;
    vel = (vel + ace * dt) * exp(-dt * mix(8.6, 14., aS.y) * mix(.62, 1., rigor));
    pos += vel * dt;
    vPos = vec4(pos, mix(aPos.w, alfa, min(1., dt * 9.)));
    vVel = vec4(vel, mix(aVel.w, tono, min(1., dt * 7.)));
  }`

  const PINTAR = `#version 300 es
  precision highp float;
  in vec4 aPos, aVel, aA, aB, aS;
  uniform float t, uPaso, uDpr, uTamA, uTamB, uAlfaA, uAlfaB, uSuelta;
  uniform vec2 uFirme;
  uniform vec2 uV, uCam;
  uniform float uZY[8]; uniform vec3 uG1[8], uG2[8], uF[8], uS[8]; uniform int uZN;
  uniform vec4 uTexto[28]; uniform int uTN, uTF; uniform float uAire;
  uniform vec4 uNombre; uniform vec2 uCasaA, uCasaB;
  out vec3 vColor, vSombra; out float vAlfa; flat out vec2 vGiro; flat out vec2 vCelda; out float vNivel;
  ${RUIDO}
  void main() {
    vec3 p = aPos.xyz;
    float c = cos(uCam.x), s = sin(uCam.x); p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
    c = cos(uCam.y); s = sin(uCam.y); p = vec3(p.x, p.y * c - p.z * s, p.z * c + p.y * s);
    float k = 1200. / max(60., 1200. - p.z);
    vec2 q = p.xy * k;
    gl_Position = vec4(q.x / (uV.x * .5), -q.y / (uV.y * .5), 0., 1.);
    bool libre = aS.w < .11;
    bool b = smoothstep(aS.x * .72, aS.x * .72 + .28, uPaso) > .5;
    float rapido = length(aVel.xyz);
    float w = b ? aB.w : aA.w, papel = libre ? 3. : floor(w * .5 + .01);
    float base = libre ? 18. : (b ? uTamB : uTamA), dado = fract(aS.y * 13.7);
    // Fotos, tarjetas, documentos: solo entre lo suelto. En una figura no dejarían leer.
    bool dato = libre ? fract(aS.x * 211.7) < .3 : papel > .5 && papel < 1.5 && fract(aS.z * 311.7) < .05;
    // En la figura, casi todas del mismo cuerpo y alguna mayor. Fuera de ella, de todos los tamaños.
    float tam = base * (papel < .5 ? (dado > .955 ? 1.55 : mix(.94, 1.1, dado)) : papel < 2.5 && papel > 1.5 ? mix(.6, .78, dado) : mix(.68, 1.3, dado)) * k * (1. + smoothstep(300., 1800., rapido) * .45);
    float borroso = smoothstep(p.z > 0. ? 330. : 260., 680., abs(p.z)) * (p.z > 0. ? 1. : .55);
    tam *= (1. + borroso * .5) * (dato ? 1.9 : 1.);
    gl_PointSize = min(tam * uDpr * 1.5, 220.);
    vNivel = borroso * 3.2;
    int z = 0;
    float Y = q.y + uV.y * .5, X = q.x + uV.x * .5;
    for (int i = 1; i < uZN; i++) if (Y > uZY[i] + ola(X, t, float(i))) z = i;
    vColor = mix(uG1[z], uG2[z], aVel.w);
    float v = fract(aS.y * 53.1);
    if (libre) vColor = mix(vColor, uF[z], .1 * v);
    else if (papel < .5) {
      // La mayoría a pleno color, unas pocas del otro y otras algo apagadas: se lee letra a letra.
      if (v < .085) vColor = mix(uG2[z], uG1[z], aVel.w);
      else if (v > .8) vColor = mix(vColor, uF[z], .34);
      vColor = mix(vColor, uF[z], smoothstep(-25., -90., p.z) * .5);
    } else if (papel > 1.5) vColor = mix(uG1[z], uS[z], mix(.24, .46, v));
    else vColor = mix(mix(vColor, uF[z], .4 * v * v), uS[z], smoothstep(120., -620., p.z) * .75);
    if (dato) vColor = fract(v * 7.) < .5 ? uG2[z] : uG1[z];
    float alfa = libre ? mix(.5, .8, aS.x) : (b ? uAlfaB : uAlfaA);
    if (!libre) alfa = min(1., alfa * (1. + smoothstep(250., 1500., rapido) * 1.5));
    alfa *= aPos.w * mix(1., .34, borroso) * smoothstep(60., 260., 1200. - p.z);
    if (p.z < 0.) alfa *= mix(1., .4, smoothstep(-100., -900., p.z));
    // Donde hay texto, lo suelto y lo que va de paso desaparece. La figura ya formada no estorba: nunca pisa un texto.
    float firme = libre || (papel > .5 && papel < 1.5) ? 0. : smoothstep(150., 40., rapido) * (b ? uFirme.y : uFirme.x);
    // El hueco no tiene borde: es redondeado, ondula, y cada letra se desvanece a una distancia distinta del texto.
    float turno = fract(aS.z * 57.31 + aS.x * 23.17);
    float onda = (sin(X * .017 + Y * .011 + t * .25) + sin(Y * .023 - X * .009)) * .11;
    for (int i = 0; i < uTN; i++) {
      vec4 r = uTexto[i];
      float aire = i < uTF ? uAire : 60.;
      float d = length(max(max(r.xy - vec2(X, Y), vec2(X, Y) - r.zw), 0.)) / aire;
      float deja = smoothstep(0., .5, d - .06 - turno * .55 + onda * step(.001, d));
      alfa *= mix(i < uTF ? firme : 0., 1., deja);
    }
    // La nube es del mismo color que el nombre y se lo comería: lo que no está en su letra casi se apaga al pasar por detrás.
    float ajena = libre ? 1. : smoothstep(12., 64., distance(aPos.xy, (b ? aB : aA).xy + (b ? uCasaB : uCasaA)));
    float fuera = length(max(max(uNombre.xy - vec2(X, Y), vec2(X, Y) - uNombre.zw), 0.));
    alfa *= mix(1., mix(dato ? 0. : .045, 1., smoothstep(0., 90., fuera - turno * 50. - (dato ? 26. : 0.))), ajena);
    if (alfa < .006) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; }
    vAlfa = alfa; vSombra = uS[z];
    float g = (libre ? (aS.y - .5) * 1.6 + sin(t * .4 + aS.x * 20.) * .5 : (aS.z - .5) * (papel < .5 ? .24 : .7)) + (aS.z - .5) * smoothstep(120., 1100., rapido) * 7.;
    if (!b && !libre && uSuelta > 0. && aVel.w < .5 && rapido > 40.) g = atan(aVel.y, aVel.x) + (aVel.x < 0. ? 3.1416 : 0.);
    if (dato) g = (aS.z - .5) * .7 + sin(t * .5 + aS.x * 20.) * .15;
    vGiro = vec2(cos(g), sin(g));
    float n = fract(aS.y * 91.7 + aS.x * 13.1);
    n = floor(papel < .5 || papel > 1.5 && papel < 2.5 ? 8. + n * 55.99 : n * 63.99);
    if (dato) n = 64. + floor(fract(aS.y * 57.7 + aS.x * 3.3) * 15.99);
    vCelda = vec2(mod(n, 8.), floor(n / 8.));
  }`

  const COLOREAR = `#version 300 es
  precision mediump float;
  in vec3 vColor, vSombra; in float vAlfa; flat in vec2 vGiro; flat in vec2 vCelda; in float vNivel;
  uniform sampler2D uLetras;
  out vec4 color;
  void main() {
    vec2 u = (gl_PointCoord - .5) * 1.42;
    u = vec2(u.x * vGiro.x + u.y * vGiro.y, u.y * vGiro.x - u.x * vGiro.y) + .5;
    if (u.x < .02 || u.y < .02 || u.x > .98 || u.y > .98) discard;
    vec2 q = (vCelda + u) / vec2(8., 10.);
    float a = texture(uLetras, q, vNivel - .8).r;
    if (vNivel < .4) a = smoothstep(.1, .82, a);
    // El halo y el desenfoque se apagan antes del borde de la casilla: si no, cada letra enseña un cuadrado.
    vec2 orilla = min(u, 1. - u);
    float borde = smoothstep(.02, .14, min(orilla.x, orilla.y));
    a *= mix(1., borde, min(1., vNivel));
    float s = borde * smoothstep(.16, .56, textureLod(uLetras, q, 2.8).r) * mix(.7, .85, step(.5, vSombra.g)) * (1. - min(1., vNivel));
    float o = a + s * (1. - a);
    if (o * vAlfa < .004) discard;
    color = vec4(vColor * a + vSombra * s * (1. - a), o) * vAlfa;
  }`

  const FONDO_V = `#version 300 es
  void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`
  const FONDO_F = `#version 300 es
  precision highp float;
  uniform float t, uDpr; uniform vec2 uV; uniform float uZY[8], uZS[8]; uniform vec3 uZC[8], uZL[8]; uniform int uZN; uniform vec3 uFoco;
  out vec4 color;
  ${RUIDO}
  void main() {
    vec2 p = gl_FragCoord.xy / uDpr; p.y = uV.y - p.y;
    float r = length((p - uFoco.xy) / vec2(uV.x, uV.x * .8)) * 1.5;
    float luz = exp(-r * r * 2.2) * smoothstep(50., 300., p.y);
    vec3 c = mix(uZC[0], uZL[0], luz * uFoco.z);
    for (int i = 1; i < uZN; i++) {
      float e = p.y - uZY[i] - ola(p.x, t, float(i)) * (uZS[i] > 40. ? 0. : 1.);
      c = mix(c, mix(uZC[i], uZL[i], luz * .55), smoothstep(-uZS[i], uZS[i], e));
    }
    // Un grano mínimo evita las bandas en los degradados.
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
    color = vec4(c, 1.);
  }`

  function programa(v, f, salidas) {
    const p = gl.createProgram()
    for (const [tipo, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(tipo)
      gl.shaderSource(o, s)
      gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o))
      gl.attachShader(p, o)
    }
    if (salidas) gl.transformFeedbackVaryings(p, salidas, gl.SEPARATE_ATTRIBS)
    for (const [i, n] of ['aPos', 'aVel', 'aA', 'aB', 'aS'].entries()) gl.bindAttribLocation(p, i, n)
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p))
    const u = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name
      u[n.replace('[0]', '')] = gl.getUniformLocation(p, n)
    }
    return { p, u }
  }

  const estrecho = () => innerWidth < 720
  const N = estrecho() || (navigator.hardwareConcurrency || 8) < 5 ? 17000 : 46000
  let mover, pintar, fondo
  try {
    mover = programa(MOVER, '#version 300 es\nprecision lowp float;\nvoid main() {}', ['vPos', 'vVel'])
    pintar = programa(PINTAR, COLOREAR)
    fondo = programa(FONDO_V, FONDO_F)
  } catch {
    return plana()
  }

  const bufer = (datos, uso) => {
    const b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, datos, uso)
    return b
  }
  // Las que flotan van las primeras: se pintan antes, o sea detrás, y ninguna figura cuenta con ellas.
  const LIBRES = Math.round(N * 0.11)
  const semillas = Float32Array.from({ length: N * 4 }, (_, i) => i % 4 < 3 ? azar() : i / 4 < LIBRES ? azar() * 0.1099 : 0.111 + azar() * 0.889)
  const inicio = new Float32Array(N * 4)
  for (let i = 0; i < N; i++) {
    // Todo empieza dentro de un punto a la derecha: al abrir la página, los datos entran a chorro.
    inicio[i * 4] = innerWidth * (0.12 + azar() * 0.7)
    inicio[i * 4 + 1] = (azar() - 0.5) * innerHeight * 1.6
    inicio[i * 4 + 2] = (azar() - 0.3) * 700
  }
  const bSem = bufer(semillas, gl.STATIC_DRAW)
  const estado = [0, 1].map(() => ({ pos: bufer(inicio, gl.DYNAMIC_COPY), vel: bufer(new Float32Array(N * 4), gl.DYNAMIC_COPY), tf: gl.createTransformFeedback() }))
  for (const e of estado) {
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, e.tf)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, e.pos)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, e.vel)
  }
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null)
  const vao = gl.createVertexArray()
  const vacio = gl.createVertexArray()
  const atributo = (i, b) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0)
  }

  // ---------- Atlas de letras ----------
  // No solo se filtran letras: foto, documento, carpeta, tarjeta, DNI, llave, correo, móvil, cámara, historia clínica,
  // ubicación, casa, persona, candado abierto, fecha y conversación. En una rejilla de 24, y lo que se solapa se vacía.
  const DATOS = [
    'M2 4h20v16H2zM4.5 6.500v8l4-4 4 4 2.500-2.500 4.500 4.500v-10zM15 8h3v3h-3z',
    'M4 1h11l5 5v17H4zM14 2.800V7h4.200zM7 10h10v2H7zM7 14h10v2H7zM7 18h6v2H7z',
    'M1.500 4h8l2.500 3h10.500v13.500h-21zM3.700 10h16.600v2H3.700z',
    'M1 5h22v14.500H1zM1 8.500h22v3H1zM4 14.500h6v2H4z',
    'M1 4h22v16.500H1zM5 7.500h5v5H5zM3.800 14h7.400v3.500H3.800zM13.500 8h7v2h-7zM13.500 11.700h7v2h-7zM13.500 15.400h5v2h-5z',
    'M7 6a6 6 0 1 0 5.600 8H15v3h3v-3h1.500v3.500H23V10H12.600A6 6 0 0 0 7 6zM7 9.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z',
    'M1 4.500h22v15H1zM3 6l9 7 9-7v2.700l-9 7-9-7z',
    'M6 1h12v22H6zM8 4h8v13.500H8zM10.700 19.200h2.600v2h-2.600z',
    'M1 6h5.500l2-3h7l2 3H23v14H1zM12 8.300a4.600 4.600 0 1 0 0 9.200 4.600 4.600 0 0 0 0-9.200zM12 10.700a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400z',
    'M2 2h20v20H2zM9.700 5.500h4.600v4.200h4.200v4.600h-4.200v4.200H9.700v-4.200H5.500V9.700h4.200z',
    'M12 1a8 8 0 0 0-8 8c0 5.500 8 14 8 14s8-8.500 8-14a8 8 0 0 0-8-8zM12 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
    'M12 1.500l-11 10h3V22h16V11.500h3zM9.500 14h5v8h-5z',
    'M12 1.500a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2.500 22.500c0-6 4-9 9.500-9s9.500 3 9.500 9z',
    'M3 11h18v12H3zM10.700 14.500h2.600v5h-2.600zM6 11V6.500a5.500 5.500 0 0 1 10.600-2l-2.400 1A3 3 0 0 0 8.600 6.500V11z',
    'M2 4h4V1.500h3V4h6V1.500h3V4h4v18.500H2zM4.500 9.500h15V20h-15zM7 12h3.500v3H7zM13 12h3.500v3H13z',
    'M1.500 3h21v14.500H11l-5.500 5v-5h-4zM5 7h14v2.200H5zM5 11.500h9v2.200H5z',
  ]
  function atlas() {
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 640 })
    const x = c.getContext('2d')
    x.fillStyle = '#000'
    x.fillRect(0, 0, 512, 640)
    x.fillStyle = '#fff'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '700 48px ' + LETRA
    // Los signos finos van en la primera fila: la cara de las figuras no los usa, porque dejan agujeros.
    const g = '.-_ijlrtabcdeghkmnñopqsuvwxyz023456789@@@€#&ABDEHKMNRSTXYGQZ2345'
    for (let i = 0; i < 64; i++) x.fillText(g[i], (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34)
    for (const [i, d] of DATOS.entries()) {
      x.setTransform(1.9, 0, 0, 1.9, (i % 8) * 64 + 32 - 22.8, 512 + Math.floor(i / 8) * 64 + 32 - 22.8)
      x.fill(new Path2D(d), 'evenodd')
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4)
  }

  // ---------- De un dibujo a posiciones ----------
  const taller = document.createElement('canvas')
  const pincel = taller.getContext('2d', { willReadFrequently: true })
  const metas = new Float32Array(N * 4)
  /**
   * Coloca letras sobre un dibujo como quien compone un mosaico: primero el contorno, a media letra del borde,
   * y después el relleno, sin que se pisen. La opacidad del dibujo manda en la separación.
   */
  function repartir(s) {
    const { w, h, prof } = s
    const e = Math.min(1, Math.sqrt((s.fuga ? 120000 : 260000) / (w * h)))
    const W = Math.max(2, Math.round(w * e))
    const H = Math.max(2, Math.round(h * e))
    taller.width = W
    taller.height = H
    pincel.setTransform(e, 0, 0, e, 0, 0)
    s.dibujar(pincel, w, h)
    const letra = (s.cuerpoLetra = typeof s.letra === 'function' ? s.letra(s) : s.letra * (V.w < 720 ? 0.7 : 1))
    const d = pincel.getImageData(0, 0, W, H).data
    const total = W * H
    // Distancia de cada píxel al borde de su mancha (color u opacidad distintos hacen borde).
    const lejos = new Float32Array(total)
    const otro = (a, b) => Math.abs(d[a * 4 + 3] - d[b * 4 + 3]) > 26 || (d[a * 4 + 3] > 26 && Math.abs(d[a * 4] - d[b * 4]) > 90)
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      if (d[i * 4 + 3] < 10) continue
      if (!x || !y || x === W - 1 || y === H - 1 || otro(i, i - 1) || otro(i, i + 1) || otro(i, i - W) || otro(i, i + W)) { lejos[i] = 0.5; continue }
      lejos[i] = Math.min(lejos[i - 1] + 1, lejos[i - W] + 1, lejos[i - W - 1] + 1.414, lejos[i - W + 1] + 1.414)
    }
    for (let i = total - W - 2; i > W; i--) if (lejos[i] > 0.5) lejos[i] = Math.min(lejos[i], lejos[i + 1] + 1, lejos[i + W] + 1, lejos[i + W + 1] + 1.414, lejos[i + W - 1] + 1.414)
    // vueltas: 0 contorno, 1 relleno, 2 zonas poco densas, 3 huecos que quedan entre letras
    const muestrear = (hueco, orilla, vueltas) => {
      const tapado = new Uint8Array(total) // 2: demasiado cerca de otra letra. 1: cabría una más, algo apretada.
      const puntos = []
      const poner = (i, x, y, r) => {
        puntos.push([(x + 0.5 + (azar() - 0.5) * r * 0.1) / e - w / 2, (y + 0.5 + (azar() - 0.5) * r * 0.1) / e - h / 2, ((d[i * 4 + 2] / 255 - 0.5) * 2 + (azar() - 0.5) * 0.12) * prof, d[i * 4] / 255])
        const q = Math.ceil(r)
        const r2 = r * r
        for (let b = Math.max(0, y - q); b <= Math.min(H - 1, y + q); b++) for (let a = Math.max(0, x - q); a <= Math.min(W - 1, x + q); a++) {
          const c = (a - x) ** 2 + (b - y) ** 2
          if (c < r2 * 0.58) tapado[b * W + a] = 2
          else if (c < r2 && !tapado[b * W + a]) tapado[b * W + a] = 1
        }
      }
      for (const vuelta of vueltas) for (let x = 1; x < W - 1; x++) for (let y = 1, i = W + x; y < H - 1; y++, i += W) {
        const l = lejos[i]
        if (!l || tapado[i] > (vuelta === 3 ? 1 : 0)) continue
        const lleno = d[i * 4 + 3] / 255
        if ((lleno > 0.55) !== (vuelta !== 2)) continue
        if (vuelta === 2) { if (l > orilla * 1.1) poner(i, x, y, hueco * Math.min(2.7, 1 / Math.sqrt(lleno))); continue }
        if (vuelta & 1) { if (l > orilla) poner(i, x, y, hueco); continue }
        // En un trazo más fino que una letra, por el centro del trazo.
        const cresta = l < orilla && l >= lejos[i - 1] && l >= lejos[i + 1] && l >= lejos[i - W] && l >= lejos[i + W] && l > 1
        if (cresta || (l >= orilla && l < orilla + 1.5)) poner(i, x, y, hueco)
      }
      return puntos.sort((a, b) => a[0] - b[0])
    }
    const puntos = muestrear(letra * 0.55 * e, letra * 0.31 * e, [0, 1, 2, 3])
    s.caras = puntos.length
    s.arriba = Math.min(...puntos.map((q) => q[1]))
    s.abajo = Math.max(...puntos.map((q) => q[1]))
    if (!puntos.length) return metas.fill(0)
    // Debajo, un cuerpo apretado de letras menudas y oscuras: dibuja la silueta y deja leer las de encima.
    colocar(s, puntos, muestrear(letra * 0.34 * e, letra * 0.2 * e, [0, 1]), letra)
  }
  /** Pasa los puntos a la GPU: sobrantes, canto y, encima de todo, la cara. */
  function colocar(s, puntos, cuerpo, letra) {
    const canto = Math.min(cuerpo.length, (N * 0.3) | 0)
    const cara = Math.min(puntos.length, ((N - LIBRES) * 0.7) | 0)
    const poner = (n, q, z, w, vibra) => {
      metas[n * 4] = q[0] + (azar() - 0.5) * vibra
      metas[n * 4 + 1] = q[1] + (azar() - 0.5) * vibra
      metas[n * 4 + 2] = q[2] + z
      metas[n * 4 + 3] = w
    }
    const uno = () => puntos[(azar() * puntos.length) | 0]
    const x0 = puntos[0][0]
    const ancho = Math.max(1, puntos[puntos.length - 1][0] - x0)
    const finCanto = N - cara
    const finSobra = finCanto - canto
    for (let n = 0; n < finSobra; n++) {
      let q = uno()
      // En la portada, los sobrantes salen sobre todo del lado por el que se vacía la palabra.
      if (s.fuga) for (let k = 0; k < 9 && azar() > ((q[0] - x0) / ancho) ** 9; k++) q = uno()
      poner(n, q, 0, 2 + q[3], letra)
    }
    for (let n = finSobra; n < finCanto; n++) poner(n, cuerpo[(((n - finSobra) / canto) * cuerpo.length) | 0], -3 - azar() ** 2 * (s.grosor || 14), 4, 0)
    for (let n = finCanto; n < N; n++) poner(n, puntos[(((n - finCanto) / cara) * puntos.length) | 0], 0, puntos[(((n - finCanto) / cara) * puntos.length) | 0][3], 0)
    // Una parte cruza la figura entera: sin eso, los cambios se ven demasiado ordenados.
    for (let k = 0; k < cara * 0.12; k++) {
      const a = (finCanto + ((azar() * cara) | 0)) * 4
      const b = (finCanto + ((azar() * cara) | 0)) * 4
      for (let q = 0; q < 4; q++) { const v = metas[a + q]; metas[a + q] = metas[b + q]; metas[b + q] = v }
    }
  }

  // ---------- Paradas: qué figura toca en cada punto de la página ----------
  const paradas = []
  const parada = (el, op) => {
    const s = { el, alfa: 1, prof: 16, letra: 14, fuga: 0, giro: 0, bufer: bufer(metas, gl.DYNAMIC_DRAW), w: 0, h: 0, y: 0, x: 0, ...op }
    if (el) paradas.push(s)
    return s
  }
  // De 13 a 18 px en un nombre corto. En uno largo la palabra encoge, y sus letras con ella, para que se siga leyendo.
  const menuda = (s) => Math.min(V.w < 720 ? 11 : 18, Math.max(s.cuerpo * 0.062, Math.min(13, s.cuerpo * 0.085)))
  const portada = parada(palabra, { fuga: 1, letra: menuda, prof: 8, grosor: 34, dibujar: (x, w, h) => { portada.cuerpo = letrero(x, w, h, nombre || INICIO.palabra).cuerpo } })
  for (const f of document.querySelectorAll('.forma')) parada(f, { dibujar: FIGURAS[f.dataset.forma], prof: f.dataset.forma === 'euro' ? 10 : 120, grosor: f.dataset.forma === 'euro' ? 60 : 14, giro: 0.34, letra: 14 })
  // En el formulario las letras no dibujan nada: dan vueltas alrededor del papel.
  parada($('bloc'), { anillo: true, tramo: $('escritos'), letra: 14 })
  for (const f of document.querySelectorAll('.via')) parada(f, f.dataset.forma
    ? { dibujar: FIGURAS[f.dataset.forma], prof: 60, letra: 13 }
    : { dibujar: (x, w, h) => letrero(x, w, h, f.dataset.texto), prof: 6, grosor: 24, letra: 13 })
  for (const f of document.querySelectorAll('.cifra')) parada(f, { prof: 6, grosor: 24, letra: 14, silueta: true, dibujar: (x, w, h) => {
    const m = letrero(x, w, h, f.dataset.cifra)
    f.style.fontSize = m.cuerpo + 'px'
    f.style.setProperty('--baja', m.base - (h / 2 + (m.sube - m.baja) / 2) + 'px')
  } })
  parada($('balanza'), { dibujar: FIGURAS.balanza, prof: 70, giro: 0.4, letra: 13 })
  let pasosHechos = 0
  const cerrojo = parada($('cerrojo'), { dibujar: (x, w, h) => FIGURAS.candado(x, w, h, pasosHechos), prof: 60, giro: 0.26, letra: 13, tramo: $('guardia') })
  parada($('pregunta'), { dibujar: (x, w, h) => letrero(x, w, h, '?'), prof: 6, grosor: 40, giro: 0.12, letra: 15, tramo: $('dudas') })
  parada($('final'), { prof: 8, grosor: 34, letra: menuda, dibujar(x, w, h) { this.cuerpo = letrero(x, w, h, 'son tuyos').cuerpo } })

  let V = { w: 0, h: 0, dpr: 1 }
  let turnoFigura = 0
  /** Prepara en ratos libres las figuras que aún no se han visto, una cada vez, para no parar la página. */
  function adelantar() {
    clearTimeout(turnoFigura)
    const s = paradas.find((q) => q.cruda)
    if (s) turnoFigura = setTimeout(() => { hornear(s); adelantar() }, 90)
  }
  function hornear(s) {
    s.cruda = false
    s.w = s.el.clientWidth
    s.h = s.el.clientHeight
    if (s.anillo) {
      // Sitio en el contorno y distancia hacia fuera, más densa cuanto más cerca del papel.
      s.cuerpoLetra = s.letra
      const cuantas = Math.min(N * 0.4, (s.w + s.h) * 2.9)
      for (let i = 0; i < N; i++) {
        metas[i * 4] = azar()
        metas[i * 4 + 1] = -10 + Math.pow(azar(), 2.2) * 200
        metas[i * 4 + 2] = (azar() - 0.6) * 160
        metas[i * 4 + 3] = (azar() < 0.42 ? 0 : 1) + (i < N - cuantas ? 2 : 0)
      }
    } else repartir(s)
    gl.bindBuffer(gl.ARRAY_BUFFER, s.bufer)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, metas)
    // Extensión de lo dibujado, para saber por qué lado se vacía.
    let a = 1e9
    let b = -1e9
    for (let i = LIBRES; i < N; i += 3) { const v = metas[i * 4]; if (v < a) a = v; if (v > b) b = v }
    s.medio = (b - a) / 2
    s.eje = (a + b) / 2
  }
  let zonasGl = { n: 0, y: [], s: [], c: [], l: [], g1: [], g2: [] }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  // Fondo, fondo iluminado, los dos colores de las letras, hacia dónde se apagan y el borde de cada una.
  const TONOS = { c: 'fondo', l: 'luz', g1: 'letra', g2: 'letra-2', f: 'lejos', s2: 'filo' }
  const PALETA = zonas.map((z) => {
    const p = { clave: '', corte: parseFloat(color(z, 'corte')) || 0.8 }
    for (const k in TONOS) { const v = color(z, TONOS[k]); p.clave += v; p[k] = rgb(v) }
    return p
  })
  let claros = []
  const pegadas = [document.querySelector('.regla'), document.querySelector('.acciones')].filter(Boolean)
  function medir() {
    const y0 = scrollY
    for (const s of paradas) {
      const r = (s.tramo || s.el).getBoundingClientRect()
      const arriba = r.top + y0
      const aire = s.tramo ? Math.min(240, r.height * 0.22) : r.height / 2 - Math.max(r.height * 0.31, 130)
      // En los plazos, la regla pegada tapa lo alto de la ventana: el centro que se ve queda más abajo.
      const baja = s.silueta && document.querySelector('.regla') ? (pegadas[0].offsetHeight + 68) / 2 : 0
      s.ini = arriba + aire - baja
      s.fin = arriba + r.height - aire - baja
      if (Math.abs(s.el.clientWidth - s.w) > 1 || Math.abs(s.el.clientHeight - s.h) > 1) s.cruda = true
    }
    // Zonas seguidas del mismo color cuentan como una sola.
    zonasGl = { n: 0, y: [], s: [], c: [], l: [], g1: [], g2: [], f: [], s2: [] }
    let previa = ''
    for (const [n, z] of zonas.entries()) {
      const p = PALETA[n]
      if (p.clave === previa) continue
      previa = p.clave
      zonasGl.n++
      zonasGl.y.push(z.getBoundingClientRect().top + y0)
      zonasGl.s.push(p.corte)
      for (const k of ['c', 'l', 'g1', 'g2', 'f', 's2']) zonasGl[k].push(...p[k])
    }
    claros = [...document.querySelectorAll('[data-claro], #frase, .remate .frase, .tramo')].map((e) => {
      // La fecha de cada plazo cambia con el calendario: se reserva su sitio entero.
      if (e.matches('.tramo')) { const q = e.getBoundingClientRect(); return [q.left, q.top + y0, q.left + Math.min(q.width, 560), q.bottom + y0] }
      const r = [1e9, 1e9, -1e9, -1e9]
      const nodos = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
      const g = document.createRange()
      while (nodos.nextNode()) {
        if (!nodos.currentNode.data.trim()) continue
        // Una respuesta plegada también ocupa sitio para el navegador, aunque no se vea.
        const plegada = nodos.currentNode.parentElement.closest('details:not([open])')
        if (plegada && !nodos.currentNode.parentElement.closest('summary')) continue
        g.selectNodeContents(nodos.currentNode)
        const q = g.getBoundingClientRect()
        if (q.width) { r[0] = Math.min(r[0], q.left); r[1] = Math.min(r[1], q.top + y0); r[2] = Math.max(r[2], q.right); r[3] = Math.max(r[3], q.bottom + y0) }
      }
      return r
    })
    adelantar()
  }
  // Si el equipo no llega, se pinta con menos resolución antes que a tirones.
  let calidad = 1
  let lentos = 0
  let bien = 0
  let bajadas = 0
  function vigilar(ms) {
    if (ms > 250) return
    // Un tirón pasajero no deja la página borrosa para siempre. A la tercera bajada se queda como esté.
    bien = ms < 20 ? bien + 1 : 0
    if (calidad < 1 && bajadas < 3 && bien > 240) { calidad = Math.min(1, calidad / 0.75); bien = lentos = 0; encajar() }
    // 30 por segundo se da por bueno: es lo que deja un móvil en modo de ahorro.
    lentos = lentos * 0.98 + (ms > 37 ? 0.02 : 0)
    if (lentos > 0.6 && calidad > 0.6) { calidad *= 0.75; bajadas++; bien = lentos = 0; encajar() }
  }
  function encajar() {
    const w = raiz.clientWidth
    const h = innerHeight
    const dpr = Math.min(devicePixelRatio || 1, w < 720 ? 1.75 : 1.35) * calidad
    if (w !== V.w || h !== V.h || dpr !== V.dpr) {
      V = { w, h, dpr }
      lienzo.width = Math.round(w * dpr)
      lienzo.height = Math.round(h * dpr)
    }
    medir()
  }

  // ---------- Bucle ----------
  const raton = { x: 0, y: 0, vx: 0, vy: 0, f: 0, dentro: false, tx: 0, ty: 0 }
  const camara = { x: 0, y: 0 }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    raton.tx = e.clientX; raton.ty = e.clientY
    if (!raton.dentro) { raton.x = raton.tx; raton.y = raton.ty }
    raton.dentro = true
  }, { passive: true })
  addEventListener('pointerdown', (e) => { raton.x = raton.tx = e.clientX; raton.y = raton.ty = e.clientY; raton.toque = 1 }, { passive: true })
  document.addEventListener('pointerleave', () => { raton.dentro = false })

  let turno = 0
  let antes = 0
  let reloj = 0
  let scrollAntes = scrollY
  let salto = quieto.matches ? 3 : 0
  let marcha = 0
  let cuadros = 1
  let parado = 0
  let posado = 1

  function cuadro(ahora) {
    marcha = 0
    // Con pocos cuadros por segundo se dan varios pasos seguidos: las letras llegan igual de pronto en cualquier equipo.
    const dt = Math.min(0.25, Math.max(0.001, (ahora - antes) / 1000))
    const pasos = Math.ceil(dt * 36)
    if (cuadros > 60 && !quieto.matches) vigilar(ahora - antes)
    antes = ahora
    cuadros++
    const fijo = quieto.matches
    if (!fijo) reloj += dt
    const y = scrollY
    let desp = y - scrollAntes
    scrollAntes = y
    pintarBarra(y)

    // Foco: arriba del todo mira a la portada y abajo del todo, al cierre.
    const total = Math.max(1, raiz.scrollHeight - V.h)
    const foco = y + V.h * (0.5 - 0.2 * Math.max(0, 1 - y / (V.h * 0.6)) + 0.26 * Math.max(0, 1 - (total - y) / (V.h * 0.6)))
    let i = 0
    while (i < paradas.length - 2 && foco > paradas[i + 1].ini) i++
    const A = paradas[i]
    const B = paradas[i + 1]
    if (A.cruda) hornear(A)
    if (B.cruda) hornear(B)
    const bruto = Math.min(1, Math.max(0, (foco - A.fin) / Math.max(60, B.ini - A.fin)))
    // Con la página parada, nada se queda a medias: gana la figura más cercana al centro.
    parado = Math.abs(desp) > 0.5 ? 0 : parado + dt
    posado += ((parado > 0.12 ? 1 : 0) - posado) * (1 - Math.exp(-dt * 7))
    const destino = bruto > 0.5 ? 1 : 0
    const paso = fijo ? destino : bruto + (destino - bruto) * posado
    if (Math.abs(desp) > V.h) desp = 0

    raton.vx += ((raton.tx - raton.x) / Math.max(dt, 0.008) - raton.vx) * 0.3
    raton.vy += ((raton.ty - raton.y) / Math.max(dt, 0.008) - raton.vy) * 0.3
    raton.x += (raton.tx - raton.x) * 0.35
    raton.y += (raton.ty - raton.y) * 0.35
    raton.f += ((raton.dentro && !fijo ? 1 : 0) - raton.f) * 0.1
    if (raton.toque) { raton.f = Math.max(raton.f, raton.toque * 1.6); raton.toque *= 0.92; if (raton.toque < 0.05) raton.toque = 0 }
    if (raton.dentro && !fijo) {
      camara.x += ((raton.tx / V.w - 0.5) * 0.16 - camara.x) * 0.05
      camara.y += (-(raton.ty / V.h - 0.5) * 0.09 - camara.y) * 0.05
    }

    // Mover
    gl.bindVertexArray(vao)
    atributo(2, A.bufer)
    atributo(3, B.bufer)
    atributo(4, bSem)
    const u = mover.u
    gl.useProgram(mover.p)
    gl.uniform1f(u.dt, dt / pasos)
    gl.uniform1f(u.uPaso, paso)
    gl.uniform1f(u.uSalto, salto > 0 || fijo ? 1 : 0)
    gl.uniform1f(u.uScroll, y)
    gl.uniform1f(u.uCaudal, 0.36)
    gl.uniform1f(u.uLado, V.w < 720 ? 1.1 : 1)
    gl.uniform2f(u.uV, V.w, V.h)
    const balanceo = Math.sin(reloj * 0.5) * 0.22
    const arrastre = []
    const casas = []
    let caja = [-1e5, -1e5, -1e5, -1e5]
    for (const [s, c, g, f, q] of [[A, u.uCA, u.uGiroA, u.uFugaA, u.uAnilloA], [B, u.uCB, u.uGiroB, u.uFugaB, u.uAnilloB]]) {
      const r = s.el.getBoundingClientRect()
      const cy = r.top + s.h / 2
      const lejos = cy / V.h - 0.5
      const d = s.vista === cuadros - 1 ? cy - s.cy : -desp
      arrastre.push(Math.abs(d) > V.h ? 0 : d * 0.92)
      s.vista = cuadros
      s.cy = cy
      gl.uniform3f(c, r.left + s.w / 2 - V.w / 2, cy - V.h / 2, 0)
      casas.push([r.left + s.w / 2 - V.w / 2, cy - V.h / 2])
      if (s.fuga && s.caras) caja = [r.left + s.w / 2 + s.eje - s.medio, cy + s.arriba, r.left + s.w / 2 + s.eje + s.medio, cy + s.abajo]
      gl.uniform2f(g, s.giro ? balanceo + lejos * s.giro * 1.8 : 0, s.giro ? Math.sin(reloj * 0.37) * 0.07 - lejos * 0.2 : 0)
      gl.uniform3f(f, s.fuga, Math.max(20, s.medio), s.eje)
      gl.uniform3f(q, s.anillo ? 1 : 0, s.w / 2, s.h / 2)
    }
    // La silueta de una cifra solo se retira cuando sus letras ya han tenido tiempo de llegar.
    for (const s of paradas) if (s.silueta) {
      const suya = (s === A && paso < 0.3) || (s === B && paso > 0.7)
      s.lleva = suya ? (fijo ? 9 : (s.lleva || 0) + dt) : 0
      s.el.classList.toggle('viva', s.lleva > 0.45)
    }
    gl.uniform4f(u.uRaton, raton.x - V.w / 2, raton.y - V.h / 2, raton.f, V.w < 720 ? 120 : 190)
    gl.uniform2f(u.uRatonV, raton.vx, raton.vy)
    gl.enable(gl.RASTERIZER_DISCARD)
    for (let n = 0; n < pasos; n++) {
      atributo(0, estado[turno].pos)
      atributo(1, estado[turno].vel)
      gl.uniform1f(u.t, reloj + 40 - (dt * (pasos - 1 - n)) / pasos)
      // El arrastre del scroll se aplica una sola vez por cuadro.
      gl.uniform2f(u.uArrastre, n ? 0 : arrastre[0], n ? 0 : arrastre[1])
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, estado[1 - turno].tf)
      gl.beginTransformFeedback(gl.POINTS)
      gl.drawArrays(gl.POINTS, 0, N)
      gl.endTransformFeedback()
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
      turno = 1 - turno
    }
    gl.disable(gl.RASTERIZER_DISCARD)
    if (salto > 0) salto--

    // Fondo
    const zy = zonasGl.y.map((v) => v - y)
    gl.viewport(0, 0, lienzo.width, lienzo.height)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(vacio)
    gl.useProgram(fondo.p)
    const f = fondo.u
    gl.uniform1f(f.t, reloj)
    gl.uniform1f(f.uDpr, V.dpr)
    gl.uniform2f(f.uV, V.w, V.h)
    gl.uniform1fv(f.uZY, zy)
    gl.uniform1fv(f.uZS, zonasGl.s)
    gl.uniform3fv(f.uZC, zonasGl.c)
    gl.uniform3fv(f.uZL, zonasGl.l)
    gl.uniform1i(f.uZN, zonasGl.n)
    gl.uniform3f(f.uFoco, V.w * (0.8 + camara.x), V.h * 0.42 - y * 0.5, 0.9)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    // Letras
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(vao)
    atributo(0, estado[turno].pos)
    atributo(1, estado[turno].vel)
    gl.useProgram(pintar.p)
    const p = pintar.u
    // De cuerpo de letra a lado del punto: el atlas deja aire alrededor de cada glifo.
    const escala = (s) => s.cuerpoLetra * 1.262
    gl.uniform1f(p.t, reloj)
    gl.uniform1f(p.uPaso, paso)
    gl.uniform1f(p.uDpr, V.dpr)
    gl.uniform1f(p.uTamA, escala(A))
    gl.uniform1f(p.uTamB, escala(B))
    gl.uniform1f(p.uAlfaA, A.alfa)
    gl.uniform1f(p.uAlfaB, B.alfa)
    gl.uniform2f(p.uV, V.w, V.h)
    gl.uniform2f(p.uCam, camara.x, camara.y)
    gl.uniform1fv(p.uZY, zy)
    gl.uniform3fv(p.uG1, zonasGl.g1)
    gl.uniform3fv(p.uG2, zonasGl.g2)
    gl.uniform3fv(p.uF, zonasGl.f)
    gl.uniform3fv(p.uS, zonasGl.s2)
    gl.uniform1f(p.uSuelta, A.fuga)
    gl.uniform1i(p.uZN, zonasGl.n)
    const cerca = claros.filter((r) => r[3] - y > -80 && r[1] - y < V.h + 80).slice(0, 26)
    const textos = cerca.length
    for (const e of pegadas) {
      const r = e.getBoundingClientRect()
      if (r.bottom > 0 && r.top < V.h) cerca.push([r.left, r.top + y, r.right, r.bottom + y])
    }
    gl.uniform1f(p.uAire, V.w < 720 ? 80 : 210)
    gl.uniform1i(p.uTF, textos)
    gl.uniform4f(p.uNombre, ...caja)
    gl.uniform2f(p.uCasaA, ...casas[0])
    gl.uniform2f(p.uCasaB, ...casas[1])
    gl.uniform2f(p.uFirme, A.anillo ? 0 : 1, B.anillo ? 0 : 1)
    if (cerca.length) gl.uniform4fv(p.uTexto, cerca.flatMap((r) => [r[0], r[1] - y, r[2], r[3] - y]))
    gl.uniform1i(p.uTN, cerca.length)
    gl.drawArrays(gl.POINTS, 0, N)

    if (!fijo) seguir()
    else if (salto > 0) seguir()
  }
  function seguir() {
    if (!marcha && !document.hidden && !perdido) marcha = requestAnimationFrame(cuadro)
  }
  let perdido = false
  lienzo.addEventListener('webglcontextlost', () => {
    // Pasa en el móvil al volver de otra aplicación. Al irse las figuras la página encoge: lo que se estaba leyendo no se mueve.
    perdido = true
    const fijo = document.activeElement !== document.body && visible(document.activeElement.getBoundingClientRect()) ? document.activeElement : document.elementFromPoint(innerWidth / 2, innerHeight / 2)
    const y = fijo ? fijo.getBoundingClientRect().top : 0
    raiz.classList.remove('con-gl')
    if (fijo && fijo.offsetParent) scrollBy({ top: fijo.getBoundingClientRect().top - y, behavior: 'instant' })
  })
  document.addEventListener('visibilitychange', () => { antes = performance.now(); seguir() })
  addEventListener('scroll', () => { pintarBarra(scrollY); seguir() }, { passive: true })
  quieto.addEventListener('change', () => { salto = 2; seguir() })

  let listo = false
  addEventListener('reclama:datos', (e) => {
    const n = e.detail.d.entidad.trim()
    if (n === nombre && listo) return
    ponerNombre(n)
    if (!listo) return
    portada.cruda = true // se prepara en el siguiente cuadro, y solo si está a la vista
    if (quieto.matches) salto = 2
    seguir()
  })
  addEventListener('reclama:candado', (e) => {
    pasosHechos = e.detail
    if (!listo) return
    cerrojo.cruda = true
    if (quieto.matches) salto = 2
    seguir()
  })
  document.fonts.load('700 100px ' + LETRA).then(() => {
    raiz.classList.add('con-gl')
    atlas()
    encajar()
    listo = true
    ponerNombre(nombre)
    antes = performance.now()
    seguir()
    let espera = 0
    new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => { encajar(); if (quieto.matches) salto = 2; seguir() }, 60) }).observe(document.body)
    addEventListener('resize', () => { encajar(); if (quieto.matches) salto = 2; seguir() })
  })
})()
