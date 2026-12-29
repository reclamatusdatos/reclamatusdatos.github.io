// Visitas con Google Analytics. Nada de lo que se escribe en el formulario llega aquí.
// La dirección va sin lo que haya detrás de «#», porque ahí puede ir la entidad que filtró los datos.
window.dataLayer = window.dataLayer || []
function gtag() { dataLayer.push(arguments) }
if (location.hostname === 'reclamatusdatos.es') {
  gtag('js', new Date())
  gtag('config', 'G-06MVK7GK0S', { page_location: location.origin + location.pathname })
}
