// ╔══════════════════════════════════════════╗
// ║  OSRM ROUTING & TRAVEL ESTIMATION        ║
// ║  Theme: PlainGIS Timber                  ║
// ║  Enhanced: Accurate estimation + steps   ║
// ╚══════════════════════════════════════════╝

// Traffic/condition multiplier for more realistic estimates
const PROFILE_CONFIG = {
  driving: {
    label: '🚗 Mobil / Motor',
    // OSRM assumes ideal conditions; real-world urban driving is ~1.3-1.5x slower
    timeFactor: 1.35,
    // Average speed limits for validation (km/h)
    minSpeed: 5,
    maxSpeed: 120,
    icon: 'fa-car',
    color: '#2B6A4C'
  },
  bicycle: {
    label: '🚲 Sepeda',
    timeFactor: 1.15,
    minSpeed: 3,
    maxSpeed: 35,
    icon: 'fa-bicycle',
    color: '#D97706'
  },
  foot: {
    label: '🚶 Jalan Kaki',
    timeFactor: 1.1,
    minSpeed: 2,
    maxSpeed: 8,
    icon: 'fa-person-walking',
    color: '#3B82F6'
  }
};

// Store route alternatives for toggling
let routeAlternatives = [];
let activeRouteIndex = 0;
let routeStepMarkers = [];

// Calculate route path and travel duration using OSRM API
function calculateRoute() {
  const startVal = document.getElementById('routeStart')?.value;
  const endVal = document.getElementById('routeEnd')?.value;
  const profile = document.getElementById('routeProfile')?.value || 'driving';

  if (!startVal || !endVal) {
    if (typeof showToast === 'function') {
      showToast('⚠️ Silakan pilih titik asal dan tujuan.', 'warning');
    }
    return;
  }

  if (startVal === endVal) {
    if (typeof showToast === 'function') {
      showToast('⚠️ Titik asal dan tujuan tidak boleh sama.', 'warning');
    }
    return;
  }

  let startCoords, endCoords;

  // Check if start is GPS or standard Marker
  if (startVal.startsWith('gps:')) {
    const parts = startVal.substring(4).split(',');
    startCoords = { lat: parseFloat(parts[0]), lng: parseFloat(parts[1]) };
  } else {
    const id = startVal.substring(7);
    const m = markersData.find(x => x.id === id);
    if (m) startCoords = { lat: m.lat, lng: m.lng };
  }

  // Check if end is GPS or standard Marker
  if (endVal.startsWith('gps:')) {
    const parts = endVal.substring(4).split(',');
    endCoords = { lat: parseFloat(parts[0]), lng: parseFloat(parts[1]) };
  } else {
    const id = endVal.substring(7);
    const m = markersData.find(x => x.id === id);
    if (m) endCoords = { lat: m.lat, lng: m.lng };
  }

  if (!startCoords || !endCoords) {
    if (typeof showToast === 'function') {
      showToast('❌ Koordinat rute tidak ditemukan.', 'danger');
    }
    return;
  }

  if (typeof showToast === 'function') {
    showToast('🛰️ Menghitung rute perjalanan...', 'info');
  }

  // Show loading state on button
  const calcBtn = document.querySelector('[onclick="calculateRoute()"]');
  if (calcBtn) {
    calcBtn.disabled = true;
    calcBtn.innerHTML = '<span class="spinner-border spinner-border-sm" style="width:0.7rem;height:0.7rem;border-width:0.1em"></span> Menghitung...';
  }

  // Enhanced OSRM request with steps, alternatives, and annotations
  const url = `https://router.project-osrm.org/route/v1/${profile}/${startCoords.lng},${startCoords.lat};${endCoords.lng},${endCoords.lat}?overview=full&geometries=geojson&steps=true&alternatives=true&annotations=duration,distance,speed`;

  fetch(url)
    .then(r => r.json())
    .then(data => {
      // Reset button state
      if (calcBtn) {
        calcBtn.disabled = false;
        calcBtn.innerHTML = '<i class="fas fa-route me-1"></i>Hitung';
      }

      if (data?.code === 'Ok' && data?.routes?.length > 0) {
        // Clear previous routes and markers
        clearRouteDisplay();

        const config = PROFILE_CONFIG[profile] || PROFILE_CONFIG.driving;

        // Store all alternatives
        routeAlternatives = data.routes;
        activeRouteIndex = 0;

        // Draw all alternative routes first (dimmed)
        routeAlternatives.forEach((route, idx) => {
          const latlngs = route.geometry.coordinates.map(c => [c[1], c[0]]);
          const isActive = idx === 0;

          const polyline = L.polyline(latlngs, {
            color: isActive ? config.color : '#94A3B8',
            weight: isActive ? 6 : 4,
            opacity: isActive ? 0.85 : 0.45,
            lineCap: 'round',
            lineJoin: 'round',
            dashArray: isActive ? null : '8, 6',
            className: `route-line route-${idx}`
          }).addTo(map);

          // Click on alternative to switch
          if (!isActive) {
            polyline.on('click', () => switchRoute(idx));
            polyline.bindTooltip(`Rute alternatif ${idx}`, { sticky: true, className: 'route-tooltip' });
          }

          route._polyline = polyline;
        });

        // Fit bounds to primary route
        const primaryPolyline = routeAlternatives[0]._polyline;
        map.fitBounds(primaryPolyline.getBounds(), { padding: [50, 50] });

        // Store as routePolyline for backward compat
        routePolyline = primaryPolyline;

        // Render result card with enhanced data
        renderRouteResult(routeAlternatives[0], config, profile);

        if (typeof showToast === 'function') {
          const altCount = routeAlternatives.length - 1;
          const altMsg = altCount > 0 ? ` (${altCount} rute alternatif ditemukan)` : '';
          showToast(`🚗 Estimasi rute berhasil dihitung!${altMsg}`, 'success');
        }
      } else {
        if (typeof showToast === 'function') {
          showToast('❌ Gagal mendapatkan rute jalan.', 'warning');
        }
      }
    })
    .catch(err => {
      console.error('OSRM API error:', err);
      if (calcBtn) {
        calcBtn.disabled = false;
        calcBtn.innerHTML = '<i class="fas fa-route me-1"></i>Hitung';
      }
      if (typeof showToast === 'function') {
        showToast('❌ Gagal memuat rute dari server OSRM.', 'danger');
      }
    });
}

