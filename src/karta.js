/*! KartaJS v0.1 | MIT License | github.com/All4DK/KartaJS */

/**
 * Simple event emitter class
 * Простой класс для работы с событиями
 */
class EventEmitter {
    constructor() {
        this._events = new Map();
    }

    /**
     * Subscribe to an event
     * Подписка на событие
     * @param {string} event - Event name / Имя события
     * @param {Function} fn - Handler function / Функция-обработчик
     * @param {Object} options - Additional options / Дополнительные опции
     * @param {boolean} options.once - Call only once / Вызвать только один раз
     * @returns {Function} Unsubscribe function / Функция для отписки
     */
    on(event, fn, options = {}) {
        if (!this._events.has(event)) {
            this._events.set(event, []);
        }

        const listener = {
            fn,
            once: !!options.once,
            context: options.context || this
        };

        this._events.get(event).push(listener);

        // Возвращаем функцию для отписки
        return () => this._removeListener(event, listener);
    }

    /**
     * Subscribe to an event (once only)
     * Подписка на событие (только один раз)
     * @param {string} event - Event name / Имя события
     * @param {Function} fn - Handler function / Функция-обработчик
     * @returns {Function} Unsubscribe function / Функция для отписки
     */
    once(event, fn) {
        return this.on(event, fn, { once: true });
    }

    /**
     * Unsubscribe from an event
     * Отписка от события
     * @param {string} event - Event name / Имя события
     * @param {Function} fn - Function to remove (if omitted — removes all) / Функция для удаления (если не указана — удаляем все)
     */
    _removeListener(event, listener) {
        const listeners = this._events.get(event);
        if (!listeners) return;

        const index = listeners.indexOf(listener);
        if (index !== -1) {
            listeners.splice(index, 1);
        }
        if (listeners.length === 0) {
            this._events.delete(event);
        }
    }

    off(event, fn) {
        if (!this._events.has(event)) return;

        if (!fn) {
            // Remove all handlers for the event / Удаляем все обработчики события
            this._events.delete(event);
            return;
        }

        const listeners = this._events.get(event);
        const filtered = listeners.filter(listener => listener.fn !== fn);

        if (filtered.length === 0) {
            this._events.delete(event);
        } else {
            this._events.set(event, filtered);
        }
    }

    /**
     * Emit an event
     * Генерация события
     * @param {string} event - Event name / Имя события
     * @param {*} data - Event data / Данные события
     * @returns {boolean} Whether any handlers were called / Были ли обработчики
     */
    emit(event, data = {}) {
        if (!this._events.has(event)) return false;

        const listeners = this._events.get(event).slice(); // Copy the array / Копируем массив
        let hasListeners = false;

        for (let i = 0; i < listeners.length; i++) {
            const listener = listeners[i];

            try {
                listener.fn.call(listener.context, {
                    type: event,
                    target: this,
                    data: data,
                    timestamp: Date.now()
                });
                hasListeners = true;
            } catch (err) {
                console.error(`Error in event handler for "${event}":`, err);
            }

            // Remove one-time handlers / Удаляем одноразовые обработчики
            if (listener.once) {
                this._removeListener(event, listener);
            }
        }

        return hasListeners;
    }

    /**
     * Remove all subscriptions
     * Удаление всех подписок
     */
    removeAllListeners() {
        this._events.clear();
    }

    /**
     * Get the number of handlers for an event
     * Получение количества обработчиков для события
     * @param {string} event - Event name / Имя события
     * @returns {number}
     */
    listenerCount(event) {
        if (!this._events.has(event)) return 0;
        return this._events.get(event).length;
    }
}

/**
 * Main KartaJS class
 * Основной класс KartaJS
 */
class KartaJS extends EventEmitter {
    /**
     * Map event constants
     * Константы событий карты
     * @readonly
     * @enum {string}
     */
    static EVENTS = Object.freeze({
        /** All tiles loaded / Все тайлы загружены */
        LOAD: 'load',
        /** Map click / Клик по карте */
        CLICK: 'click',
        /** Map double-click / Двойной клик по карте */
        DBLCLICK: 'dblclick',
        /** Map is moving / Карта перемещается */
        MOVE: 'move',
        /** Map move finished / Перемещение карты завершено */
        MOVEEND: 'moveend',
        /** Touch start / Начало события прикосновения */
        TOUCHSTART: 'touchstart',
        /** Touch end / Окончание события прикосновения */
        TOUCHEND: 'touchend',
        /** Touch drag / Перетаскивание нажатием на экран */
        TOUCHMOVE: 'touchmove',
        /** Double tap / Двойной тап по карте */
        DBLTAP: 'dbltap',
        /** Zoom start / Начало изменения масштаба */
        ZOOMSTART: 'zoomstart',
        /** Zoom finished / Изменение масштаба завершено */
        ZOOMEND: 'zoomend',
        /** Key pressed / Нажатие клавиши */
        KEYUP: 'keyup',
        /** Tile loaded / Загружен тайл */
        TILELOAD: 'tileload',
        /** Tile load error / Ошибка загрузки тайла */
        TILEERROR: 'tileerror',
        /** Mouse button pressed / Нажата кнопка мыши */
        MOUSEDOWN: 'mousedown',
        /** Mouse pointer moved / Перемещение указателя */
        MOUSEMOVE: 'mousemove',
        /** Mouse button released / Отпущена нажатая кнопка мыши */
        MOUSEUP: 'mouseup',
        /** Right-click / Клик правой кнопкой */
        CONTEXTMENU: 'contextmenu'
    });

    /** Web Mercator latitude limit / Предел широты Web Mercator */
    static MAX_LAT = 85.05112878;

    /**
     * HTML sanitizer with a strict allowlist of tags and attributes.
     * HTML-санитайзер со строгим allowlist тегов и атрибутов.
     * @param {string} html
     * @returns {string}
     */
    static sanitizeHtml(html) {
        if (typeof html !== 'string') return '';

        const allowedTags = new Set([
            'a', 'b', 'strong', 'i', 'em', 'u', 's', 'br', 'p', 'div', 'span',
            'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote',
            'pre', 'code', 'img', 'figure', 'figcaption', 'table', 'thead',
            'tbody', 'tfoot', 'tr', 'td', 'th', 'hr', 'small', 'sub', 'sup',
            'dl', 'dt', 'dd'
        ]);
        const dropTags = new Set([
            'script', 'style', 'iframe', 'object', 'embed', 'form', 'input',
            'textarea', 'select', 'button', 'link', 'meta', 'base', 'svg',
            'math', 'video', 'audio', 'source', 'track', 'canvas', 'noscript',
            'template'
        ]);
        const allowedAttrs = {
            '*': new Set(['title', 'style']),
            a: new Set(['href', 'target', 'rel', 'title', 'style']),
            img: new Set(['src', 'alt', 'title', 'width', 'height', 'style', 'loading']),
            td: new Set(['colspan', 'rowspan', 'title', 'style']),
            th: new Set(['colspan', 'rowspan', 'title', 'style'])
        };

        const isSafeUrl = (value, isImage) => {
            // Browsers ignore ASCII control characters and whitespace in URL schemes.
            const normalized = String(value)
                .replace(/[\u0000-\u0020\u007f-\u009f]/g, '')
                .toLowerCase();

            if (!normalized) return false;
            if (/^(javascript|vbscript|file):/.test(normalized)) return false;
            if (/^data:/.test(normalized)) {
                return isImage && /^data:image\/(png|jpe?g|gif|webp|avif);base64,/.test(normalized);
            }
            if (/^[a-z][a-z0-9+.-]*:/.test(normalized)) {
                return /^(https?|mailto|tel):/.test(normalized);
            }
            return true;
        };

        const isSafeStyle = (value) => !/(expression\s*\(|url\s*\(|@import|behavior\s*:|-moz-binding|javascript:|vbscript:|position\s*:\s*fixed)/i.test(value);

        if (typeof DOMParser === 'undefined') {
            // Non-DOM fallback: escape everything / Без DOM — экранируем всё
            return html.replace(/[&<>"']/g, ch => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
            }[ch]));
        }

        // DOMParser creates an inert document: no scripts or handlers run
        // DOMParser создаёт инертный документ: скрипты и обработчики не запускаются
        const doc = new DOMParser().parseFromString(
            '<!DOCTYPE html><html><body>' + html + '</body></html>',
            'text/html'
        );
        const body = doc.body;
        const elements = Array.from(body.querySelectorAll('*'));

        for (const el of elements) {
            if (!el.isConnected) continue;
            const tag = el.tagName.toLowerCase();

            if (!allowedTags.has(tag)) {
                if (dropTags.has(tag)) {
                    el.remove();
                } else {
                    // Unwrap unknown safe containers preserving their children
                    // Разворачиваем неизвестные контейнеры, сохраняя дочерние узлы
                    const parent = el.parentNode;
                    if (parent) {
                        while (el.firstChild) {
                            parent.insertBefore(el.firstChild, el);
                        }
                        parent.removeChild(el);
                    }
                }
                continue;
            }

            const common = allowedAttrs['*'];
            const tagAttrs = allowedAttrs[tag];
            for (const attr of Array.from(el.attributes)) {
                const name = attr.name.toLowerCase();
                if (name.startsWith('on') || !(common.has(name) || (tagAttrs && tagAttrs.has(name)))) {
                    el.removeAttribute(attr.name);
                    continue;
                }
                if (name === 'href' || name === 'src') {
                    if (!isSafeUrl(attr.value, tag === 'img' && name === 'src')) {
                        el.removeAttribute(attr.name);
                    }
                } else if (name === 'style') {
                    if (!isSafeStyle(attr.value)) {
                        el.removeAttribute(attr.name);
                    }
                } else if (name === 'target') {
                    if (attr.value !== '_blank' && attr.value !== '_self') {
                        el.removeAttribute(attr.name);
                    }
                }
            }

            if (tag === 'a' && el.getAttribute('target') === '_blank') {
                el.setAttribute('rel', 'noopener noreferrer');
            }
            if (tag === 'img') {
                el.setAttribute('loading', 'lazy');
            }
        }

        return body.innerHTML;
    }

    constructor(containerId, options = {}) {
        super();
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`KartaJS: container element with id "${containerId}" not found.`);
        }

