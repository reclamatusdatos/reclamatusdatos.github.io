// Escribe un .docx a mano: es un ZIP con unos pocos XML. Sin librerías ni metadatos personales.
(function (raiz) {
  'use strict'

  const utf8 = new TextEncoder()

  const TABLA = new Uint32Array(256).map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  })
  function crc32(b) {
    let c = 0xffffffff
    for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }

  function zip(ficheros) {
    const partes = []
    const indice = []
    let desde = 0
    const cab = (n) => {
      const b = new Uint8Array(n)
      return [b, new DataView(b.buffer)]
    }
    for (const [nombre, texto] of ficheros) {
      const n = utf8.encode(nombre)
      const datos = utf8.encode(texto)
      const crc = crc32(datos)
      const comun = (v, o) => {
        v.setUint16(o, 20, true)
        v.setUint16(o + 2, 0x0800, true) // nombres en UTF-8
        v.setUint16(o + 4, 0, true) // sin comprimir
        v.setUint16(o + 6, 0, true)
        v.setUint16(o + 8, 0x21, true) // fecha fija, 1-1-1980
        v.setUint32(o + 10, crc, true)
        v.setUint32(o + 14, datos.length, true)
        v.setUint32(o + 18, datos.length, true)
        v.setUint16(o + 22, n.length, true)
      }
      const [l, lv] = cab(30)
      lv.setUint32(0, 0x04034b50, true)
      comun(lv, 4)
      const [c, cv] = cab(46)
      cv.setUint32(0, 0x02014b50, true)
      cv.setUint16(4, 20, true)
      comun(cv, 6)
      cv.setUint32(42, desde, true)
      partes.push(l, n, datos)
      indice.push(c, n)
      desde += l.length + n.length + datos.length
    }
    const tam = indice.reduce((s, b) => s + b.length, 0)
    const [f, fv] = cab(22)
    fv.setUint32(0, 0x06054b50, true)
    fv.setUint16(8, ficheros.length, true)
    fv.setUint16(10, ficheros.length, true)
    fv.setUint32(12, tam, true)
    fv.setUint32(16, desde, true)
    const todo = [...partes, ...indice, f]
    const salida = new Uint8Array(todo.reduce((s, b) => s + b.length, 0))
    let p = 0
    for (const b of todo) {
      salida.set(b, p)
      p += b.length
    }
    return salida
  }

  // XML 1.0 no admite los caracteres de control ni los pares sustitutos sueltos.
  const esc = (s) =>
    s
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
      .replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, (c) => (c.length === 2 ? c : ''))
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')

  // Medidas en veinteavos de punto.
  const ESTILO = {
    cab: { antes: 0, despues: 240 },
    asunto: { antes: 120, despues: 240, negrita: true, sigue: true },
    h: { antes: 200, despues: 80, negrita: true, sigue: true },
    p: { antes: 0, despues: 160 },
    li: { antes: 0, despues: 80, sangria: 360 },
    nota: { antes: 0, despues: 200, cursiva: true },
    firma: { antes: 360, despues: 0, junto: true },
  }

  function parrafo({ t, s }, i, bloques) {
    const e = ESTILO[t] || ESTILO.p
    // El último párrafo y la fecha van en la misma página que la firma.
    const conFirma = t !== 'firma' && bloques.slice(i + 1, i + 3).some((b) => b.t === 'firma')
    const ppr =
      (e.sigue || conFirma ? '<w:keepNext/>' : '') +
      (e.junto || conFirma ? '<w:keepLines/>' : '') +
      `<w:spacing w:before="${e.antes}" w:after="${e.despues}"/>` +
      (e.sangria ? `<w:ind w:left="${e.sangria}" w:hanging="${e.sangria}"/>` : '')
    const rpr = (e.negrita ? '<w:b/>' : '') + (e.cursiva ? '<w:i/>' : '')
    // La viñeta o el número van fuera y el texto se alinea a su derecha.
    const marca = t === 'li' ? /^(-|\d+\.) /.exec(s) : null
    const texto = (marca ? `<w:t>${marca[1]}</w:t><w:tab/>` : '') + s.slice(marca ? marca[0].length : 0)
      .split('\n')
      .map((l) => `<w:t xml:space="preserve">${esc(l)}</w:t>`)
      .join('<w:br/>')
    return `<w:p><w:pPr>${ppr}</w:pPr><w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}${texto}</w:r></w:p>`
  }

  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
  const PAQ = 'http://schemas.openxmlformats.org/package/2006'
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const TIPO = 'application/vnd.openxmlformats-officedocument.wordprocessingml'

  function crearDocx(bloques) {
    return zip([
      ['[Content_Types].xml', `${XML}<Types xmlns="${PAQ}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${TIPO}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${TIPO}.styles+xml"/></Types>`],
      ['_rels/.rels', `${XML}<Relationships xmlns="${PAQ}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/_rels/document.xml.rels', `${XML}<Relationships xmlns="${PAQ}/relationships"><Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
      ['word/styles.xml', `${XML}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="es-ES"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`],
      ['word/document.xml', `${XML}<w:document ${W}><w:body>${bloques.map(parrafo).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1304" w:right="1304" w:bottom="1304" w:left="1304" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ])
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { crearDocx, crc32 }
  else raiz.Docx = { crearDocx }
})(typeof self !== 'undefined' ? self : this)
