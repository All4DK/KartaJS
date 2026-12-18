# KartaJS 🗺️ `v0.1`

A lightweight, dependency-free JavaScript library for interactive maps

KartaJS is a minimal yet powerful mapping library built with pure JavaScript. No dependencies, no bloat — just essential mapping features in a tiny package.


## ✨ Features

    🚀 Ultra-lightweight — ~54KB source, zero dependencies

    🧩 Zero dependencies — Pure vanilla JS, no dependencies

    🎯 Simple API — Intuitive and easy to learn

    📍 Custom markers — Colors, icons, CSS classes, HTML popups

    🗂️ Clustering — Built-in marker clustering, no plugins needed

    🎨 Flexible styling — CSS-based customization

    📱 Mobile friendly — Touch gestures, pinch-to-zoom

    🗺️ Multiple tile layers — OSM, CartoDB, OpenTopoMap and any XYZ source

    ♻️ SPA-friendly — Full cleanup via `destroy()`


## 🚀 Quick Start

Add `karta.js` and `karta.css` to the page and create a container for the map.

```html
<!DOCTYPE html>
<html lang="en-EN">
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>KartaJS Demo</title>
    <style>
        body {width: 100%;padding: 5px 0;margin: 0;}
        #map {width: 100vw;height: 70vh;border: 1px solid #ccc;}
    </style>

    <link rel="stylesheet" type="text/css" href="src/karta.css">
    <script type="text/javascript" src="src/karta.js"></script>
</head>
<body>
    <h1>KartaJS Demo</h1>
    <div id="map"></div>
    <script>
        const map = new KartaJS('map', {
            zoom: 18,
            markers: [
                {title: 'Bank', lat: 59.9078, lng: 10.7429, color: 'orange', popup: 'The bank', showPopup: true},
                {title: 'Office', lat: 59.909, lng: 10.7452, color: 'green', popup: 'The office'},
                {title: 'Customer', lat: 59.9084, lng: 10.7429, popup: 'Customer'},
            ],
        });
    </script>
</body>
</html>
```

<details>
    <summary>Add markers</summary>

```javascript
// Simplest marker
map.addMarker({title: 'India - Taj Mahal', lat: 27.1750, lng: 78.0420});

// Marker with green icon and popup
map.addMarker({title: 'Moscow Kremlin', lat: 55.7532, lng: 37.6187, color: 'green', popup: 'Moscow'});

// Marker with opened popup
map.addMarker({title: 'Sagrada Familia', lat: 41.403630, lng: 2.174360, popup: 'Spain', showPopup: true});
```
</details>

<details>
    <summary>Marker clustering</summary>

```javascript
const map = new KartaJS('map', {
    center: [55.75, 37.61],
    zoom: 5,
    enableClusterManager: true,
    clusterManager: {
        gridSize: 60,   // cluster cell size in px (default: 75)
        maxZoom: 16,    // zoom at which clustering is disabled
    },
});

// Pass markers — clustering is applied automatically
map.addMarker({title: 'Point A', lat: 55.75, lng: 37.61});
map.addMarker({title: 'Point B', lat: 55.76, lng: 37.62});
```
</details>

<details>
    <summary>Static map (not interactive)</summary>

```javascript
const map = new KartaJS('map', {
    center: [47, 10],
    zoom: 4,
    interactive: false,
});
```
</details>

<details>
    <summary>Show Lat/Lng monitor</summary>

Display geographic coordinates at the cursor position.

```javascript
const map = new KartaJS('map', {
    center: [47, 10],
    zoom: 4,
    showLatlngMonitor: true,
});
```
</details>

<details>
    <summary>Dark tiles</summary>

```javascript
const map = new KartaJS('map', {
    tileLayer: {
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        attribution: '© <a href="https://osm.org" target="_blank">OpenStreetMap</a> | © <a href="https://carto.com/" target="_blank">CartoDB</a>',
        subdomains: ['a', 'b', 'c']
    },
    center: [47, 10],
    zoom: 4,
});
```
</details>

<details>
    <summary>Light tiles</summary>

```javascript
const map = new KartaJS('map', {
    tileLayer: {
        url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
        attribution: '© <a href="https://osm.org" target="_blank">OpenStreetMap</a> | © <a href="https://carto.com/" target="_blank">CartoDB</a>',
        subdomains: ['a', 'b', 'c']
    },
    center: [47, 10],
    zoom: 4,
});
```
</details>

<details>
    <summary>Topographic tiles</summary>

```javascript
const map = new KartaJS('map', {
    tileLayer: {
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '© <a href="https://osm.org" target="_blank">OpenStreetMap</a> | © <a href="https://opentopomap.org/" target="_blank">OpenTopoMap</a>',
        subdomains: ['a', 'b', 'c']
    },
    center: [47, 10],
    zoom: 4,
});
```
</details>


## 📦 Module usage

KartaJS works as a classic `<script>` tag (classes are available globally) and also supports CommonJS (Node.js/bundlers).

<details>
    <summary>Classic &lt;script&gt; tag (no bundler)</summary>

```html
<script src="src/karta.js"></script>
<script>
    const map = new KartaJS('map', { center: [55.75, 37.61], zoom: 10 });
</script>
```
</details>

<details>
    <summary>CommonJS (Webpack, Node.js)</summary>

```javascript
const { KartaJS, Marker, ClusterManager } = require('karta/src/karta.js');
```
</details>

