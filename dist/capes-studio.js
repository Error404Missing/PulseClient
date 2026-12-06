/* PulseClient Capes Studio — 3D live preview, custom PNG upload & cloud cape sync */
(() => {
  const BUILTIN_CAPES = [
    { name: 'Crimson Core', file: 'crimson_core.png' },
    { name: 'Void Amethyst', file: 'void_amethyst.png' },
    { name: 'Midnight Cobalt', file: 'midnight_cobalt.png' },
    { name: 'Carbon Gold', file: 'carbon_gold.png' },
    { name: 'Obsidian Silver', file: 'obsidian_silver.png' },
    { name: 'Green Even', file: 'green_even.png' },
    { name: 'Birthday Cake', file: 'birthday_cake.png' },
    { name: 'Iron Golem', file: 'iron_golem.png' },
    { name: 'Minecon 2013', file: 'minecon_2013.png' },
    { name: 'Mojang Classic', file: 'mojang_classic.png' },
    { name: 'Kegos Wama', file: 'kegos_wama.png' },
    { name: 'Afrikeli Bariga', file: 'afrikeli_bariga.png' },
    { name: 'Perto Ylerto', file: 'perto_ylerto.png' },
    { name: 'Kego Da Rexona', file: 'kego_da_rexona.png' },
    { name: 'Sanis Kluchebi', file: 'sanis_kluchebi.png' },
    { name: 'Dzroxa DJ', file: 'dzroxa_dj.png' },
    { name: 'Kegos Malamo', file: 'kegos_malamo.png' },
    { name: 'Lurji Kombosto', file: 'lurji_kombosto.png' },
    { name: 'Sveli Sani', file: 'sveli_sani.png' }
  ];

  const DEFAULT_SKIN_URL = 'assets/skins/Error404Missing.png';

  const state = {
    viewer: null,
    customCapes: [],
    equippedToken: '',
    previewLabel: 'None',
    pendingPngBase64: '',
    pendingSizeLabel: '',
    autoRotate: true,
    walking: true,
    elytra: false,
    loadedOnce: false,
    busy: false
  };

  function getMyDiscordId() {
    if (typeof currentUser !== 'undefined' && currentUser) {
      const m = currentUser.user_metadata || {};
      return String(currentUser.discord_id || m.provider_id || m.sub || currentUser.id || '').trim();
    }
    return '';
  }

  function isAdminUser() {
    return typeof isAdmin === 'function' && isAdmin();
  }

  function toast(msg, kind = 'info') {
    if (typeof showBanner === 'function') {
      showBanner(msg, kind);
    }
  }

  function compactKey(s) {
    return String(s || '').toLowerCase().replace(/[\s_-]+/g, '').trim();
  }

  function formatEquippedLabel(token) {
    if (!token || token.toLowerCase() === 'none') return 'None (No Cape)';
    if (token.startsWith('custom:')) {
      const parts = token.split(':');
      const slug = parts[1] || '';
      const found = state.customCapes.find((c) => c.slug === slug);
      return found ? `${found.name} (Custom)` : `Custom: ${slug}`;
    }
    const b = BUILTIN_CAPES.find((x) => compactKey(x.name) === compactKey(token));
    return b ? `${b.name} (Built-in)` : token;
  }

  function resolveTextureUrlFromToken(token) {
    if (!token || token.toLowerCase() === 'none') return null;
    if (token.startsWith('custom:')) {
      const parts = token.split(':');
      const slug = parts[1] || '';
      const sha8 = parts[2] || '';
      const found = state.customCapes.find((c) => c.slug === slug);
      if (found && found.preview_url) return found.preview_url;
      if (slug) return `https://api.pulseclient.xyz/client/cape-tex/${encodeURIComponent(slug)}${sha8 ? '?v=' + encodeURIComponent(sha8) : ''}`;
      return null;
    }
    const b = BUILTIN_CAPES.find((x) => compactKey(x.name) === compactKey(token));
    return b ? `assets/capes/${b.file}` : null;
  }

  function ensureViewer() {
    if (state.viewer) return state.viewer;
    const canvas = document.getElementById('capes-3d-canvas');
    if (!canvas || !window.skinview3d || !window.skinview3d.SkinViewer) return null;

    const savedSkin = (localStorage.getItem('pulse_cape_preview_skin') || '').trim();
    const skinUrl = savedSkin ? `https://minotar.net/skin/${encodeURIComponent(savedSkin)}` : DEFAULT_SKIN_URL;

    const viewer = new window.skinview3d.SkinViewer({
      canvas,
      width: canvas.clientWidth || 320,
      height: 360,
      skin: skinUrl
    });
    viewer.fov = 60;
    viewer.zoom = 0.85;
    viewer.autoRotate = state.autoRotate;
    viewer.autoRotateSpeed = 0.45;
    viewer.animation = state.walking
      ? new window.skinview3d.WalkingAnimation()
      : new window.skinview3d.IdleAnimation();
    viewer.animation.speed = 0.65;
    if (viewer.playerObject) {
      viewer.playerObject.rotation.y = Math.PI + 0.38;
    }

    const skinInput = document.getElementById('capes-skin-username');
    if (skinInput && savedSkin && !skinInput.value) {
      skinInput.value = savedSkin;
    }

    if (savedSkin) {
      viewer.loadSkin(skinUrl).catch(() => viewer.loadSkin(DEFAULT_SKIN_URL));
    }

    state.viewer = viewer;
    return viewer;
  }

  async function setPreviewCape(url, label) {
    const viewer = ensureViewer();
    const capEl = document.getElementById('capes-preview-caption');
    state.previewLabel = label || 'None';
    if (capEl) capEl.textContent = `Preview: ${state.previewLabel}`;
    if (!viewer) return;
    try {
      if (!url) {
        viewer.resetCape();
      } else {
        await viewer.loadCape(url, {
          backEquipment: state.elytra ? 'elytra' : 'cape'
        });
      }
    } catch (e) {
      console.warn('[CapesStudio] Preview load failed:', e);
    }
  }

  function drawCapeFrontCanvas(canvas, imgUrl) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const w = img.naturalWidth || 64;
        const h = img.naturalHeight || 32;
        if (w >= 2 * h - 1 && w <= 2 * h + 1) {
          const sx = Math.max(0, Math.round(w / 64));
          const sy = Math.max(0, Math.round(h / 32));
          const sw = Math.max(1, Math.round((w * 10) / 64));
          const sh = Math.max(1, Math.round((h * 16) / 32));
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        } else {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
      } catch (err) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    img.src = imgUrl;
  }

  function normalizePngFileToCapeBase64(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('No file selected.'));
      if (file.size > 4 * 1024 * 1024) {
        return reject(new Error('Image file is larger than 4 MB.'));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file. Please select a PNG cape texture.'));
        img.onload = () => {
          const sw = img.naturalWidth;
          const sh = img.naturalHeight;
          if (!sw || !sh) return reject(new Error('Empty image dimensions.'));

          // Preserve standard MC 2:1 pixel ratios (64x32, 128x64, 256x128, 512x256)
          let tw = sw;
          let th = sh;
          const exact2to1 = sw === sh * 2;
          if (!exact2to1 || sw > 512 || sw < 64) {
            if (sw >= 256) {
              tw = 256;
              th = 128;
            } else if (sw >= 128) {
              tw = 128;
              th = 64;
            } else {
              tw = 64;
              th = 32;
            }
          }

          let dataUrl = '';
          const candidates = exact2to1
            ? [[tw, th], [256, 128], [128, 64], [64, 32]]
            : [[tw, th], [128, 64], [64, 32]];
          for (const [cw, ch] of candidates) {
            if (cw > tw || ch > th) continue;
            const off = document.createElement('canvas');
            off.width = cw;
            off.height = ch;
            const octx = off.getContext('2d');
            octx.imageSmoothingEnabled = !exact2to1;
            octx.clearRect(0, 0, cw, ch);
            if (exact2to1) {
              octx.drawImage(img, 0, 0, cw, ch);
            } else {
              const frontX = Math.round(cw / 64);
              const frontY = Math.round(ch / 32);
              const faceW = Math.round((cw * 10) / 64);
              const faceH = Math.round((ch * 16) / 32);
              const backX = Math.round((cw * 12) / 64);
              octx.fillStyle = '#12131d';
              octx.fillRect(0, 0, Math.round((cw * 22) / 64), Math.round((ch * 17) / 32));
              octx.drawImage(img, 0, 0, sw, sh, frontX, frontY, faceW, faceH);
              octx.drawImage(img, 0, 0, sw, sh, backX, frontY, faceW, faceH);
            }
            const url = off.toDataURL('image/png');
            tw = cw;
            th = ch;
            dataUrl = url;
            if (url.length <= 340000) break;
          }
          resolve({
            dataUrl,
            width: tw,
            height: th,
            wasNormalized: !exact2to1 || sw !== tw
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderEquippedHeader() {
    const valEl = document.getElementById('capes-equipped-value');
    if (valEl) {
      valEl.textContent = formatEquippedLabel(state.equippedToken);
    }
    const pubWrap = document.getElementById('cape-upload-public-wrap');
    if (pubWrap) {
      pubWrap.classList.toggle('hidden', !isAdminUser());
    }
  }

  function renderCustomGrid() {
    const grid = document.getElementById('capes-custom-grid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!state.customCapes.length) {
      const empty = document.createElement('div');
      empty.className = 'capes-empty';
      empty.textContent = 'No custom capes uploaded yet. Upload a PNG above to get started!';
      grid.appendChild(empty);
      return;
    }

    const myId = getMyDiscordId();
    const admin = isAdminUser();

    for (const c of state.customCapes) {
      const isEquipped = compactKey(state.equippedToken) === compactKey(c.token);
      const isMine = myId && String(c.owner_discord_id || '') === myId;
      const canEdit = admin || isMine;

      const card = document.createElement('div');
      card.className = 'cape-card' + (isEquipped ? ' is-equipped' : '');

      const thumb = document.createElement('div');
      thumb.className = 'cape-card-thumb';
      thumb.title = 'Click to preview on 3D model';
      const cv = document.createElement('canvas');
      cv.width = 60;
      cv.height = 96;
      drawCapeFrontCanvas(cv, c.preview_url);
      thumb.appendChild(cv);
      thumb.addEventListener('click', () => setPreviewCape(c.preview_url, c.name));

      const title = document.createElement('div');
      title.className = 'cape-card-title';
      title.textContent = c.name;

      const meta = document.createElement('div');
      meta.className = 'cape-card-meta';
      const author = document.createElement('span');
      author.textContent = '@' + (c.owner_username || 'User');
      const badge = document.createElement('span');
      badge.className = 'cape-badge ' + (c.is_public ? 'is-public' : 'is-private');
      badge.textContent = c.is_public ? 'Public' : 'Private';
      meta.append(author, badge);

      const btns = document.createElement('div');
      btns.className = 'cape-card-btns';

      const equipBtn = document.createElement('button');
      equipBtn.type = 'button';
      equipBtn.className = 'cape-btn cape-btn-equip' + (isEquipped ? ' is-equipped' : '');
      equipBtn.textContent = isEquipped ? 'Equipped' : 'Equip';
      equipBtn.addEventListener('click', () => equipCape(c.token, c.name, c.preview_url));
      btns.appendChild(equipBtn);

      if (admin) {
        const pubBtn = document.createElement('button');
        pubBtn.type = 'button';
        pubBtn.className = 'cape-btn cape-btn-icon';
        pubBtn.title = c.is_public ? 'Make Private' : 'Make Public';
        pubBtn.textContent = c.is_public ? 'Lock' : 'Pub';
        pubBtn.addEventListener('click', () => toggleCapePublic(c));
        btns.appendChild(pubBtn);
      }

      if (canEdit) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'cape-btn cape-btn-icon cape-btn-danger';
        delBtn.title = 'Delete custom cape';
        delBtn.textContent = 'Del';
        delBtn.addEventListener('click', () => deleteCustomCape(c));
        btns.appendChild(delBtn);
      }

      card.append(thumb, title, meta, btns);
      grid.appendChild(card);
    }
  }

  function renderBuiltinGrid() {
    const grid = document.getElementById('capes-builtin-grid');
    if (!grid) return;
    grid.innerHTML = '';

    for (const b of BUILTIN_CAPES) {
      const texUrl = `assets/capes/${b.file}`;
      const isEquipped = !state.equippedToken.startsWith('custom:')
        && compactKey(state.equippedToken) === compactKey(b.name);

      const card = document.createElement('div');
      card.className = 'cape-card' + (isEquipped ? ' is-equipped' : '');

      const thumb = document.createElement('div');
      thumb.className = 'cape-card-thumb';
      const cv = document.createElement('canvas');
      cv.width = 60;
      cv.height = 96;
      drawCapeFrontCanvas(cv, texUrl);
      thumb.appendChild(cv);
      thumb.addEventListener('click', () => setPreviewCape(texUrl, b.name));

      const title = document.createElement('div');
      title.className = 'cape-card-title';
      title.textContent = b.name;

      const btns = document.createElement('div');
      btns.className = 'cape-card-btns';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'cape-btn';
      prevBtn.textContent = 'Preview';
      prevBtn.addEventListener('click', () => setPreviewCape(texUrl, b.name));

      const eqBtn = document.createElement('button');
      eqBtn.type = 'button';
      eqBtn.className = 'cape-btn cape-btn-equip' + (isEquipped ? ' is-equipped' : '');
      eqBtn.textContent = isEquipped ? 'Equipped' : 'Equip';
      eqBtn.addEventListener('click', () => equipCape(b.name, b.name, texUrl));

      btns.append(prevBtn, eqBtn);
      card.append(thumb, title, btns);
      grid.appendChild(card);
    }
  }

  async function loadCapesList() {
    if (typeof pulseApiFetch !== 'function') return;
    try {
      const res = await pulseApiFetch('/capes', { timeout: 10000 });
      const data = await res.json();
      if (!res.ok || data.status !== 'success') {
        throw new Error(data.message || `HTTP ${res.status}`);
      }
      state.customCapes = Array.isArray(data.capes) ? data.capes : [];
      state.equippedToken = String(data.equipped_cape || '').trim();
      renderEquippedHeader();
      renderCustomGrid();
      renderBuiltinGrid();

      if (!state.loadedOnce) {
        state.loadedOnce = true;
        const eqUrl = resolveTextureUrlFromToken(state.equippedToken);
        if (eqUrl) {
          setPreviewCape(eqUrl, formatEquippedLabel(state.equippedToken));
        } else {
          setPreviewCape('assets/capes/crimson_core.png', 'Crimson Core');
        }
      }
    } catch (err) {
      console.warn('[CapesStudio] loadCapesList error:', err);
    }
  }

  async function equipCape(token, label, previewUrl) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await pulseApiFetch('/capes/equip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cape: token || 'None' }),
        timeout: 10000
      });
      const data = await res.json();
      if (!res.ok || data.status !== 'success') {
        throw new Error(data.message || `Failed to equip (${res.status})`);
      }
      state.equippedToken = String(data.equipped_cape || '').trim();
      renderEquippedHeader();
      renderCustomGrid();
      renderBuiltinGrid();
      await setPreviewCape(previewUrl, label);
      toast(
        state.equippedToken
          ? `Equipped "${label}"! Syncs live to Minecraft within 5 seconds.`
          : 'Cape unequipped.',
        'success'
      );
    } catch (err) {
      toast('Could not equip cape: ' + err.message, 'error');
    } finally {
      state.busy = false;
    }
  }

  async function toggleCapePublic(cape) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await pulseApiFetch(`/capes/${encodeURIComponent(cape.slug)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_public: !cape.is_public }),
        timeout: 10000
      });
      const data = await res.json();
      if (!res.ok || data.status !== 'success') {
        throw new Error(data.message || 'Update failed');
      }
      await loadCapesList();
      toast(`"${cape.name}" is now ${!cape.is_public ? 'Public' : 'Private'}.`, 'success');
    } catch (err) {
      toast('Failed updating visibility: ' + err.message, 'error');
    } finally {
      state.busy = false;
    }
  }

  async function deleteCustomCape(cape) {
    if (state.busy) return;
    if (!window.confirm(`Delete custom cape "${cape.name}"?`)) return;
    state.busy = true;
    try {
      const res = await pulseApiFetch(`/capes/${encodeURIComponent(cape.slug)}`, {
        method: 'DELETE',
        timeout: 10000
      });
      const data = await res.json();
      if (!res.ok || data.status !== 'success') {
        throw new Error(data.message || 'Delete failed');
      }
      await loadCapesList();
      toast(`Deleted custom cape "${cape.name}".`, 'info');
    } catch (err) {
      toast('Failed to delete cape: ' + err.message, 'error');
    } finally {
      state.busy = false;
    }
  }

  async function handleFileSelection(file) {
    const statusEl = document.getElementById('cape-upload-file-status');
    const nameInput = document.getElementById('cape-upload-name');
    try {
      const norm = await normalizePngFileToCapeBase64(file);
      state.pendingPngBase64 = norm.dataUrl;
      state.pendingSizeLabel = `${norm.width}x${norm.height}`;
      if (statusEl) {
        statusEl.textContent = norm.wasNormalized
          ? `${file.name} -> formatted to ${norm.width}x${norm.height} cape UV`
          : `${file.name} (${norm.width}x${norm.height} PNG ready)`;
      }
      if (nameInput && !nameInput.value.trim()) {
        nameInput.value = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 32);
      }
      await setPreviewCape(norm.dataUrl, nameInput?.value.trim() || file.name);
    } catch (err) {
      state.pendingPngBase64 = '';
      if (statusEl) statusEl.textContent = err.message;
      toast(err.message, 'error');
    }
  }

  async function handleUploadAndEquip(andEquip) {
    if (state.busy) return;
    const nameEl = document.getElementById('cape-upload-name');
    const pubEl = document.getElementById('cape-upload-public');
    const name = String(nameEl ? nameEl.value : '').trim();
    if (name.length < 2) {
      toast('Please enter a cape name (at least 2 characters).', 'error');
      return;
    }
    if (!state.pendingPngBase64) {
      toast('Please select a PNG file first.', 'error');
      return;
    }
    state.busy = true;
    try {
      const payload = {
        name,
        png_base64: state.pendingPngBase64,
        is_public: isAdminUser() && Boolean(pubEl && pubEl.checked)
      };
      const res = await pulseApiFetch('/capes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        timeout: 12000
      });
      const data = await res.json();
      if (!res.ok || data.status !== 'success' || !data.cape) {
        throw new Error(data.message || `Upload failed (${res.status})`);
      }
      state.pendingPngBase64 = '';
      if (nameEl) nameEl.value = '';
      const statusEl = document.getElementById('cape-upload-file-status');
      if (statusEl) statusEl.textContent = 'PNG (2:1 up to 512x256, or any artwork auto-fitted)';

      if (andEquip) {
        state.busy = false;
        await equipCape(data.cape.token, data.cape.name, data.cape.preview_url);
        await loadCapesList();
      } else {
        await loadCapesList();
        toast(`Uploaded "${data.cape.name}"!`, 'success');
      }
    } catch (err) {
      toast('Upload error: ' + err.message, 'error');
    } finally {
      state.busy = false;
    }
  }

  function wireDomHandlers() {
    const pane = document.getElementById('tab-content-capes');
    if (!pane || pane.dataset.capesWired === '1') return;
    pane.dataset.capesWired = '1';

    const rotBtn = document.getElementById('capes-toggle-rotate');
    const walkBtn = document.getElementById('capes-toggle-walk');
    const elyBtn = document.getElementById('capes-toggle-elytra');
    const skinBtn = document.getElementById('capes-skin-apply');
    const skinInput = document.getElementById('capes-skin-username');
    const unequipBtn = document.getElementById('capes-unequip-btn');
    const fileInput = document.getElementById('cape-upload-file');
    const dropzone = document.getElementById('cape-upload-dropzone');
    const uploadBtn = document.getElementById('cape-upload-only-btn');
    const uploadEquipBtn = document.getElementById('cape-upload-equip-btn');

    rotBtn?.addEventListener('click', () => {
      state.autoRotate = !state.autoRotate;
      rotBtn.classList.toggle('is-on', state.autoRotate);
      const v = ensureViewer();
      if (v) v.autoRotate = state.autoRotate;
    });

    walkBtn?.addEventListener('click', () => {
      state.walking = !state.walking;
      walkBtn.classList.toggle('is-on', state.walking);
      walkBtn.textContent = state.walking ? 'Walk' : 'Idle';
      const v = ensureViewer();
      if (v && window.skinview3d) {
        v.animation = state.walking
          ? new window.skinview3d.WalkingAnimation()
          : new window.skinview3d.IdleAnimation();
        v.animation.speed = 0.65;
      }
    });

    elyBtn?.addEventListener('click', () => {
      state.elytra = !state.elytra;
      elyBtn.classList.toggle('is-on', state.elytra);
      const v = ensureViewer();
      if (v && v.playerObject) {
        v.playerObject.backEquipment = state.elytra ? 'elytra' : 'cape';
      }
    });

    const applySkin = () => {
      const uname = String(skinInput ? skinInput.value : '').trim().replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16);
      const v = ensureViewer();
      if (!v) return;
      if (!uname) {
        localStorage.removeItem('pulse_cape_preview_skin');
        v.loadSkin(DEFAULT_SKIN_URL);
        return;
      }
      localStorage.setItem('pulse_cape_preview_skin', uname);
      v.loadSkin(`https://minotar.net/skin/${encodeURIComponent(uname)}`).catch(() => {
        toast(`Could not load skin for "${uname}"`, 'error');
        v.loadSkin(DEFAULT_SKIN_URL);
      });
    };
    skinBtn?.addEventListener('click', applySkin);
    skinInput?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') applySkin();
    });

    unequipBtn?.addEventListener('click', () => equipCape('None', 'None', null));

    dropzone?.addEventListener('click', () => fileInput?.click());
    dropzone?.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone?.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropzone.classList.remove('is-dragover');
      const f = ev.dataTransfer?.files?.[0];
      if (f) handleFileSelection(f);
    });
    fileInput?.addEventListener('change', () => {
      const f = fileInput.files?.[0];
      if (f) handleFileSelection(f);
    });

    uploadBtn?.addEventListener('click', () => handleUploadAndEquip(false));
    uploadEquipBtn?.addEventListener('click', () => handleUploadAndEquip(true));
  }

  window.refreshCapesStudio = function refreshCapesStudio() {
    wireDomHandlers();
    ensureViewer();
    renderBuiltinGrid();
    renderEquippedHeader();
    loadCapesList();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      const pane = document.getElementById('tab-content-capes');
      if (pane && !pane.classList.contains('hidden')) {
        window.refreshCapesStudio();
      }
    });
  } else {
    const pane = document.getElementById('tab-content-capes');
    if (pane && !pane.classList.contains('hidden')) {
      window.refreshCapesStudio();
    }
  }
})();
