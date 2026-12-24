(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const WORD_DELAY = 0.09;

  let data = null;
  try {
    data = Flowers.decode(location.hash.slice(1));
  } catch {
    data = null;
  }

  if (!data || !data.m) {
    $('#intro').classList.add('hidden');
    $('#msg').textContent = 'Bu link geçersiz ya da eksik görünüyor. 🥀';
    $('#share-box').classList.add('hidden');
    $('#replay').classList.add('hidden');
    $('#actions').classList.add('visible');
    return;
  }

  const preset = Flowers.getPreset(data.b) || Flowers.PRESETS[0];
  const font = Flowers.FONTS.find((fn) => fn.id === data.fn) || Flowers.FONTS[0];
  const hasMusic = data.mu && data.mu !== 'none' && window.FlowerMusic;

  document.body.style.background = `linear-gradient(170deg, ${preset.bg[0]}, ${preset.bg[1]})`;
  document.documentElement.style.setProperty('--msg-font', font.css);
  if (data.f) {
    document.title = `${data.f} sana çiçek gönderdi 💐`;
    $('#intro-from').textContent = `${data.f} tarafından 💐`;
  }

  // ---------- mesaj ----------

  function showMessage() {
    if (data.t) $('#dear').textContent = `Sevgili ${data.t},`;
    const msg = $('#msg');
    const words = data.m.split(/\s+/);
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = w;
      span.style.animationDelay = (0.4 + i * WORD_DELAY).toFixed(2) + 's';
      msg.appendChild(span);
      msg.appendChild(document.createTextNode(' '));
    });
    const messageTime = 0.4 + words.length * WORD_DELAY;
    if (data.c && data.f) {
      const sign = $('#sign');
      sign.textContent = `— ${data.f}`;
      sign.style.animationDelay = messageTime.toFixed(2) + 's';
    }
    return messageTime;
  }

  // ---------- buket ----------

  const stage = $('#stage');
  const actions = $('#actions');
  let timer = null;

  function play(delay) {
    clearTimeout(timer);
    stage.innerHTML = '';
    actions.classList.remove('visible');
    const { duration } = Flowers.render(stage, preset, { seed: data.s, fullness: data.d || 1, delay });
    timer = setTimeout(() => {
      actions.classList.add('visible');
      startPetals();
    }, duration * 1000);
  }

  let petalsStarted = false;
  function startPetals() {
    if (petalsStarted) return;
    petalsStarted = true;
    const colors = preset.mix.flatMap((m) => m.colors).filter((c) => c.toLowerCase() !== '#ffffff');
    const box = $('#petals');
    for (let i = 0; i < 16; i++) {
      const p = document.createElement('span');
      p.className = 'petal';
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length] || '#f8bbd0';
      p.style.animationDuration = 8 + Math.random() * 6 + 's';
      p.style.animationDelay = Math.random() * 8 + 's';
      const size = 8 + Math.random() * 8;
      p.style.width = size + 'px';
      p.style.height = size * 0.8 + 'px';
      box.appendChild(p);
    }
  }

  $('#replay').addEventListener('click', () => play(0.3));

  // ---------- müzik ----------

  const musicBtn = $('#music-toggle');

  function updateMusicBtn() {
    musicBtn.textContent = FlowerMusic.isPlaying() ? '🔊 Müziği kapat' : '🔇 Müziği aç';
  }

  if (hasMusic) {
    musicBtn.addEventListener('click', () => {
      if (FlowerMusic.isPlaying()) {
        FlowerMusic.stop();
        updateMusicBtn();
      } else {
        FlowerMusic.start(data.mu).then(updateMusicBtn);
      }
    });
  }

  // ---------- açılış ----------

  const intro = $('#intro');
  let opened = false;

  function open() {
    if (opened) return;
    opened = true;
    if (hasMusic) {
      musicBtn.classList.remove('hidden');
      FlowerMusic.start(data.mu).then(updateMusicBtn);
    }
    intro.classList.add('leaving');
    setTimeout(() => intro.classList.add('hidden'), 600);
    const messageTime = showMessage();
    play(messageTime + 0.3);
  }

  intro.addEventListener('click', open);
  intro.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });

  // ---------- paylaşım ----------

  const shareUrl = location.href;
  const shareText = data.f ? `${data.f} bana çiçek gönderdi 💐` : 'Bana bir çiçek geldi 💐';
  const enc = encodeURIComponent;

  $('#share-wa').href = `https://wa.me/?text=${enc(shareText + ' ' + shareUrl)}`;
  $('#share-x').href = `https://twitter.com/intent/tweet?text=${enc(shareText)}&url=${enc(shareUrl)}`;
  $('#share-fb').href = `https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl)}`;
  $('#share-tg').href = `https://t.me/share/url?url=${enc(shareUrl)}&text=${enc(shareText)}`;

  $('#share-copy').addEventListener('click', async () => {
    const btn = $('#share-copy');
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const tmp = document.createElement('textarea');
      tmp.value = shareUrl;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      tmp.remove();
    }
    btn.textContent = '✓ Kopyalandı';
    setTimeout(() => (btn.textContent = '🔗 Linki kopyala'), 1800);
  });

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function wrapLines(ctx, text, maxWidth) {
    const lines = [];
    let line = '';
    text.split(/\s+/).forEach((word) => {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  async function makeImage() {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, preset.bg[0]);
    bg.addColorStop(1, preset.bg[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    await document.fonts.ready;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let y = 150;

    if (data.t) {
      ctx.fillStyle = '#c22d54';
      ctx.font = `72px ${font.css}`;
      ctx.fillText(`Sevgili ${data.t},`, W / 2, y);
      y += 110;
    }

    ctx.fillStyle = '#3d2c33';
    ctx.font = `60px ${font.css}`;
    wrapLines(ctx, data.m, W - 160).forEach((line) => {
      ctx.fillText(line, W / 2, y);
      y += 82;
    });

    if (data.c && data.f) {
      ctx.fillStyle = '#c22d54';
      ctx.font = `56px ${font.css}`;
      ctx.fillText(`— ${data.f}`, W / 2, y + 10);
      y += 90;
    }

    const tmp = document.createElement('div');
    const { svg } = Flowers.render(tmp, preset, { seed: data.s, fullness: data.d || 1, animate: false });
    const svgUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    const img = await loadImage(svgUrl);
    URL.revokeObjectURL(svgUrl);

    const top = y + 40;
    const bottom = H - 110;
    const h = Math.min(bottom - top, 1340);
    const w = (h * 400) / 560;
    ctx.drawImage(img, (W - w) / 2, top + (bottom - top - h) / 2, w, h);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  $('#share-image').addEventListener('click', async () => {
    const btn = $('#share-image');
    const label = btn.textContent;
    btn.textContent = 'Hazırlanıyor...';
    btn.disabled = true;
    try {
      const blob = await makeImage();
      const file = new File([blob], 'cicegim.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: `${shareText} ${shareUrl}` }).catch(() => {});
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'cicegim.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }
    } finally {
      btn.textContent = label;
      btn.disabled = false;
    }
  });
})();
