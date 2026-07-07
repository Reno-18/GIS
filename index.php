<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="GIS Explorer v2.0 - Aplikasi pemetaan interaktif bertema PlainGIS Timber dengan fitur marker kustom, pengukuran lintasan, dan analisis rute OSRM.">
  <title>GIS Explorer v2.0 - Aplikasi Pemetaan Interaktif</title>

  <!-- ╔══════════════════════════════════════════╗
       ║  CDN LIBRARIES - CSS                     ║
       ╚══════════════════════════════════════════╝ -->
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.4/leaflet.draw.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.Default.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.fullscreen/2.0.0/Control.FullScreen.min.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet-minimap/3.6.1/Control.MiniMap.min.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
  
  <!-- Custom Modern Stylesheet -->
  <link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>

  <!-- ╔══════════════════════════════════════════╗
       ║  HEADER BAR (FLOATING OVER MAP)          ║
       ╚══════════════════════════════════════════╝ -->
  <header class="app-header" id="appHeader">
    <div class="brand">
      <i class="fas fa-globe-asia"></i>
      <span class="brand-text">GIS Explorer</span>
      <span style="font-size:0.6rem; color:var(--text-secondary); font-weight:500; margin-left:2px;">v2.0</span>
    </div>
    <div class="header-actions">
      <button class="btn active" id="btnMarkerMode" onclick="toggleMarkerMode()" title="Mode Marker aktif - klik peta untuk tambah marker">
        <i class="fas fa-map-marker-alt"></i><span class="btn-text"> Mode Marker</span>
      </button>
      <button class="btn" id="btnGps" onclick="getGpsLocation()" title="Lokasi Saya">
        <i class="fas fa-location-crosshairs"></i><span class="btn-text"> Lokasi Saya</span>
      </button>
      <button class="btn" id="btnDarkMode" onclick="toggleDarkMode()" title="Dark Mode">
        <i class="fas fa-moon"></i><span class="btn-text"> Mode Gelap</span>
      </button>
      <button class="btn btn-header-toggle" id="btnHideHeader" onclick="toggleHeader()" title="Sembunyikan Header">
        <i class="fas fa-chevron-up"></i>
      </button>
    </div>
  </header>

  <!-- Header restore button (visible when header is hidden) -->
  <button class="header-restore-btn" id="headerRestoreBtn" onclick="toggleHeader()" title="Tampilkan Header" style="display:none">
    <i class="fas fa-chevron-down"></i>
  </button>

  <!-- ╔══════════════════════════════════════════╗
       ║  MAIN VIEW WRAPPER                       ║
       ╚══════════════════════════════════════════╝ -->
  <div class="app-container">

    <!-- ======== SIDEBAR (FLOATING LEFT) ======== -->
    <aside class="sidebar" id="sidebar">
      <!-- Collapse toggle tab for desktop -->
      <button class="sidebar-toggle-desktop" id="sidebarToggleDesktop" onclick="toggleSidebarDesktop()" title="Sembunyikan Panel">
        <i class="fas fa-chevron-left"></i>
      </button>
      <div class="sidebar-handle" id="sidebarHandle"></div>
      <div class="sidebar-scroll">

        <!-- Globe Three.js -->
        <div class="sidebar-section">
          <div class="globe-container">
            <div class="globe-label">🌍 Globe Navigator</div>
            <canvas id="globe-canvas"></canvas>
          </div>
        </div>

        <!-- Dashboard Stats -->
        <div class="sidebar-section">
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-emoji">📍</div>
              <div class="stat-value" id="statMarkers">0</div>
              <div class="stat-label">Total Marker</div>
            </div>
            <div class="stat-card">
              <div class="stat-emoji">📏</div>
              <div class="stat-value" id="statDistance">0 km</div>
              <div class="stat-label">Jarak</div>
            </div>
            <div class="stat-card">
              <div class="stat-emoji">⬡</div>
              <div class="stat-value" id="statArea">0 km²</div>
              <div class="stat-label">Area</div>
            </div>
            <div class="stat-card">
              <div class="stat-emoji">🏷️</div>
              <div class="stat-value" id="statCategories">0</div>
              <div class="stat-label">Kategori</div>
            </div>
          </div>
        </div>

        <!-- Pencarian -->
        <div class="sidebar-section">
          <div class="section-label"><i class="fas fa-search"></i> PENCARIAN</div>
          <div class="search-box">
            <input type="text" class="form-control" id="searchInput" placeholder="Cari lokasi..." onkeydown="if(event.key==='Enter')searchLocation()">
            <button class="btn btn-primary btn-sm" id="btnSearch" onclick="searchLocation()"><i class="fas fa-search"></i></button>
          </div>
        </div>

        <!-- Layer Peta -->
        <div class="sidebar-section">
          <div class="section-label"><i class="fas fa-layer-group"></i> LAYER PETA</div>
          <label class="layer-option active" id="layerOsm">
            <input type="radio" name="layer" value="osm" checked onchange="switchLayer('osm')">
            <i class="fas fa-map"></i> OpenStreetMap
          </label>
          <label class="layer-option" id="layerSatellite">
            <input type="radio" name="layer" value="satellite" onchange="switchLayer('satellite')">
            <i class="fas fa-satellite"></i> Satellite
          </label>
          <label class="layer-option" id="layerTerrain">
            <input type="radio" name="layer" value="terrain" onchange="switchLayer('terrain')">
            <i class="fas fa-mountain"></i> Terrain
          </label>
        </div>

        <!-- Filter Kategori -->
        <div class="sidebar-section">
          <div class="section-label"><i class="fas fa-tags"></i> FILTER KATEGORI</div>
          <div id="filterList"></div>
          <div class="filter-actions">
            <button class="btn btn-outline-primary btn-sm" onclick="filterShowAll()"><i class="fas fa-eye"></i> Semua</button>
            <button class="btn btn-outline-secondary btn-sm" onclick="filterHideAll()"><i class="fas fa-eye-slash"></i> Sembunyikan</button>
          </div>
        </div>

        <!-- Tools -->
        <div class="sidebar-section">
          <div class="section-label"><i class="fas fa-tools"></i> TOOLS</div>
          <button class="tool-btn" id="btnMeasure" onclick="toggleMeasure()"><i class="fas fa-ruler-combined"></i> Ukur Jarak</button>
          <button class="tool-btn" id="btnResetMeasure" onclick="resetMeasurement()" style="display:none"><i class="fas fa-undo"></i> Reset Pengukuran</button>
          <button class="tool-btn" id="btnDraw" onclick="toggleDrawArea()"><i class="fas fa-draw-polygon"></i> Gambar Area</button>
        </div>

        <!-- Estimasi Rute Perjalanan -->
        <div class="sidebar-section">
          <div class="section-label"><i class="fas fa-route"></i> ESTIMASI PERJALANAN</div>
          <div class="mb-2">
            <label class="form-label" style="font-size:0.65rem; margin-bottom:2px; font-weight:600;">Titik Asal</label>
            <select class="form-select form-select-sm" id="routeStart" style="font-size:0.75rem; border-radius:6px; padding:4px 8px;" onchange="updateRouteResultPlaceholder()">
              <option value="">-- Pilih Titik --</option>
            </select>
          </div>
          <div class="mb-2">
            <label class="form-label" style="font-size:0.65rem; margin-bottom:2px; font-weight:600;">Titik Tujuan</label>
            <select class="form-select form-select-sm" id="routeEnd" style="font-size:0.75rem; border-radius:6px; padding:4px 8px;" onchange="updateRouteResultPlaceholder()">
              <option value="">-- Pilih Titik --</option>
            </select>
          </div>
          <div class="mb-2">
            <label class="form-label" style="font-size:0.65rem; margin-bottom:2px; font-weight:600;">Tipe Kendaraan</label>
            <select class="form-select form-select-sm" id="routeProfile" style="font-size:0.75rem; border-radius:6px; padding:4px 8px;">
              <option value="driving">🚗 Mobil / Motor</option>
              <option value="bicycle">🚲 Sepeda</option>
              <option value="foot">🚶 Jalan Kaki</option>
            </select>
          </div>
          <div class="d-flex gap-1 mb-2">
            <button class="btn btn-primary btn-sm flex-1" style="font-size:0.7rem; padding:5px 8px; border-radius:6px; font-weight:600;" onclick="calculateRoute()"><i class="fas fa-route me-1"></i>Hitung</button>
            <button class="btn btn-outline-secondary btn-sm" style="font-size:0.7rem; padding:5px 8px; border-radius:6px;" onclick="clearRoute()"><i class="fas fa-undo"></i> Reset</button>
          </div>
          <div id="routeResultCard" class="route-result-card" style="display:none;"></div>
        </div>

        <!-- Export / Import -->
        <div class="sidebar-section">
          <div class="section-label"><i class="fas fa-exchange-alt"></i> EXPORT / IMPORT</div>
          <div class="export-group mb-1">
            <button class="btn btn-outline-secondary btn-sm" onclick="exportCsv()"><i class="fas fa-file-csv"></i> CSV</button>
            <button class="btn btn-outline-secondary btn-sm" onclick="exportGeoJson()"><i class="fas fa-file-code"></i> GeoJSON</button>
          </div>
          <button class="tool-btn" onclick="document.getElementById('csvFileInput').click()"><i class="fas fa-file-import"></i> Import CSV</button>
          <input type="file" id="csvFileInput" accept=".csv" style="display:none" onchange="importCsv(event)">
          <button class="tool-btn" onclick="downloadCsvTemplate()"><i class="fas fa-download"></i> Download Template CSV</button>
        </div>

        <!-- Daftar Marker -->
        <div class="sidebar-section">
          <div class="section-label"><i class="fas fa-map-marker-alt"></i> MARKER</div>
          <div class="marker-list" id="markerList">
            <div class="empty-state"><i class="fas fa-map-pin"></i>Belum ada marker.<br>Klik peta untuk menambahkan.</div>
          </div>
          <button class="btn btn-outline-danger btn-sm w-100 mt-2" id="btnClearAll" onclick="clearAllMarkers()" style="display:none"><i class="fas fa-trash-alt"></i> Hapus Semua Marker</button>
        </div>

      </div>
    </aside>

    <!-- ======== MAP AREA (BACKGROUND) ======== -->
    <div class="map-wrapper" id="mapWrapper">
      <div id="map"></div>
      <div class="watermark">GIS Explorer v2.0 | Mata Kuliah SIG | 2024</div>
      <div class="status-bar" id="statusBar">
        <button class="status-bar-toggle" id="statusBarToggle" onclick="toggleStatusBar()" title="Sembunyikan status bar">
          <i class="fas fa-chevron-down" id="statusBarChevronIcon"></i>
        </button>
        <div class="status-bar-content" id="statusBarContent">
          <div class="status-item">🖱️ <span class="status-value" id="statusCoords">-</span>
            <button class="dms-toggle" id="dmsToggle" onclick="toggleDmsFormat()" title="Ganti format koordinat">DEC</button>
          </div>
          <div class="status-item">📍 <span class="status-value" id="statusMarkerCount">0</span> Marker</div>
          <div class="status-item">🏷️ <span class="status-value" id="statusCatCount">0</span> Kategori</div>
          <div class="status-item">📏 <span class="status-value" id="statusDist">-</span></div>
        </div>
      </div>
    </div>
  </div>

  <!-- Toggle sidebar mobile button -->
  <button class="sidebar-toggle-mobile" id="sidebarToggle" onclick="toggleSidebar()"><i class="fas fa-bars"></i></button>

  <!-- ╔══════════════════════════════════════════╗
       ║  MODAL TAMBAH MARKER                     ║
       ╚══════════════════════════════════════════╝ -->
  <div class="modal fade" id="addMarkerModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title"><i class="fas fa-map-marker-alt text-primary me-2"></i>Tambah Marker</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div id="markerFormAlert"></div>
          <div class="mb-3">
            <label class="form-label">Nama Marker <span class="text-danger">*</span></label>
            <input type="text" class="form-control" id="markerName" placeholder="Contoh: Kantor Pusat..." autofocus>
          </div>
          <div class="mb-3">
            <label class="form-label">Catatan (Opsional)</label>
            <textarea class="form-control" id="markerNotes" rows="2" placeholder="Catatan tambahan..."></textarea>
          </div>
          <div class="mb-3">
            <label class="form-label">Kategori</label>
            <div class="cat-select-grid" id="catSelectGrid"></div>
          </div>
          <div class="mb-0" id="reverseGeoResult" style="display:none">
            <label class="form-label"><i class="fas fa-map-signs me-1"></i>Alamat</label>
            <div class="popup-address" id="reverseAddress" style="background:rgba(0,0,0,0.03); padding:7px 10px; border-radius:8px; font-size:0.78rem;"></div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Batal</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="submitMarker()"><i class="fas fa-check me-1"></i>Simpan</button>
        </div>
      </div>
    </div>
  </div>

  <!-- ╔══════════════════════════════════════════╗
       ║  ONBOARDING TOUR OVERLAY                 ║
       ╚══════════════════════════════════════════╝ -->
  <div class="onboarding-overlay" id="onboardingOverlay" style="display:none">
    <div class="onboarding-card" id="onboardingCard">
      <div class="onboarding-icon" id="obIcon">🗺️</div>
      <div class="onboarding-title" id="obTitle">Selamat Datang di GIS Explorer!</div>
      <div class="onboarding-desc" id="obDesc">Aplikasi pemetaan interaktif untuk eksplorasi geospasial. Mari kenali fitur utamanya.</div>
      <div class="onboarding-dots" id="obDots"></div>
      <button class="btn btn-primary" id="obBtn" onclick="nextOnboardingStep()">Mulai →</button>
    </div>
  </div>

  <!-- Toast notification container -->
  <div class="toast-container" id="toastContainer"></div>

  <!-- ╔══════════════════════════════════════════╗
       ║  CDN LIBRARIES - JAVASCRIPT              ║
       ╚══════════════════════════════════════════╝ -->
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.4/leaflet.draw.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet.fullscreen/2.0.0/Control.FullScreen.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet-minimap/3.6.1/Control.MiniMap.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>

  <!-- ╔══════════════════════════════════════════╗
       ║  MODULAR JS CODEBASE LOADING             ║
       ╚══════════════════════════════════════════╝ -->
  <script src="assets/js/app.js"></script>
  <script src="assets/js/map.js"></script>
  <script src="assets/js/markers.js"></script>
  <script src="assets/js/tools.js"></script>
  <script src="assets/js/routing.js"></script>
  <script src="assets/js/globe.js"></script>
  <script src="assets/js/ui.js"></script>

  <script>
    // Initialize applications after DOM is fully loaded
    document.addEventListener('DOMContentLoaded', () => {
      initMap();
      setTimeout(initGlobe, 300);
    });

    // Helper functions bridging DOM actions
    function toggleDmsFormat() {
      if (typeof useDmsFormat !== 'undefined') {
        useDmsFormat = !useDmsFormat;
        const btn = document.getElementById('dmsToggle');
        if (btn) {
          btn.textContent = useDmsFormat ? 'DMS' : 'DEC';
          if (useDmsFormat) {
            btn.classList.add('active');
          } else {
            btn.classList.remove('active');
          }
        }
      }
    }
  </script>
</body>
</html>