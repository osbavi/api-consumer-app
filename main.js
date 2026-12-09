/**
 * URL base de la API de pruebas (JSONPlaceholder).
 * Se puede sustituir por otras APIs compatibles (dummyjson, etc.).
 * @constant {string}
 */
const API_URL = "https://jsonplaceholder.typicode.com/posts";

/**
 * Página actual que se está visualizando.
 * Se reinicia a 1 en cada nueva búsqueda.
 * @type {number}
 */
let currentPage = 1;

/**
 * Número máximo de elementos a mostrar por página.
 * @constant {number}
 */
const itemsPerPage = 10;

/**
 * Referencias a los elementos del DOM necesarios para la aplicación.
 * Se obtienen una sola vez al cargar el script para evitar consultas repetidas.
 */
const fetchButton = document.getElementById("fetch-btn"); // Botón de envío
const searchForm = document.getElementById("search-form"); // Formulario de búsqueda
const apiSelector = document.getElementById("api-select"); // Selector Fetch/Axios
const searchInput = document.getElementById("search-input"); // Campo de texto de búsqueda
const loadingElement = document.getElementById("loading"); // Indicador de carga
const errorElement = document.getElementById("error"); // Contenedor de mensajes de error
const resultsContainer = document.getElementById("results"); // Grid donde se renderizan las tarjetas
const paginationContainer = document.getElementById("pagination"); // Contenedor de botones de paginación

/**
 * Muestra el indicador de carga ("Cargando datos, por favor espere...")
 * y deshabilita temporalmente los controles del formulario para evitar
 * cambios de método o peticiones duplicadas mientras se resuelve la carga.
 *
 * @returns {void}
 *
 * @sideeffect Muestra `loadingElement` (`hidden = false`) y deshabilita
 * `apiSelector`, `searchInput` y `fetchButton`.
 */
function showLoading() {
  loadingElement.hidden = false;
  apiSelector.disabled = true;
  searchInput.disabled = true;
  fetchButton.disabled = true;
}

/**
 * Oculta el indicador de carga y vuelve a habilitar los controles del formulario
 * una vez finalizada la petición (con éxito o con error).
 *
 * @returns {void}
 *
 * @sideeffect Oculta `loadingElement` (`hidden = true`) y habilita
 * `apiSelector`, `searchInput` y `fetchButton`.
 */
function hideLoading() {
  loadingElement.hidden = true;
  apiSelector.disabled = false;
  searchInput.disabled = false;
  fetchButton.disabled = false;
}

/**
 * Muestra un mensaje de error en el contenedor correspondiente.
 * Si hay un código de estado HTTP, lo traduce a un mensaje descriptivo.
 * Si no hay conexión a internet, muestra un mensaje genérico de red.
 *
 * @param {string} message - Mensaje de error original.
 * @param {number|null} [statusCode=null] - Código HTTP (404, 500, etc.).
 * @returns {void}
 *
 * @example
 * showError("Recurso no encontrado", 404);
 * showError("Fallo de red");
 */
function showError(message, statusCode = null) {
  let displayMessage = message;
  if (!navigator.onLine) {
    displayMessage = "Sin conexión a internet. Verifica tu conexión.";
  } else if (statusCode) {
    switch (statusCode) {
      case 400:
        displayMessage = "400 Bad Request: La petición es inválida";
        break;
      case 401:
        displayMessage = "401 Unauthorized: No estás autenticado";
        break;
      case 403:
        displayMessage = "403 Forbidden: No tienes permisos para acceder";
        break;
      case 404:
        displayMessage = "404 Not Found: El recurso solicitado no existe";
        break;
      case 500:
        displayMessage = "500 Internal Server Error: Error del servidor";
        break;
      case 503:
        displayMessage =
          "503 Service Unavailable: Servicio temporalmente no disponible";
        break;

      default:
        displayMessage = `Error HTTP ${statusCode}: ${message}`;
    }
  }
  // Actualizamos el DOM
  errorElement.textContent = displayMessage;
  errorElement.hidden = false;
}

/**
 * Oculta el mensaje de error y limpia su contenido.
 * @returns {void}
 */
function hideError() {
  errorElement.textContent = "";
  errorElement.hidden = true;
}

/**
 * Limpia el contenedor de resultados y el de paginación
 * antes de realizar una nueva búsqueda.
 * Se usa `innerHTML = ""` para eliminar todos los nodos hijos de forma segura.
 * @returns {void}
 */
