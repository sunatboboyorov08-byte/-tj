// Календарь сева — Таджикистан (чистый JavaScript без фреймворков и сборки)

const TAJIKISTAN_CENTER = [38.86, 71.28];
const TAJIKISTAN_DEFAULT_ZOOM = 7;

const TAJIKISTAN_BOUNDS = {
  minLat: 36.6,
  maxLat: 41.1,
  minLon: 67.3,
  maxLon: 75.2,
};

const ANALYSIS_YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

const TAJIKISTAN_CITIES = [
  { id: 'dushanbe', name: 'Душанбе', lat: 38.56, lon: 68.79, region: 'РРП' },
  { id: 'khujand', name: 'Худжанд', lat: 40.28, lon: 69.62, region: 'Согдийская обл.' },
  { id: 'bokhtar', name: 'Бохтар', lat: 37.84, lon: 68.78, region: 'Хатлонская обл.' },
  { id: 'kulob', name: 'Куляб', lat: 37.91, lon: 69.78, region: 'Хатлонская обл.' },
  { id: 'khorog', name: 'Хорог', lat: 37.49, lon: 71.55, region: 'ГБАО' },
  { id: 'panjakent', name: 'Пенджикент', lat: 39.50, lon: 67.61, region: 'Согдийская обл.' },
  { id: 'istaravshan', name: 'Истаравшан', lat: 39.91, lon: 69.00, region: 'Согдийская обл.' },
  { id: 'isfara', name: 'Исфара', lat: 40.13, lon: 70.63, region: 'Согдийская обл.' },
  { id: 'gharm', name: 'Гарм', lat: 39.03, lon: 70.38, region: 'РРП' },
  { id: 'shahritus', name: 'Шахритус', lat: 37.26, lon: 68.14, region: 'Хатлонская обл.' },
  { id: 'dangara', name: 'Дангара', lat: 38.10, lon: 69.34, region: 'Хатлонская обл.' },
  { id: 'murghab', name: 'Мургаб', lat: 38.17, lon: 73.97, region: 'ГБАО' },
];

const CROPS = [
  { id: 'cotton', name: 'Хлопчатник', shortName: 'Хлопчатник', sowingThreshold: 14, baseTemp: 10, requiredGdd: 1800 },
  { id: 'corn', name: 'Кукуруза на зерно', shortName: 'Кукуруза', sowingThreshold: 10, baseTemp: 10, requiredGdd: 1200 },
  { id: 'rice', name: 'Рис', shortName: 'Рис', sowingThreshold: 15, baseTemp: 10, requiredGdd: 1400 },
  { id: 'potato', name: 'Картофель', shortName: 'Картофель', sowingThreshold: 7, baseTemp: 7, requiredGdd: 1000 },
  { id: 'tomato', name: 'Томат (высадка рассады)', shortName: 'Томат', sowingThreshold: 15, baseTemp: 10, requiredGdd: 900 },
  { id: 'spring-wheat', name: 'Яровая пшеница', shortName: 'Яровая пшеница', sowingThreshold: 5, baseTemp: 5, requiredGdd: 1300 },
];

const MONTH_DAY_OFFSETS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

const MONTH_TICKS = [
  { day: 1, label: 'Янв' },
  { day: 32, label: 'Фев' },
  { day: 60, label: 'Мар' },
  { day: 91, label: 'Апр' },
  { day: 121, label: 'Май' },
  { day: 152, label: 'Июн' },
  { day: 182, label: 'Июл' },
  { day: 213, label: 'Авг' },
  { day: 244, label: 'Сен' },
  { day: 274, label: 'Окт' },
  { day: 305, label: 'Ноя' },
  { day: 335, label: 'Дек' },
];

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const SVG_NS = 'http://www.w3.org/2000/svg';

// Состояние приложения
const state = {
  location: {
    lat: TAJIKISTAN_CITIES[0].lat,
    lon: TAJIKISTAN_CITIES[0].lon,
    name: TAJIKISTAN_CITIES[0].name,
    cityId: TAJIKISTAN_CITIES[0].id,
  },
  cropId: CROPS[0].id,
  weatherData: null,
  summary: null,
  loading: false,
  error: null,
  activeChartYear: null,
  abortController: null,
};

// Ссылки на Leaflet-объекты
let leafletMap = null;
let activeMarker = null;
const cityCircleMarkers = new Map();

// DOM-элементы
const el = {
  headerCsvBtn: document.getElementById('header-csv-btn'),
  tableCsvBtn: document.getElementById('table-csv-btn'),
  citySelect: document.getElementById('city-select'),
  cityButtons: document.getElementById('city-buttons'),
  cropList: document.getElementById('crop-list'),
  mapCoordsReadout: document.getElementById('map-coords-readout'),
  mapSelectedLabel: document.getElementById('map-selected-label'),
  outOfBoundsAlert: document.getElementById('out-of-bounds-alert'),
  dismissBoundsBtn: document.getElementById('dismiss-bounds-btn'),
  resetMapBtn: document.getElementById('reset-map-btn'),
  contextBar: document.getElementById('context-bar'),
  loadingView: document.getElementById('loading-view'),
  loadingText: document.getElementById('loading-text'),
  errorView: document.getElementById('error-view'),
  errorMessageText: document.getElementById('error-message-text'),
  retryBtn: document.getElementById('retry-btn'),
  resultsContent: document.getElementById('results-content'),
  kpiWindowValue: document.getElementById('kpi-window-value'),
  kpiWindowMeta: document.getElementById('kpi-window-meta'),
  kpiFrostValue: document.getElementById('kpi-frost-value'),
  kpiFrostMeta: document.getElementById('kpi-frost-meta'),
  kpiMaturityValue: document.getElementById('kpi-maturity-value'),
  kpiMaturitySub: document.getElementById('kpi-maturity-sub'),
  kpiMaturityMeta: document.getElementById('kpi-maturity-meta'),
  chartSubtitle: document.getElementById('chart-subtitle'),
  legendWindowItem: document.getElementById('legend-window-item'),
  chartReadout: document.getElementById('chart-readout'),
  chartContainer: document.getElementById('chart-container'),
  tableSubtitle: document.getElementById('table-subtitle'),
  yearlyTableBody: document.getElementById('yearly-table-body'),
  cropReferenceBody: document.getElementById('crop-reference-body'),
};