// Render detailed route result card
function renderRouteResult(route, config, profile) {
  const distance = route.distance;
  const rawDuration = route.duration;

  // Apply realistic traffic/condition factor
  const adjustedDuration = rawDuration * config.timeFactor;

  // Calculate average speed
  const avgSpeedKmh = distance > 0 ? (distance / 1000) / (adjustedDuration / 3600) : 0;

  // Clamp speed to realistic range for the profile
  const clampedSpeed = Math.min(Math.max(avgSpeedKmh, config.minSpeed), config.maxSpeed);

  // If clamped speed differs significantly, recalculate duration based on clamped speed
  let finalDuration = adjustedDuration;
  if (Math.abs(clampedSpeed - avgSpeedKmh) > 2) {
    finalDuration = (distance / 1000) / clampedSpeed * 3600;
  }

  // Format distance
  const distanceText = distance >= 1000
    ? (distance / 1000).toFixed(2) + ' km'
    : distance.toFixed(0) + ' meter';

  // Format time with range (min - max)
  const minDuration = finalDuration * 0.9;
  const maxDuration = finalDuration * 1.15;
  const timeText = formatDuration(finalDuration);
  const timeRangeText = `${formatDuration(minDuration)} — ${formatDuration(maxDuration)}`;

  // Format speed
  const speedText = clampedSpeed.toFixed(1) + ' km/jam';

  // Extract turn-by-turn steps from first leg
  const steps = route.legs?.[0]?.steps || [];
  const stepsHtml = buildStepsHtml(steps);

  // Count how many alternatives exist
  const altCount = routeAlternatives.length;
  const altTabsHtml = altCount > 1 ? buildAltTabsHtml(altCount) : '';

  const cardEl = document.getElementById('routeResultCard');
  if (!cardEl) return;

  cardEl.innerHTML = `
    ${altTabsHtml}
    <div class="route-result-grid">
      <div class="route-stat-item">
        <div class="route-stat-icon"><i class="fas fa-road"></i></div>
        <div class="route-stat-content">
          <div class="route-stat-label">Jarak Tempuh</div>
          <div class="route-stat-value" id="routeResultDist">${distanceText}</div>
        </div>
      </div>
      <div class="route-stat-item">
        <div class="route-stat-icon"><i class="fas fa-clock"></i></div>
        <div class="route-stat-content">
          <div class="route-stat-label">Estimasi Waktu</div>
          <div class="route-stat-value" id="routeResultTime">${timeText}</div>
          <div class="route-stat-range">${timeRangeText}</div>
        </div>
      </div>
      <div class="route-stat-item">
        <div class="route-stat-icon"><i class="fas fa-gauge-high"></i></div>
        <div class="route-stat-content">
          <div class="route-stat-label">Kecepatan Rata-rata</div>
          <div class="route-stat-value">${speedText}</div>
        </div>
      </div>
      <div class="route-stat-item">
        <div class="route-stat-icon"><i class="fas ${config.icon}"></i></div>
        <div class="route-stat-content">
          <div class="route-stat-label">Profil</div>
          <div class="route-stat-value">${config.label}</div>
        </div>
      </div>
    </div>
    <div class="route-note">
      <i class="fas fa-info-circle"></i>
      Waktu sudah disesuaikan dengan kondisi lalu lintas umum (faktor ×${config.timeFactor})
    </div>
    ${stepsHtml}
  `;

  cardEl.style.display = 'block';
}