function clearResults() {
  resultsContainer.innerHTML = "";
  paginationContainer.innerHTML = "";
}

/**
 * Listener del evento `submit` del formulario de búsqueda.
 *
 * Flujo:
 * 1. Evita la recarga de la página (preventDefault).
 * 2. Valida que el campo de búsqueda no esté vacío.
 * 3. Resetea el estado de la UI (oculta errores, limpia resultados, muestra loader).
 * 4. Reinicia la paginación a la página 1.
 * 5. Llama a `fetchData()` para iniciar la petición.
 *
 * @param {SubmitEvent} event - Evento de envío del formulario.
 * @returns {Promise<void>}
 */
searchForm.addEventListener("submit", async (event) => {
  // evitamos que el form recarge la página
  event.preventDefault();

  // obtenemos y limpiamos el termino primero
  const searchTerm = searchInput.value.trim();

  // Validación temprana: si está vacío, no se hace la petición
  if (!searchTerm) {
    showError("Por favor, introduce un término de busqueda");
    return;
  }

  currentPage = 1;

  console.log(
    `Buscando: "${searchTerm}" con método: ${apiSelector.value} en la página ${currentPage}`,
  );

  await fetchData();
});

/**
 * Función principal que orquesta la obtención de datos.
 * Decide si usar Fetch o Axios según el valor del selector,
 * y gestiona el flujo de errores de forma centralizada.
 *
 * @returns {Promise<void>}
 * @throws {Error} Si la petición falla, se captura y se muestra en la UI.
 */
async function fetchData() {
  const searchTerm = searchInput.value.trim();
  const useAxios = apiSelector.value === "axios";

  showLoading();
  hideError();
  clearResults();

  try {
    if (useAxios) {
      await fetchDataWithAxios(searchTerm);
    } else {
      await fetchDataWithFetch(searchTerm);
    }
  } catch (error) {
    /*
    Aquí capturamos cualquier error que haya sido "relanzado" (throw) por las funciones 
    de Fetch/Axios.
    Extrae el primer número del mensaje de error (código HTTP) y lo guarda como texto. 
    Si encuentra un número, devuelve un array donde la primera posición ([0]) es ese 
    número como texto (["404"]). Si no encuentra números, devuelve null.
    */
    const statusCode = error.message.match(/\d+/)?.[0];
    showError(error.message, statusCode ? parseInt(statusCode) : null);
  } finally {
    // Esto se ejecuta SIEMPRE, haya habido error o no
    hideLoading();
  }
}

/**
 * Renderiza las tarjetas de resultados en el contenedor principal
 * y configura la paginación si hay más de una página.
 *
 * @param {Array<Object>} items - Lista de objetos (posts) a renderizar.
 * @param {number} totalItems - Total de elementos disponibles en la API (para calcular páginas).
 * @returns {void}
 *
 * @example
 * displayResults([{id:1, title:"Hola", body:"..."}], 100);
 */
function displayResults(items, totalItems) {
  resultsContainer.innerHTML = "";
  // Estado vacío: no hay resultados
  if (items.length === 0) {
    resultsContainer.innerHTML = `<p class="results__empty">No se han encontrado resultados para "${searchInput.value}"</p>`;
    paginationContainer.innerHTML = "";
    return;
  }
  console.log(items);

  // Crear una tarjeta por cada elemento
  items.forEach((element) => {
    const card = document.createElement("div");
    card.classList.add("card");

    const id = document.createElement("span");
    id.textContent = `Post: ${element.id}`;
    id.classList.add("card__id");
    card.appendChild(id);

    const title = document.createElement("h3");
    title.textContent = element.title;
    title.classList.add("card__title");
    card.appendChild(title);

    const body = document.createElement("p");
    body.textContent = element.body;
    body.classList.add("card__text");
    card.appendChild(body);

    resultsContainer.appendChild(card);
  });
  setupPagination(totalItems);
}

/**
 * Genera los controles de paginación ("Anterior", indicador de página y "Siguiente").
 * Evita renderizar cientos de botones numéricos y soporta APIs que no informen
 * el total de registros (como cabeceras `X-Total-Count` ausentes).
 * Cada botón activo actualiza `currentPage` y vuelve a llamar a `fetchData()`.
 *
 * @param {number} totalItems - Total de elementos devueltos por la API (0 o falsy si se desconoce).
 * @returns {void}
 *
 * @sideeffect Limpia y modifica `paginationContainer`, lee `resultsContainer.children`
 * y registra listeners de clic en los botones generados.
 */