        const defaultTileLayer = {
            url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
            attribution: '© <a href="https://osm.org" target="_blank">OpenStreetMap</a>',
            subdomains: ['a', 'b', 'c']
        };

        const minZoom = Number.isFinite(Number(options.minZoom)) ? Math.round(Number(options.minZoom)) : 1;
        let maxZoom = Number.isFinite(Number(options.maxZoom)) ? Math.round(Number(options.maxZoom)) : 19;
        if (maxZoom < minZoom) maxZoom = minZoom;
        const rawZoom = Number(options.zoom ?? 5);
        let zoom = Number.isFinite(rawZoom) ? Math.round(rawZoom) : 5;
        zoom = Math.min(maxZoom, Math.max(minZoom, zoom));

        const hasUserCenter = options.center !== undefined && options.center !== null;
        const center = this.#normalizeLatLng(options.center ?? [0, 0], [0, 0]);

        this.options = {
            center,
            zoom,
            minZoom,
            maxZoom,
            tileLayer: Object.assign({}, defaultTileLayer, options.tileLayer || {}),
            showLatlngMonitor: !!options.showLatlngMonitor,
            interactive: (typeof options.interactive !== 'undefined') ? options.interactive : true,
            enableClusterManager: !!options.enableClusterManager,
            clusterManager: options.clusterManager || {},
        };

        this.tileSize = 256;
        this.isDragging = false;
        this.isZooming = false;
        this.hasDragged = false;
        this._destroyed = false;
        this._mouseDownOnMap = false;
        this._touchActive = false;
        this._touchMoved = false;
        this._lastClickPos = null;
        this._rafIds = new Set();
        this._pendingImages = new Set();
        this._panLoadTimer = null;
        this._wheelTimer = null;
        this._lastWheelTime = 0;
        this.lastMousePos = {x: 0, y: 0, lat: 0, lng: 0};
        this.centerPoint = {x: 0, y: 0, lat: 0, lng: 0};
        this.currentOffset = {x: 0, y: 0};
        this._centerRequestId = 0;
        this._lastLayoutWidth = 0;
        this._lastLayoutHeight = 0;
        this._generatedIdSeq = 0;
        this.clearTimer = null;
        this.loadTimer = null;
        this.tiles = new Map();         // Tiles cache / Кэш тайлов
        this.markers = new Map();       // Markers data / Данные маркеров
        this.overlayObjects = new Map(); // Overlay objects / Объекты оверлея
        this.queuedTiles = 0;           // Tiles in queue or loading / Тайлы в очереди или загружаются
        this.lastClickTime = 0;         // For double-click / double-tap / Для двойного клика / тапа
        this.clickCount = 1;            // For double-click / double-tap / Для двойного клика / тапа
        this.bounds = null;
        this.visibleMarkers = [];
        this.clusterManager = this.options.enableClusterManager ? new ClusterManager(this, this.options.clusterManager) : null;

        this.#init();
        this.setCenter(this.options.center);

