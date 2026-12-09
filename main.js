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

const fetchButton = document.getElementById("fetch-btn");
const searchForm = document.getElementById("search-form");
const apiSelector = document.getElementById("api-select");
const searchInput = document.getElementById("search-input");
const loadingElement = document.getElementById("loading");
const errorElement = document.getElementById("error");
const resultsContainer = document.getElementById("results");
const paginationContainer = document.getElementById("pagination");

/**
 * Muestra el indicador de carga y deshabilita temporalmente los controles del formulario
 * para evitar cambios de método o peticiones duplicadas mientras se resuelve la carga.
 *
 * @returns {void}
 * @sideeffect Muestra `loadingElement` y deshabilita `apiSelector`, `searchInput` y `fetchButton`.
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
 * @sideeffect Oculta `loadingElement` y habilita `apiSelector`, `searchInput` y `fetchButton`.
 */
function hideLoading() {
  loadingElement.hidden = true;
  apiSelector.disabled = false;
  searchInput.disabled = false;
  fetchButton.disabled = false;
}

/**
 * Muestra un mensaje de error en el contenedor correspondiente.
 * Traduce códigos de estado HTTP a mensajes descriptivos y detecta falta de conexión.
 *
 * @param {string} message - Mensaje de error original.
 * @param {number|null} [statusCode=null] - Código HTTP (404, 500, etc.).
 * @returns {void}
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
 * Limpia el contenedor de resultados y el de paginación antes de una nueva búsqueda.
 * @returns {void}
 */
function clearResults() {
  resultsContainer.innerHTML = "";
  paginationContainer.innerHTML = "";
}

/**
 * Gestiona el envío del formulario de búsqueda, valida el término y reinicia la paginación.
 *
 * @param {SubmitEvent} event - Evento de envío del formulario.
 * @returns {Promise<void>}
 */
searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const searchTerm = searchInput.value.trim();

  if (!searchTerm) {
    showError("Por favor, introduce un término de busqueda");
    return;
  }

  currentPage = 1;
  await fetchData();
});

/**
 * Orquesta la obtención de datos según el método seleccionado (Fetch o Axios)
 * y gestiona el estado de carga y errores de forma centralizada.
 *
 * @returns {Promise<void>}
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
    const statusCode = error.message.match(/\d+/)?.[0];
    showError(error.message, statusCode ? parseInt(statusCode) : null);
  } finally {
    hideLoading();
  }
}

/**
 * Renderiza las tarjetas de resultados en el contenedor principal
 * y configura la paginación.
 *
 * @param {Array<Object>} items - Lista de posts a renderizar.
 * @param {number} totalItems - Total de elementos disponibles en la API.
 * @returns {void}
 */
function displayResults(items, totalItems) {
  resultsContainer.innerHTML = "";

  if (items.length === 0) {
    resultsContainer.innerHTML = `<p class="results__empty">No se han encontrado resultados para "${searchInput.value}"</p>`;
    paginationContainer.innerHTML = "";
    return;
  }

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
 * Soporta APIs que no informen el total de registros (cabecera `X-Total-Count` ausente).
 *
 * @param {number} totalItems - Total de elementos devueltos por la API (0 si se desconoce).
 * @returns {void}
 * @sideeffect Modifica `paginationContainer` y registra listeners en los botones generados.
 */
function setupPagination(totalItems) {
  paginationContainer.innerHTML = "";
  const totalPages = totalItems ? Math.ceil(totalItems / itemsPerPage) : null;
  const itemsMostrados = resultsContainer.children.length;

  if (totalPages !== null && totalPages <= 1) return;
  if (!totalPages && currentPage === 1 && itemsMostrados < itemsPerPage) return;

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

  addButton("« Anterior", currentPage - 1, currentPage === 1);

  const info = document.createElement("span");
  info.classList.add("pagination__info");
  info.textContent = totalPages
    ? `Página ${currentPage} de ${totalPages}`
    : `Página ${currentPage}`;
  paginationContainer.appendChild(info);

  const isLastPage = totalPages
    ? currentPage >= totalPages
    : itemsMostrados < itemsPerPage;

  addButton("Siguiente »", currentPage + 1, isLastPage);
}

/**
 * Obtiene los datos de la API utilizando la API nativa `fetch`.
 *
 * @param {string} searchTerm - Término de búsqueda a filtrar.
 * @returns {Promise<void>}
 * @throws {Error} Si la respuesta no es OK o hay un error de red.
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

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status} - ${response.statusText}`);
    }

    const totalItems = response.headers.get("X-Total-Count") || 0;
    const datos = await response.json();

    displayResults(datos, totalItems);
  } catch (error) {
    console.error("Fallo en Fetch:", error.message);
    throw error;
  }
}

/**
 * Obtiene los datos de la API utilizando la librería `axios`.
 *
 * @param {string} searchTerm - Término de búsqueda a filtrar.
 * @returns {Promise<void>}
 * @throws {Error} Si la petición falla (red o HTTP).
 */
async function fetchDataWithAxios(searchTerm) {
  try {
    const response = await axios.get(API_URL, {
      params: {
        _page: currentPage,
        _limit: itemsPerPage,
        q: searchTerm || undefined,
      },
    });

    const totalItems = response.headers["x-total-count"] || 0;
    displayResults(response.data, totalItems);
  } catch (error) {
    const mensajeError = error.response
      ? `Error HTTP: ${error.response.status} - ${error.response.statusText}`
      : `Error de red: ${error.message}`;
    console.error("Fallo en Axios:", mensajeError);
    throw new Error(mensajeError);
  }
}