function setupPagination(totalItems) {
  paginationContainer.innerHTML = "";
  const totalPages = totalItems ? Math.ceil(totalItems / itemsPerPage) : null;

  // Obtenemos cuántos elementos se han pintado en pantalla sin pedir un segundo parámetro
  const itemsMostrados = resultsContainer.children.length;

  // Si sabemos el total y solo hay 1 página, no mostramos paginación
  if (totalPages !== null && totalPages <= 1) return;

  // Si desconocemos el total, estamos en la página 1 y hay menos elementos que el límite, tampoco mostramos paginación
  if (!totalPages && currentPage === 1 && itemsMostrados < itemsPerPage) return;

  // Función auxiliar para crear botones
  const addButton = (texto, nuevaPagina, deshabilitado) => {
    const btn = document.createElement("button");
    btn.textContent = texto;
    btn.classList.add("pagination__button");
    btn.disabled = deshabilitado;
    btn.addEventListener("click", () => {
      currentPage = nuevaPagina;
      fetchData();
    });
    paginationContainer.appendChild(btn);
  };

  // 1. Botón Anterior
  addButton("« Anterior", currentPage - 1, currentPage === 1);

  // 2. Indicador central
  const info = document.createElement("span");
  info.classList.add("pagination__info");
  info.textContent = totalPages
    ? `Página ${currentPage} de ${totalPages}`
    : `Página ${currentPage}`;
  paginationContainer.appendChild(info);

  // 3. Botón Siguiente
  // Si no hay cabecera (totalPages es null), se desactiva cuando hay menos elementos que el límite
  const isLastPage = totalPages
    ? currentPage >= totalPages
    : itemsMostrados < itemsPerPage;

  addButton("Siguiente »", currentPage + 1, isLastPage);
}

/**
 * Obtiene los datos de la API utilizando la API nativa `fetch`.
 * Construye la URL con parámetros de consulta (_page, _limit, q).
 * Verifica manualmente `response.ok` porque Fetch no rechaza en errores HTTP 4xx/5xx.
 *
 * @param {string} searchTerm - Término de búsqueda a filtrar.
 * @returns {Promise<void>}
 * @throws {Error} Si la respuesta no es OK o hay un error de red.
 *
 * @sideeffect Llama a `displayResults()` con los datos obtenidos.
 */
async function fetchDataWithFetch(searchTerm) {
  const url = new URL(API_URL);
  url.searchParams.append("_page", currentPage);
  url.searchParams.append("_limit", itemsPerPage);
  if (searchTerm) {
    url.searchParams.append("q", searchTerm);
  }
  try {
    const response = await fetch(url);

    // Fetch NO lanza error en 4xx/5xx, hay que comprobarlo manualmente
    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status} - ${response.statusText}`);
    }

    // JSONPlaceholder devuelve el total en el header X-Total-Count
    const totalItems = response.headers.get("X-Total-Count") || 0;
    const datos = await response.json();

    displayResults(datos, totalItems);
  } catch (error) {
    console.error("Fallo en Fetch:", error.message);
    throw error; // Relanzamos para que lo capture el fetchData principal
  }
}

/**
 * Obtiene los datos de la API utilizando la librería `axios`.
 * A diferencia de Fetch, Axios lanza error automáticamente en respuestas 4xx/5xx.
 *
 * @param {string} searchTerm - Término de búsqueda a filtrar.
 * @returns {Promise<void>}
 * @throws {Error} Si la petición falla (red o HTTP).
 *
 * @sideeffect Llama a `displayResults()` con los datos obtenidos.
 */
async function fetchDataWithAxios(searchTerm) {
  try {
    const response = await axios.get(API_URL, {
      params: {
        _page: currentPage,
        _limit: itemsPerPage,
        q: searchTerm || undefined, // undefined hace que Axios omita el parámetro
      },
    });

    // Los headers en Axios vienen en minúsculas
    const totalItems = response.headers["x-total-count"] || 0;

    displayResults(response.data, totalItems);
  } catch (error) {
    // Diferenciamos error HTTP (con respuesta) de error de red (sin respuesta)
    const mensajeError = error.response
      ? `Error HTTP: ${error.response.status} - ${error.response.statusText}`
      : `Error de red: ${error.message}`;
    console.error("Fallo en Axios:", mensajeError);
    throw new Error(mensajeError);
  }
}