        // Process markers array received during initialization
        // Обрабатываем массив маркеров, полученный при инициализации
        if (Array.isArray(options.markers) && options.markers.length > 0) {
            let sumLat = 0;
            let sumLng = 0;
            let validCount = 0;
            options.markers.forEach(markerOpts => {
                if (!markerOpts) return;
                this.addMarker(markerOpts);
                const lat = Number(markerOpts.lat);
                const lng = Number(markerOpts.lng);
                if (Number.isFinite(lat) && Number.isFinite(lng)) {
                    sumLat += lat;
                    sumLng += lng;
                    validCount++;
                }
            });
            if (!hasUserCenter && validCount > 0) {
                this.setCenter([sumLat / validCount, sumLng / validCount]);
            }
        }
    }

    /**
     * Normalizes [lat, lng] input and clamps latitude to Web Mercator limits.
     * Нормализует [lat, lng] и ограничивает широту пределами Web Mercator.
     * @param {Array|Object} latlng
     * @param {Array} fallback
     * @returns {Array} [lat, lng]
     */
    #normalizeLatLng(latlng, fallback = [0, 0]) {
        let lat;
        let lng;
        if (Array.isArray(latlng)) {
            lat = Number(latlng[0]);
            lng = Number(latlng[1]);
        } else if (latlng && typeof latlng === 'object') {
            lat = Number(latlng.lat);
            lng = Number(latlng.lng);
        }
        if (!Number.isFinite(lat)) lat = Number(fallback[0]) || 0;
        if (!Number.isFinite(lng)) lng = Number(fallback[1]) || 0;
        lat = Math.max(-KartaJS.MAX_LAT, Math.min(KartaJS.MAX_LAT, lat));
        lng = Math.max(-180, Math.min(180, lng));
        return [lat, lng];
    }

    /**
     * Schedules a frame callback and tracks its id for destroy().
     * Планирует callback на кадр и запоминает id для destroy().
     * @param {Function} fn
     */
    #scheduleFrame(fn) {
        if (this._destroyed) return null;
        const id = requestAnimationFrame(() => {
            this._rafIds.delete(id);
            if (this._destroyed) return;
            fn();
        });
        this._rafIds.add(id);
        return id;
    }

    /**
     * Checks whether event target belongs to an interactive overlay/control.
     * Проверяет, относится ли цель события к интерактивному контролу/оверлею.
     * @param {EventTarget} target
     * @returns {boolean}
     */
    #isIgnoredTarget(target) {
        return !!(target instanceof Element && target.closest('.kjs-controls, .kjs-popup-container, .marker, .kjs-cluster'));
    }

    #isPointInside(clientX, clientY) {
        const rect = this.container.getBoundingClientRect();
        return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    }

    #init() {
        this.#createContainer();

        if (this.options.interactive) {
            this.#setupEvents();
        }
    }

    #createContainer() {
        if (this.container.classList) {
            this.container.classList.add('kjs-container');
        }
        this.container.style.position = 'relative';
        this.container.style.overflow = 'hidden';
        this.container.style.cursor = 'default';
        // Touch panning is prevented by non-passive listeners only on the map itself,
        // so popup content remains scrollable on touch devices.
        // Прокрутка карты гасится non-passive обработчиками только на самой карте,
        // поэтому содержимое попапов остаётся прокручиваемым на тач-устройствах.
        this.container.style.touchAction = 'auto';

        const controlsHtml = this.options.interactive
            ? '<div class="kjs-controls"><button type="button" class="kjs-zoom-in" aria-label="Zoom in">▲</button><button type="button" class="kjs-zoom-out" aria-label="Zoom out">▼</button></div>'
            : '';
        const latlngHtml = this.options.showLatlngMonitor
            ? '<div class="kjs-current-latlng">N:0.00 E:0.00</div>'
            : '';
        const attribution = KartaJS.sanitizeHtml(this.options.tileLayer.attribution || '');

        this.container.innerHTML = [
            '<div class="kjs-tiles-container"></div>',
            '<div class="kjs-markers-container"></div>',
            '<div class="kjs-overlay-container"></div>',
            '<div class="kjs-copyrights">' + attribution + ' | <a href="https://github.com/All4DK/KartaJS" target="_blank" rel="noopener noreferrer">KartaJS</a></div>',
            '<div class="kjs-popup-container"><div class="popup"></div></div>',
            controlsHtml,
            latlngHtml
        ].join('');

        this.tilesContainer = this.container.querySelector('.kjs-tiles-container');
        this.markersContainer = this.container.querySelector('.kjs-markers-container');
        this.overlayContainer = this.container.querySelector('.kjs-overlay-container');
        this.popupContainer = this.container.querySelector('.kjs-popup-container');
        this.popup = this.container.querySelector('.popup');
        this.currentLatlng = this.container.querySelector('.kjs-current-latlng');
        this.zoomInBtn = this.container.querySelector('.kjs-zoom-in');
        this.zoomOutBtn = this.container.querySelector('.kjs-zoom-out');
    }

    // ********* TILES ********* //
    /**
     * Loads new tiles that fall into the visible area
     * Загружает новые тайлы, попадающие в видимую область
     */
    #loadTiles() {
        if (this._destroyed) return;

        const rect = this.container.getBoundingClientRect();
        const containerWidth = rect.width;
        const containerHeight = rect.height;

        // Container not yet laid out — defer until next frame
        // Контейнер ещё не отрисован — откладываем до следующего кадра
        if (containerWidth === 0 || containerHeight === 0) {
            this._lastLayoutWidth = 0;
            this._lastLayoutHeight = 0;
            this.#scheduleFrame(() => this.#loadTiles());
            return;
        }

        // Container size changed (for example after resize or becoming visible).
        // Keep the geographic center fixed and recalculate the tile offset.
        // Контейнер изменил размер (например, после resize или показа).
        // Сохраняем географический центр и пересчитываем смещение тайлов.
        if (this._lastLayoutWidth !== containerWidth || this._lastLayoutHeight !== containerHeight) {
            this.#calcOffsetPoint(this.centerPoint);
        }

        const centerTileX = Math.floor(this.centerPoint.x / this.tileSize);
        const centerTileY = Math.floor(this.centerPoint.y / this.tileSize);

        // Tiles count around the center point
        // Количество тайлов вокруг центральной точки
        const tilesX = Math.ceil((containerWidth / this.tileSize) / 2) + 1;
        const tilesY = Math.ceil((containerHeight / this.tileSize) / 2) + 1;

        // Load tiles / Загружаем тайлы
        for (let x = centerTileX - tilesX; x <= centerTileX + tilesX; x++) {
            for (let y = centerTileY - tilesY; y <= centerTileY + tilesY; y++) {
                this.#loadTile(x, y, this.getZoom());
            }
        }

        this.#updateObjectsPosition();
        this.#updateExistingTilesPosition();
        this.#clearOldTiles();
    }

    #loadTile(x, y, z) {
        if (this._destroyed) return;
        const tileKey = `${z}/${x}/${y}`;

        if (this.tiles.has(tileKey)) {
            return;
        }

        const maxTileNum = Math.pow(2, z);
        const subdomains = this.options.tileLayer.subdomains;
        const subdomain = Array.isArray(subdomains) && subdomains.length > 0
            ? subdomains[Math.abs(x + y) % subdomains.length]
            : 'a';
        const urlTemplate = typeof this.options.tileLayer.url === 'string' ? this.options.tileLayer.url : '';

        const url = (urlTemplate && x >= 0 && y >= 0 && x < maxTileNum && y < maxTileNum) ? urlTemplate
            .replace('{s}', subdomain)
            .replace('{z}', z)
            .replace('{x}', x)
            .replace('{y}', y) : '';

        if (!url) {
            return;
        }

        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.style.cssText = `width: ${this.tileSize}px; height: ${this.tileSize}px;`;
        tile.setAttribute('zoom', z);

        // Позиционируем тайл
        tile.style.left = x * this.tileSize + 'px';
        tile.style.top = y * this.tileSize + 'px';

        // Загружаем изображение тайла
        const img = new Image();
        this.queuedTiles++;
        this._pendingImages.add(img);

        const finish = (loaded) => {
            this._pendingImages.delete(img);
            this.queuedTiles = Math.max(0, this.queuedTiles - 1);
            if (this._destroyed) return;
            if (this.tiles.get(tileKey) !== tile) return;

            if (loaded) {
                tile.style.backgroundImage = `url(${url})`;
                tile.style.backgroundSize = 'cover';
                this.#clearOldTiles();
                this.emit(KartaJS.EVENTS.TILELOAD, {url: img.src});
            } else {
                console.warn('Failed to load tile:', url);
                tile.remove();
                this.tiles.delete(tileKey);
                this.#clearOldTiles();
                this.emit(KartaJS.EVENTS.TILEERROR, {url: img.src});
            }
        };

        img.onload = () => finish(true);
        img.onerror = () => finish(false);
        img.src = url;

        this.tilesContainer.appendChild(tile);
        this.tiles.set(tileKey, tile);
    }

    #clearOldTiles() {
        if (this._destroyed) return;
        clearTimeout(this.clearTimer);
        this.clearTimer = setTimeout(() => {
            if (this._destroyed) return;
            const rect = this.container.getBoundingClientRect();
            const zoom = this.getZoom();
            const canPrune = rect.width > 0 && rect.height > 0;
            const minX = Math.floor((-this.currentOffset.x) / this.tileSize) - 1;
            const maxX = Math.floor((rect.width - this.currentOffset.x) / this.tileSize) + 1;
            const minY = Math.floor((-this.currentOffset.y) / this.tileSize) - 1;
            const maxY = Math.floor((rect.height - this.currentOffset.y) / this.tileSize) + 1;

            this.tiles.forEach((tile, key, currentMap) => {
                const [tileZ, tileX, tileY] = key.split('/').map(Number);
                const delta = Math.abs(tileZ - zoom);
                if (delta !== 0) {
                    if (delta === 1 && this.queuedTiles > 0) {
                        return;
                    }
                    tile.remove();
                    currentMap.delete(key);
                    return;
                }

                // Evict off-screen tiles of the current zoom
                // Удаляем тайлы текущего зума вне видимой области
                if (canPrune && (tileX < minX || tileX > maxX || tileY < minY || tileY > maxY)) {
                    tile.remove();
                    currentMap.delete(key);
                }
            });
            if (this.queuedTiles === 0) {
                this.emit(KartaJS.EVENTS.LOAD, {center: this.centerPoint});
            }
        }, 300);
    }

    /**
     * Move the map by a given pixel delta
     * Перемещает карту на заданное количество пикселей
     * @param deltaX int pixels
     * @param deltaY int pixels
     */
    panBy(deltaX = 0, deltaY = 0) {
        if (this._destroyed) return;
        this._centerRequestId++;
        this.currentOffset.x += deltaX;
        this.currentOffset.y += deltaY;

        // Update map center first so longitude/latitude clamping can correct the offset
        // Сначала обновляем центр карты, чтобы ограничение долготы/широты скорректировало смещение
        this.#updateCenterFromOffset();
        this.#updateExistingTilesPosition();
        this.#updateObjectsPosition();
        this.bounds = null;

        // Load newly exposed tiles during drag (debounced)
        // Догружаем новые тайлы во время перетаскивания (с debounce)
        clearTimeout(this._panLoadTimer);
        this._panLoadTimer = setTimeout(() => {
            if (!this._destroyed) this.#loadTiles();
        }, 120);

        this.emit(KartaJS.EVENTS.MOVE, {center: this.centerPoint});
    }

    /**
     * Update position for all tiles
     * Обновляет позицию всех тайлов
     */
    #updateExistingTilesPosition() {
        this.tiles.forEach((tile, key) => {
            const [z, x, y] = key.split('/').map(Number);
            const zoomDelta = this.getZoom() - z;
            const multiplier = Math.pow(2, zoomDelta);
            const offsetX = x * this.tileSize * multiplier + this.currentOffset.x;
            const offsetY = y * this.tileSize * multiplier + this.currentOffset.y;
            tile.style.left = offsetX + 'px';
            tile.style.top = offsetY + 'px';
            tile.style.width = (this.tileSize * multiplier) + 'px';
            tile.style.height = (this.tileSize * multiplier) + 'px';
        });
    }
    // ********* /TILES ********* //

    // ********* EVENTS ********* //
    #setupEvents() {
        // Bind handlers once so they can be removed later in destroy()
        // Сохраняем обработчики, чтобы можно было снять их в destroy()
        this._boundOnMouseDown = (e) => this.#onMouseDown(e);
        this._boundOnMouseMove = (e) => this.#onMouseMove(e);
        this._boundOnMouseUp = (e) => this.#onMouseUp(e);
        this._boundOnContextMenu = (e) => this.#onContextMenu(e);
        this._boundOnWheel = (e) => this.#onWheel(e);
        this._boundOnTouchStart = (e) => this.#onTouchStart(e);
        this._boundOnTouchMove = (e) => this.#onTouchMove(e);
        this._boundOnTouchEnd = (e) => this.#onTouchEnd(e);
        this._boundOnTouchCancel = (e) => this.#onTouchCancel(e);
        this._boundOnZoomIn = () => this.zoomIn();
        this._boundOnZoomOut = () => this.zoomOut();
        this._boundOnPopupClick = (e) => {
            if (e.target === this.popupContainer) {
                this.hidePopup();
            }
        };
        this._boundOnPopupTouchStart = (e) => {
            if (e.target === this.popupContainer) {
                this.hidePopup();
            }
        };
        this._boundOnKeyUp = (e) => {
            if (this._destroyed) return;
            const target = e.target;
            if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || ''))) {
                return;
            }
            switch (e.key) {
                case 'Escape': this.hidePopup(); break;
                case '+': this.zoomIn(); break;
                case '-': this.zoomOut(); break;
            }
            this.emit(KartaJS.EVENTS.KEYUP, {key: e.key});
        };

        // Map dragging / Перетаскивание карты
        this.container.addEventListener('mousedown', this._boundOnMouseDown);
        document.addEventListener('mousemove', this._boundOnMouseMove);
        document.addEventListener('mouseup', this._boundOnMouseUp);
        this.container.addEventListener('contextmenu', this._boundOnContextMenu);

        // Zoom with mouse wheel / Зум колесом мыши
        this.container.addEventListener('wheel', this._boundOnWheel, {passive: false});

        // Zoom buttons / Кнопки зума
        this.zoomInBtn.addEventListener('click', this._boundOnZoomIn);
        this.zoomOutBtn.addEventListener('click', this._boundOnZoomOut);

        // Touch interactions (for mobile devices) / Сенсорные взаимодействия (для мобильных устройств)
        this.container.addEventListener('touchstart', this._boundOnTouchStart, {passive: false});
        this.container.addEventListener('touchmove', this._boundOnTouchMove, {passive: false});
        this.container.addEventListener('touchend', this._boundOnTouchEnd);
        this.container.addEventListener('touchcancel', this._boundOnTouchCancel);

        // Popup handling / Обработка попапов
        this.popupContainer.addEventListener('click', this._boundOnPopupClick);
        this.popupContainer.addEventListener('touchstart', this._boundOnPopupTouchStart);

        // Keyboard events — scoped to this map's container / Клавиатурные события — в пределах контейнера карты
        this.container.addEventListener('keyup', this._boundOnKeyUp);

        // Resize handling / Обработка изменения размера окна
        this._boundOnResize = () => {
            if (this._destroyed) return;
            this.bounds = null;
            this.#loadTiles();
        };
        window.addEventListener('resize', this._boundOnResize);
    }

    #onMouseDown(e) {
        if (this._destroyed || e.button !== 0) return;
        if (this.#isIgnoredTarget(e.target)) return;

        e.preventDefault();
        this._mouseDownOnMap = true;
        this.isDragging = true;
        this.hasDragged = false;
        this.container.style.cursor = 'grabbing';

        const now = Date.now();
        let isNear = false;
        if (this._lastClickPos && now - this.lastClickTime <= 300) {
            const dx = e.clientX - this._lastClickPos.x;
            const dy = e.clientY - this._lastClickPos.y;
            isNear = (dx * dx + dy * dy) <= 100;
        }
        this.clickCount = isNear ? (this.clickCount + 1) : 1;
        this.lastClickTime = now;
        this._lastClickPos = {x: e.clientX, y: e.clientY};

        const coords = this.#pointToCoords(e.clientX, e.clientY);
        this.#setMousePos(coords);
        this.#updateLatlngMonitor(coords);
        this.emit(KartaJS.EVENTS.MOUSEDOWN, {
            center: this.centerPoint,
            latlng: [coords.lat, coords.lng],
            pixel: {x: coords.x, y: coords.y},
            originalEvent: e
        });
    }

    #onMouseMove(e) {
        if (this._destroyed) return;
        if (!this.isDragging && !this.#isPointInside(e.clientX, e.clientY)) return;

        const coords = this.#pointToCoords(e.clientX, e.clientY);
        this.#setMousePos(coords);
        this.#updateLatlngMonitor(coords);

        if (this.isDragging && (coords.deltaX !== 0 || coords.deltaY !== 0)) {
            this.hasDragged = true;
            this.panBy(coords.deltaX, coords.deltaY);
        }

        this.emit(KartaJS.EVENTS.MOUSEMOVE, {
            center: this.centerPoint,
            latlng: [coords.lat, coords.lng],
            pixel: {x: coords.x, y: coords.y},
            originalEvent: e
        });
    }

    #onMouseUp(e) {
        // Ignore mouseup outside map if mousedown didn't start on the map
        // Игнорируем mouseup, если mousedown не начинался на карте
        if (this._destroyed || !this._mouseDownOnMap) return;
        this._mouseDownOnMap = false;

        const wasDragged = this.hasDragged;
        if (this.isDragging) {
            this.isDragging = false;
            this.hasDragged = false;
            if (wasDragged) {
                this.emit(KartaJS.EVENTS.MOVEEND, {center: this.centerPoint});
            }
        }
        this.container.style.cursor = 'default';

        const coords = this.#pointToCoords(e.clientX, e.clientY);
        const inside = this.#isPointInside(e.clientX, e.clientY);

        if (wasDragged) {
            this.clickCount = 0;
        }

        if (!wasDragged && inside && this.clickCount === 2) {
            this.clickCount = 0;
            this.zoomIn(true);
            this.emit(KartaJS.EVENTS.DBLCLICK, {
                center: this.centerPoint,
                latlng: [coords.lat, coords.lng],
                pixel: {x: coords.x, y: coords.y},
                originalEvent: e
            });
            return;
        }

        this.emit(KartaJS.EVENTS.MOUSEUP, {
            center: this.centerPoint,
            latlng: [coords.lat, coords.lng],
            pixel: {x: coords.x, y: coords.y},
            originalEvent: e
        });

        // Emit CLICK only if the mouse didn't actually drag the map
        // Генерируем событие CLICK только если мышь не перетаскивала карту
        if (!wasDragged && inside) {
            this.emit(KartaJS.EVENTS.CLICK, {
                center: this.centerPoint,
                latlng: [coords.lat, coords.lng],
                pixel: {x: coords.x, y: coords.y},
                originalEvent: e
            });
        }

        if (wasDragged || inside) {
            this.#loadTiles();
        }
    }

    #onContextMenu(e) {
        if (this._destroyed || this.#isIgnoredTarget(e.target)) return;
        e.preventDefault(); // Prevent default browser context menu

        const coords = this.#pointToCoords(e.clientX, e.clientY);
        this.emit(KartaJS.EVENTS.CONTEXTMENU, {
            center: this.centerPoint,
            latlng: [coords.lat, coords.lng],
            pixel: {x: coords.x, y: coords.y},
            originalEvent: e
        });
    }

    #onWheel(e) {
        if (this._destroyed || this.#isIgnoredTarget(e.target)) return;
        if (e.deltaY === 0) return;
        e.preventDefault();

        const coords = this.#pointToCoords(e.clientX, e.clientY);
        this.#setMousePos(coords);

        const zoomDelta = e.deltaY > 0 ? -1 : 1;
        const now = Date.now();
        if (now - this._lastWheelTime >= 75) {
            this._lastWheelTime = now;
            this.setZoom(this.getZoom() + zoomDelta, true);
        } else {
            clearTimeout(this._wheelTimer);
            this._wheelTimer = setTimeout(() => {
                if (this._destroyed) return;
                this._lastWheelTime = Date.now();
                this.setZoom(this.getZoom() + zoomDelta, true);
            }, 75);
        }
    }

    #onTouchStart(e) {
        if (this._destroyed || this.#isIgnoredTarget(e.target)) return;
        e.preventDefault();
        if (!e.touches.length) return;

        this._touchActive = true;
        let coords = this.#pointToCoords(e.touches[0].clientX, e.touches[0].clientY);

        if (e.touches.length === 1) {
            this._touchMoved = false;
            this.isDragging = false;
            this.hasDragged = false;
            this.isZooming = false;

            const now = Date.now();
            let isNear = false;
            if (this._lastClickPos && now - this.lastClickTime <= 300) {
                const dx = e.touches[0].clientX - this._lastClickPos.x;
                const dy = e.touches[0].clientY - this._lastClickPos.y;
                isNear = (dx * dx + dy * dy) <= 900;
            }
            this.clickCount = isNear ? (this.clickCount + 1) : 1;
            this.lastClickTime = now;
            this._lastClickPos = {x: e.touches[0].clientX, y: e.touches[0].clientY};
        }

        if (e.touches.length === 2) {
            this.isZooming = true;
            this.isDragging = false;
            this.hasDragged = false;
            this._touchMoved = true;
            coords = this.#pointToCoords(
                (e.touches[0].clientX + e.touches[1].clientX) / 2,
                (e.touches[0].clientY + e.touches[1].clientY) / 2
            );
            this.startTouchDistance = this.#getTouchDistance(e.touches);
            this.lastTouchDistance = this.startTouchDistance;
        }

        this.#setMousePos(coords);
        this.#updateLatlngMonitor(coords);

        this.emit(KartaJS.EVENTS.TOUCHSTART, {
            center: this.centerPoint,
            isDragging: this.isDragging,
            isZooming: this.isZooming,
            latlng: [coords.lat, coords.lng],
            pixel: {x: coords.x, y: coords.y},
            originalEvent: e
        });
    }

    #onTouchMove(e) {
        if (this._destroyed || this.#isIgnoredTarget(e.target)) return;
        if (!e.touches.length) return;
        e.preventDefault();

        let coords = this.#pointToCoords(e.touches[0].clientX, e.touches[0].clientY);

        if (e.touches.length === 1 && !this.isZooming) {
            this._touchMoved = true;
            this.isDragging = true;
            this.hasDragged = true;
            this.#setMousePos(coords);
            this.panBy(coords.deltaX, coords.deltaY);
        } else if (this.isZooming && e.touches.length === 2) {
            coords = this.#pointToCoords(
                (e.touches[0].clientX + e.touches[1].clientX) / 2,
                (e.touches[0].clientY + e.touches[1].clientY) / 2
            );
            this.lastTouchDistance = this.#getTouchDistance(e.touches);
            const zoomDelta = this.startTouchDistance / this.lastTouchDistance;
            this._touchMoved = true;

            if (zoomDelta < 0.8) {
                this.#setMousePos(coords);
                this.zoomIn(true);
                this.startTouchDistance = this.lastTouchDistance;
            } else if (zoomDelta > 1.2) {
                this.#setMousePos(coords);
                this.zoomOut(true);
                this.startTouchDistance = this.lastTouchDistance;
            } else {
                this.#setMousePos(coords);
                this.panBy(coords.deltaX, coords.deltaY);
            }
        }

        this.emit(KartaJS.EVENTS.TOUCHMOVE, {
            center: this.centerPoint,
            latlng: [coords.lat, coords.lng],
            pixel: {x: coords.x, y: coords.y},
            originalEvent: e
        });
    }

    #onTouchEnd(e) {
        if (this._destroyed || this.#isIgnoredTarget(e.target)) return;
        if (!this._touchActive) return;

        const coords = this.lastMousePos;

        // One finger remains after pinch — reset zoom state and continue from its position
        // Остался один палец после pinch — сбрасываем zoom и продолжаем от его позиции
        if (e.touches.length > 0) {
            if (this.isZooming && e.touches.length === 1) {
                this.isZooming = false;
                const remaining = this.#pointToCoords(e.touches[0].clientX, e.touches[0].clientY);
                this.#setMousePos(remaining);
            }
            return;
        }

        const wasDragging = this.isDragging;
        const wasZooming = this.isZooming;
        const moved = this._touchMoved;

        this.isDragging = false;
        this.isZooming = false;
        this._touchActive = false;
        this._touchMoved = false;

        if (wasDragging) {
            this.emit(KartaJS.EVENTS.MOVEEND, {center: this.centerPoint});
        }

        this.emit(KartaJS.EVENTS.TOUCHEND, {
            center: this.centerPoint,
            latlng: [coords.lat, coords.lng],
            pixel: {x: coords.x, y: coords.y},
            originalEvent: e
        });

        if (!wasDragging && !wasZooming && !moved) {
            if (this.clickCount === 2) {
                this.clickCount = 0;
                this.zoomIn(true);
                this.emit(KartaJS.EVENTS.DBLTAP, {
                    center: this.centerPoint,
                    latlng: [coords.lat, coords.lng],
                    pixel: {x: coords.x, y: coords.y},
                    originalEvent: e
                });
                return;
            }

            this.emit(KartaJS.EVENTS.CLICK, {
                center: this.centerPoint,
                latlng: [coords.lat, coords.lng],
                pixel: {x: coords.x, y: coords.y},
                originalEvent: e
            });
        }

        this.#loadTiles();
    }

    #onTouchCancel(e) {
        if (this._destroyed || this.#isIgnoredTarget(e.target)) return;
        if (!this._touchActive) return;

        const wasDragging = this.isDragging;
        this.isDragging = false;
        this.isZooming = false;
        this._touchActive = false;
        this._touchMoved = false;
        this.clickCount = 0;
        this._lastClickPos = null;
        this.lastClickTime = 0;

        if (wasDragging) {
            this.emit(KartaJS.EVENTS.MOVEEND, {center: this.centerPoint});
        }
    }
    // ********* /EVENTS ********* //

    #updateLatlngMonitor(coords) {
        if (!this.options.showLatlngMonitor) {
            return;
        }

        this.currentLatlng.textContent =
            (coords.lat >= 0 ? 'N:' : 'S:')
            + Math.abs(coords.lat).toFixed(4)
            + ' '
            + (coords.lng >= 0 ? 'E:' : 'W:')
            + Math.abs(coords.lng).toFixed(4);
    }

    /**
     * Updates current map center coordinates
     * Обновляет текущие координаты центра карты
     */
    #updateCenterFromOffset() {
        const rect = this.container.getBoundingClientRect();
        const centerPixelX = -this.currentOffset.x + rect.width / 2;
        const centerPixelY = -this.currentOffset.y + rect.height / 2;
        const center = this.pointToLatLng(centerPixelX, centerPixelY);

        // Clamp latitude to Mercator limits and longitude to the world extent,
        // then recalculate the pixel center/offset.
        // Ограничиваем широту пределами Меркатора, а долготу — пределами мира,
        // затем пересчитываем пиксельный центр и смещение.
        const clampedLat = Math.max(-KartaJS.MAX_LAT, Math.min(KartaJS.MAX_LAT, center.lat));
        const clampedLng = Math.max(-180, Math.min(180, center.lng));
        if (clampedLat !== center.lat || clampedLng !== center.lng) {
            const pnt = this.latLngToPoint(clampedLat, clampedLng);
            this.centerPoint = pnt;
            this.#calcOffsetPoint(pnt);
        } else {
            this.centerPoint = center;
        }
    }

    setZoom(newZoom, byMouse = false) {
        if (this._destroyed) return;
        newZoom = Number(newZoom);
        if (!Number.isFinite(newZoom)) return;
        newZoom = Math.round(newZoom);
        if (newZoom < this.options.minZoom || newZoom > this.options.maxZoom) {
            return;
        }

        this.options.zoom = newZoom;

        // Update zoom-buttons state (enabled/disabled)
        // Обновляем состояние кнопок зума (активна/заблокирована)
        if (this.options.interactive) {
            this.zoomInBtn.disabled = newZoom >= this.options.maxZoom;
            this.zoomOutBtn.disabled = newZoom <= this.options.minZoom;
        }

        // Center map on mouse position / Центрируем карту по позиции мыши
        if (byMouse) {
            this.#applyCenter([this.lastMousePos.lat, this.lastMousePos.lng]);
        } else {
            this.#applyCenter(this.getCenter());
        }

        this.bounds = null;
        this.emit(KartaJS.EVENTS.ZOOMSTART, {center: this.centerPoint});

        // Update geo-based objects on all layers
        // Обновляем позиции геообъектов на всех слоях
        this.#updateObjectsPosition();

        // Resize existing tiles before loading new ones
        // Масштабируем существующие тайлы перед загрузкой новых
        this.#updateExistingTilesPosition();

        // setTimeout is used to skip unnecessary levels when zooming quickly
        // setTimeout позволяет пропускать промежуточные уровни при быстром зуме
        clearTimeout(this.loadTimer);
        this.loadTimer = setTimeout(() => {
            if (this._destroyed) return;
            this.#loadTiles();
            this.emit(KartaJS.EVENTS.ZOOMEND, {center: this.centerPoint});
        }, 500);
    }

    getZoom() {
        return this.options.zoom;
    }

    zoomIn(byMouse = false) {
        this.setZoom(this.getZoom() + 1, byMouse);
    }

    zoomOut(byMouse = false) {
        this.setZoom(this.getZoom() - 1, byMouse);
    }

    // Update position for all geo-based objects on all layers
    // Обновляет позиции всех геообъектов на всех слоях
    #updateObjectsPosition() {
        if (this._destroyed) return;
        if (this.updatingGeoObjects) {
            return;
        }
        this.updatingGeoObjects = true;

        this.#scheduleFrame(() => {
            if (this._destroyed) {
                this.updatingGeoObjects = false;
                return;
            }
            // If the container hasn't been laid out yet, retry on next frame
            // Если контейнер ещё не отрисован — повторяем попытку в следующем кадре
            const rect = this.container.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) {
                this.updatingGeoObjects = false;
                this.#updateObjectsPosition();
                return;
            }

            try {
                this.visibleMarkers = [];
                this.markers.forEach((marker) => {
                    if (this.#isObjectInBounds(marker)) {
                        this.visibleMarkers.push(marker);
                        this.options.enableClusterManager || marker._showOnMap(); // Don't show marker when cluster-manager is enabled / Не показываем маркер если включён менеджер кластеров
                        this._calcObjectPosition(marker, rect);
                    } else {
                        marker._hideOnMap();
                    }
                });
                this.options.enableClusterManager && this.clusterManager && this.clusterManager.processMarkers();
            } finally {
                this.updatingGeoObjects = false;
            }
        });
    }

    _calcObjectPosition(object, rect = null) {
        if (!object.element) {
            return;
        }

        const zoom = this.getZoom();
        const lat = object.getLat();
        const lng = object.getLng();
        if (!(object.cachePosition &&
            object.cachePosition.zoom === zoom &&
            object.cachePosition.lat === lat &&
            object.cachePosition.lng === lng)) {
            object.cachePosition = this.latLngToPoint(lat, lng, zoom);
            object.cachePosition.zoom = zoom;
        }

        if (!rect) {
            rect = this.container.getBoundingClientRect();
        }
        const offsetX = object.cachePosition.x - this.centerPoint.x + (rect.width / 2);
        const offsetY = object.cachePosition.y - this.centerPoint.y + (rect.height / 2);

        object._setLeft(offsetX);
        object._setTop(offsetY);
    }

    isLatlngInBounds(lat, lng) {
        const bounds = this.getBounds();
        return lat >= bounds.south &&
            lat <= bounds.north &&
            lng >= bounds.west &&
            lng <= bounds.east;
    }

    #isObjectInBounds(object) {
        return this.isLatlngInBounds(object.lat, object.lng)
    }

    setCenter(latlng = [0, 0]) {
        if (this._destroyed) return;
        const requestId = ++this._centerRequestId;

        const apply = () => {
            if (this._destroyed || this._centerRequestId !== requestId) return;
            // Defer until the container has been laid out by the browser
            // Откладываем до тех пор, пока браузер не отрисует контейнер
            const rect = this.container.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) {
                this.#scheduleFrame(apply);
                return;
            }
            this.#applyCenter(latlng);
            this.bounds = null;
            this.#loadTiles();
        };

        apply();
    }

    /**
     * Internal method: updates centerPoint and offset without calling loadTiles.
     * Used in setZoom and flyTo to avoid double loadTiles.
     * Внутренний метод: обновляет centerPoint и offset без вызова loadTiles.
     * Используется в setZoom и flyTo, чтобы избежать двойного loadTiles.
     */
    #applyCenter(latlng = [0, 0]) {
        const normalized = this.#normalizeLatLng(latlng, this.getCenter());
        const pnt = this.latLngToPoint(normalized[0], normalized[1]);
        this.centerPoint = pnt;
        this.#calcOffsetPoint(pnt);
    }

    getCenter() {
        return [this.centerPoint.lat, this.centerPoint.lng];
    }

    /**
     * Atomically moves the map to the given coordinates and zoom level.
     * Unlike calling setCenter + setZoom separately, triggers only one loadTiles.
     * Атомарно перемещает карту к заданным координатам и зуму.
     * В отличие от последовательного setCenter + setZoom не вызывает двойной loadTiles.
     * @param {Array} latlng - [lat, lng]
     * @param {number} zoom
     */
    flyTo(latlng, zoom) {
        if (this._destroyed) return;
        this._centerRequestId++;
        let newZoom = Number(zoom ?? this.getZoom());
        if (!Number.isFinite(newZoom)) newZoom = this.getZoom();
        newZoom = Math.round(newZoom);
        newZoom = Math.max(this.options.minZoom, Math.min(this.options.maxZoom, newZoom));
        this.options.zoom = newZoom;

        if (this.options.interactive) {
            this.zoomInBtn.disabled = newZoom >= this.options.maxZoom;
            this.zoomOutBtn.disabled = newZoom <= this.options.minZoom;
        }

        this.#applyCenter(latlng);
        this.bounds = null;

        this.#updateObjectsPosition();
        this.#updateExistingTilesPosition();

        clearTimeout(this.loadTimer);
        this.loadTimer = setTimeout(() => {
            if (this._destroyed) return;
            this.#loadTiles();
            this.emit(KartaJS.EVENTS.ZOOMEND, {center: this.centerPoint});
        }, 500);

        this.emit(KartaJS.EVENTS.ZOOMSTART, {center: this.centerPoint});
        this.emit(KartaJS.EVENTS.MOVE, {center: this.centerPoint});
    }

    #calcOffset(latlng = [0, 0]) {
        const normalized = this.#normalizeLatLng(latlng, this.getCenter());
        const pnt = this.latLngToPoint(normalized[0], normalized[1]);
        this.#calcOffsetPoint(pnt);
    }

    #calcOffsetPoint(pnt) {
        const rect = this.container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
            this._lastLayoutWidth = 0;
            this._lastLayoutHeight = 0;
        } else {
            this._lastLayoutWidth = rect.width;
            this._lastLayoutHeight = rect.height;
        }
        this.currentOffset = {
            x: Math.floor(rect.width / 2) - pnt.x,
            y: Math.floor(rect.height / 2) - pnt.y
        };
    }

    #degreesToRadians(deg) {
        return deg * (Math.PI / 180);
    }

    #radiansToDegrees(rad) {
        return rad * (180 / Math.PI);
    }

    /**
     * Converts geographic coordinates (latitude and longitude) to pixel coordinates at a given zoom level.
     * Преобразует географические координаты (широта и долгота) в пиксельные координаты для заданного уровня зума.
     * @param lat
     * @param lng
     * @param zoom
     * @returns {{x: number, y: number, lat, lng}}
     */
    latLngToPoint(lat, lng, zoom = -1) {
        lat = Number(lat);
        lng = Number(lng);
        zoom = Number(zoom);
        if (!Number.isFinite(lat)) lat = 0;
        if (!Number.isFinite(lng)) lng = 0;
        if (zoom === -1 || !Number.isFinite(zoom)) {
            zoom = this.getZoom();
        }
        lat = Math.max(-KartaJS.MAX_LAT, Math.min(KartaJS.MAX_LAT, lat));

        const scale = 256 * Math.pow(2, zoom);
        const latRad = this.#degreesToRadians(lat);
        const x = (lng + 180) * (scale / 360);
        const mercator = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
        const y = (scale / 2) - (scale * mercator / (2 * Math.PI));

        return {x, y, lat, lng};
    }

    /**
     * Converts pixel coordinates to geographic coordinates (latitude and longitude) at a given zoom level.
     * Преобразует пиксельные координаты в географические координаты (широта и долгота) для заданного уровня зума.
     * @param x
     * @param y
     * @param zoom
     * @returns {{x, y, lat: *, lng: number}}
     */
    pointToLatLng(x, y, zoom = -1) {
        x = Number(x);
        y = Number(y);
        zoom = Number(zoom);
        if (!Number.isFinite(x)) x = 0;
        if (!Number.isFinite(y)) y = 0;
        if (zoom === -1 || !Number.isFinite(zoom)) {
            zoom = this.getZoom();
        }

        const scale = 256 * Math.pow(2, zoom);
        const lng = (x / scale) * 360 - 180;
        const mercator = (scale / 2 - y) * (2 * Math.PI) / scale;
        const latRad = 2 * Math.atan(Math.exp(mercator)) - Math.PI / 2;
        const lat = this.#radiansToDegrees(latRad);

        return {x, y, lat, lng};
    }

    /**
     * Calculates pixel and geographic coordinates for a screen point
     * Вычисляет пиксельные и географические координаты для точки на экране
     * @param x
     * @param y
     */
    #pointToCoords(x, y) {
        const rect = this.container.getBoundingClientRect();

        const clientX = x - rect.left;
        const clientY = y - rect.top;

        const coords = this.pointToLatLng(
            clientX - this.currentOffset.x,
            clientY - this.currentOffset.y
        );

        return {
            x: clientX,
            y: clientY,
            lat: coords.lat,
            lng: coords.lng,
            deltaX: clientX - this.lastMousePos.x,
            deltaY: clientY - this.lastMousePos.y
        }
    }

    /**
     * Stores provided coordinates (x,y,lat,lng) as the last known mouse position
     * Сохраняет переданные координаты (x,y,lat,lng) как последнюю позицию мыши
     * @param coords
     */
    #setMousePos(coords) {
        this.lastMousePos.x = coords.x;
        this.lastMousePos.y = coords.y;
        this.lastMousePos.lat = coords.lat;
        this.lastMousePos.lng = coords.lng;
    }

    showPopup(content) {
        if (this._destroyed || !this.popup || !this.popupContainer) return;
        this.popup.innerHTML = KartaJS.sanitizeHtml(content);
        this.popupContainer.style.display = 'grid';
    }

    hidePopup() {
        if (!this.popup || !this.popupContainer) return;
        this.popupContainer.style.display = 'none';
        this.popup.innerHTML = '';
    }

    #getTouchDistance(touches) {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Returns the bounding box of the visible map area
     * Возвращает ограничивающий прямоугольник видимой области карты
     * @returns {Object} Corner coordinates / Координаты углов {north, south, east, west}
     */
    getBounds() {
        if (this.bounds) {
            return this.bounds;
        }

        const rect = this.container.getBoundingClientRect();
        const containerWidth = rect.width;
        const containerHeight = rect.height;

        // If the container hasn't been laid out yet — return world bounds so
        // all markers pass isObjectInBounds() and are not incorrectly hidden.
        // The result is NOT cached so it gets recalculated once the layout is ready.
        // Если контейнер ещё не отрисован — возвращаем мировые границы, чтобы
        // все маркеры прошли isObjectInBounds() и не были скрыты преждевременно.
        // Результат НЕ кэшируется, чтобы пересчитаться после отрисовки контейнера.
        if (containerWidth === 0 || containerHeight === 0) {
            return {north: 90, south: -90, east: 180, west: -180};
        }

        // Left-top / Левый верхний угол
        const northWest = this.pointToLatLng(-this.currentOffset['x'], -this.currentOffset['y']);

        // Right-bottom / Правый нижний угол
        const southEast = this.pointToLatLng(containerWidth - this.currentOffset['x'], containerHeight - this.currentOffset['y']);

        this.bounds = {
            north: Math.min(northWest.lat, 90),
            south: Math.max(southEast.lat, -90),
            east: Math.min(southEast.lng, 180),
            west: Math.max(northWest.lng, -180),
        };

        return this.bounds;
    }

    // MARKERS / МАРКЕРЫ
    addMarker(options) {
        if (this._destroyed) return null;
        const marker = new Marker(this, options);
        const existing = this.markers.get(marker.getId());
        if (existing && existing !== marker) {
            existing.remove();
        }
        this.markers.set(marker.getId(), marker);
        this.#updateObjectsPosition();
        return marker.getId();
    }

    getMarker(id) {
        return this.markers.get(id);
    }

    removeMarker(id) {
        const marker = this.markers.get(id);
        if (!marker) return null;
        marker.remove();
        this.markers.delete(id);
        this.visibleMarkers = this.visibleMarkers.filter(m => m !== marker);
        this.#updateObjectsPosition();

        return id;
    }

    clearMarkers() {
        this.markers.forEach(marker => marker.remove());
        this.markers.clear();
        this.visibleMarkers = [];
        this.#updateObjectsPosition();
    }

    /**
     * Full map cleanup: removes event listeners, clears timers and DOM.
     * Must be called in SPAs before removing the container from the DOM.
     * Полное уничтожение карты: снятие обработчиков, очистка таймеров и DOM.
     * Обязательно вызывать в SPA перед удалением контейнера из DOM.
     */
    destroy() {
        if (this._destroyed) return;
        this._destroyed = true;

        // Stop timers / Останавливаем таймеры
        clearTimeout(this.clearTimer);
        clearTimeout(this.loadTimer);
        clearTimeout(this._panLoadTimer);
        clearTimeout(this._wheelTimer);

        // Cancel scheduled frames / Отменяем запланированные кадры
        this._rafIds.forEach(id => cancelAnimationFrame(id));
        this._rafIds.clear();

        // Abort pending tile images / Отменяем незавершённые загрузки тайлов
        this._pendingImages.forEach(img => {
            img.onload = null;
            img.onerror = null;
            img.src = '';
        });
        this._pendingImages.clear();
        this.queuedTiles = 0;

        // Remove all container/document/window handlers
        // Снимаем все обработчики с контейнера/document/window
        if (this.options.interactive) {
            if (this._boundOnMouseDown) this.container.removeEventListener('mousedown', this._boundOnMouseDown);
            if (this._boundOnContextMenu) this.container.removeEventListener('contextmenu', this._boundOnContextMenu);
            if (this._boundOnWheel) this.container.removeEventListener('wheel', this._boundOnWheel);
            if (this._boundOnTouchStart) this.container.removeEventListener('touchstart', this._boundOnTouchStart);
            if (this._boundOnTouchMove) this.container.removeEventListener('touchmove', this._boundOnTouchMove);
            if (this._boundOnTouchEnd) {
                this.container.removeEventListener('touchend', this._boundOnTouchEnd);
            }
            if (this._boundOnTouchCancel) {
                this.container.removeEventListener('touchcancel', this._boundOnTouchCancel);
            }
            if (this.zoomInBtn && this._boundOnZoomIn) this.zoomInBtn.removeEventListener('click', this._boundOnZoomIn);
            if (this.zoomOutBtn && this._boundOnZoomOut) this.zoomOutBtn.removeEventListener('click', this._boundOnZoomOut);
            if (this.popupContainer && this._boundOnPopupClick) this.popupContainer.removeEventListener('click', this._boundOnPopupClick);
            if (this.popupContainer && this._boundOnPopupTouchStart) this.popupContainer.removeEventListener('touchstart', this._boundOnPopupTouchStart);
            document.removeEventListener('mousemove', this._boundOnMouseMove);
            document.removeEventListener('mouseup', this._boundOnMouseUp);
            this.container.removeEventListener('keyup', this._boundOnKeyUp);
            window.removeEventListener('resize', this._boundOnResize);
        }

        // Remove all markers / Удаляем все маркеры
        this.clearMarkers();
        this.visibleMarkers = [];

        // Remove clusters / Удаляем кластеры
        if (this.clusterManager) {
            this.clusterManager.clearClusters();
        }

        // Clear tile cache / Очищаем кэш тайлов
        this.tiles.forEach(tile => tile.remove());
        this.tiles.clear();

        // Clear overlays / Очищаем оверлеи
        this.overlayObjects.clear();

        // Clear container DOM / Очищаем внутренний DOM контейнера
        this.container.innerHTML = '';

        // Remove all EventEmitter subscriptions / Снимаем все подписки EventEmitter
        this.removeAllListeners();

        // Release DOM references / Освобождаем ссылки на DOM-элементы
        this.tilesContainer = null;
        this.markersContainer = null;
        this.overlayContainer = null;
        this.popupContainer = null;
        this.popup = null;
        this.currentLatlng = null;
        this.zoomInBtn = null;
        this.zoomOutBtn = null;
        this.clusterManager = null;
    }

}

