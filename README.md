<div align="center">

# 📄 Reclama tus datos

**Escritos gratis para quien ha visto filtrados sus datos personales en España.**

### 👉 [reclamatusdatos.es](https://reclamatusdatos.es/)

Gratis y sin registro. Lo que escribes no sale de tu navegador.

<img src="capturas/portada.gif" width="720" alt="Al escribir el nombre de la entidad en la portada, las letras de «tus datos» se deshacen y forman ese nombre">

</div>

## 💡 Por qué existe

Cuando una empresa o un organismo pierde tus datos, lo normal es recibir un correo que lamenta las molestias, o no recibir nada. La ley te da derecho a preguntar qué ha salido, a que se investigue y, si has sufrido un daño, a pedir una indemnización. Lo difícil es saber qué escribir, a quién mandarlo y en qué plazo.

Esta web hace esa parte. Cuentas una vez lo que ha pasado y te llevas los escritos listos para revisar, firmar y enviar.

## ⚙️ Qué hace

| Escrito | A quién va | Para qué sirve |
|---|---|---|
| ⬜ **Carta** | La empresa u organismo que tenía tus datos | Saber si estás en la brecha, qué ha salido y qué han hecho |
| 🟨 **Guion de la reclamación** | La AEPD o la autoridad autonómica | Rellenar su formulario oficial, con el resumen dentro de los límites que ponen |
| 🟥 **Petición de indemnización** | La empresa o la Administración | Pedir que te compensen un daño real que puedas demostrar |

<img src="capturas/escritos.jpg" alt="El formulario a la izquierda y, a la derecha, la carta completa con las fichas de los otros dos escritos">

