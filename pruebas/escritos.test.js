// node --test pruebas/
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const T = require('../js/textos.js')
const { crearDocx, crc32 } = require('../js/docx.js')
const { crearPdf, raras } = require('../js/pdf.js')

const HOY = '2026-12-22'
const base = {
  tipo: 'privada', ambito: 'estatal', comunidad: 'otra',
  entidad: 'Tiendas Ejemplo, S. A.', entidadNif: 'A00000000', entidadDomicilio: 'Calle Falsa, 1, 28000 Madrid', entidadCorreo: 'dpd@ejemplo.test', dir3: '',
  relacion: 'comercial', servicioPublico: false, terminada: false, aviso: 'si', fuente: 'prensa', avisoPosterior: '', pruebas: ['aviso', 'relacion', 'fraude'], otrasPruebas: '', notificacion: 'papel', danoFecha: '2026-12-04', fecha: '2026-12-01',
  datos: ['contacto', 'iban'], otrosDatos: '', previa: 'no', previaFecha: '',
  consecuencias: ['fraude'], relato: 'El 3 de diciembre me llamaron haciéndose pasar por mi banco y sabían mi número de cuenta.',
  nombre: 'Núria Peña Güell', dni: '00000000T', correo: 'nuria@ejemplo.test', telefono: '', domicilio: 'Avenida Prueba, 2, 45600 Talavera de la Reina', localidad: 'Talavera de la Reina',
  hayDano: true, dano: 'El 4 de diciembre se cargaron 240 euros en mi cuenta con los datos filtrados y el banco no los ha devuelto.', material: '240', moral: '',
}
const con = (o) => ({ ...base, ...o })
const texto = (b) => T.aTexto(b)
const VARIANTES = []
for (const tipo of ['privada', 'publica'])
  for (const relacion of [...Object.keys(T.RELACIONES), 'ninguna'])
    for (const aviso of ['si', 'no'])
      for (const fuente of ['prensa', 'fraude', 'otra'])
        for (const previa of ['no', 'sin', 'insuficiente'])
          for (const avisoPosterior of ['', 'no', 'si'])
            for (const terminada of [true, false])
              VARIANTES.push(con({ tipo, relacion, aviso, fuente, previa, avisoPosterior, terminada, dir3: 'L01000000', consecuencias: Object.keys(T.CONSECUENCIAS), datos: Object.keys(T.DATOS), pruebas: Object.keys(T.PRUEBAS), otrasPruebas: 'Informe del perito.' }))
const todos = (d) => [T.carta(d, HOY), T.guion(d), T.indemnizacion(d, HOY)]

test('importes en formato español', () => {
  for (const [t, n] of [['240', 240], ['1.250,50', 1250.5], ['1250,5', 1250.5], ['1250.50', 1250.5], ['1.250', 1250], ['1.234.567', 1234567], ['300 €', 300]]) assert.equal(T.importe(t), n, t)
  for (const t of ['', 'mil', '1,2,3', '-5', '12.34.56', '1e9', '1.25,5']) assert.equal(T.importe(t), null, t)
  assert.equal(T.euros(1250.5), '1.250,50 euros')
  assert.equal(T.euros(1234567), '1.234.567 euros')
})

