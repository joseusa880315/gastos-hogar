# Gastos del Hogar

Aplicación web (instalable en Android) para registrar y controlar los gastos de tu hogar, organizada por módulos.

## Módulos incluidos

La app separa los gastos en estos módulos/categorías:

- **Alimentación** (supermercado, mercado, comida)
- **Servicios** (luz, agua, gas, internet, teléfono)
- **Vivienda / Renta** (renta, hipoteca, mantenimiento)
- **Transporte** (combustible, transporte público, mantenimiento)
- **Salud** (medicamentos, consultas)
- **Educación** (colegiaturas, útiles, cursos)
- **Limpieza y hogar** (artículos de limpieza y hogar)
- **Ropa y calzado**
- **Mascotas**
- **Entretenimiento** (salidas, streaming, ocio)
- **Ahorro**
- **Otros**

## Funciones

- **Resumen**: total del mes, gasto de hoy, promedio diario, módulo con más gasto y gráfico por módulo.
- **Registrar gasto**: monto, módulo, fecha, método de pago, descripción y nota.
- **Historial**: lista de movimientos del mes con filtro por módulo y búsqueda.
- **Por módulo**: tarjetas con el total de cada módulo y detalle de movimientos al tocar.
- **Editar / eliminar** gastos.
- **Filtro por mes** para consultar meses anteriores.
- **Datos locales**: se guardan en el dispositivo (localStorage), sin servidor.
- **PWA**: se puede instalar en el celular (funciona offline).

## Cómo usarla

### Opción 1: Abrir directo (más rápido)
1. Abre el archivo `index.html` en tu navegador (Chrome, Edge, etc.).
2. La app funciona de inmediato y guarda tus datos en ese navegador.

> Nota: al abrir como archivo local, algunas funciones de PWA (instalación/service worker) pueden no activarse según el navegador. El registro de gastos funciona igual.

### Opción 2: Usarla como app en Android (recomendado)
Para poder instalarla en Android, hay que servirla por HTTP/HTTPS:

1. Copia la carpeta `gastos-hogar` a tu computadora.
2. Inicia un servidor local dentro de la carpeta. Ejemplos:
   - Con Python: `python -m http.server 8080`
   - Con Node: `npx serve .`
3. Abre `http://localhost:8080` en Chrome.
4. En Chrome de Android (si la publicas en una URL HTTPS): menú ⋮ → **"Agregar a pantalla principal"** / **"Instalar app"**.

## Cómo generar un APK

Este proyecto es una **PWA** (app web instalable). Para obtener un archivo APK tienes estas opciones:

### A) PWABuilder (la más sencilla)
1. Publica la carpeta en una URL HTTPS (por ejemplo GitHub Pages, Netlify o Vercel).
2. Entra a https://www.pwabuilder.com/ y pega la URL.
3. Genera el paquete para **Android** y descarga el APK/AAB.

### B) Bubblewrap / TWA (Google)
1. Publica la app en una URL HTTPS.
2. Usa la herramienta Bubblewrap (`@bubblewrap/cli`) para generar un proyecto Android (TWA).
3. Compila el APK con Android Studio / Gradle.

### C) Empaquetado con Capacitor (WebView nativo)
1. Instalar Node.js y Android Studio (SDK + build-tools).
2. Crear un proyecto Capacitor y copiar los archivos web (`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icons/`).
3. Ejecutar `npx cap add android` y luego `npx cap open android` para compilar el APK.

## Estructura del proyecto

```text
gastos-hogar/
├── index.html      # Estructura de la app
├── styles.css      # Estilos
├── app.js          # Lógica (módulos, registro, resumen, filtros)
├── manifest.json   # Manifiesto PWA
├── sw.js           # Service worker (offline)
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── README.md
```

## Notas

- Los datos se guardan solo en el dispositivo/navegador donde se usa la app.
- Si borras los datos del navegador o desinstalas, los registros se pierden (puedes exportar respaldos manualmente copiando los datos desde el almacenamiento del navegador si lo necesitas).
- Moneda mostrada en formato `$` (MXN/latino genérico). Se puede adaptar en `app.js` (función `formatMoney`).