// Build turn-by-turn steps HTML
function buildStepsHtml(steps) {
  if (!steps || steps.length === 0) return '';

  const maneuverIcons = {
    'turn': 'fa-turn-up',
    'new name': 'fa-road',
    'depart': 'fa-flag-checkered',
    'arrive': 'fa-location-dot',
    'merge': 'fa-code-merge',
    'on ramp': 'fa-arrow-up-right-from-square',
    'off ramp': 'fa-right-from-bracket',
    'fork': 'fa-code-fork',
    'end of road': 'fa-ban',
    'continue': 'fa-arrow-up',
    'roundabout': 'fa-rotate-right',
    'rotary': 'fa-rotate-right',
    'roundabout turn': 'fa-rotate-right',
    'notification': 'fa-bell',
    'exit roundabout': 'fa-right-from-bracket',
    'exit rotary': 'fa-right-from-bracket'
  };

  const modifierIcons = {
    'left': 'fa-arrow-left',
    'right': 'fa-arrow-right',
    'slight left': 'fa-arrow-up',
    'slight right': 'fa-arrow-up',
    'sharp left': 'fa-arrow-left',
    'sharp right': 'fa-arrow-right',
    'straight': 'fa-arrow-up',
    'uturn': 'fa-arrow-rotate-left'
  };

  // Filter out zero-distance steps
  const filteredSteps = steps.filter(s => s.distance > 0 || s.maneuver?.type === 'arrive');

  // Limit display to first 8 steps to keep UI compact, with expand option
  const maxVisible = 6;
  const hasMore = filteredSteps.length > maxVisible;

  let html = `
    <div class="route-steps-section">
      <button class="route-steps-toggle" onclick="toggleRouteSteps()" id="routeStepsToggleBtn">
        <i class="fas fa-list-ol"></i>
        <span>Petunjuk Arah (${filteredSteps.length} langkah)</span>
        <i class="fas fa-chevron-down route-steps-chevron" id="routeStepsChevron"></i>
      </button>
      <div class="route-steps-list" id="routeStepsList" style="display:none;">
  `;

  filteredSteps.forEach((step, idx) => {
    const type = step.maneuver?.type || 'continue';
    const modifier = step.maneuver?.modifier || '';
    const icon = modifierIcons[modifier] || maneuverIcons[type] || 'fa-arrow-up';
    const name = step.name || 'Jalan tanpa nama';
    const dist = step.distance >= 1000
      ? (step.distance / 1000).toFixed(1) + ' km'
      : Math.round(step.distance) + ' m';
    const dur = formatDuration(step.duration);
    const hiddenClass = (idx >= maxVisible && hasMore) ? ' route-step-hidden' : '';

    html += `
      <div class="route-step${hiddenClass}">
        <div class="route-step-icon"><i class="fas ${icon}"></i></div>
        <div class="route-step-info">
          <div class="route-step-instruction">${translateManeuver(type, modifier)} <strong>${escapeHtml(name)}</strong></div>
          <div class="route-step-meta">${dist} · ${dur}</div>
        </div>
        <div class="route-step-number">${idx + 1}</div>
      </div>
    `;
  });

  if (hasMore) {
    html += `
      <button class="route-steps-expand" id="routeStepsExpandBtn" onclick="expandRouteSteps()">
        <i class="fas fa-chevron-down"></i> Tampilkan semua (${filteredSteps.length - maxVisible} lagi)
      </button>
    `;
  }

  html += '</div></div>';
  return html;
}