test('la parte personal sale con sus palabras y solo donde toca', () => {
  const d = con({ detalle: 'soy cliente desde 2019', relato: 'me llamaron el día 3\n\nEl 4 cambié la clave.', preocupa: 'Que pidan un préstamo con mi DNI', preguntas: '¿Desde cuándo lo sabían\n\nsi mi contraseña estaba cifrada' })
  const [carta, guion, dano] = todos(d).map(texto)
  assert.match(carta, /relación comercial\. Soy cliente desde 2019\.\n\nMe llamaron el día 3\.\n\nEl 4 cambié la clave\.\n\nLo que más me preocupa es que pidan un préstamo con mi DNI\./)
  assert.match(carta, /sobre mi caso:\n\n- ¿Desde cuándo lo sabían\?\n\n- si mi contraseña estaba cifrada\./)
  assert.match(guion, /relación comercial\. Soy cliente desde 2019\./)
  assert.match(guion, /Lo que más me preocupa es que pidan/)
  assert.doesNotMatch(guion + dano, /Desde cuándo lo sabían/)
  assert.match(dano, /Soy cliente desde 2019\./)
  assert.match(texto(T.carta(con({ preocupa: 'mi madre tiene 80 años' }), HOY)), /Esto es lo que más me preocupa\. Mi madre tiene 80 años\./)
  // Si cambia de idea y dice que no hay relación, el detalle no se cuela.
  assert.doesNotMatch(texto(T.carta(con({ relacion: 'ninguna', detalle: 'soy cliente' }), HOY)), /soy cliente/i)
  // Sin nada personal, la carta no deja rastro de esas partes.
  assert.doesNotMatch(texto(T.carta(con({ relato: '' }), HOY)), /me preocupa|sobre mi caso|undefined/)
  assert.ok(!T.faltan(con({ consecuencias: [], preocupa: 'Que me suplanten' }), 'guion', HOY).some((x) => /consecuencia/.test(x)))
})

test('el aviso de calendario es válido y no lleva nada de lo escrito', () => {
  for (const k of Object.keys(T.AVISOS)) {
    const s = T.agenda(k, '2027-12-31', new Date('2026-12-22T15:00:00.123Z'), 'id')
    assert.ok(s.endsWith('END:VCALENDAR\r\n') && !/[^\r]\n/.test(s))
    for (const l of s.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l)
    assert.match(s, /DTSTAMP:20261222T150000Z\r\nDTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101\r\n/)
    assert.equal(s.replace(/\r\n /g, '').match(/[^\\][,;](?!VALUE)/g), null)
  }
})

test('fechas', () => {
  assert.equal(T.fechaLarga('2026-12-01'), '1 de diciembre de 2026')
  for (const t of ['', '2026-13-01', 'ayer', '2026-00-10']) assert.equal(T.fechaLarga(t), '')
})

test('cada organismo va a su autoridad', () => {
  const a = (o) => T.autoridad(con(o)).corto
  assert.equal(a({}), 'AEPD')
  assert.equal(a({ comunidad: 'cataluna', ambito: 'territorial' }), 'AEPD', 'una empresa privada catalana va a la AEPD')
  assert.equal(a({ tipo: 'publica', comunidad: 'cataluna' }), 'AEPD', 'un organismo estatal en Cataluña va a la AEPD')
  assert.equal(a({ tipo: 'publica', ambito: 'territorial', comunidad: 'otra' }), 'AEPD')
  assert.equal(a({ tipo: 'publica', ambito: 'territorial', comunidad: 'cataluna' }), 'APDCAT')
  assert.equal(a({ tipo: 'publica', ambito: 'territorial', comunidad: 'euskadi' }), 'AVPD')
  assert.equal(a({ tipo: 'publica', ambito: 'territorial', comunidad: 'andalucia' }), 'CTPDA')
  assert.equal(a({ servicioPublico: true, comunidad: 'cataluna' }), 'APDCAT', 'un hospital concertado catalán')
  assert.equal(a({ servicioPublico: true, comunidad: 'otra' }), 'AEPD')
})

test('los documentos salen numerados y todos están citados en el resumen', () => {
  for (const d of [base, ...VARIANTES]) {
    const docs = T.documentos(d, 'guion')
    const citas = [...T.resumen(d).matchAll(/documentos? ([\d, y]+)/g)].flatMap((m) => m[1].match(/\d+/g).map(Number))
    assert.deepEqual(citas.sort((x, y) => x - y), docs.map((_, i) => i + 1))
    docs.forEach(({ s }, i) => assert.ok(texto(T.guion(d)).includes(i + 1 + '. ' + s + '.')))
  }
  assert.match(T.resumen(base), /podría haber afectado a mis datos personales \(documento 1\)\. Mantengo con la entidad una relación comercial \(documento 2\)\./)
  assert.ok(!T.documentos(con({ pruebas: ['salud'] }), 'guion').length, 'los informes médicos no van a la AEPD')
  for (const d of VARIANTES) {
    const g = T.documentos(d, 'guion')
    assert.deepEqual(T.documentos(d, 'indemnizacion').slice(0, g.length), g, 'mismo número en los dos papeles')
  }
})

