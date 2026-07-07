// ╔══════════════════════════════════════════╗
// ║  ONBOARDING, COUNTERS & TOAST NOTIFS     ║
// ║  Theme: PlainGIS Timber                  ║
// ╚══════════════════════════════════════════╝

// ╔══════════════════════════════════════════╗
// ║  1. SLEEK TOAST NOTIFICATION SYSTEM      ║
// ╚══════════════════════════════════════════╝
function showToast(message, type) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast-item toast-${type || 'info'}`;
  
  // Icon and Title mapping
  const icons = {
    success: 'fa-circle-check',
    danger: 'fa-circle-xmark',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info'
  };
  const titles = {
    success: 'Berhasil',
    danger: 'Gagal',
    warning: 'Peringatan',
    info: 'Informasi'
  };

  const iconClass = icons[type] || 'fa-circle-info';
  const title = titles[type] || 'Notifikasi';

  toast.innerHTML = `
    <div class="toast-icon">
      <i class="fas ${iconClass}"></i>
    </div>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close-btn" onclick="this.parentElement.remove()">&times;</button>
    <div class="toast-progress">
      <div class="toast-progress-bar"></div>
    </div>`;

  container.appendChild(toast);

  // Auto-remove animation
  setTimeout(() => {
    toast.style.animation = 'toastSlideOut 0.35s cubic-bezier(0.36, 0.07, 0.19, 0.97) forwards';
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}

// ╔══════════════════════════════════════════╗
// ║  2. STATS DASHBOARD COUNTERS (EASING)    ║
// ╚══════════════════════════════════════════╝
function updateStats() {
  if (typeof markersData === 'undefined') return;
  
  // Markers counter
  animateCounter('statMarkers', markersData.length, 400, '');
  
  // Categories counter
  const uniqueCats = new Set(markersData.map(m => m.category || 'lainnya'));
  animateCounter('statCategories', uniqueCats.size, 400, '');
  
  // Status Bar counts
  const markerCountBar = document.getElementById('statusMarkerCount');
  const catCountBar = document.getElementById('statusCatCount');
  if (markerCountBar) markerCountBar.textContent = markersData.length;
  if (catCountBar) catCountBar.textContent = uniqueCats.size;
}

// Easing Animation Counter
function animateCounter(elId, target, duration, suffix) {
  const el = document.getElementById(elId);
  if (!el) return;
  
  const startVal = parseFloat(el.textContent) || 0;
  const startTime = performance.now();

  function tick(now) {
    const p = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3); // Cubic ease-out
    const val = startVal + (target - startVal) * ease;
    
    el.textContent = (Number.isInteger(target) ? Math.round(val) : val.toFixed(2)) + suffix;
    
    if (p < 1) {
      requestAnimationFrame(tick);
    }
  }
  requestAnimationFrame(tick);
}

// ╔══════════════════════════════════════════╗
// ║  3. ONBOARDING SYSTEM (NEW VISITS)       ║
// ╚══════════════════════════════════════════╝
const onboardingSteps = [
  { icon: '🗺️', title: 'Selamat Datang di GIS Explorer!', desc: 'Aplikasi pemetaan interaktif untuk eksplorasi geospasial bertema PlainGIS Timber. Mari kenali fitur utamanya.' },
  { icon: '🔍', title: 'Pencarian Lokasi', desc: 'Cari lokasi apapun di dunia secara cepat menggunakan kotak pencarian di sidebar kiri.' },
  { icon: '🖱️', title: 'Tambah Marker Kustom', desc: 'Klik di mana saja pada peta untuk menambahkan marker baru lengkap dengan detail notes dan klasifikasi kategori.' },
  { icon: '🛠️', title: 'Analisis & Pengukuran', desc: 'Gunakan alat bantu untuk mengukur jarak lintasan, menggambar cakupan area polygon, dan menghitung rute OSRM.' },
  { icon: '🗺️', title: 'Tampilan Peta Interaktif', desc: 'Pilih tipe visualisasi peta antara OpenStreetMap standar, Citra Satelit Esri, atau Terrain topografis.' }
];
let obStep = 0;

function showOnboarding() {
  obStep = 0;
  const overlay = document.getElementById('onboardingOverlay');
  if (overlay) {
    overlay.style.display = 'flex';
    renderOnboardingStep();
  }
}

function renderOnboardingStep() {
  const s = onboardingSteps[obStep];
  const iconEl = document.getElementById('obIcon');
  const titleEl = document.getElementById('obTitle');
  const descEl = document.getElementById('obDesc');
  const dotsEl = document.getElementById('obDots');
  const btnEl = document.getElementById('obBtn');

  if (iconEl) iconEl.textContent = s.icon;
  if (titleEl) titleEl.textContent = s.title;
  if (descEl) descEl.textContent = s.desc;
  
  if (dotsEl) {
    let dots = '';
    onboardingSteps.forEach((_, i) => {
      dots += `<div class="onboarding-dot ${i === obStep ? 'active' : ''}"></div>`;
    });
    dotsEl.innerHTML = dots;
  }
  
  if (btnEl) {
    btnEl.textContent = obStep === onboardingSteps.length - 1 ? 'Mulai Jelajahi →' : 'Lanjut →';
  }
}

function nextOnboardingStep() {
  obStep++;
  if (obStep >= onboardingSteps.length) {
    const overlay = document.getElementById('onboardingOverlay');
    if (overlay) overlay.style.display = 'none';
    localStorage.setItem('gis_visited', 'true');
    return;
  }
  renderOnboardingStep();
}

// Mobile sidebar toggler
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) {
    sidebar.classList.toggle('mobile-open');
  }
}

// Desktop sidebar toggler
function toggleSidebarDesktop() {
  const sidebar = document.getElementById('sidebar');
  const btn = document.getElementById('sidebarToggleDesktop');
  if (!sidebar) return;
  
  sidebar.classList.toggle('collapsed');
  document.body.classList.toggle('sidebar-collapsed');
  
  if (btn) {
    const isCollapsed = sidebar.classList.contains('collapsed');
    btn.innerHTML = isCollapsed 
      ? '<i class="fas fa-chevron-right"></i>' 
      : '<i class="fas fa-chevron-left"></i>';
    btn.title = isCollapsed ? 'Tampilkan Panel' : 'Sembunyikan Panel';
  }
  
  // Recalculate map viewport size after transition completes
  setTimeout(() => {
    if (map) map.invalidateSize({ animate: true });
  }, 300);
}

// DOM Setup helper for sidebar notch handle
document.addEventListener('DOMContentLoaded', function() {
  const handle = document.getElementById('sidebarHandle');
  if (handle) {
    handle.addEventListener('click', toggleSidebar);
  }
});

// Update Coordinates Display in Status Bar
function updateCoordsDisplay(lat, lng) {
  const el = document.getElementById('statusCoords');
  if (el) {
    el.textContent = useDmsFormat 
      ? decimalToDMS(lat, lng) 
      : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

// Toggle Status Bar visibility
function toggleStatusBar() {
  const statusBar = document.getElementById('statusBar');
  const content = document.getElementById('statusBarContent');
  const icon = document.getElementById('statusBarChevronIcon');
  if (!statusBar || !content) return;

  const isCollapsed = statusBar.classList.toggle('collapsed');

  if (icon) {
    icon.className = isCollapsed
      ? 'fas fa-chevron-up'
      : 'fas fa-chevron-down';
  }

  const toggleBtn = document.getElementById('statusBarToggle');
  if (toggleBtn) {
    toggleBtn.title = isCollapsed ? 'Tampilkan status bar' : 'Sembunyikan status bar';
  }
}

// Toggle Header Bar visibility
function toggleHeader() {
  const header = document.getElementById('appHeader');
  if (!header) return;

  const isHidden = header.classList.toggle('header-hidden');
  
  // Show/hide the header restore button
  const restoreBtn = document.getElementById('headerRestoreBtn');
  if (restoreBtn) {
    restoreBtn.style.display = isHidden ? 'flex' : 'none';
  }
}

// Toggle Marker Mode (marker placement vs free pan)
function toggleMarkerMode() {
  markerMode = !markerMode;
  updateMarkerModeUI();

  // Change map cursor
  const mapEl = document.getElementById('map');
  if (mapEl) {
    mapEl.style.cursor = markerMode ? 'crosshair' : 'grab';
  }

  if (typeof showToast === 'function') {
    if (markerMode) {
      showToast('📍 Mode marker aktif. Klik peta untuk menambah marker.', 'info');
    } else {
      showToast('🖐️ Mode navigasi aktif. Geser peta dengan bebas.', 'info');
    }
  }
}

// Update Marker Mode UI state
function updateMarkerModeUI() {
  const btn = document.getElementById('btnMarkerMode');
  if (!btn) return;

  if (markerMode) {
    btn.classList.add('active');
    btn.innerHTML = '<i class="fas fa-map-marker-alt"></i> Mode Marker';
    btn.title = 'Mode Marker aktif - klik peta untuk tambah marker';
  } else {
    btn.classList.remove('active');
    btn.innerHTML = '<i class="fas fa-hand-paper"></i> Mode Navigasi';
    btn.title = 'Mode Navigasi - geser peta dengan bebas';
  }
}