// Translate OSRM maneuver types to Indonesian
function translateManeuver(type, modifier) {
  const translations = {
    'depart': 'Mulai dari',
    'arrive': 'Tiba di tujuan',
    'turn': modifier ? `Belok ${translateModifier(modifier)} ke` : 'Belok ke',
    'new name': 'Lanjut ke',
    'merge': 'Bergabung ke',
    'on ramp': 'Masuk ke',
    'off ramp': 'Keluar ke',
    'fork': modifier ? `Ambil ${translateModifier(modifier)} ke` : 'Ambil percabangan ke',
    'end of road': `Belok ${translateModifier(modifier)} di ujung jalan ke`,
    'continue': 'Lurus ke',
    'roundabout': 'Di bundaran, ambil',
    'rotary': 'Di bundaran, ambil',
    'roundabout turn': 'Di bundaran, belok ke',
    'exit roundabout': 'Keluar bundaran ke',
    'exit rotary': 'Keluar bundaran ke'
  };
  return translations[type] || 'Lanjut ke';
}

function translateModifier(modifier) {
  const mods = {
    'left': 'kiri',
    'right': 'kanan',
    'slight left': 'sedikit kiri',
    'slight right': 'sedikit kanan',
    'sharp left': 'tajam kiri',
    'sharp right': 'tajam kanan',
    'straight': 'lurus',
    'uturn': 'putar balik'
  };
  return mods[modifier] || modifier;
}

// Build alternative route tabs
function buildAltTabsHtml(count) {
  let tabs = '<div class="route-alt-tabs">';
  for (let i = 0; i < count; i++) {
    const activeClass = i === activeRouteIndex ? ' active' : '';
    const label = i === 0 ? 'Tercepat' : `Alt ${i}`;
    tabs += `<button class="route-alt-tab${activeClass}" onclick="switchRoute(${i})">${label}</button>`;
  }
  tabs += '</div>';
  return tabs;
}

