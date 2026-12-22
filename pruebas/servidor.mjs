// Sirve la web en local para probarla: node pruebas/servidor.mjs [puerto] [carpeta] [capa]
// La capa es otra carpeta cuyos ficheros tapan a los de la web: así se prueban otros colores sin duplicarla.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const carpeta = (n) => normalize(fileURLToPath(new URL('../' + (n && n !== '.' ? n + '/' : ''), import.meta.url)))
const raices = [...(process.argv[4] ? [carpeta(process.argv[4])] : []), carpeta(process.argv[3])]
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' }
const puerto = +(process.argv[2] || 8123)

createServer(async (req, res) => {
  let ruta = '/'
  try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname) } catch { /* dirección mal escrita: se sirve la portada */ }
  for (const raiz of raices) {
    const f = normalize(join(raiz, ruta.endsWith('/') ? ruta + 'index.html' : ruta))
    if (!f.startsWith(raiz.endsWith(sep) ? raiz : raiz + sep)) continue
    const cuerpo = await readFile(f).catch(() => null)
    if (cuerpo) return res.writeHead(200, { 'Content-Type': tipos[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(cuerpo)
  }
  // Como GitHub Pages: lo que no existe enseña la página 404.html.
  const aviso = await readFile(join(raices.at(-1), '404.html')).catch(() => 'No encontrado')
  res.writeHead(404, { 'Content-Type': tipos['.html'] }).end(aviso)
}).listen(puerto, '127.0.0.1', () => console.log(`http://127.0.0.1:${puerto}`))
