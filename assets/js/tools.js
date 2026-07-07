// ╔══════════════════════════════════════════╗
// ║  MEASUREMENT, DRAWING AREA & GPS         ║
// ║  Theme: PlainGIS Timber                  ║
// ╚══════════════════════════════════════════╝

// ╔══════════════════════════════════════════╗
// ║  1. MEASUREMENT (DISTANCE)               ║
// ╚══════════════════════════════════════════╝
function toggleMeasure() {
  isMeasuring = !isMeasuring;
  const btn = document.getElementById('btnMeasure');
  const resetBtn = document.getElementById('btnResetMeasure');
  
  if (isMeasuring) {
    if (btn) btn.classList.add('active');
    if (resetBtn) resetBtn.style.display = 'flex';
    if (isDrawing) toggleDrawArea(); // Deactivate other drawing tools
    
    if (typeof showToast === 'function') {
      showToast('📏 Mode pengukuran aktif. Klik titik-titik pada peta.', 'info');
    }
  } else {
    if (btn) btn.classList.remove('active');
    if (resetBtn) resetBtn.style.display = 'none';
  }
}

function addMeasurePoint(latlng) {
  measurePoints.push(latlng);
  
  // Create red circle point on map
  const dot = L.circleMarker(latlng, {
    radius: 5,
    color: '#e11d48', // Rose-600
    fillColor: '#e11d48',
    fillOpacity: 1,
    weight: 2
  }).addTo(map);
  
  measureMarkers.push(dot);

  if (measurePolyline) map.removeLayer(measurePolyline);

  if (measurePoints.length > 1) {
    measurePolyline = L.polyline(measurePoints, {
      color: '#e11d48',
      weight: 3,
      dashArray: '6, 6',
      opacity: 0.85
    }).addTo(map);
  }

  // Calculate distance
  let totalDist = 0;
  for (let i = 1; i < measurePoints.length; i++) {
    totalDist += measurePoints[i - 1].distanceTo(measurePoints[i]);
  }

  const km = (totalDist / 1000).toFixed(2);
  const statusDistEl = document.getElementById('statusDist');
  if (statusDistEl) {
    statusDistEl.textContent = km + ' km';
  }

  if (typeof animateCounter === 'function') {
    animateCounter('statDistance', parseFloat(km), 400, ' km');
  }
}

function resetMeasurement() {
  measurePoints = [];
  if (measurePolyline) {
    map.removeLayer(measurePolyline);
    measurePolyline = null;
  }
  measureMarkers.forEach(m => map.removeLayer(m));
  measureMarkers = [];
  
  const statusDistEl = document.getElementById('statusDist');
  if (statusDistEl) statusDistEl.textContent = '-';

  if (typeof animateCounter === 'function') {
    animateCounter('statDistance', 0, 300, ' km');
  }

  if (typeof showToast === 'function') {
    showToast('📏 Pengukuran direset.', 'info');
  }
}

// ╔══════════════════════════════════════════╗
// ║  2. DRAWING AREA (POLYGONS)              ║
// ╚══════════════════════════════════════════╝
function toggleDrawArea() {
  isDrawing = !isDrawing;
  const btn = document.getElementById('btnDraw');
  
  if (isDrawing) {
    if (btn) btn.classList.add('active');
    if (isMeasuring) toggleMeasure(); // Deactivate other drawing tools

    // Initialize drawnItems if not already
    if (!drawnItems) {
      drawnItems = new L.FeatureGroup();
      map.addLayer(drawnItems);
    }

    // Setup event listener
    map.on(L.Draw.Event.CREATED, onDrawCreated);

    // Programmatically start polygon drawing handler
    drawHandler = new L.Draw.Polygon(map, {
      allowIntersection: false,
      shapeOptions: {
        color: '#2B6A4C',
        fillColor: '#2B6A4C',
        fillOpacity: 0.15,
        weight: 2
      }
    });
    drawHandler.enable();
    
    if (typeof showToast === 'function') {
      showToast('⬡ Mode gambar area aktif. Klik titik-titik pada peta untuk membentuk polygon, lalu klik titik pertama untuk menutup.', 'info');
    }
  } else {
    if (btn) btn.classList.remove('active');
    if (drawHandler) {
      drawHandler.disable();
      drawHandler = null;
    }
    map.off(L.Draw.Event.CREATED, onDrawCreated);
  }
}