<details>
    <summary>ES Modules (Vite, Rollup, native &lt;script type="module"&gt;)</summary>

Use the ESM entry point — it imports `karta.js` automatically.

With a bundler (Vite, Rollup, Webpack, esbuild):

```javascript
import { KartaJS, Marker, ClusterManager } from 'karta/src/karta.esm.js';
```

In the browser with native `<script type="module">`, use a relative path (or an import map):

```html
<script type="module">
    import { KartaJS, Marker, ClusterManager } from './src/karta.esm.js';
</script>
```
</details>


## 📖 API

### Constructor options

| Option                 | Type         | Default  | Description                                            |
|------------------------|--------------|----------|--------------------------------------------------------|
| `center`               | `[lat, lng]` | `[0, 0]` | Initial map center                                     |
| `zoom`                 | `number`     | `5`      | Initial zoom level                                     |
| `minZoom`              | `number`     | `1`      | Minimum zoom level                                     |
| `maxZoom`              | `number`     | `19`     | Maximum zoom level                                     |
| `tileLayer`            | `object`     | OSM      | Tile layer config (`url`, `attribution`, `subdomains`) |
| `markers`              | `array`      | `[]`     | Initial markers array                                  |
| `interactive`          | `boolean`    | `true`   | Enable zoom controls and drag                          |
| `showLatlngMonitor`    | `boolean`    | `false`  | Show lat/lng under cursor                              |
| `enableClusterManager` | `boolean`    | `false`  | Enable marker clustering                               |
| `clusterManager`       | `object`     | `{}`     | Clustering options (`gridSize`, `maxZoom`)             |

### Methods

| Method                    | Description                                                                                             |
|---------------------------|---------------------------------------------------------------------------------------------------------|
| `setCenter([lat, lng])`   | Move map center                                                                                         |
| `getCenter()`             | Returns `[lat, lng]` of current center                                                                  |
| `setZoom(zoom)`           | Set zoom level                                                                                          |
| `getZoom()`               | Returns current zoom level                                                                              |
| `flyTo([lat, lng], zoom)` | Atomically move center and zoom (single tile load)                                                      |
| `zoomIn()` / `zoomOut()`  | Step zoom in/out                                                                                        |
| `panBy(dx, dy)`           | Pan map by pixel delta                                                                                  |
| `getBounds()`             | Returns `{north, south, east, west}` of visible area                                                    |
| `addMarker(options)`      | Add a marker, returns marker `id`                                                                       |
| `getMarker(id)`           | Get marker by id                                                                                        |
| `removeMarker(id)`        | Remove marker by id                                                                                     |
| `clearMarkers()`          | Remove all markers                                                                                      |
| `showPopup(html)`         | Show a map-level popup with HTML content                                                                |
| `hidePopup()`             | Hide the map-level popup                                                                                |
| `destroy()`               | Full cleanup — removes event listeners, clears DOM. **Required in SPAs** before removing the container. |

### Events

```javascript
map.on('click', (e) => console.log(e.data.latlng));
```

| Event         | `e.data` fields                              |
|---------------|----------------------------------------------|
| `click`       | `latlng`, `pixel`, `center`, `originalEvent` |
| `dblclick`    | `latlng`, `pixel`, `center`, `originalEvent` |
| `mousedown`   | `latlng`, `pixel`, `center`, `originalEvent` |
| `mousemove`   | `latlng`, `pixel`, `center`, `originalEvent` |
| `mouseup`     | `latlng`, `pixel`, `center`, `originalEvent` |
| `contextmenu` | `latlng`, `pixel`, `center`, `originalEvent` |
| `move`        | `center`                                     |
| `moveend`     | `center`                                     |
| `zoomstart`   | `center`                                     |
| `zoomend`     | `center`                                     |
| `touchstart`  | `latlng`, `pixel`, `center`, `originalEvent` |
| `touchmove`   | `latlng`, `pixel`, `center`, `originalEvent` |
| `touchend`    | `latlng`, `pixel`, `center`, `originalEvent` |
| `dbltap`      | `latlng`, `pixel`, `center`, `originalEvent` |
| `load`        | `center`                                     |
| `tileload`    | `url`                                        |
| `tileerror`   | `url`                                        |
| `keyup`       | `key`                                        |

### SPA usage

Always call `destroy()` before removing the map container from the DOM to avoid memory leaks:

```javascript
// React
useEffect(() => {
    const map = new KartaJS('map', { ... });
    return () => map.destroy();
}, []);

// Vue
onUnmounted(() => map.destroy());
```


## 🎯 Browser Support

| Browser | Minimum version |
|---------|-----------------|
| Chrome  | 86+ (2020)      |
| Firefox | 90+ (2021)      |
| Safari  | 15+ (2021)      |
| Edge    | 86+ (2020)      |

> Requires native support for private class fields/methods, static class fields and nullish coalescing (no transpilation step is included).


## 📄 License

[MIT] — free to use in personal and commercial projects.

The tile layer attribution (e.g. `© OpenStreetMap`) is required by the tile provider's terms of service and is shown in the map by default. The KartaJS credit shown in the corner is not legally required but is appreciated.


## 🤝 Contributing

Contributions welcome! Feel free to:

- Report bugs and issues
- Suggest new features
- Submit pull requests
- Improve documentation


## 🌐 Live Demo

Check out the [live demo](https://all4dk.github.io/KartaJS/) to see KartaJS in action!