/**
 * Base class for map objects like markers, clusters and overlays.
 * Базовый класс для объектов карты, таких как маркеры, кластеры и оверлеи.
 */
class MapObject extends EventEmitter {
    constructor(map) {
        super();
        this.element = {};
        this.map = map;
    }

    getLat() {
        return this.lat;
    }

    getLng() {
        return this.lng;
    }

    _getTop() {
        return this.element && this.element.style ? parseInt(this.element.style.top) : 0;
    }

    _setTop(value) {
        if (!this.element || !this.element.style) {
            return;
        }
        return this.element.style.top = value + 'px';
    }

    _getLeft() {
        return this.element && this.element.style ? parseInt(this.element.style.left) : 0;
    }

    _setLeft(value) {
        if (!this.element || !this.element.style) {
            return;
        }
        return this.element.style.left = value + 'px';
    }

    updatePosition() {
        return this.map._calcObjectPosition(this);
    }

    _hideOnMap() {
        if (!this.element.style) {
            return;
        }
        this.element.style.display = 'none';
    }

    _showOnMap() {
        if (!(this.element instanceof HTMLElement)) {
            return;
        }
        this.element.style.display = 'block';
    }

    _generateId(prefix) {
        const map = this.map;
        let id;
        do {
            if (map) {
                map._generatedIdSeq = (map._generatedIdSeq || 0) + 1;
            }
            const timestamp = Date.now().toString(36);
            const random = Math.random().toString(36).slice(2, 8);
            const seq = map && map._generatedIdSeq ? `_${map._generatedIdSeq.toString(36)}` : '';
            id = `${prefix}_${timestamp}${seq}_${random}`;
        } while (map && map.markers && map.markers.has(id));
        return id;
    }
}

