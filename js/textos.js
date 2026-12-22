// ============================================================
//  TEXTOS DE LOS ESCRITOS (fuente única)
//  Funciones puras: reciben los datos del formulario y devuelven
//  bloques de texto. No tocan la página ni la red.
//  Cada artículo citado se contrastó con el BOE el 22-12-2026.
// ============================================================
(function (raiz) {
  'use strict'

  const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
  ]

  const DATOS = {
    contacto: 'nombre y datos de contacto',
    dni: 'número o copia del DNI, NIE o pasaporte',
    iban: 'número de cuenta bancaria (IBAN)',
    tarjeta: 'datos de la tarjeta bancaria',
    contrasena: 'contraseña',
    salud: 'datos de salud',
    laboral: 'datos laborales o salariales',
    compras: 'compras, contratos o facturas',
  }

  const CONSECUENCIAS = {
    fraude: 'he recibido llamadas, correos o mensajes fraudulentos',
    cargos: 'se han hecho cargos o pagos que no autoricé',
    suplantacion: 'alguien ha usado mi identidad',
    gastos: 'he tenido gastos para protegerme',
    temor: 'temo que se haga un uso indebido de mis datos',
  }

  const RELACIONES = {
    comercial: 'comercial',
    laboral: 'laboral',
    candidatura: '',
    sanitaria: 'sanitaria',
    academica: 'académica',
    administrativa: 'administrativa',
    asociativa: 'asociativa',
  }

  // Documentos que la persona marca porque los tiene. Cada papel los numera por este orden.
  // «si» dice cuándo tiene sentido preguntar por cada uno y «consejo» es lo que se recomienda si falta.
  const avisado = (d) => d.aviso === 'si' || d.avisoPosterior === 'si'
  const haEscrito = (d) => d.previa === 'sin' || d.previa === 'insuficiente'
  const noto = (...claves) => (d) => claves.some((k) => (d.consecuencias || []).includes(k))
  const PRUEBAS = {
    aviso: { s: 'Aviso de la brecha enviado por la entidad', si: avisado, consejo: 'El aviso de la brecha que te envió la entidad, completo y con su fecha.' },
    filtracion: { s: 'Comprobación de que mis datos están en la filtración', si: () => true },
    relacion: { s: 'Documento que acredita mi relación con la entidad', si: (d) => !!d.relacion && d.relacion !== 'ninguna', consejo: 'Algo que acredite tu relación con la entidad, como una factura, un contrato o un correo de alta.' },
    escrito: { s: 'Mi escrito a la entidad y la prueba de que se envió', si: haEscrito, consejo: 'El escrito que enviaste a la entidad y la prueba de que lo recibió.' },
    respuesta: { s: 'Respuesta de la entidad', si: (d) => d.previa === 'insuficiente', consejo: 'La respuesta que te dio la entidad.' },
    fraude: { s: 'Capturas de las llamadas, correos o mensajes fraudulentos', si: noto('fraude'), consejo: 'Capturas de las llamadas, correos o mensajes fraudulentos, con fecha y remitente.' },
    cargos: { s: 'Extracto del banco con los cargos no autorizados', si: noto('cargos'), consejo: 'El extracto del banco con los cargos y tu reclamación al banco.' },
    denuncia: { s: 'Denuncia ante la Policía o la Guardia Civil', si: noto('fraude', 'cargos', 'suplantacion'), consejo: 'Una denuncia ante la Policía o la Guardia Civil.' },
    gastos: { s: 'Facturas de los gastos realizados', si: noto('gastos'), consejo: 'Las facturas de lo que has tenido que pagar.' },
    salud: { s: 'Informes médicos o psicológicos', si: (d) => !!d.hayDano, soloDano: true },
  }

  // El límite y el mínimo del resumen los fija la AEPD (BOE-A-2023-16062, anexo primero, letra e).
  const RESUMEN_MIN = 300
  const RESUMEN_MAX = 2000

  const AUTORIDADES = {
    aepd: {
      corto: 'AEPD',
      nombre: 'Agencia Española de Protección de Datos',
      url: 'https://www.aepd.es/preguntas-frecuentes/13-reclamaciones/FAQ-1301-como-puedo-interponer-una-reclamacion-si-han-vulnerado-mis-datos-de-caracter-personal',
    },
    apdcat: {
      corto: 'APDCAT',
      nombre: 'Autoridad Catalana de Protección de Datos',
      url: 'https://www.apdcat.cat/es/persones/reclama-i-denuncia',
    },
    avpd: {
      corto: 'AVPD',
      nombre: 'Autoridad Vasca de Protección de Datos',
      url: 'https://www.avpd.eus/',
    },
    ctpda: {
      corto: 'CTPDA',
      nombre: 'Consejo de Transparencia y Protección de Datos de Andalucía',
      url: 'https://www.ctpdandalucia.es/te-ayudamos',
    },
  }

  const limpiar = (v) => String(v == null ? '' : v).replace(/\r/g, '').trim()
  const hueco = (v, nombre) => limpiar(v) || '[' + nombre + ']'
  const punto = (s) => (/[.!?…]$/.test(s) ? s : s + '.')

  function fechaLarga(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpiar(iso))
    if (!m || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31) return ''
    return +m[3] + ' de ' + MESES[m[2] - 1] + ' de ' + m[1]
  }

  /** «1.234,56», «1234,56», «1234.56» y «1.234» a número. Devuelve null si no es un importe. */
  function importe(texto) {
    let t = limpiar(texto).replace(/[€\s]/g, '')
    if (!t) return null
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.')
    else if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.')
    else if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
    return Math.round(parseFloat(t) * 100) / 100
  }

  function euros(n) {
    const [e, c] = n.toFixed(2).split('.')
    return e.replace(/\B(?=(\d{3})+$)/g, '.') + (c === '00' ? '' : ',' + c) + ' euros'
  }

  function enumerar(lista) {
    if (lista.length < 2) return lista.join('')
    const ultimo = lista[lista.length - 1]
    return lista.slice(0, -1).join(', ') + (/^(i|hi(?!e))/i.test(ultimo) ? ' e ' : ' y ') + ultimo
  }

  function autoridad(d) {
    // También alcanza a las empresas que prestan un servicio público suyo (LO 3/2018, artículo 57.1.a).
    if (d.tipo === 'publica' ? d.ambito === 'territorial' : d.servicioPublico) {
      const a = { andalucia: 'ctpda', cataluna: 'apdcat', euskadi: 'avpd' }[d.comunidad]
      if (a) return AUTORIDADES[a]
    }
    return AUTORIDADES.aepd
  }

  function datosFiltrados(d) {
    const l = (d.datos || []).filter((k) => DATOS[k]).map((k) => DATOS[k])
    if (limpiar(d.otrosDatos)) l.push(limpiar(d.otrosDatos).replace(/\.$/, ''))
    return l
  }

  function relacion(d, trato) {
    const con = trato === 'ustedes' ? 'con ustedes' : 'con la entidad'
    const tipo = RELACIONES[d.relacion]
    if (!d.relacion) return 'Mi relación ' + con + ' es la siguiente: [indica cuál].'
    if (d.relacion === 'candidatura') return 'Participé en un proceso de selección ' + (trato === 'ustedes' ? 'de su entidad.' : 'de la entidad.')
    if (!tipo) return 'No me consta haber tenido relación directa ' + con + '.'
    return d.terminada
      ? 'Mantuve ' + con + ' una relación ' + tipo + ', que ya ha terminado.'
      : 'Mantengo ' + con + ' una relación ' + tipo + '.'
  }

  const mayuscula = (s) => s && s[0].toUpperCase() + s.slice(1)

  // ---------- La parte personal: sale con las palabras de quien escribe ----------
  const detalle = (d) => (RELACIONES[d.relacion] || d.relacion === 'candidatura') && limpiar(d.detalle) ? ' ' + punto(mayuscula(limpiar(d.detalle))) : ''
  const lineas = (v) => limpiar(v).split(/\s*\n\s*/).filter(Boolean)
  function preocupacion(d) {
    const s = lineas(d.preocupa).join(' ')
    if (!s) return ''
    return punto(/^que\s/i.test(s) ? 'Lo que más me preocupa es q' + s.slice(1) : 'Esto es lo que más me preocupa. ' + mayuscula(s))
  }

  function conocimiento(d, trato) {
    const cuando = fechaLarga(d.fecha) || '[fecha en que lo supiste]'
    const tu = trato === 'ustedes'
    if (d.aviso !== 'si' && d.aviso !== 'no') return '[indica cuándo y cómo supiste de la brecha]'
    if (d.aviso === 'si')
      return tu
        ? 'El ' + cuando + ' me comunicaron una brecha de seguridad que podría haber afectado a mis datos personales.'
        : 'El ' + cuando + ' la entidad me comunicó una brecha de seguridad que podría haber afectado a mis datos personales.'
    const via = {
      prensa: 'por información pública',
      fraude: 'a raíz de varios intentos de fraude',
      otra: '',
    }[d.fuente] || ''
    return (
      'El ' + cuando + ' supe' + (via ? ' ' + via : '') + ' de una posible brecha de seguridad ' +
      (tu ? 'en su entidad' : 'en la entidad') + ' que podría haber afectado a mis datos personales.' +
      (d.avisoPosterior === 'no' ? (tu ? ' Hasta hoy no he recibido ningún aviso por su parte.' : ' Hasta hoy la entidad no me ha avisado.') : '') +
      (d.avisoPosterior === 'si' ? (tu ? ' Después recibí su aviso.' : ' Después recibí el aviso de la entidad.') : '')
    )
  }

  function contacto(d) {
    const l = []
    if (limpiar(d.correo)) l.push(limpiar(d.correo))
    if (limpiar(d.telefono)) l.push(limpiar(d.telefono))
    return l
  }

  const identificador = (d) =>
    d.tipo === 'publica'
      ? limpiar(d.dir3) && 'Código DIR3: ' + limpiar(d.dir3)
      : limpiar(d.entidadNif) && 'NIF: ' + limpiar(d.entidadNif)

  const cierre = (d, hoy) => [
    { t: 'p', s: 'En ' + hueco(d.localidad, 'localidad') + ', a ' + fechaLarga(hoy) + '.' },
    { t: 'firma', s: 'Firma:\n\n\n' + hueco(d.nombre, 'nombre y apellidos') },
  ]

  // ---------- 1. Carta a la entidad ----------
  function carta(d, hoy) {
    const datos = datosFiltrados(d)
    const b = [
      { t: 'cab', s: [hueco(d.nombre, 'nombre y apellidos'), ...(contacto(d).length ? contacto(d) : ['[correo electrónico]'])].join('\n') },
      { t: 'cab', s: ['A la atención de la persona responsable de protección de datos', hueco(d.entidad, 'nombre de la entidad'), limpiar(d.entidadDomicilio)].filter(Boolean).join('\n') },
      { t: 'asunto', s: 'Asunto: solicitud de acceso a mis datos e información sobre una brecha de seguridad' },
      { t: 'p', s: conocimiento(d, 'ustedes') + ' ' + relacion(d, 'ustedes') + detalle(d) },
      ...lineas(d.relato).map((s) => ({ t: 'p', s: punto(mayuscula(s)) })),
      ...(preocupacion(d) ? [{ t: 'p', s: preocupacion(d) }] : []),
      { t: 'p', s: 'Escribo para saber qué ha ocurrido con mis datos y poder protegerme. De acuerdo con el artículo 15 del Reglamento (UE) 2016/679 (RGPD), les pido que me faciliten:' },
      { t: 'li', s: '1. Confirmación de si la brecha ha afectado a mis datos personales y a cuáles en concreto.' },
      { t: 'li', s: '2. Una copia de los datos personales que tratan sobre mí.' },
      { t: 'li', s: '3. Los fines con los que los usan, el plazo durante el que los conservarán y las personas o entidades a las que se los han comunicado.' },
      { t: 'li', s: '4. El origen de los datos, si no se los di yo.' },
      { t: 'p', s: 'Si mis datos están afectados, les pido también la información que recoge el artículo 34.2 del RGPD: qué ocurrió, qué consecuencias puede tener, qué medidas han adoptado o proponen y con quién puedo contactar para saber más.' },
    ]
    const preguntas = lineas(d.preguntas)
    if (preguntas.length)
      b.push({ t: 'p', s: 'Además, les pido que me aclaren esto sobre mi caso:' }, ...preguntas.map((s) => ({ t: 'li', s: '- ' + (/[.!?…]$/.test(s) ? s : s.startsWith('¿') ? s + '?' : s + '.') })))
    if (datos.length)
      b.push({ t: 'p', s: 'Según la información de la que dispongo, los datos expuestos podrían ser los siguientes: ' + enumerar(datos) + '. Les ruego que me lo confirmen o me lo corrijan.' })
    b.push(
      { t: 'p', s: 'Conforme al artículo 12 del RGPD, la respuesta es gratuita y debe llegar en el plazo de un mes desde que reciban esta solicitud. Pueden contestarme por el mismo medio por el que la envío.' },
      { t: 'p', s: 'No adjunto copia de mi documento de identidad. Si tienen dudas razonables sobre quién soy, indíquenme qué información adicional necesitan (artículo 12.6 del RGPD).' },
      ...cierre(d, hoy),
    )
    return b
  }

  // ---------- 2. Guion para la autoridad de control ----------
  const listaConsecuencias = (d) => (d.consecuencias || []).filter((k) => CONSECUENCIAS[k]).map((k) => CONSECUENCIAS[k])
  function consecuencias(d) {
    const s = enumerar(listaConsecuencias(d))
    return s && s[0].toUpperCase() + s.slice(1) + '.'
  }

  /** Los documentos que la persona ha marcado, en el orden en que se numeran. */
  function documentos(d, papel) {
    const marcados = (soloDano) =>
      Object.keys(PRUEBAS)
        .filter((k) => (d.pruebas || []).includes(k) && PRUEBAS[k].si(d) && !!PRUEBAS[k].soloDano === soloDano)
        .map((k) => ({ k, s: PRUEBAS[k].s }))
    const otras = limpiar(d.otrasPruebas).replace(/\.$/, '')
    // Los que solo van en la indemnización se ponen al final, para que cada documento tenga el mismo número en los dos papeles.
    return [...marcados(false), ...(otras ? [{ k: 'otras', s: otras }] : []), ...(papel === 'guion' ? [] : marcados(true))]
  }
  const numerados = (l) => l.map(({ s }, i) => ({ t: 'li', s: i + 1 + '. ' + s + '.' }))

  // El modelo de la AEPD pide los documentos numerados y citados en el resumen (anexo primero, letra j).
  function resumen(d) {
    const docs = documentos(d, 'guion')
    const citados = new Set()
    const nombrar = (n) => (n.length > 1 ? 'documentos ' : 'documento ') + enumerar(n.map(String))
    const citar = (frase, ...claves) => {
      const n = docs.map((x, i) => (claves.includes(x.k) && !citados.has(i + 1) ? i + 1 : 0)).filter(Boolean)
      n.forEach((x) => citados.add(x))
      return n.length ? frase.replace(/\.$/, ' (' + nombrar(n) + ').') : frase
    }
    const datos = datosFiltrados(d)
    const cons = consecuencias(d)
    const f = [citar(conocimiento(d, 'autoridad'), 'aviso'), citar(relacion(d, 'autoridad'), 'relacion')]
    if (datos.length) f.push(citar('Los datos afectados serían: ' + enumerar(datos) + '.', 'filtracion'))
    if (d.previa === 'sin') f.push(citar('Escribí a la entidad' + previaFecha(d) + ' para pedir información y no me ha contestado.', 'escrito'))
    if (d.previa === 'insuficiente') f.push(citar('Escribí a la entidad' + previaFecha(d) + ' para pedir información y su respuesta no aclara lo ocurrido con mis datos.', 'escrito', 'respuesta'))
    if (cons) f.push(citar(cons, 'fraude', 'cargos', 'denuncia', 'gastos'))
    if (limpiar(d.relato)) f.push(punto(limpiar(d.relato).replace(/\s*\n\s*/g, ' ')))
    const resto = docs.map((_, i) => i + 1).filter((n) => !citados.has(n))
    if (resto.length) f.push('Adjunto también ' + (resto.length > 1 ? 'los ' : 'el ') + nombrar(resto) + '.')
    f.push('Los hechos podrían suponer una falta de seguridad adecuada en el tratamiento de mis datos (artículos 5.1.f y 32 del RGPD). Pido que se investiguen y que se adopten las medidas que correspondan.')
    return f.join(' ')
  }

  const previaFecha = (d) => (fechaLarga(d.previaFecha) ? ' el ' + fechaLarga(d.previaFecha) : '')

  /** La entidad tiene un mes para contestar (RGPD, artículo 12.3). Sin fecha no se puede saber si ha pasado. */
  function respuestaEnPlazo(d, hoy) {
    if (d.previa !== 'sin') return false
    if (!fechaLarga(d.previaFecha)) return true
    return sumarMeses(limpiar(d.previaFecha), 1) >= hoy
  }

  /** El modelo específico exige acreditar que los datos propios están afectados (anexo séptimo, punto 1). */
  const acreditado = (d) => documentos(d, 'guion').some(({ k }) => k === 'aviso' || k === 'filtracion')

  function consejos(d) {
    const tiene = documentos(d, 'guion').map(({ k }) => k)
    const l = Object.keys(PRUEBAS).filter((k) => PRUEBAS[k].consejo && PRUEBAS[k].si(d) && !tiene.includes(k)).map((k) => PRUEBAS[k].consejo)
    if (!acreditado(d) && !avisado(d))
      l.unshift('Algo que demuestre que tus datos están en la brecha. Una noticia ayuda a probar que ocurrió, pero no que te afecte a ti. Si aún no lo sabes, envía antes la carta a la entidad.')
    return l
  }

  function guion(d) {
    const a = autoridad(d)
    const docs = documentos(d, 'guion')
    const faltaTener = consejos(d)
    return [
      { t: 'asunto', s: 'Guion para reclamar ante la ' + a.nombre },
      {
        t: 'nota',
        s: a === AUTORIDADES.aepd
          ? 'Este papel no se presenta tal cual. La AEPD solo tramita las reclamaciones hechas con su formulario, así que copia en él cada apartado.'
          : 'Este papel no se presenta tal cual. La autoridad tiene su propio formulario: copia en él cada apartado.',
      },
      { t: 'h', s: 'Quién reclama' },
      { t: 'p', s: [hueco(d.nombre, 'nombre y apellidos'), 'DNI, NIE o pasaporte: ' + hueco(d.dni, 'número'), 'Notificaciones: ' + (contacto(d)[0] || '[correo electrónico]'), 'Domicilio: ' + hueco(d.domicilio, 'domicilio')].join('\n') },
      { t: 'h', s: 'Contra quién' },
      { t: 'p', s: [hueco(d.entidad, 'nombre de la entidad'), identificador(d), limpiar(d.entidadDomicilio) && 'Domicilio: ' + limpiar(d.entidadDomicilio), limpiar(d.entidadCorreo) && 'Contacto de protección de datos: ' + limpiar(d.entidadCorreo)].filter(Boolean).join('\n') },
      { t: 'h', s: 'Resumen de los hechos' },
      { t: 'p', s: resumen(d) },
      { t: 'h', s: 'Relación con la entidad' },
      { t: 'p', s: relacion(d, 'autoridad') + detalle(d) },
      { t: 'h', s: 'Consecuencias que puede tener' },
      { t: 'p', s: [consecuencias(d), preocupacion(d)].filter(Boolean).join(' ') || '[explica qué consecuencias temes, según los datos que se hayan filtrado]' },
      { t: 'h', s: 'Documentos, con el número que llevan en el resumen' },
      ...(docs.length ? numerados(docs) : [{ t: 'p', s: '[marca en el formulario los documentos que tienes]' }]),
      ...(faltaTener.length ? [{ t: 'h', s: 'Lo que conviene conseguir antes de presentarla' }, ...faltaTener.map((s) => ({ t: 'li', s: '- ' + s }))] : []),
    ]
  }

  // ---------- 3. Indemnización ----------
  function cuantias(d) {
    const material = importe(d.material)
    const moral = importe(d.moral)
    return { material, moral, total: (material || 0) + (moral || 0) }
  }

  /** Más de un año desde el daño: puede haber prescrito. */
  function danoAntiguo(d, hoy) {
    if (!fechaLarga(d.danoFecha)) return false
    return +hoy.slice(0, 4) - 1 + hoy.slice(4) >= limpiar(d.danoFecha)
  }

  // El artículo 67.2 de la Ley 39/2015 exige el momento en que la lesión se produjo.
  function dano(d, exigeFecha) {
    const f = fechaLarga(d.danoFecha)
    const cuando = f || exigeFecha ? 'El daño se produjo o se manifestó el ' + (f || '[fecha del daño]') + '.' : ''
    return [limpiar(d.dano) ? punto(limpiar(d.dano)) : '[explica qué daño has sufrido y por qué viene de la brecha]', cuando].filter(Boolean).join(' ')
  }

  function lineasDano(d) {
    const { material, moral, total } = cuantias(d)
    const l = []
    if (material) l.push({ t: 'li', s: '- Daño económico: ' + euros(material) + '.' })
    if (moral) l.push({ t: 'li', s: '- Daño inmaterial: ' + euros(moral) + '.' })
    l.push({ t: 'p', s: 'Total: ' + (total ? euros(total) : '[importe]') + '.' })
    return l
  }

  function cabeceraDano(d) {
    return [hueco(d.nombre, 'nombre y apellidos'), 'DNI, NIE o pasaporte: ' + hueco(d.dni, 'número'), hueco(d.domicilio, 'domicilio'), ...contacto(d)].join('\n')
  }

  function indemnizacionEmpresa(d, hoy) {
    const datos = datosFiltrados(d)
    const docs = documentos(d, 'indemnizacion')
    return [
      { t: 'cab', s: cabeceraDano(d) },
      { t: 'cab', s: [hueco(d.entidad, 'nombre de la entidad'), identificador(d), hueco(d.entidadDomicilio, 'domicilio de la entidad')].filter(Boolean).join('\n') },
      { t: 'asunto', s: 'Asunto: reclamación de daños por una brecha de seguridad y propuesta de negociación' },
      { t: 'h', s: 'Hechos' },
      { t: 'p', s: conocimiento(d, 'ustedes') + ' ' + relacion(d, 'ustedes') + detalle(d) + (datos.length ? ' Los datos expuestos serían: ' + enumerar(datos) + '.' : '') },
      { t: 'h', s: 'Daño sufrido' },
      { t: 'p', s: dano(d, false) },
      ...lineasDano(d),
      ...(docs.length ? [{ t: 'p', s: 'Acompaño estos documentos:' }, ...numerados(docs)] : []),
      { t: 'h', s: 'Fundamento' },
      { t: 'p', s: 'El artículo 82 del Reglamento (UE) 2016/679 (RGPD) reconoce el derecho a ser indemnizado por los daños materiales o inmateriales que cause una infracción del propio Reglamento. Los artículos 5.1.f y 32 obligan a proteger los datos con medidas de seguridad adecuadas al riesgo.' },
      { t: 'p', s: 'Según la sentencia del Tribunal de Justicia de la Unión Europea de 14 de diciembre de 2023 (asunto C-340/21), corresponde al responsable del tratamiento probar que esas medidas eran apropiadas.' },
      { t: 'h', s: 'Propuesta' },
      { t: 'p', s: 'Les propongo resolver esta controversia de buena fe y sin acudir a los tribunales, mediante el pago de la cantidad indicada o la alternativa razonable que ustedes planteen. Quedo a su disposición para hablarlo por escrito, por teléfono o en una reunión.' },
      // La Ley Orgánica 1/2025 excluye la materia laboral (artículo 3.2).
      { t: 'p', s: d.relacion === 'laboral'
        ? 'Este escrito es una reclamación extrajudicial que interrumpe la prescripción (artículo 1973 del Código Civil). Les agradecería una respuesta por escrito en treinta días naturales desde su recepción.'
        : 'Este escrito es una solicitud de negociación a los efectos de los artículos 5, 7 y 10 de la Ley Orgánica 1/2025, de 2 de enero, y una reclamación extrajudicial que interrumpe la prescripción (artículo 1973 del Código Civil). No es una oferta vinculante. Si en treinta días naturales desde su recepción no hay respuesta por escrito, entenderé terminada la negociación sin acuerdo.' },
      ...cierre(d, hoy),
    ]
  }

  function indemnizacionPublica(d, hoy) {
    const datos = datosFiltrados(d)
    const docs = documentos(d, 'indemnizacion')
    const custodia = 'la documentación de la brecha que el organismo debe conservar según el artículo 33.5 del Reglamento (UE) 2016/679'
    return [
      { t: 'cab', s: cabeceraDano(d) },
      { t: 'cab', s: [hueco(d.entidad, 'nombre del organismo'), 'Código DIR3: ' + hueco(d.dir3, 'código DIR3 del organismo')].join('\n') },
      { t: 'asunto', s: 'Asunto: solicitud de inicio de un procedimiento de responsabilidad patrimonial' },
      { t: 'h', s: 'Hechos' },
      { t: 'p', s: conocimiento(d, 'ustedes') + ' ' + relacion(d, 'ustedes') + detalle(d) + (datos.length ? ' Los datos expuestos serían: ' + enumerar(datos) + '.' : '') },
      { t: 'h', s: 'Lesión y momento en que se produjo' },
      { t: 'p', s: dano(d, true) },
      { t: 'h', s: 'Relación con el servicio público' },
      { t: 'p', s: 'El daño procede de la exposición de datos personales que ese organismo trataba en el ejercicio de sus funciones y que debía proteger con medidas adecuadas al riesgo (artículos 5.1.f y 32 del Reglamento (UE) 2016/679). No tengo el deber jurídico de soportarlo.' },
      { t: 'h', s: 'Evaluación económica' },
      ...lineasDano(d),
      { t: 'h', s: 'Prueba' },
      ...(docs.length
        ? [{ t: 'p', s: 'Propongo como prueba los documentos que acompaño y pido que se incorpore al expediente ' + custodia + '.' }, ...numerados(docs)]
        : [{ t: 'p', s: 'Propongo como prueba ' + custodia + ', y pido que se incorpore al expediente.' }]),
      { t: 'h', s: 'Solicitud' },
      { t: 'p', s: 'De acuerdo con los artículos 32 y 34 de la Ley 40/2015 y 66 y 67 de la Ley 39/2015, solicito que se inicie el procedimiento, se reconozca la responsabilidad patrimonial y se me indemnice en la cantidad indicada.' },
      // Quien elige la vía electrónica pierde la notificación si no la abre en diez días naturales (Ley 39/2015, artículo 43.2).
      { t: 'p', s: d.notificacion === 'electronica'
        ? 'Elijo recibir las notificaciones por medios electrónicos, con aviso en el correo que figura arriba.'
        : 'Elijo recibir las notificaciones en papel, en el domicilio que figura arriba.' },
      ...cierre(d, hoy),
    ]
  }

  /** El tercer papel solo existe si la persona dice que ha sufrido un daño y lo explica. */
  const hayIndemnizacion = (d) => !!d.hayDano && limpiar(d.dano).length >= 40

  const indemnizacion = (d, hoy) =>
    d.tipo === 'publica' ? indemnizacionPublica(d, hoy) : indemnizacionEmpresa(d, hoy)

  // ---------- Qué falta en cada papel ----------
  function faltan(d, papel, hoy) {
    const pide = {
      carta: [['nombre', 'tu nombre'], ['correo', 'tu correo'], ['entidad', 'la entidad'], ['relacion', 'tu relación con ella'], ['fecha', 'cuándo lo supiste'], ['localidad', 'tu localidad']],
      guion: [['nombre', 'tu nombre'], ['dni', 'tu DNI'], ['correo', 'tu correo'], ['domicilio', 'tu domicilio'], ['entidad', 'la entidad'], ['relacion', 'tu relación con ella'], ['fecha', 'cuándo lo supiste']],
      indemnizacion: [['nombre', 'tu nombre'], ['dni', 'tu DNI'], ['domicilio', 'tu domicilio'], ['entidad', 'la entidad'], ['relacion', 'tu relación con ella'], ['fecha', 'cuándo lo supiste'], ['localidad', 'tu localidad']],
    }[papel]
    const l = pide.filter(([k]) => !limpiar(d[k])).map(([, n]) => n)
    if (d.aviso !== 'si' && d.aviso !== 'no') l.push('cómo te enteraste')
    if (hoy && [d.fecha, papel !== 'carta' && d.previa !== 'no' && d.previaFecha, papel === 'indemnizacion' && d.danoFecha].some((f) => f && limpiar(f) > hoy)) l.push('corregir una fecha que aún no ha llegado')
    if (papel === 'guion') {
      const n = resumen(d).length
      if (!listaConsecuencias(d).length && !limpiar(d.preocupa)) l.push('alguna consecuencia, aunque sea un temor')
      if (!acreditado(d)) l.push('un documento que demuestre que tus datos están afectados')
      if (autoridad(d) === AUTORIDADES.aepd && n > RESUMEN_MAX) l.push('acortar tu relato')
      if (autoridad(d) === AUTORIDADES.aepd && n < RESUMEN_MIN) l.push('contar algo más en tu relato')
    }
    if (papel === 'indemnizacion') {
      if (d.tipo !== 'publica' && !limpiar(d.entidadDomicilio)) l.push('el domicilio de la empresa')
      if (d.tipo === 'publica' && !limpiar(d.dir3)) l.push('el código DIR3')
      if (d.tipo === 'publica' && !fechaLarga(d.danoFecha)) l.push('la fecha del daño')
      if (d.tipo === 'publica' && d.notificacion === 'electronica' && !limpiar(d.correo)) l.push('tu correo')
      if ([d.material, d.moral].some((v) => limpiar(v) && importe(v) === null)) l.push('escribir bien los importes')
      else if (!cuantias(d).total) l.push('el importe')
    }
    return l
  }

  // ---------- Fechas del calendario ----------
  const aIso = (f) => f.toISOString().slice(0, 10)
  /** Mismo día del mes de llegada, o el último si ese mes es más corto (Ley 39/2015, artículo 30.4). */
  function sumarMeses(iso, n) {
    const [a, m, dia] = iso.split('-').map(Number)
    const ultimo = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate()
    return aIso(new Date(Date.UTC(a, m - 1 + n, Math.min(dia, ultimo))))
  }
  const sumarDias = (iso, n) => aIso(new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5))

  // ---------- Avisos para el calendario de cada uno ----------
  // Sin el nombre de la entidad ni nada de lo escrito: ese calendario suele estar en la nube.
  const AVISOS = {
    carta: { titulo: 'Termina el plazo para contestar a tu carta', nota: 'Si no han contestado ni te han avisado de que lo amplían dos meses, puedes reclamar también por eso ante la AEPD.' },
    guion: { titulo: 'La AEPD tiene que decirte si admite tu reclamación', nota: 'Si no te ha dicho nada en tres meses, la tramitación sigue adelante.' },
    empresa: { titulo: 'Termina el plazo de la empresa para contestar a tu propuesta', nota: 'Si no ha contestado, el intento de acuerdo se da por terminado y puedes demandar. Consúltalo con un abogado.' },
    administracion: { titulo: 'La Administración tiene que resolver tu indemnización', nota: 'Si no ha resuelto, puedes entender que te dice que no y acudir a los tribunales. Consúltalo con un abogado.' },
  }
  /** Fichero iCalendar (RFC 5545) con un aviso de día completo. «ahora» es un Date. */
  function agenda(clave, dia, ahora, id) {
    const { titulo, nota } = AVISOS[clave]
    const junto = (iso) => iso.replace(/-/g, '')
    const limpio = (s) => s.replace(/[\\;,]/g, '\\$&')
    // Ninguna línea puede pasar de 75 bytes: la siguiente empieza con un espacio.
    const doblar = (linea) => {
      let r = ''
      let n = 0
      for (const c of linea) {
        const b = new TextEncoder().encode(c).length
        if (n + b > 74) { r += '\r\n '; n = 1 }
        r += c
        n += b
      }
      return r
    }
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Reclama tus datos//ES', 'BEGIN:VEVENT',
      'UID:' + id + '@reclamatusdatos.es',
      'DTSTAMP:' + ahora.toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART;VALUE=DATE:' + junto(dia), 'DTEND;VALUE=DATE:' + junto(sumarDias(dia, 1)),
      'SUMMARY:' + limpio(titulo),
      'DESCRIPTION:' + limpio(nota + ' La fecha es orientativa, porque el plazo cuenta desde que lo reciben. https://reclamatusdatos.es/#plazos'),
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + limpio(titulo), 'TRIGGER:PT9H', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', '',
    ].map(doblar).join('\r\n')
  }

  const aTexto = (bloques) => bloques.map((b) => b.s).join('\n\n').replace(/\n{4,}/g, '\n\n\n')

  const api = {
    DATOS, CONSECUENCIAS, RELACIONES, PRUEBAS, AUTORIDADES, RESUMEN_MIN, RESUMEN_MAX,
    fechaLarga, importe, euros, enumerar, autoridad, resumen, documentos, acreditado, respuestaEnPlazo, cuantias, danoAntiguo,
    carta, guion, indemnizacion, hayIndemnizacion, faltan, aTexto, sumarMeses, sumarDias, AVISOS, agenda,
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else raiz.Textos = api
})(typeof self !== 'undefined' ? self : this)