function onDrawCreated(e) {
  drawnItems.addLayer(e.layer);
  
  if (e.layerType === 'polygon') {
    const latlngs = e.layer.getLatLngs()[0];
    const area = calculatePolygonArea(latlngs);
    const km2 = (area / 1e6).toFixed(4);
    
    totalDrawnArea += parseFloat(km2);
    
    e.layer.setStyle({
      color: '#2B6A4C',
      fillColor: '#2B6A4C',
      fillOpacity: 0.15,
      weight: 2
    });
    
    e.layer.bindPopup(`
      <div class="popup-title">Area Polygon</div>
      <div class="popup-coords">📐 Luas: ${km2} km²</div>
      <button class="popup-delete-btn" onclick="removeDrawnLayer(this)">
        <i class="fas fa-trash-alt"></i> Hapus Area
      </button>
    `).openPopup();

    if (typeof animateCounter === 'function') {
      animateCounter('statArea', totalDrawnArea, 400, ' km²');
    }

    if (typeof showToast === 'function') {
      showToast(`✅ Area polygon: ${km2} km²`, 'success');
    }
  }

  // Auto-deactivate drawing mode after polygon is created
  isDrawing = false;
  const btn = document.getElementById('btnDraw');
  if (btn) btn.classList.remove('active');
  if (drawHandler) {
    drawHandler.disable();
    drawHandler = null;
  }
  map.off(L.Draw.Event.CREATED, onDrawCreated);
}

// Remove a drawn layer from the map
function removeDrawnLayer(btnEl) {
  // Find the popup's source layer
  const popup = btnEl.closest('.leaflet-popup-content-wrapper');
  if (popup) {
    map.closePopup();
  }
  // Remove the last added drawn item
  const layers = drawnItems.getLayers();
  if (layers.length > 0) {
    const lastLayer = layers[layers.length - 1];
    drawnItems.removeLayer(lastLayer);
    // Recalculate total area
    totalDrawnArea = 0;
    drawnItems.eachLayer(function(layer) {
      if (layer.getLatLngs) {
        const latlngs = layer.getLatLngs()[0];
        const area = calculatePolygonArea(latlngs);
        totalDrawnArea += parseFloat((area / 1e6).toFixed(4));
      }
    });
    if (typeof animateCounter === 'function') {
      animateCounter('statArea', totalDrawnArea, 400, ' km²');
    }
    if (typeof showToast === 'function') {
      showToast('🗑️ Area polygon dihapus.', 'warning');
    }
  }
}

// Spherical polygon area calculation
function calculatePolygonArea(latlngs) {
  const toRad = d => d * Math.PI / 180;
  const R = 6371000; // Earth radius in meters
  let area = 0;
  
  for (let i = 0; i < latlngs.length; i++) {
    const j = (i + 1) % latlngs.length;
    area += toRad(latlngs[j].lng - latlngs[i].lng) * (2 + Math.sin(toRad(latlngs[i].lat)) + Math.sin(toRad(latlngs[j].lat)));
  }
  return Math.abs(area * R * R / 2);
}