// -------------------- Вспомогательные функции --------------------

function isWithinTajikistanBounds(lat, lon) {
  return (
    lat >= TAJIKISTAN_BOUNDS.minLat &&
    lat <= TAJIKISTAN_BOUNDS.maxLat &&
    lon >= TAJIKISTAN_BOUNDS.minLon &&
    lon <= TAJIKISTAN_BOUNDS.maxLon
  );
}

function getSelectedCrop() {
  return CROPS.find((c) => c.id === state.cropId) || CROPS[0];
}

function getLocationLabel() {
  return state.location.name || 'Произвольная точка';
}

function toCanonicalDay(month, day) {
  if (month === 2 && day === 29) return 59.5;
  return MONTH_DAY_OFFSETS[month - 1] + day;
}

function canonicalDayToMonthDay(canonicalDay) {
  const clamped = Math.max(1, Math.min(365, Math.round(canonicalDay)));
  const date = new Date(Date.UTC(2023, 0, clamped));
  return {
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

function formatCanonicalDayLong(canonicalDay) {
  if (canonicalDay === null || canonicalDay === undefined || Number.isNaN(canonicalDay)) {
    return '—';
  }
  const { month, day } = canonicalDayToMonthDay(canonicalDay);
  return `${day} ${MONTHS_GENITIVE[month - 1]}`;
}

function formatMarkLong(mark) {
  if (!mark) return '—';
  return `${mark.day} ${MONTHS_GENITIVE[mark.month - 1]}`;
}

function formatIsoToRussianNumeric(isoDate) {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function pluralizeYears(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'год';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'года';
  return 'лет';
}

function computeMedian(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return Math.round(sorted[mid]);
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function slugifyRussian(input) {
  const map = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  return input
    .toLowerCase()
    .split('')
    .map((ch) => (Object.prototype.hasOwnProperty.call(map, ch) ? map[ch] : ch))
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// -------------------- Работа с Open-Meteo API и кэшем --------------------

function buildOpenMeteoUrl(lat, lon) {
  const latParam = Number(lat.toFixed(4));
  const lonParam = Number(lon.toFixed(4));
  return `https://archive-api.open-meteo.com/v1/archive?latitude=${latParam}&longitude=${lonParam}&start_date=2016-01-01&end_date=2025-12-31&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FDushanbe`;
}

function readCache(url) {
  try {
    const raw = window.localStorage.getItem(url);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.cachedAt !== 'number' ||
      !parsed.data ||
      !parsed.data.daily ||
      !Array.isArray(parsed.data.daily.time)
    ) {
      window.localStorage.removeItem(url);
      return null;
    }
    if (Date.now() - parsed.cachedAt > CACHE_TTL_MS) {
      window.localStorage.removeItem(url);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(url, data) {
  const entry = { cachedAt: Date.now(), data };
  try {
    window.localStorage.setItem(url, JSON.stringify(entry));
  } catch {
    try {
      const keys = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('https://archive-api.open-meteo.com/')) {
          keys.push(key);
        }
      }
      keys.forEach((k) => window.localStorage.removeItem(k));
      window.localStorage.setItem(url, JSON.stringify(entry));
    } catch {
      // localStorage недоступен
    }
  }
}

async function fetchHistoricalWeather(lat, lon, signal, bypassCache = false) {
  const url = buildOpenMeteoUrl(lat, lon);
  if (!bypassCache) {
    const cached = readCache(url);
    if (cached) return cached;
  }

  let response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    throw new Error(
      'Не удалось связаться с сервисом Open-Meteo. Проверьте подключение к интернету и повторите попытку.'
    );
  }

  if (!response.ok) {
    throw new Error(
      `Сервис Open-Meteo вернул ошибку (код ${response.status}). Попробуйте повторить запрос чуть позже.`
    );
  }

  const json = await response.json();
  if (json.error || !json.daily || !Array.isArray(json.daily.time)) {
    throw new Error(
      'Получен некорректный ответ от Open-Meteo. Попробуйте выбрать другую точку или повторить запрос.'
    );
  }

  writeCache(url, json);
  return json;
}

// -------------------- Агрономические расчёты --------------------

function calculateAgronomySummary(response, crop) {
  const byYear = new Map();
  const { time, temperature_2m_max: tMaxArr, temperature_2m_min: tMinArr } = response.daily;

  for (let i = 0; i < time.length; i += 1) {
    const isoDate = time[i];
    const parts = isoDate.split('-');
    if (parts.length !== 3) continue;
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const tMax = typeof tMaxArr[i] === 'number' && !Number.isNaN(tMaxArr[i]) ? tMaxArr[i] : null;
    const tMin = typeof tMinArr[i] === 'number' && !Number.isNaN(tMinArr[i]) ? tMinArr[i] : null;
    const tMean = tMax !== null && tMin !== null ? (tMax + tMin) / 2 : null;

    const record = {
      isoDate,
      year,
      month,
      day,
      canonicalDay: toCanonicalDay(month, day),
      tMax,
      tMin,
      tMean,
    };

    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(record);
  }

  const yearly = [];

  for (const year of ANALYSIS_YEARS) {
    const days = byYear.get(year) || [];

    // 1. Дата прогрева: первая дата после 1 февраля, когда Tср 5 дней подряд >= порога сева
    let warmingIndex = -1;
    for (let i = 0; i <= days.length - 5; i += 1) {
      const current = days[i];
      const isAfterFeb1 = current.month > 2 || (current.month === 2 && current.day > 1);
      if (!isAfterFeb1) continue;

      let fiveDaysWarm = true;
      for (let k = 0; k < 5; k += 1) {
        const d = days[i + k];
        if (d.tMean === null || d.tMean < crop.sowingThreshold) {
          fiveDaysWarm = false;
          break;
        }
      }
      if (fiveDaysWarm) {
        warmingIndex = i;
        break;
      }
    }
    const warmingDate = warmingIndex >= 0 ? days[warmingIndex] : null;

    // 2. Последний весенний заморозок: последний день с Tmin < 0 с 1 января по 30 июня
    let lastSpringFrost = null;
    for (let i = 0; i < days.length; i += 1) {
      const d = days[i];
      if (d.month >= 1 && d.month <= 6 && d.tMin !== null && d.tMin < 0) {
        lastSpringFrost = d;
      }
    }

    // 3. Первый осенний заморозок: первый день с Tmin < 0 после 1 июля
    let firstAutumnFrost = null;
    for (let i = 0; i < days.length; i += 1) {
      const d = days[i];
      const isAfterJul1 = d.month > 7 || (d.month === 7 && d.day > 1);
      if (isAfterJul1 && d.tMin !== null && d.tMin < 0) {
        firstAutumnFrost = d;
        break;
      }
    }

    // 4. СЭТ: сумма max(0, Tср - базовая) начиная с даты прогрева
    let maturityDate = null;
    if (warmingIndex >= 0) {
      let acc = 0;
      for (let i = warmingIndex; i < days.length; i += 1) {
        const d = days[i];
        if (d.tMean !== null) {
          acc += Math.max(0, d.tMean - crop.baseTemp);
        }
        if (maturityDate === null && acc >= crop.requiredGdd) {
          maturityDate = d;
          break;
        }
      }
    }

    const maturedBeforeAutumnFrost =
      maturityDate !== null &&
      (firstAutumnFrost === null || maturityDate.canonicalDay < firstAutumnFrost.canonicalDay);

    yearly.push({
      year,
      warmingDate,
      lastSpringFrost,
      firstAutumnFrost,
      maturityDate,
      maturedBeforeAutumnFrost,
    });
  }

  const totalYears = yearly.length;

  const warmingDays = yearly
    .map((r) => (r.warmingDate ? r.warmingDate.canonicalDay : null))
    .filter((v) => v !== null);
  const medianWarmingDay = computeMedian(warmingDays);

  // Дата, после которой весенний заморозок был не более чем в 2 годах из 10
  const frostValuesAllYears = yearly
    .map((r) => (r.lastSpringFrost ? r.lastSpringFrost.canonicalDay : 0))
    .sort((a, b) => a - b);
  const thresholdIndex = Math.max(0, totalYears - 3);
  const rawFrostSafe = frostValuesAllYears[thresholdIndex] || 0;
  const frostSafeDay = rawFrostSafe > 0 ? Math.ceil(rawFrostSafe) : null;

  let sowingWindowStartDay = null;
  let sowingWindowEndDay = null;
  if (medianWarmingDay !== null) {
    sowingWindowStartDay =
      frostSafeDay !== null ? Math.max(medianWarmingDay, frostSafeDay) : medianWarmingDay;
    sowingWindowEndDay = Math.min(365, sowingWindowStartDay + 14);
  }

  let frostAfterWindowCount = null;
  const frostAfterWindowYears = [];
  if (sowingWindowStartDay !== null) {
    for (const row of yearly) {
      if (row.lastSpringFrost && row.lastSpringFrost.canonicalDay > sowingWindowStartDay) {
        frostAfterWindowYears.push(row.year);
      }
    }
    frostAfterWindowCount = frostAfterWindowYears.length;
  }

  const maturityDays = yearly
    .map((r) => (r.maturityDate ? r.maturityDate.canonicalDay : null))
    .filter((v) => v !== null);
  const medianMaturityDay = computeMedian(maturityDays);
  const maturedBeforeFrostCount = yearly.filter((r) => r.maturedBeforeAutumnFrost).length;

  return {
    yearly,
    totalYears,
    warmingYearsCount: warmingDays.length,
    medianWarmingDay,
    frostSafeDay,
    sowingWindowStartDay,
    sowingWindowEndDay,
    frostAfterWindowCount,
    frostAfterWindowYears,
    medianMaturityDay,
    maturedBeforeFrostCount,
    insufficientHeatWarning: maturedBeforeFrostCount < 7,
  };
}

// -------------------- Экспорт CSV --------------------

function escapeCsvCell(value) {
  const str = String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv() {
  if (!state.summary) return;
  const crop = getSelectedCrop();
  const locLabel = getLocationLabel();

  const header = [
    'Год',
    'Точка',
    'Широта',
    'Долгота',
    'Культура',
    'Последний весенний заморозок',
    'Дата прогрева',
    'Дата созревания',
    'Первый осенний заморозок',
    'Созрела до осеннего заморозка',
  ];

  const rows = state.summary.yearly.map((row) => [
    String(row.year),
    locLabel,
    state.location.lat.toFixed(4),
    state.location.lon.toFixed(4),
    crop.name,
    row.lastSpringFrost ? formatIsoToRussianNumeric(row.lastSpringFrost.isoDate) : 'Нет',
    row.warmingDate ? formatIsoToRussianNumeric(row.warmingDate.isoDate) : 'Не достигнут',
    row.maturityDate ? formatIsoToRussianNumeric(row.maturityDate.isoDate) : 'Не созрела',
    row.firstAutumnFrost ? formatIsoToRussianNumeric(row.firstAutumnFrost.isoDate) : 'Нет',
    row.maturedBeforeAutumnFrost ? 'Да' : 'Нет',
  ]);

  const content =
    '\uFEFF' + [header, ...rows].map((cols) => cols.map(escapeCsvCell).join(';')).join('\r\n');

  const locSlug = state.location.name
    ? slugifyRussian(state.location.name)
    : `${state.location.lat.toFixed(2)}_${state.location.lon.toFixed(2)}`;
  const cropSlug = slugifyRussian(crop.shortName);

  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kalendar-seva-${locSlug}-${cropSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// -------------------- Инициализация и обновление карты --------------------

function initMap() {
  const L = window.L;
  if (!L) return;

  leafletMap = L.map('tajikistan-map', {
    center: TAJIKISTAN_CENTER,
    zoom: TAJIKISTAN_DEFAULT_ZOOM,
    minZoom: 5,
    maxZoom: 14,
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
  }).addTo(leafletMap);

  L.rectangle(
    [
      [TAJIKISTAN_BOUNDS.minLat, TAJIKISTAN_BOUNDS.minLon],
      [TAJIKISTAN_BOUNDS.maxLat, TAJIKISTAN_BOUNDS.maxLon],
    ],
    {
      color: '#15803d',
      weight: 1.5,
      dashArray: '6 5',
      fillColor: '#15803d',
      fillOpacity: 0.03,
      interactive: false,
    }
  ).addTo(leafletMap);

  for (const city of TAJIKISTAN_CITIES) {
    const circle = L.circleMarker([city.lat, city.lon], {
      radius: 5,
      color: '#ffffff',
      weight: 1.5,
      fillColor: '#334155',
      fillOpacity: 0.85,
    })
      .bindTooltip(city.name, { direction: 'top', offset: [0, -6] })
      .addTo(leafletMap);

    circle.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      selectCity(city);
    });

    cityCircleMarkers.set(city.id, circle);
  }

  const activeIcon = L.divIcon({
    className: 'custom-active-marker',
    html: `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;width:26px;height:26px;border-radius:9999px;background:rgba(21,128,61,0.22);border:1.5px solid rgba(21,128,61,0.65);"></span>
      <span style="width:12px;height:12px;border-radius:9999px;background:#15803d;border:2.5px solid #ffffff;box-shadow:0 1px 4px rgba(15,23,42,0.4);"></span>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

  activeMarker = L.marker([state.location.lat, state.location.lon], {
    icon: activeIcon,
    interactive: false,
  }).addTo(leafletMap);

  leafletMap.on('click', (e) => {
    const { lat, lng } = e.latlng;
    if (!isWithinTajikistanBounds(lat, lng)) {
      el.outOfBoundsAlert.classList.remove('hidden');
      return;
    }
    selectCoordinates(Number(lat.toFixed(4)), Number(lng.toFixed(4)));
  });

  el.resetMapBtn.addEventListener('click', () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    leafletMap.setView(TAJIKISTAN_CENTER, TAJIKISTAN_DEFAULT_ZOOM, {
      animate: !prefersReduced,
    });
  });

  syncMapMarkers(false);
}

function syncMapMarkers(shouldPan = true) {
  if (!leafletMap || !activeMarker) return;

  activeMarker.setLatLng([state.location.lat, state.location.lon]);

  for (const [cityId, circle] of cityCircleMarkers.entries()) {
    circle.setRadius(state.location.cityId === cityId ? 0 : 5);
  }

  if (shouldPan) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const center = leafletMap.getCenter();
    const dist = Math.hypot(center.lat - state.location.lat, center.lng - state.location.lon);
    if (!leafletMap.getBounds().contains([state.location.lat, state.location.lon]) || dist > 0.05) {
      leafletMap.panTo([state.location.lat, state.location.lon], {
        animate: !prefersReduced,
        duration: 0.45,
      });
    }
  }
}

// -------------------- Отрисовка элементов интерфейса --------------------

function renderCityControls() {
  // Выпадающий список
  el.citySelect.replaceChildren();
  if (state.location.cityId === null) {
    const customOpt = document.createElement('option');
    customOpt.value = '__custom__';
    customOpt.textContent = `Произвольная точка (${state.location.lat.toFixed(2)}° с. ш., ${state.location.lon.toFixed(2)}° в. д.)`;
    el.citySelect.appendChild(customOpt);
  }

  for (const city of TAJIKISTAN_CITIES) {
    const opt = document.createElement('option');
    opt.value = city.id;
    opt.textContent = `${city.name} (${city.lat.toFixed(2)}°, ${city.lon.toFixed(2)}°)`;
    el.citySelect.appendChild(opt);
  }
  el.citySelect.value = state.location.cityId || '__custom__';

  // Сетка кнопок городов
  el.cityButtons.replaceChildren();
  for (const city of TAJIKISTAN_CITIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `city-btn${state.location.cityId === city.id ? ' active' : ''}`;
    btn.textContent = city.name;
    btn.title = `${city.name} (${city.region})`;
    btn.addEventListener('click', () => selectCity(city));
    el.cityButtons.appendChild(btn);
  }

  el.mapCoordsReadout.textContent = `${state.location.lat.toFixed(2)}° с. ш., ${state.location.lon.toFixed(2)}° в. д.`;
  el.mapSelectedLabel.textContent = getLocationLabel();
}

function renderCropControls() {
  el.cropList.replaceChildren();
  for (const crop of CROPS) {
    const isActive = crop.id === state.cropId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `crop-btn${isActive ? ' active' : ''}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(isActive));

    const top = document.createElement('div');
    top.className = 'crop-btn-top';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'crop-name';
    nameSpan.textContent = crop.name;

    const threshSpan = document.createElement('span');
    threshSpan.className = 'crop-threshold';
    threshSpan.textContent = `≥ ${crop.sowingThreshold} °C`;

    top.append(nameSpan, threshSpan);

    const meta = document.createElement('div');
    meta.className = 'crop-meta';
    meta.textContent = `База ${crop.baseTemp} °C · СЭТ ${crop.requiredGdd} °C·дн`;

    btn.append(top, meta);
    btn.addEventListener('click', () => {
      state.cropId = crop.id;
      state.activeChartYear = null;
      renderCropControls();
      recomputeAndRenderResults();
    });

    el.cropList.appendChild(btn);
  }
}

function renderCropReferenceTable() {
  el.cropReferenceBody.replaceChildren();
  for (const crop of CROPS) {
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    tdName.style.fontWeight = '600';
    tdName.textContent = crop.name;

    const tdThresh = document.createElement('td');
    tdThresh.className = 'col-right mono';
    tdThresh.textContent = String(crop.sowingThreshold);

    const tdBase = document.createElement('td');
    tdBase.className = 'col-right mono';
    tdBase.textContent = String(crop.baseTemp);

    const tdGdd = document.createElement('td');
    tdGdd.className = 'col-right mono';
    tdGdd.textContent = String(crop.requiredGdd);

    tr.append(tdName, tdThresh, tdBase, tdGdd);
    el.cropReferenceBody.appendChild(tr);
  }
}

function renderContextBar() {
  const crop = getSelectedCrop();
  el.contextBar.replaceChildren();

  const items = [
    { text: getLocationLabel(), bold: true },
    { text: `${state.location.lat.toFixed(2)}° с. ш., ${state.location.lon.toFixed(2)}° в. д.`, mono: true },
  ];

  if (state.weatherData && typeof state.weatherData.elevation === 'number') {
    items.push({ text: `${Math.round(state.weatherData.elevation)} м н. у. м.`, mono: true });
  }

  items.push({ text: crop.name, bold: true });
  items.push({ text: '2016–2025 гг.', mono: true });

  items.forEach((item, index) => {
    if (index > 0) {
      const sep = document.createElement('span');
      sep.className = 'sep';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '·';
      el.contextBar.appendChild(sep);
    }
    const node = document.createElement(item.bold ? 'strong' : 'span');
    if (item.mono) node.className = 'mono';
    node.textContent = item.text;
    el.contextBar.appendChild(node);
  });
}

function renderKpiCards(summary, crop) {
  // Карточка 1: Рекомендуемое окно сева
  el.kpiWindowMeta.replaceChildren();
  if (summary.sowingWindowStartDay !== null && summary.sowingWindowEndDay !== null) {
    el.kpiWindowValue.className = 'kpi-value';
    el.kpiWindowValue.textContent = `${formatCanonicalDayLong(summary.sowingWindowStartDay)} — ${formatCanonicalDayLong(summary.sowingWindowEndDay)}`;

    const p1 = document.createElement('p');
    p1.append('Медиана прогрева: ');
    const s1 = document.createElement('strong');
    s1.className = 'mono';
    s1.textContent = formatCanonicalDayLong(summary.medianWarmingDay);
    p1.append(s1);
    if (summary.warmingYearsCount < summary.totalYears) {
      p1.append(` (${summary.warmingYearsCount} из ${summary.totalYears} лет)`);
    }

    const p2 = document.createElement('p');
    p2.append('Порог заморозков (≤ 2 из 10 лет): ');
    const s2 = document.createElement('strong');
    s2.className = 'mono';
    s2.textContent =
      summary.frostSafeDay !== null
        ? formatCanonicalDayLong(summary.frostSafeDay)
        : 'нет ограничения';
    p2.append(s2);

    el.kpiWindowMeta.append(p1, p2);
  } else {
    el.kpiWindowValue.className = 'kpi-value value-danger';
    el.kpiWindowValue.textContent = 'Порог не достигается';

    const p = document.createElement('p');
    p.textContent = `Ни в одном из 10 лет среднесуточная температура не держалась ≥ ${crop.sowingThreshold} °C пять дней подряд.`;
    el.kpiWindowMeta.append(p);
  }

  // Карточка 2: Риск заморозка после сева
  el.kpiFrostValue.replaceChildren();
  el.kpiFrostMeta.replaceChildren();
  if (summary.frostAfterWindowCount !== null) {
    el.kpiFrostValue.className = 'kpi-value';
    const countSpan = document.createElement('span');
    countSpan.className = 'mono';
    countSpan.textContent = String(summary.frostAfterWindowCount);

    const totalSpan = document.createElement('span');
    totalSpan.className = 'mono';
    totalSpan.textContent = String(summary.totalYears);

    const unitSpan = document.createElement('span');
    unitSpan.className = 'kpi-unit';
    unitSpan.textContent = ' лет';

    el.kpiFrostValue.append(countSpan, ' из ', totalSpan, unitSpan);

    const pRisk = document.createElement('p');
    const strongRisk = document.createElement('strong');
    if (summary.frostAfterWindowCount === 0) {
      strongRisk.textContent = 'Заморозков после начала окна не зафиксировано';
    } else if (summary.frostAfterWindowCount <= 2) {
      strongRisk.textContent = `Низкий риск · ${summary.frostAfterWindowYears.join(', ')} гг.`;
    } else {
      strongRisk.textContent = `Повышенный риск · ${summary.frostAfterWindowYears.join(', ')} гг.`;
    }
    pRisk.append(strongRisk);

    const pDesc = document.createElement('p');
    pDesc.textContent =
      'Число лет, когда последний весенний заморозок (Tmin < 0 °C) случился позже начала рекомендуемого окна сева.';

    el.kpiFrostMeta.append(pRisk, pDesc);
  } else {
    el.kpiFrostValue.className = 'kpi-value value-muted';
    el.kpiFrostValue.textContent = '—';

    const p = document.createElement('p');
    p.textContent = 'Окно сева не определено из-за недостаточного прогрева.';
    el.kpiFrostMeta.append(p);
  }

  // Карточка 3: Ожидаемое созревание
  el.kpiMaturityValue.className = 'kpi-value';
  el.kpiMaturityValue.textContent =
    summary.medianMaturityDay !== null
      ? formatCanonicalDayLong(summary.medianMaturityDay)
      : 'Не созревает';

  el.kpiMaturitySub.replaceChildren();
  el.kpiMaturitySub.append('До осеннего заморозка: ');
  const matCountStrong = document.createElement('strong');
  matCountStrong.className = 'mono';
  matCountStrong.textContent = `${summary.maturedBeforeFrostCount} из ${summary.totalYears}`;
  el.kpiMaturitySub.append(matCountStrong, ' лет');

  el.kpiMaturityMeta.replaceChildren();
  if (summary.insufficientHeatWarning) {
    const warn = document.createElement('div');
    warn.className = 'heat-warning';
    warn.setAttribute('role', 'status');

    const svg = createSvgElement('svg', {
      class: 'icon icon-red',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    svg.append(
      createSvgElement('path', {
        d: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
      }),
      createSvgElement('line', { x1: '12', y1: '9', x2: '12', y2: '13' }),
      createSvgElement('line', { x1: '12', y1: '17', x2: '12.01', y2: '17' })
    );

    const txt = document.createElement('span');
    txt.textContent = 'Тепла может не хватить';

    warn.append(svg, txt);
    el.kpiMaturityMeta.append(warn);
  } else {
    const p = document.createElement('p');
    p.append('Обеспеченность теплом достаточная: культура успевает набрать ');
    const gddStrong = document.createElement('strong');
    gddStrong.className = 'mono';
    gddStrong.textContent = String(crop.requiredGdd);
    p.append(
      gddStrong,
      ` °C·дн в ${summary.maturedBeforeFrostCount} ${pluralizeYears(summary.maturedBeforeFrostCount)} из ${summary.totalYears}.`
    );
    el.kpiMaturityMeta.append(p);
  }
}

function createSvgElement(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function renderChartReadout(summary) {
  el.chartReadout.replaceChildren();
  const activeRow =
    state.activeChartYear !== null
      ? summary.yearly.find((r) => r.year === state.activeChartYear)
      : null;

  if (!activeRow) {
    const span = document.createElement('span');
    span.textContent = 'Наведите курсор или нажмите на строку года, чтобы посмотреть точные даты.';
    el.chartReadout.append(span);
    if (summary.sowingWindowStartDay !== null && summary.sowingWindowEndDay !== null) {
      const win = document.createElement('span');
      win.append(' Рекомендуемое окно сева: ');
      const strong = document.createElement('strong');
      strong.textContent = `${formatCanonicalDayLong(summary.sowingWindowStartDay)} — ${formatCanonicalDayLong(summary.sowingWindowEndDay)}`;
      win.append(strong, '.');
      el.chartReadout.append(win);
    }
    return;
  }

  const parts = [
    { label: '', val: `${activeRow.year} г.`, cls: 'mono', bold: true },
    {
      label: 'Весенний заморозок: ',
      val: activeRow.lastSpringFrost ? formatMarkLong(activeRow.lastSpringFrost) : 'нет',
      cls: 'mono readout-frost',
    },
    {
      label: 'Прогрев: ',
      val: activeRow.warmingDate ? formatMarkLong(activeRow.warmingDate) : 'не достигнут',
      cls: 'mono readout-warm',
    },
    {
      label: 'Созревание: ',
      val: activeRow.maturityDate ? formatMarkLong(activeRow.maturityDate) : 'не созрела',
      cls: 'mono readout-mat',
    },
    {
      label: 'Осенний заморозок: ',
      val: activeRow.firstAutumnFrost ? formatMarkLong(activeRow.firstAutumnFrost) : 'нет',
      cls: 'mono readout-autumn',
    },
  ];

  parts.forEach((part, idx) => {
    if (idx > 0) {
      const sep = document.createElement('span');
      sep.className = 'sep';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '·';
      el.chartReadout.append(sep);
    }
    const wrap = document.createElement('span');
    if (part.label) wrap.append(part.label);
    const valNode = document.createElement(part.bold ? 'strong' : 'span');
    valNode.className = part.cls;
    valNode.textContent = part.val;
    wrap.append(valNode);
    el.chartReadout.append(wrap);
  });
}

function renderTimelineChart(summary, crop) {
  el.chartSubtitle.textContent = `Последний весенний заморозок, дата прогрева и ожидаемое созревание для культуры «${crop.name}»`;
  const hasWindow = summary.sowingWindowStartDay !== null && summary.sowingWindowEndDay !== null;
  el.legendWindowItem.classList.toggle('hidden', !hasWindow);

  renderChartReadout(summary);

  const width = 880;
  const padLeft = 58;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 34;
  const rowHeight = 32;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = summary.yearly.length * rowHeight;
  const height = padTop + plotHeight + padBottom;

  const xForDay = (day) =>
    padLeft + ((Math.max(1, Math.min(365, day)) - 1) / 364) * plotWidth;

  const svg = createSvgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'timeline-svg',
    role: 'img',
    'aria-label': `График дат прогрева, последнего весеннего заморозка и созревания для культуры ${crop.name} за 2016–2025 годы`,
  });

  // Сетка месяцев
  for (const tick of MONTH_TICKS) {
    const x = xForDay(tick.day);
    svg.append(
      createSvgElement('line', {
        x1: x,
        y1: padTop,
        x2: x,
        y2: padTop + plotHeight,
        stroke: '#e2e8f0',
        'stroke-width': 1,
      })
    );

    const topLabel = createSvgElement('text', {
      x: x + 4,
      y: padTop - 10,
      'font-size': 11,
      fill: '#64748b',
      'font-family': 'var(--font-sans)',
    });
    topLabel.textContent = tick.label;
    svg.append(topLabel);

    const botLabel = createSvgElement('text', {
      x: x + 4,
      y: padTop + plotHeight + 20,
      'font-size': 11,
      fill: '#64748b',
      'font-family': 'var(--font-sans)',
    });
    botLabel.textContent = tick.label;
    svg.append(botLabel);
  }

  // Полоса рекомендуемого окна сева
  if (hasWindow) {
    const xStart = xForDay(summary.sowingWindowStartDay);
    const xEnd = xForDay(summary.sowingWindowEndDay);
    svg.append(
      createSvgElement('rect', {
        x: xStart,
        y: padTop,
        width: Math.max(4, xEnd - xStart),
        height: plotHeight,
        fill: 'rgba(21, 128, 61, 0.11)',
      }),
      createSvgElement('line', {
        x1: xStart,
        y1: padTop,
        x2: xStart,
        y2: padTop + plotHeight,
        stroke: '#15803d',
        'stroke-width': 1.2,
        'stroke-dasharray': '4 3',
      }),
      createSvgElement('line', {
        x1: xEnd,
        y1: padTop,
        x2: xEnd,
        y2: padTop + plotHeight,
        stroke: '#15803d',
        'stroke-width': 1,
        'stroke-opacity': 0.55,
        'stroke-dasharray': '4 3',
      })
    );
  }

  // Строки по годам
  summary.yearly.forEach((row, idx) => {
    const yTop = padTop + idx * rowHeight;
    const cy = yTop + rowHeight / 2;
    const isHovered = state.activeChartYear === row.year;

    const g = createSvgElement('g', {
      class: 'chart-row-group',
      tabindex: '0',
    });

    const hitRect = createSvgElement('rect', {
      x: 0,
      y: yTop,
      width,
      height: rowHeight,
      fill: isHovered ? 'rgba(241, 245, 249, 0.92)' : 'transparent',
    });
    g.append(hitRect);

    g.append(
      createSvgElement('line', {
        x1: padLeft,
        y1: cy,
        x2: padLeft + plotWidth,
        y2: cy,
        stroke: isHovered ? '#cbd5e1' : '#f1f5f9',
        'stroke-width': 1.5,
      })
    );

    const yearText = createSvgElement('text', {
      x: padLeft - 12,
      y: cy + 4,
      'text-anchor': 'end',
      'font-size': 12,
      'font-weight': isHovered ? 600 : 500,
      fill: isHovered ? '#0f172a' : '#475569',
      'font-family': 'var(--font-mono)',
    });
    yearText.textContent = String(row.year);
    g.append(yearText);

    const xFrost = row.lastSpringFrost ? xForDay(row.lastSpringFrost.canonicalDay) : null;
    const xWarm = row.warmingDate ? xForDay(row.warmingDate.canonicalDay) : null;
    const xMat = row.maturityDate ? xForDay(row.maturityDate.canonicalDay) : null;
    const xAutumn = row.firstAutumnFrost ? xForDay(row.firstAutumnFrost.canonicalDay) : null;

    if (xWarm !== null && xMat !== null) {
      g.append(
        createSvgElement('line', {
          x1: xWarm,
          y1: cy,
          x2: xMat,
          y2: cy,
          stroke: row.maturedBeforeAutumnFrost ? '#d97706' : '#dc2626',
          'stroke-opacity': isHovered ? 0.78 : 0.42,
          'stroke-width': isHovered ? 4 : 3,
          'stroke-linecap': 'round',
        })
      );
    }

    if (xAutumn !== null) {
      g.append(
        createSvgElement('line', {
          x1: xAutumn,
          y1: cy - 8,
          x2: xAutumn,
          y2: cy + 8,
          stroke: '#64748b',
          'stroke-width': isHovered ? 2.2 : 1.75,
          'stroke-linecap': 'round',
        })
      );
    }

    if (xFrost !== null) {
      const frostAfterWindow =
        summary.sowingWindowStartDay !== null &&
        row.lastSpringFrost.canonicalDay > summary.sowingWindowStartDay;

      if (frostAfterWindow) {
        g.append(
          createSvgElement('circle', {
            cx: xFrost,
            cy,
            r: 9,
            fill: 'none',
            stroke: '#dc2626',
            'stroke-width': 1.2,
            'stroke-opacity': 0.65,
          })
        );
      }

      g.append(
        createSvgElement('polygon', {
          points: `${xFrost},${cy - 6} ${xFrost + 6},${cy} ${xFrost},${cy + 6} ${xFrost - 6},${cy}`,
          fill: '#0284c7',
          stroke: '#ffffff',
          'stroke-width': 1.2,
        })
      );
    }

    if (xWarm !== null) {
      g.append(
        createSvgElement('circle', {
          cx: xWarm,
          cy,
          r: isHovered ? 6 : 5,
          fill: '#15803d',
          stroke: '#ffffff',
          'stroke-width': 1.5,
        })
      );
    }

    if (xMat !== null) {
      const half = isHovered ? 5.5 : 4.8;
      g.append(
        createSvgElement('rect', {
          x: xMat - half,
          y: cy - half,
          width: half * 2,
          height: half * 2,
          rx: 1.5,
          fill: '#d97706',
          stroke: '#ffffff',
          'stroke-width': 1.4,
        })
      );
    }

    const activateRow = () => {
      if (state.activeChartYear !== row.year) {
        state.activeChartYear = row.year;
        renderTimelineChart(summary, crop);
      }
    };

    g.addEventListener('mouseenter', activateRow);
    g.addEventListener('focus', activateRow);
    g.addEventListener('click', activateRow);

    svg.append(g);
  });

  svg.addEventListener('mouseleave', () => {
    if (state.activeChartYear !== null) {
      state.activeChartYear = null;
      renderTimelineChart(summary, crop);
    }
  });

  el.chartContainer.replaceChildren(svg);
}

function renderYearlyTable(summary, crop) {
  el.tableSubtitle.textContent = `Культура: ${crop.name} · Требуемая сумма эффективных температур: ${crop.requiredGdd} °C·дн`;
  el.yearlyTableBody.replaceChildren();

  for (const row of summary.yearly) {
    const tr = document.createElement('tr');

    const tdYear = document.createElement('td');
    tdYear.className = 'mono';
    tdYear.style.fontWeight = '600';
    tdYear.textContent = String(row.year);

    const tdFrost = document.createElement('td');
    tdFrost.className = 'mono';
    if (row.lastSpringFrost) {
      tdFrost.textContent = formatMarkLong(row.lastSpringFrost);
      if (
        summary.sowingWindowStartDay !== null &&
        row.lastSpringFrost.canonicalDay > summary.sowingWindowStartDay
      ) {
        const note = document.createElement('span');
        note.className = 'cell-late-note';
        note.textContent = 'позже начала окна';
        tdFrost.append(note);
      }
    } else {
      const empty = document.createElement('span');
      empty.className = 'cell-muted';
      empty.textContent = 'Нет';
      tdFrost.append(empty);
    }

    const tdWarm = document.createElement('td');
    tdWarm.className = 'mono';
    if (row.warmingDate) {
      tdWarm.textContent = formatMarkLong(row.warmingDate);
    } else {
      const empty = document.createElement('span');
      empty.className = 'cell-muted';
      empty.textContent = 'Не достигнут';
      tdWarm.append(empty);
    }

    const tdMat = document.createElement('td');
    tdMat.className = 'mono';
    if (row.maturityDate) {
      tdMat.textContent = formatMarkLong(row.maturityDate);
    } else {
      const empty = document.createElement('span');
      empty.className = 'cell-muted';
      empty.textContent = 'Не созрела';
      tdMat.append(empty);
    }

    const tdAutumn = document.createElement('td');
    tdAutumn.className = 'mono';
    if (row.firstAutumnFrost) {
      tdAutumn.textContent = formatMarkLong(row.firstAutumnFrost);
    } else {
      const empty = document.createElement('span');
      empty.className = 'cell-muted';
      empty.textContent = 'Нет';
      tdAutumn.append(empty);
    }

    const tdStatus = document.createElement('td');
    tdStatus.className = 'col-right';
    if (row.maturedBeforeAutumnFrost) {
      tdStatus.classList.add('status-ok');
      tdStatus.textContent = 'Да';
    } else if (row.maturityDate !== null) {
      tdStatus.classList.add('status-after');
      tdStatus.textContent = 'После заморозка';
    } else {
      tdStatus.classList.add('status-no');
      tdStatus.textContent = 'Не созрела';
    }

    tr.append(tdYear, tdFrost, tdWarm, tdMat, tdAutumn, tdStatus);
    el.yearlyTableBody.append(tr);
  }
}

function updateVisibility() {
  el.loadingView.classList.toggle('hidden', !state.loading);
  el.errorView.classList.toggle('hidden', state.loading || !state.error);
  el.resultsContent.classList.toggle(
    'hidden',
    state.loading || Boolean(state.error) || !state.summary
  );
  el.headerCsvBtn.disabled = state.loading || !state.summary;
}

function recomputeAndRenderResults() {
  renderContextBar();
  if (!state.weatherData) {
    state.summary = null;
    updateVisibility();
    return;
  }

  const crop = getSelectedCrop();
  state.summary = calculateAgronomySummary(state.weatherData, crop);
  renderKpiCards(state.summary, crop);
  renderTimelineChart(state.summary, crop);
  renderYearlyTable(state.summary, crop);
  updateVisibility();
}

// -------------------- Загрузка данных и обработчики --------------------

async function loadWeatherForLocation(bypassCache = false) {
  if (state.abortController) {
    state.abortController.abort();
  }
  const controller = new AbortController();
  state.abortController = controller;

  state.loading = true;
  state.error = null;
  state.activeChartYear = null;

  el.loadingText.textContent = `Загружаем суточные температуры Open-Meteo за 2016–2025 гг. для точки «${getLocationLabel()}»…`;
  renderContextBar();
  updateVisibility();

  try {
    const data = await fetchHistoricalWeather(
      state.location.lat,
      state.location.lon,
      controller.signal,
      bypassCache
    );
    if (state.abortController !== controller) return;
    state.weatherData = data;
    state.loading = false;
    recomputeAndRenderResults();
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    if (state.abortController !== controller) return;
    state.weatherData = null;
    state.summary = null;
    state.loading = false;
    state.error =
      err instanceof Error ? err.message : 'Произошла ошибка при загрузке погодных данных.';
    el.errorMessageText.textContent = state.error;
    updateVisibility();
  }
}

function selectCity(city) {
  el.outOfBoundsAlert.classList.add('hidden');
  state.location = {
    lat: city.lat,
    lon: city.lon,
    name: city.name,
    cityId: city.id,
  };
  renderCityControls();
  syncMapMarkers(true);
  loadWeatherForLocation(false);
}

function selectCoordinates(lat, lon) {
  el.outOfBoundsAlert.classList.add('hidden');
  const match = TAJIKISTAN_CITIES.find(
    (c) => Math.abs(c.lat - lat) < 0.01 && Math.abs(c.lon - lon) < 0.01
  );
  if (match) {
    selectCity(match);
    return;
  }
  state.location = {
    lat,
    lon,
    name: null,
    cityId: null,
  };
  renderCityControls();
  syncMapMarkers(true);
  loadWeatherForLocation(false);
}

function bindEvents() {
  el.citySelect.addEventListener('change', () => {
    const city = TAJIKISTAN_CITIES.find((c) => c.id === el.citySelect.value);
    if (city) selectCity(city);
  });

  el.dismissBoundsBtn.addEventListener('click', () => {
    el.outOfBoundsAlert.classList.add('hidden');
  });

  el.retryBtn.addEventListener('click', () => {
    loadWeatherForLocation(true);
  });

  el.headerCsvBtn.addEventListener('click', downloadCsv);
  el.tableCsvBtn.addEventListener('click', downloadCsv);
}

// Запуск приложения
function bootstrap() {
  renderCityControls();
  renderCropControls();
  renderCropReferenceTable();
  bindEvents();
  initMap();
  loadWeatherForLocation(false);
}

bootstrap();
