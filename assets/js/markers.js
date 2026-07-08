// ╔══════════════════════════════════════════╗
// ║  MARKER LIFECYCLE, FILTERS & UTILITIES   ║
// ║  Theme: PlainGIS Timber                  ║
// ╚══════════════════════════════════════════╝

// 1. Submit Marker from Modal form
function submitMarker() {
  const nameInput = document.getElementById('markerName');
  const notesInput = document.getElementById('markerNotes');
  const alertEl = document.getElementById('markerFormAlert');
  
  if (!nameInput) return;
  const name = nameInput.value.trim();
  
  if (!name) {
    if (alertEl) {
      alertEl.innerHTML = `
        <div class="alert alert-warning py-2 px-3 d-flex align-items-center gap-2" style="font-size:0.78rem; border-radius: 8px;">
          <i class="fas fa-exclamation-triangle"></i>
          <span>Nama marker wajib diisi!</span>
        </div>`;
    }
    return;
  }
  
  const notes = notesInput ? notesInput.value.trim() : '';
  const selCat = document.querySelector('.cat-option.selected');
  const category = selCat ? selCat.dataset.cat : 'lainnya';

  const obj = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    name,
    notes,
    category,
    color: CATEGORIES[category]?.color || '#6B7C72',
    lat: pendingLatLng.lat,
    lng: pendingLatLng.lng,
    createdAt: new Date().toISOString()
  };

  markersData.push(obj);
  saveMarkers();
  addMarkerToMap(obj, true);
  refreshAll();
  
  // Close Modal
  const modalEl = document.getElementById('addMarkerModal');
  if (modalEl) {
    const modalInstance = bootstrap.Modal.getInstance(modalEl);
    if (modalInstance) modalInstance.hide();
  }
  
  if (typeof showToast === 'function') {
    showToast(`📍 Marker "${name}" berhasil ditambahkan!`, 'success');
  }
  
  // Update Globe
  if (typeof addGlobeMarker === 'function') {
    addGlobeMarker(obj);
  }
}

// 2. Generate Custom SVG DivIcon based on Category Color and FontAwesome Icon
function createCategoryIcon(category) {
  const cat = CATEGORIES[category] || CATEGORIES.lainnya;
  return L.divIcon({
    html: `
      <div class="marker-pin-wrap">
        <div class="marker-pin" style="background:${cat.color}">
          <i class="fas ${cat.icon}"></i>
        </div>
        <div class="marker-pin-shadow"></div>
      </div>`,
    className: 'custom-cat-marker',
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -40]
  });
}

// Helper: Coordinate conversion decimal to Degrees Minutes Seconds (DMS)
function decimalToDMS(lat, lng) {
  function convert(dd, isLat) {
    const dir = isLat ? (dd >= 0 ? 'N' : 'S') : (dd >= 0 ? 'E' : 'W');
    const abs = Math.abs(dd);
    const deg = Math.floor(abs);
    const minF = (abs - deg) * 60;
    const min = Math.floor(minF);
    const sec = ((minF - min) * 60).toFixed(1);
    return `${deg}°${min}'${sec}"${dir}`;
  }
  return convert(lat, true) + ' ' + convert(lng, false);
}

// 3. Render Marker Pin on Leaflet Map
function addMarkerToMap(obj, animate) {
  const icon = createCategoryIcon(obj.category || 'lainnya');
  const marker = L.marker([obj.lat, obj.lng], { icon });

  const cat = CATEGORIES[obj.category] || CATEGORIES.lainnya;
  const coordStr = useDmsFormat ? decimalToDMS(obj.lat, obj.lng) : `${obj.lat.toFixed(6)}, ${obj.lng.toFixed(6)}`;
  
  const popupHtml = `
    <div class="popup-title">${escapeHtml(obj.name)}</div>
    ${obj.notes ? `<div class="popup-notes">${escapeHtml(obj.notes)}</div>` : ''}
    <div class="popup-cat-badge" style="background:${cat.color}">${cat.label}</div>
    <div class="popup-coords">📍 ${coordStr}</div>
    <button class="popup-delete-btn" onclick="deleteMarker('${obj.id}')">
      <i class="fas fa-trash-alt"></i> Hapus
    </button>`;
    
  marker.bindPopup(popupHtml);

  // Add to cluster
  markerClusterGroup.addLayer(marker);

  if (animate) {
    marker.on('add', function() {
      const el = marker.getElement();
      if (el) {
        const wrap = el.querySelector('.marker-pin-wrap');
        if (wrap) {
          wrap.classList.add('marker-dropping');
        }
      }
    });
  }

  mapMarkers[obj.id] = marker;

  // Toggle layer visibility
  if (!categoryVisibility[obj.category || 'lainnya']) {
    markerClusterGroup.removeLayer(marker);
  }
}