/**
 * Marker class representing a single marker on the map.
 * Класс маркера, представляющий отдельный маркер на карте.
 */
class Marker extends MapObject {
    constructor(map, options = {}) {
        super(map);
        this.id = (options.id !== undefined && options.id !== null) ? options.id : this._generateId('id');
        this.lat = Number(options.lat);
        this.lng = Number(options.lng);
        if (!Number.isFinite(this.lat)) this.lat = 0;
        if (!Number.isFinite(this.lng)) this.lng = 0;
        this.title = options.title || '';
        this.color = options.color || '#38F';
        this.popup = options.popup || '';
        this.ico = options.ico || null;
        this.cssClass = options.cssClass || 'simple';
        this.cachePosition = null;
        this.isPopupOpen = false;
        this._showPopupOnInit = !!options.showPopup;

        // Element will be created lazily in _showOnMap() when the map is ready
    }

    #createElement() {
        this.element = document.createElement('div');
        if (this.ico) {
            const safeIco = String(this.ico).replace(/["\\()]/g, '');
            this.element.style.backgroundImage = `url("${safeIco}")`;
        } else {
            this.element.style.background = this.color;
        }

        this.element.className = 'marker ' + this.cssClass;

        if (this.title) {
            this.element.title = this.title;
        }

        this.map.markersContainer.appendChild(this.element);

        // Click handler / Обработчик клика
        if (this.popup) {
            this.element.addEventListener('click', (e) => {
                if (e.target instanceof Element && e.target.closest('.popup')) {
                    return;
                }
                e.stopPropagation();
                this.showPopup();
            });
            this.element.addEventListener('wheel', (e) => {
                e.stopPropagation();
            }, {passive: true});
        }
    }

    getId() {
        return this.id;
    }

    _showOnMap() {
        if (!(this.element instanceof HTMLElement)) {
            this.#createElement();
            this.updatePosition();
            if (this._showPopupOnInit) {
                this._showPopupOnInit = false;
                this.showPopup();
            }
        }

        this.element.style.display = 'block';
    }

    showPopup() {
        if (!this.popup || !(this.element instanceof HTMLElement)) {
            return;
        }

        if (this.isPopupOpen) {
            this.element.innerHTML = '';
            this.element.style.zIndex = 0;
            this.isPopupOpen = false;
        } else {
            const popupEl = document.createElement('div');
            popupEl.className = 'popup';
            popupEl.style.borderColor = this.color;
            popupEl.innerHTML = KartaJS.sanitizeHtml(this.popup);
            this.element.replaceChildren(popupEl);
            this.element.style.zIndex = 1;
            this.isPopupOpen = true;
        }
    }

    remove() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        this.isPopupOpen = false;
    }
}