// ╔══════════════════════════════════════════╗
// ║  3. HIGH-ACCURACY GPS GEOLOCATION        ║
// ╚══════════════════════════════════════════╝
function getGpsLocation() {
  if (!navigator.geolocation) {
    if (typeof showToast === 'function') {
      showToast('❌ Browser tidak mendukung geolocation.', 'warning');
    }
    return;
  }
  
  const btn = document.getElementById('btnGps');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm" style="width:0.9rem; height:0.9rem; border-width:0.12em"></span><span class="btn-text"> Mengunci GPS...</span>';
  }
  
  if (typeof showToast === 'function') {
    showToast('🛰️ Mencari sinyal GPS. Mengunci akurasi terbaik...', 'info');
  }

  // Clear running watches
  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }

  gpsBestAccuracy = Infinity;
  let iterations = 0;
  const maxIterations = 5;

  gpsWatchId = navigator.geolocation.watchPosition(pos => {
    const { latitude: lat, longitude: lng, accuracy } = pos.coords;
    iterations++;

    if (accuracy < gpsBestAccuracy) {
      gpsBestAccuracy = accuracy;

      if (gpsMarker) map.removeLayer(gpsMarker);
      if (gpsCircle) map.removeLayer(gpsCircle);

      // Create GPS pulsing marker
      gpsMarker = L.marker([lat, lng], {
        icon: L.divIcon({
          html: '<div class="gps-pulse"></div>',
          className: 'gps-marker-container',
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        })
      }).addTo(map);

      gpsMarker.bindPopup(`
        <div class="popup-title">📍 Lokasi Anda (Akurasi Tinggi)</div>
        <div class="popup-coords">${lat.toFixed(6)}, ${lng.toFixed(6)}</div>
        <div style="font-size:0.72rem; color:#5c6b62; margin-bottom:8px;">Akurasi: ±${accuracy.toFixed(1)} meter</div>
        <button class="btn btn-primary btn-sm w-100" style="font-size:0.7rem; font-weight:600;" onclick="saveGpsAsMarker(${lat}, ${lng})">
          <i class="fas fa-plus"></i> Jadikan Marker Permanen
        </button>
      `).openPopup();

      if (typeof updateRouteDropdowns === 'function') {
        updateRouteDropdowns();
      }

      gpsCircle = L.circle([lat, lng], {
        radius: accuracy,
        color: '#2B6A4C',
        fillColor: '#2B6A4C',
        fillOpacity: 0.08,
        weight: 1.5,
        dashArray: '4,4'
      }).addTo(map);

      map.flyTo([lat, lng], 16, { duration: 1.2 });
    }

    if (accuracy <= 10 || iterations >= maxIterations) {
      navigator.geolocation.clearWatch(gpsWatchId);
      gpsWatchId = null;
      
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-location-crosshairs"></i><span class="btn-text"> Lokasi Saya</span>';
      }
      
      if (typeof showToast === 'function') {
        showToast(`✅ GPS Terkunci! Akurasi terbaik: ±${gpsBestAccuracy.toFixed(1)} meter.`, 'success');
      }
    }
  }, err => {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
    
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-location-crosshairs"></i><span class="btn-text"> Lokasi Saya</span>';
    }
    
    const msgs = { 1: 'Akses lokasi ditolak.', 2: 'Lokasi tidak tersedia.', 3: 'Timeout.' };
    if (typeof showToast === 'function') {
      showToast('❌ ' + (msgs[err.code] || 'Gagal mendapatkan lokasi GPS.'), 'warning');
    }
  }, {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0
  });

  // Stabilization timeout
  setTimeout(() => {
    if (gpsWatchId !== null) {
      navigator.geolocation.clearWatch(gpsWatchId);
      gpsWatchId = null;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-location-crosshairs"></i><span class="btn-text"> Lokasi Saya</span>';
      }
      if (typeof showToast === 'function') {
        showToast(`🛰️ Sinyal GPS stabil. Akurasi akhir: ±${gpsBestAccuracy.toFixed(1)} meter.`, 'success');
      }
    }
  }, 7000);
}

// Convert GPS Coordinates to permanent Marker (opens modal)
function saveGpsAsMarker(lat, lng) {
  pendingLatLng = L.latLng(lat, lng);
  
  const nameInput = document.getElementById('markerName');
  const notesInput = document.getElementById('markerNotes');
  const alertEl = document.getElementById('markerFormAlert');
  const addressResultEl = document.getElementById('reverseGeoResult');

  if (nameInput) nameInput.value = 'Lokasi Saya';
  if (notesInput) notesInput.value = 'Lokasi terdeteksi GPS';
  if (alertEl) alertEl.innerHTML = '';
  if (addressResultEl) addressResultEl.style.display = 'none';

  document.querySelectorAll('.cat-option').forEach(el => el.classList.remove('selected'));
  const defaultOption = document.querySelector('.cat-option[data-cat="lainnya"]');
  if (defaultOption) defaultOption.classList.add('selected');

  // Trigger modal
  const addModal = new bootstrap.Modal(document.getElementById('addMarkerModal'));
  addModal.show();

  if (typeof reverseGeocode === 'function') {
    reverseGeocode(lat, lng);
  }
}
