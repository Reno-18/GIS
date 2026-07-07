// ╔══════════════════════════════════════════╗
// ║  LEAFLET MAP INITIALIZATION & CONTROLS    ║
// ║  Theme: PlainGIS Timber                  ║
// ╚══════════════════════════════════════════╝

function initMap() {
  // Create leaflet map
  map = L.map('map', {
    center: [-2.5489, 118.0149],
    zoom: 5,
    dragging: true,
    zoomControl: false,
    fullscreenControl: false
  });

  // Setup tile layers
  window.tileLayers = {
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri',
      maxZoom: 19
    }),
    terrain: L.tileLayer('https://tiles.stadiamaps.com/tiles/stamen_terrain/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; Stadia Maps',
      maxZoom: 18
    })
  };

  currentTileLayer = window.tileLayers.osm;
  currentTileLayer.addTo(map);

  // Setup Marker Cluster Group
  markerClusterGroup = L.markerClusterGroup({
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    animateAddingMarkers: true
  });
  map.addLayer(markerClusterGroup);

  // Setup Leaflet.draw items group
  drawnItems = new L.FeatureGroup();
  map.addLayer(drawnItems);

  // Setup MiniMap Control
  try {
    if (typeof L.Control.MiniMap === 'function') {
      const miniOsm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });
      new L.Control.MiniMap(miniOsm, {
        toggleDisplay: true,
        minimized: false,
        position: 'bottomright'
      }).addTo(map);
    }
  } catch (e) {
    console.warn('MiniMap plugin not loaded:', e);
  }

  // Setup Map Event Listeners
  map.on('click', onMapClick);
  map.on('mousemove', function(e) {
    if (typeof updateCoordsDisplay === 'function') {
      updateCoordsDisplay(e.latlng.lat, e.latlng.lng);
    }
  });

  // Load initial configurations
  if (typeof loadMarkers === 'function') loadMarkers();
  if (typeof buildCategoryFilter === 'function') buildCategoryFilter();
  if (typeof buildCategorySelector === 'function') buildCategorySelector();

  // Load dark mode preferences
  if (localStorage.getItem('gis_dark_mode') === 'true') {
    document.body.classList.add('dark-mode');
    const btn = document.getElementById('btnDarkMode');
    if (btn) {
      btn.innerHTML = '<i class="fas fa-sun"></i><span class="btn-text"> Mode Terang</span>';
      btn.classList.add('active');
    }
    // Set tile pane filter
    setTimeout(() => {
      const pane = document.querySelector('.leaflet-tile-pane');
      if (pane) {
        pane.style.filter = 'invert(90%) hue-rotate(180deg) brightness(95%) contrast(90%)';
      }
    }, 200);
  }

  // Launch onboarding tour if first visit
  if (!localStorage.getItem('gis_visited')) {
    setTimeout(() => {
      if (typeof showOnboarding === 'function') showOnboarding();
    }, 800);
  }
}

// Function to switch between layers
function switchLayer(name) {
  if (currentTileLayer) map.removeLayer(currentTileLayer);
  
  currentTileLayer = window.tileLayers[name];
  if (currentTileLayer) {
    currentTileLayer.addTo(map);
  }

  // Update layout radio states
  document.querySelectorAll('.layer-option').forEach(el => el.classList.remove('active'));
  const activeOption = document.getElementById('layer' + name.charAt(0).toUpperCase() + name.slice(1));
  if (activeOption) {
    activeOption.classList.add('active');
  }

  // Sync dark mode filters
  const pane = document.querySelector('.leaflet-tile-pane');
  if (pane) {
    if (document.body.classList.contains('dark-mode')) {
      pane.style.filter = name === 'satellite' ? 'none' : 'invert(90%) hue-rotate(180deg) brightness(95%) contrast(90%)';
    } else {
      pane.style.filter = 'none';
    }
  }
}

// Map Click Handler (Add Marker Popup trigger)
function onMapClick(e) {
  if (isMeasuring) {
    if (typeof addMeasurePoint === 'function') addMeasurePoint(e.latlng);
    return;
  }
  if (isDrawing) return;
  if (!markerMode) return;

  pendingLatLng = e.latlng;
  
  const markerNameInput = document.getElementById('markerName');
  const markerNotesInput = document.getElementById('markerNotes');
  const alertEl = document.getElementById('markerFormAlert');
  const addressResultEl = document.getElementById('reverseGeoResult');

  if (markerNameInput) markerNameInput.value = '';
  if (markerNotesInput) markerNotesInput.value = '';
  if (alertEl) alertEl.innerHTML = '';
  if (addressResultEl) addressResultEl.style.display = 'none';

  // Select "Lainnya" category by default
  document.querySelectorAll('.cat-option').forEach(el => el.classList.remove('selected'));
  const defaultOption = document.querySelector('.cat-option[data-cat="lainnya"]');
  if (defaultOption) defaultOption.classList.add('selected');

  // Trigger modal
  const addModal = new bootstrap.Modal(document.getElementById('addMarkerModal'));
  addModal.show();

  // Pre-load geocoding info
  if (typeof reverseGeocode === 'function') {
    reverseGeocode(e.latlng.lat, e.latlng.lng);
  }
}