// 4. Delete Marker
function deleteMarker(id) {
  const markerObj = markersData.find(m => m.id === id);
  const name = markerObj ? markerObj.name : '';

  markersData = markersData.filter(m => m.id !== id);
  saveMarkers();
  
  if (mapMarkers[id]) {
    markerClusterGroup.removeLayer(mapMarkers[id]);
    delete mapMarkers[id];
  }
  
  map.closePopup();
  refreshAll();
  
  if (typeof showToast === 'function') {
    showToast(`🗑️ Marker "${name}" dihapus.`, 'warning');
  }
  
  if (typeof initGlobeMarkers === 'function') {
    initGlobeMarkers();
  }
}

// 5. Clear all markers
function clearAllMarkers() {
  if (!confirm('Hapus semua marker? Tindakan ini tidak dapat dibatalkan.')) return;
  
  markersData = [];
  saveMarkers();
  
  Object.values(mapMarkers).forEach(m => {
    markerClusterGroup.removeLayer(m);
  });
  mapMarkers = {};
  
  map.closePopup();
  refreshAll();
  
  if (typeof showToast === 'function') {
    showToast('🗑️ Semua marker telah dihapus.', 'info');
  }
  
  if (typeof initGlobeMarkers === 'function') {
    initGlobeMarkers();
  }
}

