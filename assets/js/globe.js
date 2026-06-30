// ╔══════════════════════════════════════════╗
// ║  THREE.JS 3D EARTH GLOBE NAVIGATOR       ║
// ║  Theme: PlainGIS Timber (Forest Theme)   ║
// ╚══════════════════════════════════════════╝

function initGlobe() {
  if (typeof THREE === 'undefined') {
    console.warn('Three.js library is not loaded');
    return;
  }

  const canvas = document.getElementById('globe-canvas');
  if (!canvas) return;
  
  const container = canvas.parentElement;
  const w = container.clientWidth;
  const h = container.clientHeight;

  globeScene = new THREE.Scene();
  
  // Perspective camera
  globeCamera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  globeCamera.position.z = 2.8;

  globeRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  globeRenderer.setSize(w, h);
  globeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  globeGroup = new THREE.Group();
  globeMarkerGroup = new THREE.Group();

  // 1. Earth Sphere
  const earthGeo = new THREE.SphereGeometry(1, 32, 32);
  const earthMat = new THREE.MeshPhongMaterial({
    color: 0x1E3B2D, // Deep forest green
    shininess: 25,
    transparent: true,
    opacity: 0.9
  });
  const earth = new THREE.Mesh(earthGeo, earthMat);
  globeGroup.add(earth);

  // 2. Technical grid wireframe (emerald green)
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x10B981,
    wireframe: true,
    transparent: true,
    opacity: 0.1
  });
  const wire = new THREE.Mesh(earthGeo, wireMat);
  globeGroup.add(wire);

  // 3. Atmosphere glow (soft mint)
  const atmosGeo = new THREE.SphereGeometry(1.06, 32, 32);
  const atmosMat = new THREE.MeshBasicMaterial({
    color: 0x34D399,
    transparent: true,
    opacity: 0.05,
    side: THREE.BackSide
  });
  globeGroup.add(new THREE.Mesh(atmosGeo, atmosMat));

  // Add marker group
  globeGroup.add(globeMarkerGroup);
  globeScene.add(globeGroup);

  // 4. Lighting
  globeScene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.95);
  dirLight.position.set(5, 3, 5);
  globeScene.add(dirLight);

  // Mouse Drag navigation and click Raycasting parameters
  let globeWasDragging = false;
  let globeDragThreshold = 5;
  let globeMouseDownPos = { x: 0, y: 0 };

  canvas.addEventListener('mousedown', e => {
    globeMouseDown = true;
    globeWasDragging = false;
    globeMouseDownPos = { x: e.clientX, y: e.clientY };
    globePrevMouse = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('mousemove', e => {
    if (globeMouseDown) {
      const dx = e.clientX - globePrevMouse.x;
      const dy = e.clientY - globePrevMouse.y;
      
      // Rotate earth group based on drag
      globeGroup.rotation.y += dx * 0.008;
      globeGroup.rotation.x += dy * 0.005;
      
      globePrevMouse = { x: e.clientX, y: e.clientY };

      if (Math.abs(e.clientX - globeMouseDownPos.x) > globeDragThreshold ||
          Math.abs(e.clientY - globeMouseDownPos.y) > globeDragThreshold) {
        globeWasDragging = true;
      }
    }

    // Raycast hover detection
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), globeCamera);
    const intersects = raycaster.intersectObjects(globeMarkerGroup.children);

    if (intersects.length > 0) {
      canvas.style.cursor = 'pointer';
      canvas.title = intersects[0].object.userData.name || 'Marker';
    } else {
      canvas.style.cursor = globeMouseDown ? 'grabbing' : 'grab';
      canvas.removeAttribute('title');
    }
  });

  canvas.addEventListener('mouseup', e => {
    globeMouseDown = false;
    
    // Zoom to marker on click (if not dragging)
    if (!globeWasDragging) {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(x, y), globeCamera);
      const intersects = raycaster.intersectObjects(globeMarkerGroup.children);

      if (intersects.length > 0) {
        const clickedMesh = intersects[0].object;
        const markerId = clickedMesh.userData.id;
        if (markerId && typeof flyToMarker === 'function') {
          flyToMarker(markerId);
          if (typeof showToast === 'function') {
            showToast(`🎯 Globe: Terbang ke "${clickedMesh.userData.name}"`, 'success');
          }
        }
      }
    }
  });

  // Load existing markers onto Globe
  initGlobeMarkers();

  // Animation Loop
  function animateGlobe() {
    requestAnimationFrame(animateGlobe);
    if (!globeMouseDown) {
      globeGroup.rotation.y += 0.002; // Slow auto-rotation
    }
    globeRenderer.render(globeScene, globeCamera);
  }
  animateGlobe();

  // Handle Resize
  window.addEventListener('resize', () => {
    const nw = container.clientWidth;
    const nh = container.clientHeight;
    if (nw > 0 && nh > 0) {
      globeCamera.aspect = nw / nh;
      globeCamera.updateProjectionMatrix();
      globeRenderer.setSize(nw, nh);
    }
  });
}

// Convert Geographical latitude/longitude to 3D Cartesian coordinates
function latLngToSphere(lat, lng, radius) {
  const latR = lat * Math.PI / 180;
  const lngR = lng * Math.PI / 180;
  return new THREE.Vector3(
    Math.cos(latR) * Math.sin(lngR) * radius,
    Math.sin(latR) * radius,
    Math.cos(latR) * Math.cos(lngR) * radius
  );
}

// Add marker dot on Globe
function addGlobeMarker(obj) {
  if (!globeMarkerGroup) return;
  const pos = latLngToSphere(obj.lat, obj.lng, 1.02);
  const dotGeo = new THREE.SphereGeometry(0.035, 8, 8);
  
  // Use category color or default accent color
  const dotMat = new THREE.MeshBasicMaterial({ 
    color: obj.color || '#10B981',
    transparent: true,
    opacity: 0.95
  });
  
  const dot = new THREE.Mesh(dotGeo, dotMat);
  dot.position.copy(pos);
  dot.userData = { id: obj.id, name: obj.name };
  globeMarkerGroup.add(dot);
}

// Refresh all markers on Globe
function initGlobeMarkers() {
  if (!globeMarkerGroup) return;
  while (globeMarkerGroup.children.length) {
    globeMarkerGroup.remove(globeMarkerGroup.children[0]);
  }
  markersData.forEach(m => addGlobeMarker(m));
}
