(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);

  const CUSTOM = 'custom';

  const state = {
    message: 0,
    font: Flowers.FONTS[0].id,
    bouquet: Flowers.PRESETS[0].id,
    fullness: 1,
    music: 'none',
    seed: newSeed(),
  };

  const fromInput = $('#from');
  const toInput = $('#to');
  const customInput = $('#custom');
  const result = $('#result');

  function newSeed() {
    return Math.floor(Math.random() * 1e9);
  }

  // ---------- fontlar ----------

  function renderFonts() {
    const box = $('#fonts');
    Flowers.FONTS.forEach((fn) => {
      const label = document.createElement('label');
      label.className = 'option font-card';
      label.innerHTML = '<input type="radio" name="font"><span class="font-sample">Seni çok seviyorum</span><small class="font-name"></small>';
      const input = label.querySelector('input');
      input.value = fn.id;
      input.checked = fn.id === state.font;
      label.querySelector('.font-sample').style.fontFamily = fn.css;
      label.querySelector('.font-name').textContent = fn.name;
      box.appendChild(label);
    });
    box.addEventListener('change', (e) => {
      state.font = e.target.value;
      invalidate();
    });
  }

  // ---------- müzik ----------

  let previewTimer = null;

  function renderMusic() {
    const box = $('#music');
    FlowerMusic.TRACKS.forEach((tr) => {
      const label = document.createElement('label');
      label.className = 'chip';
      label.innerHTML = '<input type="radio" name="music"><span></span>';
      const input = label.querySelector('input');
      input.value = tr.id;
      input.checked = tr.id === state.music;
      label.querySelector('span').textContent = tr.name;
      box.appendChild(label);
    });
    box.addEventListener('change', (e) => {
      state.music = e.target.value;
      clearTimeout(previewTimer);
      if (state.music === 'none') {
        FlowerMusic.stop();
      } else {
        FlowerMusic.start(state.music);
        previewTimer = setTimeout(() => FlowerMusic.stop(), 6000);
      }
      invalidate();
    });
  }

  // ---------- mesajlar ----------

  const messageTexts = [];

  function renderMessages() {
    const box = $('#messages');
    Flowers.TEMPLATES.forEach((tpl, i) => {
      const label = document.createElement('label');
      label.className = 'option msg-option';
      label.innerHTML = '<input type="radio" name="msg"><span class="text"></span>';
      const input = label.querySelector('input');
      input.value = i;
      input.checked = i === state.message;
      messageTexts.push({ tpl, span: label.querySelector('.text') });
      box.appendChild(label);
    });

    const label = document.createElement('label');
    label.className = 'option msg-option';
    label.innerHTML = '<input type="radio" name="msg" value="custom"><span class="text">✍️ Kendi mesajımı yazmak istiyorum</span>';
    box.appendChild(label);

    box.addEventListener('change', (e) => {
      const v = e.target.value;
      state.message = v === CUSTOM ? CUSTOM : Number(v);
      customInput.classList.toggle('hidden', state.message !== CUSTOM);
      if (state.message === CUSTOM) customInput.focus();
      invalidate();
    });
    updateMessageTexts();
  }

  function updateMessageTexts() {
    const name = fromInput.value.trim() || 'Adın';
    messageTexts.forEach(({ tpl, span }) => (span.textContent = Flowers.fillTemplate(tpl, name)));
  }

  // ---------- buketler ----------

  function renderBouquets() {
    const box = $('#bouquets');
    box.innerHTML = '';
    Flowers.PRESETS.forEach((p) => {
      const label = document.createElement('label');
      label.className = 'option bouquet-option';
      label.innerHTML = '<input type="radio" name="bouquet"><div class="preview"></div><strong></strong><small></small>';
      const input = label.querySelector('input');
      input.value = p.id;
      input.checked = p.id === state.bouquet;
      label.querySelector('strong').textContent = p.name;
      label.querySelector('small').textContent = p.desc;
      const preview = label.querySelector('.preview');
      preview.style.background = `linear-gradient(160deg, ${p.bg[0]}, ${p.bg[1]})`;
      Flowers.render(preview, p, { seed: state.seed, fullness: state.fullness, animate: false });
      box.appendChild(label);
    });
  }

  $('#bouquets').addEventListener('change', (e) => {
    state.bouquet = e.target.value;
    invalidate();
  });

  $('#fullness').addEventListener('change', (e) => {
    state.fullness = Number(e.target.value) || 1;
    renderBouquets();
    invalidate();
  });

  $('#reshuffle').addEventListener('click', () => {
    state.seed = newSeed();
    renderBouquets();
    invalidate();
  });

  // ---------- link ----------

  function invalidate() {
    result.classList.add('hidden');
    $('#error').textContent = '';
  }

  function buildLink() {
    const from = fromInput.value.trim();
    const to = toInput.value.trim();
    const custom = state.message === CUSTOM;
    const data = {
      f: from,
      t: to,
      b: state.bouquet,
      s: state.seed,
      d: state.fullness,
      fn: state.font,
      mu: state.music,
    };
    if (custom) {
      data.c = 1;
      data.m = customInput.value.trim();
    } else {
      data.ti = state.message;
    }
    return new URL('gift.html', location.href).href + '#' + Flowers.encode(data);
  }

  $('#form').addEventListener('submit', (e) => {
    e.preventDefault();
    const error = $('#error');
    if (!fromInput.value.trim()) {
      error.textContent = 'Lütfen adını yaz.';
      fromInput.focus();
      return;
    }
    if (state.message === CUSTOM && !customInput.value.trim()) {
      error.textContent = 'Lütfen mesajını yaz ya da hazır mesajlardan birini seç.';
      customInput.focus();
      return;
    }
    error.textContent = '';

    const url = buildLink();
    const to = toInput.value.trim();
    const shareText = `${to ? to + ', s' : 'S'}ana bir çiçek var 💐`;

    $('#link').value = url;
    $('#preview').href = url;
    $('#whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(`${shareText} ${url}`);

    const shareBtn = $('#share');
    if (navigator.share) {
      shareBtn.classList.remove('hidden');
      shareBtn.onclick = () => navigator.share({ title: 'Çiçek Gönder', text: shareText, url }).catch(() => {});
    }

    result.classList.remove('hidden');
    result.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('#copy').addEventListener('click', async () => {
    const input = $('#link');
    const btn = $('#copy');
    try {
      await navigator.clipboard.writeText(input.value);
    } catch {
      input.select();
      document.execCommand('copy');
    }
    btn.textContent = 'Kopyalandı ✓';
    setTimeout(() => (btn.textContent = 'Kopyala'), 1800);
  });

  fromInput.addEventListener('input', () => {
    updateMessageTexts();
    invalidate();
  });
  toInput.addEventListener('input', invalidate);
  customInput.addEventListener('input', invalidate);

  renderFonts();
  renderMessages();
  renderBouquets();
  renderMusic();
})();
