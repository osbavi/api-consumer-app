# Tarea S3.01 - Aplicación Consumidora de API

Pequeña aplicación web que obtiene datos de la API de pruebas [JSONPlaceholder](https://jsonplaceholder.typicode.com) utilizando **API Fetch** o **Axios**, para poder comparar ambos enfoques. Está escrita en JavaScript puro y no requiere ningún paso de compilación.

## Características

### Principales

- Alternar entre Fetch y Axios
- Búsqueda utilizando el parámetro de consulta `q`
- Paginación con 10 elementos por página, además de botones Anterior y Siguiente
- Indicador de carga y mensajes de error
- Diseño responsivo de tarjetas con CSS Grid

### Adicionales (Bonus)

| Característica            | Cómo funciona                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| Manejo de errores         | Muestra un mensaje claro para códigos de estado HTTP, fallos de red y pérdida de conexión |
| Caché                     | **Por implementar**                                                                       |
| Cancelación de peticiones | **Por implementar**                                                                       |
| Diferentes APIs           | **Por implementar**                                                                       |
| Reintentos                | **Por implementar**                                                                       |

## Tecnologías

- HTML5, CSS3 y JavaScript (ES6+)
- [Axios](https://axios-http.com/) cargado desde un CDN

## Primeros pasos

Necesitas un navegador moderno y conexión a internet.

1. Clona el repositorio:

```bash
git clone https://github.com/osbavi/api-consumer-app.git
cd api-consumer-app
```

2. Abre `index.html` con la extensión Live Server en VS Code

## Uso
1. Elige el método **Utilizar Fetch** o **Utilizar Axios**.
2. Escribe un término de búsqueda.
3. Haz clic en **Obtener datos**
4. Usa los botones de la parte inferior para cambiar de página.

Una URL personalizada tiene prioridad sobre el recurso seleccionado. Debe devolver un array JSON y la paginación solo funciona si la API admite `_page`, `_limit` y la cabecera `X-Total-Count`.

## Estructura del proyecto

```text
├── .gitignore    # Archivo configuración
├── index.html    # Estructura de la página
├── styles.css    # Estilos
├── main.js       # Lógica de la aplicación
└── README.md     # Documentación
```

## Cómo funciona

```text
Submit formulario / Clic en página
└── searchForm (submit) Valida, reinicia estado y llama fetchData()
    └── fetchData()
        ├── fetchDataWithFetch() o fetchDataWithAxios() Consulta API con _page, _limit y q
        ├── displayResults() Renderiza tarjetas (.card) o mensaje vacío
        │   └── setupPagination() Genera botones de página según X-Total-Count
        └── catch / finally Si error llama a showError(); en finally siempre oculta el loader
```

### Parámetros de consulta

| Parámetro | Propósito            |
| --------- | -------------------- |
| `_page`   | Número de página     |
| `_limit`  | Elementos por página |
| `p`       | Término de búsqueda  |

El número total de elementos proviene de la cabecera de respuesta **X-Total-Count**.

## Fetch vs Axios

|                         | Fetch                                   | Axios                               |
| ----------------------- | --------------------------------------- | ----------------------------------- |
| Instalación             | Integrado en el navegador               | Librería externa                    |
| Errores HTTP (4xx, 5xx) | Debe comprobarse `response.ok`          | Lanza una excepción automáticamente |
| JSON                    | Llamar a `response.json()`              | Parseado en `response.data`         |
| Parámetros de consulta  | `url.searchParams`                      | Opción `params`                     |
| Cabeceras de respuesta  | `response.headers.get('X-Total-Count')` | `response.headers['x-total-count']` |