// Switch to alternative route
function switchRoute(idx) {
  if (idx < 0 || idx >= routeAlternatives.length) return;
  const profile = document.getElementById('routeProfile')?.value || 'driving';
  const config = PROFILE_CONFIG[profile] || PROFILE_CONFIG.driving;

  activeRouteIndex = idx;

  // Update polyline styles
  routeAlternatives.forEach((route, i) => {
    if (route._polyline) {
      const isActive = i === idx;
      route._polyline.setStyle({
        color: isActive ? config.color : '#94A3B8',
        weight: isActive ? 6 : 4,
        opacity: isActive ? 0.85 : 0.45,
        dashArray: isActive ? null : '8, 6'
      });
      if (isActive) {
        route._polyline.bringToFront();
        routePolyline = route._polyline;
      }
    }
  });

  // Re-render result card
  renderRouteResult(routeAlternatives[idx], config, profile);
}

// Toggle route steps visibility
function toggleRouteSteps() {
  const list = document.getElementById('routeStepsList');
  const chevron = document.getElementById('routeStepsChevron');
  if (!list) return;

  const isVisible = list.style.display !== 'none';
  list.style.display = isVisible ? 'none' : 'block';
  if (chevron) {
    chevron.style.transform = isVisible ? 'rotate(0deg)' : 'rotate(180deg)';
  }
}

// Expand hidden steps
function expandRouteSteps() {
  document.querySelectorAll('.route-step-hidden').forEach(el => {
    el.classList.remove('route-step-hidden');
  });
  const expandBtn = document.getElementById('routeStepsExpandBtn');
  if (expandBtn) expandBtn.style.display = 'none';
}

// Format duration into readable text
function formatDuration(seconds) {
  if (seconds < 60) return `${Math.ceil(seconds)} detik`;
  if (seconds < 3600) {
    const mins = Math.ceil(seconds / 60);
    return `${mins} menit`;
  }
  const hours = Math.floor(seconds / 3600);
  const mins = Math.round((seconds % 3600) / 60);
  return mins > 0 ? `${hours} jam ${mins} menit` : `${hours} jam`;
}

// Clear route polylines and step markers from map
function clearRouteDisplay() {
  routeAlternatives.forEach(route => {
    if (route._polyline) map.removeLayer(route._polyline);
  });
  routeAlternatives = [];
  activeRouteIndex = 0;

  if (routePolyline) {
    map.removeLayer(routePolyline);
    routePolyline = null;
  }

  routeStepMarkers.forEach(m => map.removeLayer(m));
  routeStepMarkers = [];
}

// Clear route polyline
function clearRoute() {
  clearRouteDisplay();

  const cardEl = document.getElementById('routeResultCard');
  const startEl = document.getElementById('routeStart');
  const endEl = document.getElementById('routeEnd');

  if (cardEl) {
    cardEl.style.display = 'none';
    cardEl.innerHTML = '';
  }
  if (startEl) startEl.value = '';
  if (endEl) endEl.value = '';

  if (typeof showToast === 'function') {
    showToast('🧹 Rute dibersihkan.', 'info');
  }
}

// Synchronize dropdown start/end options dynamically
function updateRouteDropdowns() {
  const startSelect = document.getElementById('routeStart');
  const endSelect = document.getElementById('routeEnd');
  if (!startSelect || !endSelect) return;

  const prevStart = startSelect.value;
  const prevEnd = endSelect.value;

  let html = '<option value="">-- Pilih Titik --</option>';

  if (gpsMarker) {
    const latlng = gpsMarker.getLatLng();
    html += `<option value="gps:${latlng.lat},${latlng.lng}">📍 Lokasi Saya (GPS)</option>`;
  }

  markersData.forEach(m => {
    html += `<option value="marker:${m.id}">📍 ${escapeHtml(m.name)}</option>`;
  });

  startSelect.innerHTML = html;
  endSelect.innerHTML = html;

  // Keep previous values if still valid
  startSelect.value = prevStart;
  endSelect.value = prevEnd;
}

function updateRouteResultPlaceholder() {
  const cardEl = document.getElementById('routeResultCard');
  if (cardEl) {
    cardEl.style.display = 'none';
    cardEl.innerHTML = '';
  }
  clearRouteDisplay();
}