- **Con tus palabras.** Una parte opcional recoge lo que te ha pasado, lo que te preocupa y lo que quieres que te aclaren, para que no parezca una plantilla.
- **En Word, en PDF o como texto.** El Word se puede seguir editando.
- **Te dice qué falta.** Cada hueco del papel lleva a su casilla, y cada escrito avisa cuando está completo.
- **Te explica cómo se entrega** cada uno y cómo guardar la prueba.
- **Calcula los plazos** con fecha, y los pasa a tu calendario si quieres.
- **Te ayuda a protegerte ya.** Cuatro pasos para hoy mismo, qué hacer según lo que haya salido (tarjeta, DNI, correo, fotos) y el teléfono 017 de INCIBE.
- **Te guía si te acabas de enterar.** [Qué hacer, paso a paso](https://reclamatusdatos.es/que-hacer-filtracion-de-datos/), con el plazo de cada cosa y qué hacer según el dato que haya salido.
- **También te dice lo que no va a pasar.** Reclamar ante la AEPD, por ejemplo, no te da dinero.

<img src="capturas/plazos.jpg" alt="El calendario de plazos, con la fecha límite para que la entidad conteste a la carta">

<img src="capturas/protegete.jpg" alt="Los cuatro pasos para protegerse, con un candado hecho de letras que se cierra al marcarlos">

## 🔒 No guarda nada, y se puede comprobar

<img src="capturas/privacidad.jpg" alt="El aviso de la web: todo pasa en tu navegador, no se envía a ningún sitio y se borra al salir">

Esta web **solo genera escritos**. No tiene base de datos ni cuentas. Las visitas se cuentan con Google Analytics, que usa cookies pero no recibe nada de lo que se escribe. No hace falta creérselo:

1. **Desconecta internet** con la página ya abierta. Sigue funcionando igual, descargas incluidas.
2. **Mira la red.** Pulsa F12, abre la pestaña «Red» y rellena el formulario. Las únicas peticiones a otro sitio son las de Google Analytics, y ninguna lleva lo que escribes.
3. **Lee el código.** La página lleva una política de seguridad (`connect-src` solo con Google Analytics y `form-action 'none'`) que ordena al navegador bloquear los envíos a cualquier otro servidor.

<details>
<summary><strong>Los detalles, para quien quiera mirarlo a fondo</strong></summary>

- Cada casilla pide al navegador que no recuerde lo tecleado (`autocomplete="off"`), no lo corrija (`autocorrect="off"`), no sugiera texto (`writingsuggestions="false"`) ni lo pase por el corrector ortográfico (`spellcheck="false"`), que en Chrome y Edge puede enviarlo a sus servidores si está activado el modo mejorado.
- El teclado del móvil es otra aplicación y una web no puede obligarle a no aprender. En Android, Chrome solo se lo pide en una ventana de incógnito, y la página lo avisa.
- GitHub Pages, donde se aloja, registra la dirección IP de las visitas. Lo que se escribe no le llega.
- No hay librerías de terceros ni CDN, salvo la etiqueta de Google Analytics. El Word y el PDF los escriben `js/docx.js` y `js/pdf.js`, sin autor ni fecha en los metadatos.
- El aviso para el calendario (`.ics`) no lleva el nombre de la entidad ni nada de lo escrito, porque ese calendario suele estar en la nube. El enlace para compartir, tampoco.
- El DNI no aparece en la carta a la entidad, porque allí no hace falta.

</details>

## 🔗 Enlazar una brecha concreta

Si tienes una web, un blog o un medio y has publicado una brecha, puedes enlazar con el nombre de la entidad ya puesto:

```
https://reclamatusdatos.es/#entidad=Nombre%20de%20la%20entidad
```

Lo que va detrás de `#` no llega al servidor, y la página lo quita de la dirección al abrirse. Solo admite algo con forma de nombre: hasta 80 caracteres, sin símbolos raros y con menos de cinco cifras, para que nadie lo use para colar un mensaje o un teléfono.

Para saber qué brechas ha habido y cómo protegerte, [brechas.es](https://brechas.es) lleva un registro público.

## 🤝 Cómo ayudar

- **Compártela** con quien haya recibido uno de esos correos.
- **Avisa si algo está mal.** Si una ley ha cambiado, un enlace no va o un texto no se entiende, abre una [incidencia](https://github.com/reclamatusdatos/reclamatusdatos.github.io/issues).
- **Si eres abogado**, una revisión de los textos vale oro. Están todos en [`js/textos.js`](js/textos.js).

> [!WARNING]
> Las incidencias son públicas. No escribas en ellas tus datos ni los de tu caso.

## 🛠️ Cómo está hecha

HTML, CSS y JavaScript, sin dependencias y sin nada que compilar. Las letras de la portada son una animación en WebGL, y si el equipo no puede con ella o tiene desactivado el movimiento, la página se queda quieta y funciona igual.

```
index.html            La página
que-hacer-filtracion-de-datos/   La guía, desde el primer día hasta la indemnización
404.html              Lo que se ve si la dirección no existe
css/colores.css       Todos los colores, también los de la animación
css/estilos.css       El resto de los estilos
css/guia.css          Lo propio de la guía
js/textos.js          El texto de los escritos
js/docx.js            Generador de Word
js/pdf.js             Generador de PDF
js/escena.js          Las letras e iconos que se fugan y forman cada figura
js/app.js             Formulario, vista previa y calendario de plazos
fuentes/              Familjen Grotesk, con su licencia
capturas/             Las imágenes de este README
pruebas/              Pruebas y servidor local
robots.txt            Permiso para los buscadores
sitemap.xml           Mapa del sitio para los buscadores
```

Para verla en tu equipo, con [Node.js](https://nodejs.org/es):

```
node pruebas/servidor.mjs
```

Y para pasar las pruebas:

```
node --test pruebas/
```

## ⚖️ En qué se apoyan los escritos

Los escritos citan estas normas, contrastadas el 22 de diciembre de 2026. Si alguna cambia, hay que revisar `js/textos.js` y las secciones de plazos y dudas de `index.html`.

- [Reglamento (UE) 2016/679 (RGPD)](https://www.boe.es/doue/2016/119/L00001-00088.pdf), artículos 5, 12, 15, 32, 33, 34 y 82
- [Ley Orgánica 3/2018](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673), artículos 57, 65 y 77
- [Modelos de reclamación de la AEPD](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2023-16062), anexos primero y séptimo
- [Ley Orgánica 1/2025](https://www.boe.es/buscar/act.php?id=BOE-A-2025-76), artículos 3, 5, 7 y 10
- [Ley 39/2015](https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565), artículos 14, 43, 66, 67 y 91, y [Ley 40/2015](https://www.boe.es/buscar/act.php?id=BOE-A-2015-10566), artículos 32 y 34
- [Ley de Enjuiciamiento Civil](https://www.boe.es/buscar/act.php?id=BOE-A-2000-323), artículos 23, 31 y 249, y [Código Civil](https://www.boe.es/buscar/act.php?id=BOE-A-1889-4763), artículos 1964, 1968 y 1973
- Para protegerse: [contraseñas](https://www.incibe.es/ciudadania/tematicas/contrasenas-seguras), [informe de la CIRBE](https://www.incibe.es/ciudadania/blog/el-servicio-del-cirbe-y-su-utilidad-en-la-deteccion-temprana-de-operaciones) y [017](https://www.incibe.es/linea-de-ayuda-en-ciberseguridad) de INCIBE, [Canal prioritario](https://www.aepd.es/canalprioritario) de la AEPD y [Real Decreto-ley 19/2018](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16036), artículo 43
- Tribunal de Justicia de la Unión Europea, asuntos [C-340/21](https://curia.europa.eu/site/upload/docs/application/pdf/2023-12/cp230191es.pdf) y [C-526/24](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:62024CJ0526)

## 📝 Aviso legal

Iniciativa independiente, sin relación con la AEPD, con brechas.es ni con ninguna empresa o administración. Los modelos son orientativos y no sustituyen el consejo de un abogado. Léelos enteros antes de enviarlos.

## 📜 Licencia

El código tiene [licencia MIT](LICENSE): puedes usarlo, copiarlo y adaptarlo, siempre que conserves el aviso de la licencia. La letra Familjen Grotesk tiene la suya, en la carpeta `fuentes/`.

Versión 2026.12.3

<div align="center">

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-javierolmedo-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/javierolmedo)

</div>

<div align="center">

Hecho con ❤️ en España

</div>