// 6. Update Marker List Sidebar layout
function updateMarkerList() {
  const listEl = document.getElementById('markerList');
  const clearBtn = document.getElementById('btnClearAll');
  if (!listEl) return;

  if (markersData.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-map-pin"></i>
        <span>Belum ada marker.<br>Klik peta untuk menambahkan.</span>
      </div>`;
    if (clearBtn) clearBtn.style.display = 'none';
    return;
  }
  
  if (clearBtn) clearBtn.style.display = 'block';
  
  let html = '';
  markersData.forEach(m => {
    const cat = CATEGORIES[m.category] || CATEGORIES.lainnya;
    html += `
      <div class="marker-item" onclick="flyToMarker('${m.id}')">
        <div class="marker-dot" style="background:${cat.color}"></div>
        <div class="marker-info">
          <div class="name">${escapeHtml(m.name)}</div>
          <div class="cat-tag">${cat.label}</div>
          <div class="coords">${m.lat.toFixed(5)}, ${m.lng.toFixed(5)}</div>
        </div>
        <button class="btn-del" onclick="event.stopPropagation(); deleteMarker('${m.id}')" title="Hapus">×</button>
      </div>`;
  });
  listEl.innerHTML = html;
}

// 7. Zoom Map to Marker Position
function flyToMarker(id) {
  const marker = mapMarkers[id];
  if (marker) {
    map.flyTo(marker.getLatLng(), 15, { duration: 1.2 });
    setTimeout(() => {
      markerClusterGroup.zoomToShowLayer(marker, () => marker.openPopup());
    }, 800);
  }
}

// 8. Build Category Sidebar Filter Checkbox List
function buildCategoryFilter() {
  const container = document.getElementById('filterList');
  if (!container) return;

  let html = '';
  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    const count = markersData.filter(m => (m.category || 'lainnya') === key).length;
    const checked = categoryVisibility[key] ? 'checked' : '';
    html += `
      <label class="filter-option">
        <input type="checkbox" ${checked} onchange="toggleCategoryVisibility('${key}', this.checked)">
        <i class="fas ${cat.icon}" style="color:${cat.color}"></i>
        <span>${cat.label.replace(/^.\s?/, '')}</span>
        <span class="filter-badge" id="filterBadge_${key}">${count}</span>
      </label>`;
  });
  container.innerHTML = html;
}

// Toggle Visibility based on Filter lists
function toggleCategoryVisibility(catKey, visible) {
  categoryVisibility[catKey] = visible;
  markersData.forEach(m => {
    const cat = m.category || 'lainnya';
    if (cat === catKey && mapMarkers[m.id]) {
      if (visible) {
        markerClusterGroup.addLayer(mapMarkers[m.id]);
      } else {
        markerClusterGroup.removeLayer(mapMarkers[m.id]);
      }
    }
  });
}

function filterShowAll() {
  Object.keys(CATEGORIES).forEach(k => {
    categoryVisibility[k] = true;
  });
  markersData.forEach(m => {
    if (mapMarkers[m.id]) markerClusterGroup.addLayer(mapMarkers[m.id]);
  });
  buildCategoryFilter();
}

function filterHideAll() {
  Object.keys(CATEGORIES).forEach(k => {
    categoryVisibility[k] = false;
  });
  markersData.forEach(m => {
    if (mapMarkers[m.id]) markerClusterGroup.removeLayer(mapMarkers[m.id]);
  });
  buildCategoryFilter();
}

// 9. Build category choices inside modal selector
function buildCategorySelector() {
  const grid = document.getElementById('catSelectGrid');
  if (!grid) return;

  let html = '';
  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    const selectedClass = key === 'lainnya' ? 'selected' : '';
    html += `
      <div class="cat-option ${selectedClass}" data-cat="${key}" onclick="selectCategory(this)">
        <i class="fas ${cat.icon}" style="color:${cat.color}"></i>
        <span>${cat.label.replace(/^.\s?/, '')}</span>
      </div>`;
  });
  grid.innerHTML = html;
}

function selectCategory(el) {
  document.querySelectorAll('.cat-option').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
}

// 10. Search Query location lookup using Nominatim OSM
function searchLocation() {
  const inputEl = document.getElementById('searchInput');
  if (!inputEl) return;
  const query = inputEl.value.trim();
  if (!query) return;

  const btn = document.getElementById('btnSearch');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm" style="width:0.9rem; height:0.9rem; border-width:0.12em"></span>';
  }

  // Bersihkan karakter yang mungkin mengganggu dan ubah koma menjadi titik untuk desimal (jika format spasi)
  let cleanQuery = query.replace(/[^\d\.,\-\s]/g, '').trim();
  
  // Cek apakah query adalah koordinat (mendukung format dengan/tanpa koma, dan opsional parameter ke-3/zoom)
  const coordRegex = /^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)(?:[,\s]+(\d+(?:\.\d+)?))?$/;
  const match = cleanQuery.match(coordRegex);

  if (match) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    const zoomLevel = match[3] ? parseInt(match[3], 10) : 15;
    
    // Pastikan rentang koordinat valid
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-search"></i>';
      }
      
      if (searchMarker) map.removeLayer(searchMarker);
      
      searchMarker = L.marker([lat, lon], {
        icon: L.divIcon({
          html: '<i class="fas fa-search-location" style="font-size:24px; color:#2B6A4C; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.35))"></i>',
          className: 'search-icon-marker',
          iconSize: [24, 24],
          iconAnchor: [12, 24],
          popupAnchor: [0, -24]
        })
      }).addTo(map);
      
      searchMarker.bindPopup(`
        <div class="popup-title">Lokasi Koordinat</div>
        <div class="popup-coords">📍 ${lat.toFixed(6)}, ${lon.toFixed(6)}</div>
      `).openPopup();
      
      map.flyTo([lat, lon], zoomLevel, { duration: 1.5 });
      
      if (typeof showToast === 'function') {
        showToast('✅ Lokasi ditemukan (Koordinat)!', 'success');
      }
      return;
    }
  }

  fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`, {
    headers: { 'Accept-Language': 'id' }
  })
  .then(r => r.json())
  .then(data => {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-search"></i>';
    }
    
    if (data?.length > 0) {
      const lat = parseFloat(data[0].lat);
      const lon = parseFloat(data[0].lon);
      
      if (searchMarker) map.removeLayer(searchMarker);
      
      searchMarker = L.marker([lat, lon], {
        icon: L.divIcon({
          html: '<i class="fas fa-search-location" style="font-size:24px; color:#2B6A4C; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.35))"></i>',
          className: 'search-icon-marker',
          iconSize: [24, 24],
          iconAnchor: [12, 24],
          popupAnchor: [0, -24]
        })
      }).addTo(map);
      
      searchMarker.bindPopup(`
        <div class="popup-title">${escapeHtml(data[0].display_name)}</div>
        <div class="popup-coords">📍 ${lat.toFixed(6)}, ${lon.toFixed(6)}</div>
      `).openPopup();
      
      map.flyTo([lat, lon], 13, { duration: 1.5 });
      
      if (typeof showToast === 'function') {
        showToast('✅ Lokasi ditemukan!', 'success');
      }
    } else {
      if (typeof showToast === 'function') {
        showToast('❌ Lokasi tidak ditemukan.', 'warning');
      }
    }
  })
  .catch(() => {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-search"></i>';
    }
    if (typeof showToast === 'function') {
      showToast('❌ Gagal mencari lokasi. Cek koneksi.', 'danger');
    }
  });
}