test('no se afirma nada que la persona no haya dicho', () => {
  const sin = con({ pruebas: [], consecuencias: [], aviso: 'no', relacion: '', tipo: 'publica', danoFecha: '' })
  for (const b of todos(sin)) assert.doesNotMatch(texto(b), /Hasta hoy|Desde entonces|relación comercial|Todavía no|los documentos que acompaño|Acompaño estos/)
  assert.match(texto(T.indemnizacion(con({ tipo: 'publica' }), HOY)), /notificaciones en papel/)
  assert.doesNotMatch(texto(T.indemnizacion(con({ pruebas: ['denuncia'], consecuencias: ['temor'] }), HOY)), /Denuncia/, 'lo marcado y luego oculto no cuenta')
  assert.match(texto(T.carta(con({ relacion: 'candidatura' }), HOY)), /Participé en un proceso de selección de su entidad\./)
})

test('un escrito no figura completo si le falta algo', () => {
  const f = (o, p) => T.faltan(con(o), p).join(', ')
  assert.match(f({ moral: 'mil' }, 'indemnizacion'), /importes/)
  assert.match(f({ tipo: 'publica', dir3: 'L0', danoFecha: '' }, 'indemnizacion'), /fecha del daño/)
  assert.match(f({ tipo: 'publica', dir3: 'L0', notificacion: 'electronica', correo: '' }, 'indemnizacion'), /tu correo/)
  assert.match(f({ relato: 'x '.repeat(1000) }, 'guion'), /acortar/)
  assert.match(f({ consecuencias: [] }, 'guion'), /consecuencia/)
  assert.match(f({ pruebas: ['relacion'] }, 'guion'), /demuestre/)
  assert.match(f({ relacion: '' }, 'carta'), /relación/)
  assert.match(f({ aviso: undefined }, 'carta'), /cómo te enteraste/)
  assert.doesNotMatch(texto(T.carta(con({ aviso: undefined }), HOY)), /me comunicaron/)
  assert.match(T.faltan(con({ fecha: '2027-05-01' }), 'carta', HOY).join(), /fecha/)
  assert.deepEqual(T.faltan(base, 'indemnizacion', HOY), [])
  for (const [previaFecha, enPlazo] of [['2026-12-21', true], ['2026-11-22', true], ['2026-11-21', false], ['2026-01-31', false], ['', true]]) assert.equal(T.respuestaEnPlazo(con({ previa: 'sin', previaFecha }), HOY), enPlazo, previaFecha)
  for (const d of VARIANTES) for (const [p, b] of [['carta', T.carta(d, HOY)], ['guion', T.guion(d)], ['indemnizacion', T.indemnizacion(d, HOY)]]) if (!T.faltan(d, p).length) assert.doesNotMatch(texto(b), /\[/)
  assert.equal(T.danoAntiguo(con({ danoFecha: '2025-12-22' }), HOY), true)
  assert.equal(T.danoAntiguo(con({ danoFecha: '2025-12-23' }), HOY), false)
})

test('la carta a la entidad no lleva el DNI', () => {
  for (const d of VARIANTES) assert.ok(!texto(T.carta(d, HOY)).includes(d.dni))
})

test('la vía de negociación no se usa con la Administración ni en lo laboral', () => {
  const t = (o) => texto(T.indemnizacion(con(o), HOY))
  assert.match(t({}), /Ley Orgánica 1\/2025/)
  assert.doesNotMatch(t({ relacion: 'laboral' }), /Ley Orgánica 1\/2025/)
  assert.doesNotMatch(t({ tipo: 'publica' }), /Ley Orgánica 1\/2025/)
  assert.match(t({ tipo: 'publica' }), /artículos 32 y 34 de la Ley 40\/2015 y 66 y 67 de la Ley 39\/2015/)
})

test('sin un daño explicado no hay petición de indemnización', () => {
  assert.equal(T.hayIndemnizacion(base), true)
  assert.equal(T.hayIndemnizacion(con({ hayDano: false })), false)
  assert.equal(T.hayIndemnizacion(con({ dano: 'mucho' })), false)
})

test('el resumen cabe en el formulario de la AEPD', () => {
  assert.ok(T.resumen(base).length >= T.RESUMEN_MIN)
  const corto = Math.max(...VARIANTES.map((d) => T.resumen({ ...d, relato: '' }).length))
  assert.ok(corto < 1500, 'el texto fijo deja sitio al relato: ' + corto)
})

test('los datos que faltan se avisan y se marcan entre corchetes', () => {
  assert.deepEqual(T.faltan(base, 'carta'), [])
  assert.deepEqual(T.faltan(base, 'guion'), [])
  assert.deepEqual(T.faltan(base, 'indemnizacion'), [])
  const vacio = { tipo: 'privada', aviso: 'si', relacion: 'comercial' }
  for (const p of ['carta', 'guion', 'indemnizacion']) assert.ok(T.faltan(vacio, p).length > 3)
  for (const b of todos(vacio)) assert.match(texto(b), /\[nombre y apellidos\]/)
  for (const d of VARIANTES.filter((v) => v.tipo === 'privada')) for (const b of todos(d)) assert.doesNotMatch(texto(b), /\[|undefined|null|NaN/)
})

test('estilo: sin rayas, punto y coma, dobles espacios ni puntos dobles', () => {
  for (const d of VARIANTES) for (const b of todos(d)) for (const { s } of b) assert.doesNotMatch(s, /[–—;]| {2}|\.\.| ,/, s)
})

function leerZip(b) {
  const v = new DataView(b.buffer, b.byteOffset)
  const f = {}
  let p = 0
  while (v.getUint32(p, true) === 0x04034b50) {
    const [crc, tam, n] = [v.getUint32(p + 14, true), v.getUint32(p + 18, true), v.getUint16(p + 26, true)]
    const nombre = Buffer.from(b.subarray(p + 30, p + 30 + n)).toString()
    const datos = b.subarray(p + 30 + n, p + 30 + n + tam)
    assert.equal(crc32(datos), crc, nombre)
    f[nombre] = Buffer.from(datos).toString()
    p += 30 + n + tam
  }
  return f
}

test('el Word escapa lo que se teclea y no lleva autor', () => {
  const f = leerZip(crearDocx(T.carta(con({ entidad: '<w:evil a="1"/> & \u0007\ud800 Cía' }), HOY)))
  const x = f['word/document.xml']
  assert.ok(x.includes('&lt;w:evil a=&quot;1&quot;/&gt; &amp;  Cía'))
  assert.ok(!x.includes('\u0007'))
  assert.ok(!Object.keys(f).some((n) => n.startsWith('docProps')))
})

test('el PDF tiene bien los índices y escapa los paréntesis', () => {
  const largo = con({ relato: 'palabra (con) \\ barra '.repeat(70), entidad: 'X'.repeat(150) })
  for (const b of [...todos(base), ...todos(largo)]) {
    const s = Buffer.from(crearPdf(b, 'Título (ñ)')).toString('latin1')
    const xref = +/startxref\n(\d+)/.exec(s)[1]
    assert.ok(s.startsWith('xref', xref))
    const pos = [...s.slice(xref).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => +m[1])
    pos.forEach((p, i) => assert.ok(s.startsWith(`${i + 1} 0 obj`, p)))
    for (const m of s.matchAll(/<<\/Length (\d+)>>\nstream\n/g)) assert.ok(s.startsWith('\nendstream', m.index + m[0].length + +m[1]))
  }
  assert.deepEqual(raras('Peña · Güell l·l € «ok»'), [])
  assert.deepEqual(raras('Łukasz 你'), ['Ł', '你'])
})

test('ni la firma ni un título quedan sueltos en una página', () => {
  for (let largo = 0; largo < 60; largo++) {
    const d = con({ dano: 'El banco no ha devuelto el cargo de diciembre. '.repeat(largo + 1), moral: '300' })
    for (const b of [T.indemnizacion(d, HOY), T.indemnizacion({ ...d, tipo: 'publica' }, HOY), T.carta(d, HOY)]) {
      const pdf = Buffer.from(crearPdf(b, 'x')).toString('latin1')
      const hojas = [...pdf.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((m) => m[1])
      const ultima = hojas[hojas.length - 1]
      assert.ok(ultima.includes('(Firma:)') && ultima.includes('a 22 de diciembre de 2026.'), 'fecha y firma juntas, largo ' + largo)
      assert.ok(ultima.split('\n').length >= 5, 'con algo de texto encima, largo ' + largo)
      assert.ok(hojas.every((h) => h.includes('Tj')), 'sin páginas en blanco')
      for (const h of hojas) {
        const cuerpo = h.split('\n').filter((l) => !l.includes('/F1 8 Tf'))
        assert.ok(!cuerpo[cuerpo.length - 1].includes('/F2'), 'ningún título al final de una página, largo ' + largo)
      }
    }
  }
})

test('la página no carga nada de fuera ni deja enviar datos', () => {
  const raiz = path.join(__dirname, '..')
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8')
  // Lo único de fuera es Google Analytics, y solo para contar visitas.
  assert.match(html, /script-src 'self' https:\/\/www\.googletagmanager\.com; /)
  assert.match(html, /connect-src https:\/\/\*\.google-analytics\.com https:\/\/\*\.analytics\.google\.com; form-action 'none'/)
  const etiqueta = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-06MVK7GK0S"></script>'
  assert.equal(html.split(etiqueta).length, 2)
  // Sin la dirección completa: detrás de «#» puede ir la entidad.
  const visitas = fs.readFileSync(path.join(raiz, 'js/analitica.js'), 'utf8')
  assert.match(visitas, /page_location: location\.origin \+ location\.pathname/)
  assert.doesNotMatch(visitas, /location\.(href|hash|search)|querySelector|getElementById|\.value/)
  // La dirección canónica solo es una etiqueta, el navegador no la carga.
  assert.doesNotMatch(html.replace(/<link rel="canonical"[^>]*>/, '').replace(etiqueta, ''), /<(script|link|img|iframe)[^>]+(src|href)="(https?:)?\/\//)
  for (const f of html.matchAll(/<form[^>]*>/g)) {
    assert.match(f[0], /autocomplete="off"/)
    assert.match(f[0], /spellcheck="false"/)
  }
  assert.doesNotMatch(html.replaceAll('autocomplete="off"', ''), /autocomplete=/)
  // Lo que promete el aviso del formulario: ninguna casilla de texto autocompleta, corrige ni sugiere.
  const casillas = [...html.matchAll(/<(?:input|textarea)\b[^>]*>/g)].map((m) => m[0]).filter((e) => !/type="(radio|checkbox|date)"/.test(e))
  assert.ok(casillas.length >= 18)
  for (const e of casillas) for (const a of ['autocomplete="off"', 'autocorrect="off"', 'spellcheck="false"', 'writingsuggestions="false"']) assert.ok(e.includes(a), e)
  // Todo apunta al mismo dominio, y los ficheros que miran GitHub Pages y los buscadores también.
  const dominio = html.match(/rel="canonical" href="https:\/\/([^/"]+)\/"/)[1]
  // GitHub crea CNAME al poner el dominio en sus ajustes. Si está, tiene que ser el mismo.
  const propio = path.join(raiz, 'CNAME')
  assert.equal(dominio, 'reclamatusdatos.es')
  if (fs.existsSync(propio)) assert.equal(fs.readFileSync(propio, 'utf8').trim(), dominio)
  for (const e of ['rel="canonical" href="', 'og:url" content="', '"url": "']) assert.ok(html.includes(`${e}https://${dominio}/"`), e)
  for (const f of ['robots.txt', 'sitemap.xml', 'README.md', 'js/textos.js']) assert.ok(fs.readFileSync(path.join(raiz, f), 'utf8').includes(`https://${dominio}/`), f)
  const leeme = fs.readFileSync(path.join(raiz, 'README.md'), 'utf8')
  // Los botones de compartir son enlaces normales con la dirección buena, sin programas de esas redes.
  const compartir = [...html.matchAll(/href="(https:\/\/(?:wa\.me|www\.facebook\.com|x\.com)\/[^"]+)" target="_blank" rel="noopener"/g)].map((m) => m[1])
  assert.equal(compartir.length, 3)
  for (const e of compartir) assert.ok(e.endsWith(encodeURIComponent(`https://${dominio}/`)), e)
  for (const [, f] of leeme.matchAll(/(?:src="|\]\()(?!https?:)([^")]+)/g)) assert.ok(fs.existsSync(path.join(raiz, f)), f)
  const ficha = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.equal(ficha.name, 'Reclama tus datos')
  // Cada botón de calendario tiene su aviso, y cada icono existe en la propia página.
  assert.deepEqual([...html.matchAll(/data-agenda="(\w+)"/g)].map((m) => m[1]), Object.keys(T.AVISOS))
  assert.match(html, /por <a href="https:\/\/github\.com\/JavierOlmedo"/)
  // Los colores viven solo en colores.css, y las versiones guardadas definen los mismos.
  const nombres = (f) => [...new Set([...fs.readFileSync(f, 'utf8').matchAll(/--([\w-]+):/g)].map((m) => m[1]))].sort()
  assert.doesNotMatch(fs.readFileSync(path.join(raiz, 'css', 'estilos.css'), 'utf8'), /#[0-9a-f]{3,8}\b/i)
  const versiones = path.join(raiz, 'design', 'colores')
  if (fs.existsSync(versiones)) for (const v of fs.readdirSync(versiones)) assert.deepEqual(nombres(path.join(versiones, v, 'css', 'colores.css')), nombres(path.join(raiz, 'css', 'colores.css')), v)
  // Un icono sin su dibujo no da error: se queda el hueco vacío.
  for (const [, i] of html.matchAll(/<use href="#([^"]+)"/g)) assert.ok(html.includes(`<symbol id="${i}"`), i)
  // La versión puesta en la web tiene que estar también guardada, para poder volver a ella.
  if (fs.existsSync(versiones)) assert.ok(fs.readdirSync(versiones).some((v) => ['css/colores.css', 'favicon.svg'].every((f) => fs.readFileSync(path.join(versiones, v, f), 'utf8') === fs.readFileSync(path.join(raiz, f), 'utf8'))))
  for (const f of ['og-image.png', 'apple-touch-icon.png', 'favicon.svg']) assert.ok(html.includes(f) && fs.existsSync(path.join(raiz, f)), f)
  assert.doesNotMatch(html, /\son\w+=|\sstyle="|<style|<script>/)
  const js = ['app', 'textos', 'docx', 'pdf', 'escena'].map((f) => fs.readFileSync(path.join(raiz, 'js', f + '.js'), 'utf8')).join('\n')
  assert.doesNotMatch(js, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|document\.cookie|innerHTML|insertAdjacentHTML|\beval\(/)
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ''), /[–—;]/)
  for (const m of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(html.includes(`id="${m[1]}"`), m[1])
})

test('los plazos del calendario caen en el día correcto', () => {
  assert.equal(T.sumarMeses('2026-12-22', 1), '2027-01-22')
  assert.equal(T.sumarMeses('2027-01-31', 1), '2027-02-28')
  assert.equal(T.sumarMeses('2027-11-30', 3), '2028-02-29')
  assert.equal(T.sumarMeses('2026-12-22', 12), '2027-12-22')
  assert.equal(T.sumarDias('2026-12-22', 30), '2027-01-21')
  // El aviso del guion y el calendario dan el mismo último día, también a fin de mes.
  const d = { previa: 'sin', previaFecha: '2026-01-31' }
  assert.equal(T.respuestaEnPlazo(d, '2026-02-28'), true)
  assert.equal(T.respuestaEnPlazo(d, '2026-03-01'), false)
})

test('cada hueco de los escritos lleva a una casilla que existe', () => {
  const raiz = path.join(__dirname, '..')
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8')
  const app = fs.readFileSync(path.join(raiz, 'js', 'app.js'), 'utf8')
  const mapa = Object.fromEntries([...app.slice(app.indexOf('const CASILLA'), app.indexOf('/** Tramo de')).matchAll(/'([^']+)': '([^']+)'/g)].map((m) => [m[1], m[2]]))
  for (const id of Object.values(mapa)) assert.ok(html.includes(`id="${id}"`), id)
  for (const tipo of ['privada', 'publica']) {
    const d = { tipo, relacion: '', datos: [], consecuencias: [], pruebas: [], hayDano: true, dano: '' }
    const hoy = '2026-12-22'
    for (const b of [...T.carta(d, hoy), ...T.guion(d), ...T.indemnizacion(d, hoy), ...T.carta({ ...d, aviso: 'si' }, hoy)])
      for (const h of b.s.matchAll(/\[([^\]\n]+)\]/g)) assert.ok(mapa[h[1]], h[1])
  }
})

test('la guía cumple lo mismo que la portada', () => {
  const raiz = path.join(__dirname, '..')
  const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8')
  const guia = leer('que-hacer-filtracion-de-datos/index.html')
  const portada = leer('index.html')
  const direccion = 'https://reclamatusdatos.es/que-hacer-filtracion-de-datos/'
  const politica = /<meta http-equiv="Content-Security-Policy"[^>]+>/
  assert.equal(guia.match(politica)[0], portada.match(politica)[0])
  const etiqueta = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-06MVK7GK0S"></script>'
  assert.equal(guia.split(etiqueta).length, 2)
  assert.doesNotMatch(guia.replace(/<link rel="canonical"[^>]*>/, '').replace(etiqueta, ''), /<(script|link|img|iframe)[^>]+(src|href)="(https?:)?\/\//)
  assert.doesNotMatch(guia, /<(form|input|textarea)|\son\w+=|\sstyle="|<style|<script>/)
  // Lo que ven los buscadores: una dirección propia, en el mapa y enlazada desde la portada.
  for (const e of ['rel="canonical" href="', 'og:url" content="']) assert.ok(guia.includes(e + direccion + '"'), e)
  assert.ok(leer('sitemap.xml').includes('<loc>' + direccion + '</loc>'))
  assert.ok(portada.includes('href="/que-hacer-filtracion-de-datos/"'))
  assert.ok(guia.match(/<title>([^<]+)/)[1].length <= 60)
  for (const h of [guia, portada]) assert.ok(h.match(/name="description" content="([^"]+)"/)[1].length <= 155)
  const fichas = JSON.parse(guia.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph']
  assert.deepEqual(fichas.map((f) => f['@type']), ['Article', 'BreadcrumbList'])
  // Nada roto: anclas, iconos, ficheros y el sitio de la portada al que mandan los botones.
  for (const [, i] of guia.matchAll(/<use href="#([^"]+)"/g)) assert.ok(guia.includes(`<symbol id="${i}"`), i)
  for (const [, a] of guia.matchAll(/href="#([\w-]+)"/g)) assert.ok(guia.includes(`id="${a}"`), a)
  for (const [, a] of guia.matchAll(/href="\/#([\w-]+)"/g)) assert.ok(portada.includes(`id="${a}"`), a)
  for (const [, f] of guia.matchAll(/(?:src|href)="\/([\w-]+\/?[\w./-]*\.\w+)"/g)) assert.ok(fs.existsSync(path.join(raiz, f)), f)
  assert.doesNotMatch(leer('css/guia.css'), /#[0-9a-f]{3,8}\b/i)
  assert.doesNotMatch(guia.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ''), /[–—;]/)
})