/**
 * Simple marker clustering
 * Простая кластеризация маркеров
 * TODO: refactor to use events so the map doesn't know about clustering,
 * and cluster markers can be added via map's addObject method.
 * TODO: переработать через события, чтобы карта не знала о кластеризации,
 * а кластерные маркеры добавлялись через метод карты addObject.
 */
class Cluster extends MapObject {
    constructor(map, cellData) {
        super(map);
        this.cellData = cellData;

        this.element = document.createElement('div');
        this.element.className = 'kjs-cluster';
        this.textElement = document.createElement('div');
        this.textElement.className = 'kjs-cluster-text';
        this.element.appendChild(this.textElement);
        this.update(cellData);

        this.element.addEventListener('click', (e) => {
            if (!this.map.isDragging && !this.map.isZooming) {
                e.stopPropagation();
                this.#zoomOnClick();
            }
        });

        this.map.overlayContainer.appendChild(this.element);
    }

    #formatCount(count) {
        return (count > 10000) ? Math.floor(count / 1000) + 'k' : String(count);
    }

    update(cellData) {
        this.cellData = cellData;
        this.cachePosition = null;
        const text = this.#formatCount(cellData.count);
        if (this.textElement.textContent !== text) {
            this.textElement.textContent = text;
        }
    }

    #zoomOnClick() {
        const cellData = this.cellData;
        if (!cellData || !cellData.count) return;
        const centerLat = cellData.sumLat / cellData.count;
        const centerLng = cellData.sumLng / cellData.count;
        this.map.flyTo([centerLat, centerLng], this.map.getZoom() + 2);
    }
}