// 11. CSV Export / Import Functions
function exportCsv() {
  if (!markersData.length) {
    if (typeof showToast === 'function') showToast('⚠️ Tidak ada marker untuk diexport.', 'warning');
    return;
  }
  let csv = 'Name,Latitude,Longitude,Notes,Category,CreatedAt\n';
  markersData.forEach(m => {
    csv += `"${m.name}",${m.lat},${m.lng},"${m.notes || ''}","${m.category || 'lainnya'}","${m.createdAt}"\n`;
  });
  downloadFile(csv, 'markers_export.csv', 'text/csv');
  if (typeof showToast === 'function') showToast('📄 File CSV berhasil diunduh!', 'success');
}

function exportGeoJson() {
  if (!markersData.length) {
    if (typeof showToast === 'function') showToast('⚠️ Tidak ada marker untuk diexport.', 'warning');
    return;
  }
  const gj = {
    type: 'FeatureCollection',
    features: markersData.map(m => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [m.lng, m.lat] },
      properties: { name: m.name, notes: m.notes || '', category: m.category || 'lainnya', createdAt: m.createdAt }
    }))
  };
  downloadFile(JSON.stringify(gj, null, 2), 'markers_export.geojson', 'application/json');
  if (typeof showToast === 'function') showToast('📄 File GeoJSON berhasil diunduh!', 'success');
}

function importCsv(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const lines = e.target.result.split('\n').filter(l => l.trim());
    if (lines.length < 2) {
      if (typeof showToast === 'function') showToast('❌ File CSV kosong atau tidak valid.', 'danger');
      return;
    }
    let imported = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCSVLine(lines[i]);
      if (cols.length < 3) continue;
      const lat = parseFloat(cols[1]);
      const lng = parseFloat(cols[2]);
      if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
      
      const name = cols[0] || 'Marker Import ' + i;
      const notes = cols[3] || '';
      const category = (cols[4] && CATEGORIES[cols[4]]) ? cols[4] : 'lainnya';
      
      const obj = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5) + i,
        name,
        notes,
        category,
        color: CATEGORIES[category].color,
        lat,
        lng,
        createdAt: new Date().toISOString()
      };
      
      markersData.push(obj);
      addMarkerToMap(obj, false);
      imported++;
    }
    
    if (imported > 0) {
      saveMarkers();
      refreshAll();
      if (typeof initGlobeMarkers === 'function') initGlobeMarkers();
      if (typeof showToast === 'function') showToast(`✅ Berhasil import ${imported} marker dari CSV.`, 'success');
    } else {
      if (typeof showToast === 'function') showToast('❌ Tidak ada data valid dalam CSV.', 'danger');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let ch of line) {
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function downloadCsvTemplate() {
  const csv = 'name,lat,lng,notes,category\nMonas,-6.1754,106.8272,Monumen Nasional Jakarta,wisata\nUI Depok,-6.3615,106.8313,Universitas Indonesia,kampus\nRS Cipto,-6.1971,106.8456,Rumah Sakit Umum,kesehatan\n';
  downloadFile(csv, 'template_marker.csv', 'text/csv');
  if (typeof showToast === 'function') showToast('📥 Template CSV berhasil diunduh.', 'info');
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
