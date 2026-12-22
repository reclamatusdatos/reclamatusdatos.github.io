// Escribe un PDF A4 de solo texto con las fuentes estándar (Helvetica). Sin librerías.
(function (raiz) {
  'use strict'

  // Anchos de los caracteres 32 a 255 (cp1252) en milésimas del tamaño de letra.
  const NORMAL = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,537,333,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,549,611,556,556,556,556,500,556,500]
  const NEGRITA = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,556,333,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,549,611,611,611,611,611,556,611,556]

  // Lo que cp1252 guarda entre 0x80 y 0x9f.
  const ESPECIALES = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 }

  function codigo(c) {
    const n = c.codePointAt(0)
    if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) return n
    return ESPECIALES[c] || 0
  }

  /** Pasa el texto a cp1252. Lo que no existe pierde la tilde o, si no hay equivalente, queda como «?». */
  function codificar(texto) {
    const s = []
    for (const c of texto.normalize('NFC').replace(/\t/g, ' ')) {
      if (c < ' ') continue
      const n = codigo(c)
      if (n) s.push(n)
      else {
        const base = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        for (const x of base) s.push(codigo(x) || 63)
      }
    }
    return s
  }

  /** Letras que este PDF no puede escribir tal cual, para avisar antes de descargar. */
  const raras = (texto) => [...new Set([...texto.normalize('NFC')].filter((c) => c > ' ' && !codigo(c)))]

  const ancho = (cods, tam, negrita) =>
    (cods.reduce((s, n) => s + (negrita ? NEGRITA : NORMAL)[n - 32], 0) * tam) / 1000

  function lineas(texto, tam, negrita, max) {
    const salida = []
    for (const parrafo of texto.split('\n')) {
      let actual = []
      for (const palabra of parrafo.split(' ')) {
        let p = codificar(palabra)
        const junto = actual.length ? [...actual, 32, ...p] : p
        if (ancho(junto, tam, negrita) <= max) {
          actual = junto
          continue
        }
        if (actual.length) salida.push(actual)
        while (ancho(p, tam, negrita) > max) {
          let n = p.length - 1
          while (n > 1 && ancho(p.slice(0, n), tam, negrita) > max) n--
          salida.push(p.slice(0, n))
          p = p.slice(n)
        }
        actual = p
      }
      salida.push(actual)
    }
    return salida
  }

  const ESTILO = {
    cab: { antes: 0, despues: 14 },
    asunto: { antes: 6, despues: 12, negrita: true, tam: 12 },
    h: { antes: 10, despues: 4, negrita: true },
    p: { antes: 0, despues: 8 },
    li: { antes: 0, despues: 4, sangria: 16 },
    nota: { antes: 0, despues: 10, gris: true },
    firma: { antes: 18, despues: 0, junto: true },
  }
  const [ANCHO, ALTO, MARGEN, TAM] = [595.28, 841.89, 65, 10.5]
  const literal = (cods) =>
    '(' + cods.map((n) => (n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : n < 127 ? String.fromCharCode(n) : '\\' + n.toString(8))).join('') + ')'

  const medidas = ({ t, s }) => {
    const e = ESTILO[t] || ESTILO.p
    const tam = e.tam || TAM
    const x = MARGEN + (e.sangria || 0)
    // La viñeta o el número va fuera y el texto se alinea a su derecha.
    const marca = t === 'li' ? /^(-|\d+\.) /.exec(s) : null
    const ls = lineas(marca ? s.slice(marca[0].length) : s, tam, e.negrita, ANCHO - MARGEN - x)
    return { e, tam, x, marca, ls, paso: tam * 1.38 }
  }

  function paginar(bloques) {
    const paginas = [[]]
    let y = ALTO - MARGEN
    const nueva = () => {
      paginas.push([])
      y = ALTO - MARGEN
    }
    const todas = bloques.map(medidas)
    todas.forEach(({ e, tam, x, marca, ls, paso }, n) => {
      // El último párrafo, con su título, y la fecha van en la misma página que la firma.
      const firma = bloques.findIndex((b, k) => k > n && k <= n + (e.negrita ? 3 : 2) && b.t === 'firma')
      const grupo = firma < 0 ? [] : todas.slice(n + 1, firma + 1)
      const hastaFirma = grupo.reduce((h, m) => h + m.e.antes + m.ls.length * m.paso + m.e.despues, ls.length * paso + e.despues)
      if (y < ALTO - MARGEN) y -= e.antes
      const reserva = grupo.length ? hastaFirma : e.junto ? ls.length * paso : e.negrita ? (ls.length + 2) * paso : paso
      if (y - reserva < MARGEN && paginas[paginas.length - 1].length) nueva()
      ls.forEach((l, i) => {
        if (y - paso < MARGEN) nueva()
        y -= paso
        const pag = paginas[paginas.length - 1]
        const fuente = `/${e.negrita ? 'F2' : 'F1'} ${tam} Tf ${e.gris ? '0.35' : '0'} g`
        if (i === 0 && marca) pag.push(`BT ${fuente} ${MARGEN} ${y.toFixed(2)} Td ${literal(codificar(marca[1]))} Tj ET`)
        if (l.length) pag.push(`BT ${fuente} ${x} ${y.toFixed(2)} Td ${literal(l)} Tj ET`)
      })
      y -= e.despues
    })
    return paginas
  }

  function crearPdf(bloques, titulo) {
    const paginas = paginar(bloques)
    const obj = []
    const hex = (s) => '<FEFF' + [...Array(s.length)].map((_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>'
    obj[1] = '<</Type/Catalog/Pages 2 0 R/Lang(es-ES)/ViewerPreferences<</DisplayDocTitle true>>>>'
    obj[2] = `<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_, i) => 6 + i * 2 + ' 0 R').join(' ')}]>>`
    obj[3] = '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'
    obj[4] = '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'
    obj[5] = `<</Title${hex(titulo || '')}>>`
    paginas.forEach((lineas, i) => {
      const pie = codificar(`Página ${i + 1} de ${paginas.length}`)
      const cuerpo = [...lineas]
      if (paginas.length > 1)
        cuerpo.push(`BT /F1 8 Tf 0.35 g ${((ANCHO - ancho(pie, 8)) / 2).toFixed(2)} 34 Td ${literal(pie)} Tj ET`)
      const c = cuerpo.join('\n')
      obj[6 + i * 2] = `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${ANCHO} ${ALTO}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${7 + i * 2} 0 R>>`
      obj[7 + i * 2] = `<</Length ${c.length}>>\nstream\n${c}\nendstream`
    })
    let pdf = '%PDF-1.4\n'
    const pos = []
    for (let i = 1; i < obj.length; i++) {
      pos[i] = pdf.length
      pdf += `${i} 0 obj\n${obj[i]}\nendobj\n`
    }
    const xref = pdf.length
    pdf += `xref\n0 ${obj.length}\n0000000000 65535 f \n`
    for (let i = 1; i < obj.length; i++) pdf += String(pos[i]).padStart(10, '0') + ' 00000 n \n'
    pdf += `trailer\n<</Size ${obj.length}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${xref}\n%%EOF\n`
    // Todo es ASCII: las tildes van escapadas en octal, así que una letra es un byte.
    return Uint8Array.from(pdf, (c) => c.charCodeAt(0))
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { crearPdf, raras, codificar }
  else raiz.Pdf = { crearPdf, raras }
})(typeof self !== 'undefined' ? self : this)