/**
 * ClusterManager class responsible for creating and managing clusters of markers.
 * Класс ClusterManager, отвечающий за создание и управление кластерами маркеров.
 */
class ClusterManager {
    constructor(map, options = {}) {
        this.map = map;
        this.options = {
            maxZoom: options.maxZoom || 15,
            gridSize: options.gridSize || 75, // Cell size in pixels at zoom level
        };

        this.clusters = new Map(); // Map<clusterKey, clusterData>
    }

    processMarkers() {
        if (this.map._destroyed) return;
        return this.#recalculateClusters(this.map.visibleMarkers, this.map.getZoom());
    }

    #removeCluster(clusterKey) {
        const cluster = this.clusters.get(clusterKey);
        if (!cluster) return;
        if (cluster.element && cluster.element.parentNode) {
            cluster.element.parentNode.removeChild(cluster.element);
        }
        this.clusters.delete(clusterKey);
    }

    #recalculateClusters(markers, zoom) {
        if (zoom >= this.options.maxZoom) {
            this.clearClusters();
            return this.#showAllMarkers(markers);
        }

        // Create new grid for this zoom level
        // Создаём новую сетку для текущего уровня зума
        const grid = new Map();

        markers.forEach(marker => {
            const point = this.map.latLngToPoint(marker.getLat(), marker.getLng(), zoom);

            // Determine grid cell
            // Определяем ячейку сетки
            const cellX = Math.floor(point.x / this.options.gridSize);
            const cellY = Math.floor(point.y / this.options.gridSize);
            const cellKey = `${cellX}:${cellY}`;

            if (!grid.has(cellKey)) {
                grid.set(cellKey, {
                    sumLat: marker.getLat(),
                    sumLng: marker.getLng(),
                    count: 1,
                    markers: [marker],
                    cellX,
                    cellY,
                    key: cellKey
                });
            } else {
                const cell = grid.get(cellKey);
                cell.sumLat += marker.getLat();
                cell.sumLng += marker.getLng();
                cell.count++;
                cell.markers.push(marker);
            }
        });

        const activeKeys = new Set();

        // Create/update clusters from non-empty cells
        // Создаём/обновляем кластеры из непустых ячеек
        for (const [cellKey, cellData] of grid.entries()) {
            if (cellData.count === 0) {
                continue;
            }

            if (cellData.count === 1) {
                this.#showAllMarkers(cellData.markers);
                this.#removeCluster(cellKey);
                continue;
            }

            this.#hideAllMarkers(cellData.markers);

            let cluster = this.clusters.get(cellKey);
            if (!cluster) {
                cluster = new Cluster(this.map, cellData);
                this.clusters.set(cellKey, cluster);
            } else {
                cluster.update(cellData);
            }
            cluster.lat = cellData.sumLat / cellData.count;
            cluster.lng = cellData.sumLng / cellData.count;
            activeKeys.add(cellKey);
        }

        for (const key of Array.from(this.clusters.keys())) {
            if (!activeKeys.has(key)) {
                this.#removeCluster(key);
            }
        }

        this.#renderClusters();
    }

    /**
     * Calculate and apply cluster positions
     * Вычисляет и применяет позиции кластеров
     */
    #renderClusters() {
        const rect = this.map.container.getBoundingClientRect();
        for (const cluster of this.clusters.values()) {
            this.map._calcObjectPosition(cluster, rect);
        }
    }

    // TODO: move to map class / перенести в класс карты
    #showAllMarkers(markers) {
        markers.forEach(marker => marker._showOnMap());
    }

    #hideAllMarkers(markers) {
        markers.forEach(marker => marker._hideOnMap());
    }

    /**
     * Remove all clusters from the map
     * Удаляет все кластеры с карты
     */
    clearClusters() {
        for (const cluster of this.clusters.values()) {
            if (cluster.element && cluster.element.parentNode) {
                cluster.element.parentNode.removeChild(cluster.element);
            }
        }
        this.clusters.clear();
    }
}

// Expose classes globally for classic <script> and for the ESM bridge
// Публикуем классы глобально для <script> и ESM-обёртки
if (typeof globalThis !== 'undefined') {
    globalThis.KartaJS = KartaJS;
    globalThis.Marker = Marker;
    globalThis.ClusterManager = ClusterManager;
}

// Export for CommonJS; classes are also available as globals via <script>
// Экспорт для CommonJS; классы также доступны глобально через <script>
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { KartaJS, Marker, ClusterManager };
}
