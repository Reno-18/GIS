// ╔══════════════════════════════════════════╗
// ║  GLOBAL STATE & CONFIGURATIONS           ║
// ║  Theme: PlainGIS Timber                  ║
// ╚══════════════════════════════════════════╝

// Global State
let map, currentTileLayer;
let markersData = [];
let mapMarkers = {};
let searchMarker = null;
let gpsMarker = null, gpsCircle = null;
let pendingLatLng = null;
let markerClusterGroup = null;

// State Tools
let isMeasuring = false;
let measurePoints = [];
let measurePolyline = null;
let measureMarkers = [];
let isDrawing = false;
let drawControl = null;
let drawnItems = null;
let drawHandler = null;
let gpsWatchId = null;
let gpsBestAccuracy = Infinity;
let routePolyline = null;
let useDmsFormat = false;
let totalDrawnArea = 0;
let markerMode = true;

// Three.js Globe State
let globeScene, globeCamera, globeRenderer, globeGroup, globeMarkerGroup;
let globeMouseDown = false;
let globePrevMouse = { x: 0, y: 0 };

// Category Configurations with Harmonized Forest Theme Colors
const CATEGORIES = {
  wisata:    { label: '🏔️ Wisata Alam',     icon: 'fa-mountain-sun', color: '#10B981' }, // Emerald green
  kampus:    { label: '🏛️ Kampus/Sekolah',   icon: 'fa-school',       color: '#2B6A4C' }, // Dark forest green
  kesehatan: { label: '🏥 Kesehatan',        icon: 'fa-hospital',     color: '#E11D48' }, // Rose-600
  komersial: { label: '🛒 Komersial',        icon: 'fa-store',        color: '#D97706' }, // Amber-600
  perumahan: { label: '🏠 Tempat Tinggal',   icon: 'fa-house',        color: '#3B82F6' }, // Blue-600
  lainnya:   { label: '📌 Lainnya',          icon: 'fa-thumbtack',    color: '#6B7C72' }  // Muted grey-green
};

let categoryVisibility = {};
Object.keys(CATEGORIES).forEach(k => categoryVisibility[k] = true);

// ╔══════════════════════════════════════════╗
// ║  CORE UTILITIES                          ║
// ╚══════════════════════════════════════════╝

// Save markers to LocalStorage
function saveMarkers() {
  localStorage.setItem('gis_markers', JSON.stringify(markersData));
}

// Load markers from LocalStorage
function loadMarkers() {
  const raw = localStorage.getItem('gis_markers');
  if (raw) {
    try {
      markersData = JSON.parse(raw);
      // Backward compatibility check
      markersData.forEach(m => {
        if (!m.category) m.category = 'lainnya';
        if (CATEGORIES[m.category]) {
          m.color = CATEGORIES[m.category].color;
        }
      });
      markersData.forEach(m => addMarkerToMap(m, false));
    } catch (e) {
      console.error('Error loading markers:', e);
      markersData = [];
    }
  }
  refreshAll();
}

// Reverse Geocoding via Nominatim API
function reverseGeocode(lat, lng) {
  const reverseAddressEl = document.getElementById('reverseAddress');
  const reverseGeoResultEl = document.getElementById('reverseGeoResult');
  
  if (!reverseAddressEl || !reverseGeoResultEl) return;
  
  reverseAddressEl.textContent = 'Mencari alamat...';
  reverseGeoResultEl.style.display = 'block';

  fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`, {
    headers: { 'Accept-Language': 'id' }
  })
  .then(r => r.json())
  .then(data => {
    if (data?.display_name) {
      reverseAddressEl.textContent = data.display_name;
    } else {
      reverseAddressEl.textContent = 'Alamat tidak ditemukan.';
    }
  })
  .catch(() => {
    reverseAddressEl.textContent = 'Gagal memuat alamat. Periksa koneksi.';
  });
}

// Dark Mode Toggle Logic
function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('gis_dark_mode', isDark);
  
  const btn = document.getElementById('btnDarkMode');
  if (btn) {
    btn.innerHTML = isDark 
      ? '<i class="fas fa-sun"></i><span class="btn-text"> Mode Terang</span>' 
      : '<i class="fas fa-moon"></i><span class="btn-text"> Mode Gelap</span>';
    
    if (isDark) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  }

  // Apply dark mode tiles filter override
  const pane = document.querySelector('.leaflet-tile-pane');
  if (pane) {
    const activeLayerName = document.querySelector('.layer-option.active input')?.value || 'osm';
    if (isDark) {
      pane.style.filter = activeLayerName === 'satellite' ? 'none' : 'invert(90%) hue-rotate(180deg) brightness(95%) contrast(90%)';
    } else {
      pane.style.filter = 'none';
    }
  }
}

// Refresh all components
function refreshAll() {
  if (typeof updateMarkerList === 'function') updateMarkerList();
  if (typeof updateStats === 'function') updateStats();
  if (typeof buildCategoryFilter === 'function') buildCategoryFilter();
  if (typeof updateRouteDropdowns === 'function') updateRouteDropdowns();
}

// Helper to escape HTML characters
function escapeHtml(text) {
  const d = document.createElement('div');
  d.textContent = text;
  return d.innerHTML;
}
