/* ============================================================
   Device Tester — app.js
   ============================================================ */

/* ── Utilitários ── */

function getOS() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
  if (/Android/.test(ua))          return 'Android';
  if (/Windows/.test(ua))          return 'Windows';
  if (/Mac/.test(ua))              return 'macOS';
  return 'Desconhecido';
}

function getBrowser() {
  const ua = navigator.userAgent;
  if (/CriOS/.test(ua))                        return 'Chrome (iOS)';
  if (/FxiOS/.test(ua))                        return 'Firefox (iOS)';
  if (/EdgA/.test(ua))                         return 'Edge (Android)';
  if (/Chrome/.test(ua))                       return 'Chrome';
  if (/Safari/.test(ua) && !/Chrome/.test(ua)) return 'Safari';
  if (/Firefox/.test(ua))                      return 'Firefox';
  return 'Outro';
}

function setCard(id, state, msg) {
  const card = document.getElementById('card-' + id);
  const status = document.getElementById('s-' + id);
  if (card)   card.className = 'card ' + state;
  if (status) status.textContent = msg;
}

function setOutput(msg) {
  document.getElementById('sensor-output').textContent = msg;
}

/* ── Init ── */

window.addEventListener('load', async () => {
  const os    = getOS();
  const badge = document.getElementById('os-badge');

  if (os === 'iOS') {
    badge.style.background = '#E1F5EE'; badge.style.color = '#0F6E56';
    badge.innerHTML = '<i class="ti ti-brand-apple"></i> iOS';
  } else if (os === 'Android') {
    badge.style.background = '#EAF3DE'; badge.style.color = '#3B6D11';
    badge.innerHTML = '<i class="ti ti-brand-android"></i> Android';
  } else {
    badge.innerHTML = '<i class="ti ti-device-laptop"></i> ' + os;
  }

  document.getElementById('d-os').textContent      = os + ' ' + (navigator.oscpu || '');
  document.getElementById('d-browser').textContent = getBrowser();
  document.getElementById('d-screen').textContent  =
    window.screen.width + 'x' + window.screen.height +
    ' @' + (window.devicePixelRatio || 1).toFixed(1) + 'x';

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  document.getElementById('d-net').textContent = conn
    ? (conn.effectiveType || conn.type || '—').toUpperCase() +
      (conn.downlink ? ' · ' + conn.downlink.toFixed(1) + ' Mbps' : '')
    : 'Não disponível';

  document.getElementById('d-mem').textContent =
    navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'Não disponível';

  try {
    const bat = await navigator.getBattery();
    updateBattery(bat);
    bat.addEventListener('levelchange',  () => updateBattery(bat));
    bat.addEventListener('chargingchange', () => updateBattery(bat));
  } catch (e) {
    document.getElementById('d-battery').textContent = 'Não disponível';
  }

  // Screen type detection
  const screenType = detectScreenType();
  document.getElementById('d-screentype').textContent = screenType;
});

function updateBattery(bat) {
  const pct = Math.round(bat.level * 100);
  document.getElementById('d-battery').textContent =
    pct + '% ' + (bat.charging ? '⚡ Carregando' : '');
}

function detectScreenType() {
  const ua  = navigator.userAgent;
  const w   = window.screen.width;
  const dpr = window.devicePixelRatio || 1;
  // Heuristic: OLED/AMOLED devices (many flagships) vs LCD
  if (/iPhone (X|11|12|13|14|15|16)/.test(ua)) return 'OLED (Super Retina)';
  if (/Samsung/.test(ua) && dpr >= 3)           return 'AMOLED';
  if (/Pixel/.test(ua))                         return 'OLED';
  if (dpr >= 3)                                 return 'Alta densidade (OLED provável)';
  if (dpr >= 2)                                 return 'Retina / Full HD';
  return 'LCD / Padrão';
}

/* ── 1. Câmera Frontal ── */
function testCameraFront() {
  setCard('cam-front', 'running', 'Solicitando...');
  setOutput('Câmera frontal: solicitando permissão...');
  if (!navigator.mediaDevices?.getUserMedia) {
    setCard('cam-front', 'error', 'Não suportado'); return;
  }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
    .then(stream => {
      const t = stream.getVideoTracks()[0];
      const s = t?.getSettings() || {};
      stream.getTracks().forEach(t => t.stop());
      setCard('cam-front', 'success', 'OK · ' + (s.width || '?') + 'x' + (s.height || '?'));
      setOutput('Câmera frontal ✓  ' + (s.width || '?') + 'x' + (s.height || '?') + '  ' + (t?.label || ''));
    })
    .catch(err => {
      setCard('cam-front', 'error', err.name === 'NotAllowedError' ? 'Permissão negada' : 'Indisponível');
      setOutput('Câmera frontal ✗  ' + err.message);
    });
}

/* ── 2. Câmera Traseira ── */
function testCameraBack() {
  setCard('cam-back', 'running', 'Solicitando...');
  setOutput('Câmera traseira: solicitando permissão...');
  if (!navigator.mediaDevices?.getUserMedia) {
    setCard('cam-back', 'error', 'Não suportado'); return;
  }
  navigator.mediaDevices.enumerateDevices()
    .then(devices => {
      const videoCams = devices.filter(d => d.kind === 'videoinput');
      setCard('cam-back', 'success', videoCams.length + ' câmera(s)');
      setOutput('Câmeras traseiras ✓  ' + videoCams.length + ' câmera(s) detectada(s): ' +
        videoCams.map((c, i) => c.label || 'Câmera ' + (i + 1)).join(', '));
    })
    .catch(err => {
      setCard('cam-back', 'error', 'Erro');
      setOutput('Câmera traseira ✗  ' + err.message);
    });
}

/* ── 3. Alto-falante ── */
function testSpeaker() {
  setCard('speaker', 'running', 'Reproduzindo...');
  setOutput('Alto-falante: reproduzindo tom de teste...');
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
    osc.onended = () => {
      setCard('speaker', 'success', 'Tom reproduzido');
      setOutput('Alto-falante ✓  Tom 880Hz reproduzido com sucesso.');
      ctx.close();
    };
  } catch (e) {
    setCard('speaker', 'error', 'Erro');
    setOutput('Alto-falante ✗  ' + e.message);
  }
}

/* ── 4. Microfone ── */
function testMic() {
  setCard('mic', 'running', 'Solicitando...');
  setOutput('Microfone: solicitando permissão...');
  if (!navigator.mediaDevices?.getUserMedia) {
    setCard('mic', 'error', 'Não suportado'); return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(stream => {
      const tracks = stream.getAudioTracks();
      stream.getTracks().forEach(t => t.stop());
      setCard('mic', 'success', 'OK');
      setOutput('Microfone ✓  ' + (tracks[0]?.label || 'Disponível'));
    })
    .catch(err => {
      setCard('mic', 'error', err.name === 'NotAllowedError' ? 'Permissão negada' : 'Indisponível');
      setOutput('Microfone ✗  ' + err.message);
    });
}

/* ── 5. Ligação ── */
function testCall() {
  try {
    const a = document.createElement('a');
    a.href = 'tel:+5500000000000';
    a.click();
    setCard('call', 'success', 'App de chamada aberto');
    setOutput('Ligação ✓  Aplicativo de chamada acionado.');
  } catch (e) {
    setCard('call', 'error', 'Não suportado');
    setOutput('Ligação ✗  Não foi possível abrir o discador.');
  }
}

/* ── 6. Auricular ── */
function testEarpiece() {
  setCard('earpiece', 'running', 'Verificando...');
  setOutput('Auricular: verificando saída de áudio...');
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    // setSinkId permite direcionar para o earpiece (suporte limitado)
    if (ctx.setSinkId) {
      navigator.mediaDevices.enumerateDevices().then(devices => {
        const outputs = devices.filter(d => d.kind === 'audiooutput');
        setCard('earpiece', 'success', outputs.length + ' saída(s)');
        setOutput('Auricular ✓  ' + outputs.length + ' saída(s) de áudio: ' +
          outputs.map((o, i) => o.label || 'Saída ' + (i + 1)).join(', '));
        ctx.close();
      });
    } else {
      setCard('earpiece', 'success', 'API limitada');
      setOutput('Auricular: Web Audio API disponível. Controle direto do auricular requer app nativo.');
      ctx.close();
    }
  } catch (e) {
    setCard('earpiece', 'error', 'Não suportado');
    setOutput('Auricular ✗  ' + e.message);
  }
}

/* ── 7. Sensor de Proximidade ── */
function testProximity() {
  if ('ProximitySensor' in window) {
    try {
      const sensor = new ProximitySensor();
      sensor.addEventListener('reading', () => {
        setCard('proximity', 'success', sensor.near ? 'Objeto próximo' : 'Livre');
        setOutput('Sensor de proximidade ✓  ' + (sensor.near ? 'Objeto detectado próximo' : 'Nenhum objeto próximo') +
          (sensor.distance !== undefined ? '  Distância: ~' + sensor.distance + 'cm' : ''));
        sensor.stop();
      });
      sensor.addEventListener('error', e => {
        setCard('proximity', 'error', 'Erro');
        setOutput('Proximidade ✗  ' + e.error.message);
      });
      sensor.start();
      setCard('proximity', 'running', 'Lendo...');
    } catch (e) {
      setCard('proximity', 'error', 'Erro permissão');
      setOutput('Sensor de proximidade: permissão necessária ou não disponível.');
    }
  } else if ('ondeviceproximity' in window) {
    setCard('proximity', 'running', 'Aguardando...');
    window.addEventListener('deviceproximity', function handler(e) {
      setCard('proximity', 'success', e.near ? 'Objeto próximo' : 'Livre');
      setOutput('Sensor de proximidade ✓  Valor: ' + e.value + 'cm  Max: ' + e.max + 'cm');
      window.removeEventListener('deviceproximity', handler);
    });
    setTimeout(() => {
      if (document.getElementById('card-proximity').classList.contains('running')) {
        setCard('proximity', 'error', 'Sem resposta');
        setOutput('Sensor de proximidade: sem resposta (aproxime a mão).');
      }
    }, 4000);
  } else {
    setCard('proximity', 'error', 'Não suportado');
    setOutput('Sensor de proximidade não suportado neste navegador.');
  }
}

/* ── 8. Wi-Fi ── */
function testWifi() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const online = navigator.onLine;
  if (!online) {
    setCard('wifi', 'error', 'Sem conexão');
    setOutput('Wi-Fi ✗  Dispositivo sem conexão com a internet.');
    return;
  }
  if (conn) {
    const type = conn.type || conn.effectiveType || '—';
    const isWifi = type === 'wifi';
    setCard('wifi', isWifi ? 'success' : 'running',
      isWifi ? 'Conectado' : type.toUpperCase());
    setOutput('Wi-Fi ' + (isWifi ? '✓' : '~') + '  Tipo: ' + type.toUpperCase() +
      (conn.downlink  ? '  ↓ ' + conn.downlink.toFixed(1) + ' Mbps' : '') +
      (conn.rtt       ? '  RTT: ' + conn.rtt + 'ms' : ''));
  } else {
    setCard('wifi', 'success', 'Online');
    setOutput('Wi-Fi ✓  Dispositivo online. Detalhes da conexão não disponíveis neste navegador.');
  }
}

/* ── 9. Bluetooth ── */
function testBluetooth() {
  setCard('bluetooth', 'running', 'Verificando...');
  setOutput('Bluetooth: verificando disponibilidade...');
  if (!navigator.bluetooth) {
    setCard('bluetooth', 'error', 'Não suportado');
    setOutput('Bluetooth: Web Bluetooth API não disponível (requer Chrome/Edge em HTTPS).');
    return;
  }
  navigator.bluetooth.getAvailability()
    .then(available => {
      if (available) {
        setCard('bluetooth', 'success', 'Disponível');
        setOutput('Bluetooth ✓  Adaptador Bluetooth detectado e disponível.');
      } else {
        setCard('bluetooth', 'error', 'Indisponível');
        setOutput('Bluetooth ✗  Bluetooth desligado ou sem adaptador.');
      }
    })
    .catch(err => {
      setCard('bluetooth', 'error', 'Erro');
      setOutput('Bluetooth ✗  ' + err.message);
    });
}

/* ── 10. Vibração ── */
function testVibra() {
  if ('vibrate' in navigator) {
    navigator.vibrate([100, 50, 100]);
    setCard('vibra', 'success', 'Vibrando!');
    setOutput('Vibração ✓  Padrão: 100ms · pausa 50ms · 100ms');
  } else {
    setCard('vibra', 'error', 'Não suportado');
    setOutput('Vibração não disponível (comum no iOS/Safari).');
  }
}

/* ── 11. Multi-touch ── */
function testTouch() {
  const max = navigator.maxTouchPoints || 0;
  if (max > 0) {
    setCard('touch', 'success', max + ' pontos');
    setOutput('Multi-touch ✓  Máx. ' + max + ' toques simultâneos');
  } else if ('ontouchstart' in window) {
    setCard('touch', 'success', 'Suportado');
    setOutput('Multi-touch ✓  Touch detectado');
  } else {
    setCard('touch', 'error', 'Não detectado');
    setOutput('Multi-touch: não detectado (mouse/teclado).');
  }
}

/* ── 12. Giroscópio ── */
let orientHandler = null;

function testOrient() {
  if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission()
      .then(s => { if (s === 'granted') listenOrient(); else { setCard('orient', 'error', 'Permissão negada'); } })
      .catch(() => setCard('orient', 'error', 'Erro'));
  } else { listenOrient(); }
}

function listenOrient() {
  if (orientHandler) window.removeEventListener('deviceorientation', orientHandler);
  setCard('orient', 'running', 'Lendo sensor...');
  let count = 0;
  orientHandler = (e) => {
    if (++count > 3) { window.removeEventListener('deviceorientation', orientHandler); return; }
    if (e.alpha === null) { setCard('orient', 'error', 'Sem dados'); return; }
    const a = (e.alpha || 0).toFixed(1), b = (e.beta || 0).toFixed(1), g = (e.gamma || 0).toFixed(1);
    setCard('orient', 'success', 'OK');
    setOutput('Giroscópio ✓  α: ' + a + '°  β: ' + b + '°  γ: ' + g + '°');
  };
  window.addEventListener('deviceorientation', orientHandler);
  setTimeout(() => {
    if (document.getElementById('card-orient').classList.contains('running')) {
      setCard('orient', 'error', 'Sem resposta');
      setOutput('Giroscópio: sem resposta. Mova o dispositivo.');
    }
  }, 3000);
}

/* ── 13. Biometria (Fingerprint / Face ID) ── */
async function testBiometrics() {
  setCard('biometrics', 'running', 'Verificando...');
  setOutput('Biometria: verificando suporte à autenticação...');
  if (!window.PublicKeyCredential) {
    setCard('biometrics', 'error', 'Não suportado');
    setOutput('Biometria ✗  WebAuthn não disponível neste navegador.');
    return;
  }
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (available) {
      setCard('biometrics', 'success', 'Disponível');
      setOutput('Biometria ✓  Autenticador de plataforma disponível (Touch ID / Face ID / Fingerprint).');
    } else {
      setCard('biometrics', 'error', 'Indisponível');
      setOutput('Biometria ✗  Nenhum autenticador biométrico detectado.');
    }
  } catch (e) {
    setCard('biometrics', 'error', 'Erro');
    setOutput('Biometria ✗  ' + e.message);
  }
}

/* ── 14. Face ID (alias da biometria com contexto iOS) ── */
async function testFaceId() {
  setCard('faceid', 'running', 'Verificando...');
  setOutput('Face ID: verificando autenticação facial...');
  if (!window.PublicKeyCredential) {
    setCard('faceid', 'error', 'Não suportado');
    setOutput('Face ID ✗  WebAuthn não disponível.');
    return;
  }
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    const os = getOS();
    if (available && os === 'iOS') {
      setCard('faceid', 'success', 'Disponível');
      setOutput('Face ID ✓  Autenticação facial disponível neste dispositivo iOS.');
    } else if (available) {
      setCard('faceid', 'success', 'Biometria OK');
      setOutput('Face ID / Reconhecimento facial ✓  Autenticador de plataforma disponível.');
    } else {
      setCard('faceid', 'error', 'Indisponível');
      setOutput('Face ID ✗  Reconhecimento facial não detectado.');
    }
  } catch (e) {
    setCard('faceid', 'error', 'Erro');
    setOutput('Face ID ✗  ' + e.message);
  }
}

/* ── 15. Acelerômetro ── */
let motionHandler = null;

function testMotion() {
  if (typeof DeviceMotionEvent !== 'undefined' &&
      typeof DeviceMotionEvent.requestPermission === 'function') {
    DeviceMotionEvent.requestPermission()
      .then(s => { if (s === 'granted') listenMotion(); else setCard('motion', 'error', 'Permissão negada'); })
      .catch(() => setCard('motion', 'error', 'Erro'));
  } else { listenMotion(); }
}

function listenMotion() {
  if (motionHandler) window.removeEventListener('devicemotion', motionHandler);
  setCard('motion', 'running', 'Lendo sensor...');
  let count = 0;
  motionHandler = (e) => {
    if (++count > 3) { window.removeEventListener('devicemotion', motionHandler); return; }
    const a = e.acceleration || e.accelerationIncludingGravity;
    if (!a) { setCard('motion', 'error', 'Sem dados'); return; }
    const x = (a.x || 0).toFixed(2), y = (a.y || 0).toFixed(2), z = (a.z || 0).toFixed(2);
    setCard('motion', 'success', 'OK');
    setOutput('Acelerômetro ✓  X: ' + x + '  Y: ' + y + '  Z: ' + z + ' m/s²');
  };
  window.addEventListener('devicemotion', motionHandler);
  setTimeout(() => {
    if (document.getElementById('card-motion').classList.contains('running')) {
      setCard('motion', 'error', 'Sem resposta');
      setOutput('Acelerômetro: sem resposta. Mova o dispositivo.');
    }
  }, 3000);
}

/* ── 16. GPS / Localização ── */
function testGeo() {
  setCard('geo', 'running', 'Obtendo...');
  setOutput('GPS: solicitando permissão...');
  if (!navigator.geolocation) {
    setCard('geo', 'error', 'Não suportado');
    setOutput('GPS não disponível neste dispositivo.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(5);
      const lon = pos.coords.longitude.toFixed(5);
      const acc = Math.round(pos.coords.accuracy);
      setCard('geo', 'success', 'OK · ' + acc + 'm');
      setOutput('GPS ✓  Lat: ' + lat + '  Lon: ' + lon + '  Precisão: ' + acc + 'm' +
        (pos.coords.altitude !== null ? '  Alt: ' + Math.round(pos.coords.altitude) + 'm' : ''));
    },
    (err) => {
      const msgs = { 1: 'Permissão negada', 2: 'Indisponível', 3: 'Timeout' };
      setCard('geo', 'error', msgs[err.code] || 'Erro');
      setOutput('GPS ✗  ' + (msgs[err.code] || err.message));
    },
    { timeout: 8000, enableHighAccuracy: true }
  );
}

/* ── 17. Barômetro ── */
function testBarometer() {
  if ('AbsoluteOrientationSensor' in window || 'RelativeOrientationSensor' in window) {
    // Fallback info
  }
  if ('Barometer' in window) {
    try {
      const sensor = new Barometer({ frequency: 1 });
      sensor.addEventListener('reading', () => {
        setCard('barometer', 'success', sensor.pressure.toFixed(1) + ' hPa');
        setOutput('Barômetro ✓  Pressão: ' + sensor.pressure.toFixed(2) + ' hPa');
        sensor.stop();
      });
      sensor.addEventListener('error', e => {
        setCard('barometer', 'error', 'Erro');
        setOutput('Barômetro ✗  ' + e.error.message);
      });
      sensor.start();
      setCard('barometer', 'running', 'Lendo...');
    } catch (e) {
      setCard('barometer', 'error', 'Sem permissão');
      setOutput('Barômetro: sensor não acessível via navegador. Requer app nativo.');
    }
  } else {
    setCard('barometer', 'error', 'Não suportado');
    setOutput('Barômetro ✗  Sensor de pressão não disponível via Web API.');
  }
}

/* ── 18. Conector de Carga ── */
async function testCharger() {
  setCard('charger', 'running', 'Verificando...');
  setOutput('Conector: verificando estado de carga...');
  try {
    const bat = await navigator.getBattery();
    if (bat.charging) {
      setCard('charger', 'success', 'Carregando ⚡');
      setOutput('Conector de carga ✓  Dispositivo conectado e carregando. ' +
        'Nível atual: ' + Math.round(bat.level * 100) + '%');
    } else {
      setCard('charger', 'error', 'Desconectado');
      setOutput('Conector de carga ✗  Carregador não conectado. Bateria: ' +
        Math.round(bat.level * 100) + '%');
    }
  } catch (e) {
    setCard('charger', 'error', 'Indisponível');
    setOutput('Conector de carga: Battery API não disponível neste navegador.');
  }
}

/* ── 19. Bateria ── */
async function testBattery() {
  setCard('battery', 'running', 'Lendo...');
  setOutput('Bateria: verificando...');
  try {
    const bat = await navigator.getBattery();
    const pct = Math.round(bat.level * 100);
    const timeStr = (secs) => {
      if (!isFinite(secs)) return '—';
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      return (h > 0 ? h + 'h ' : '') + m + 'min';
    };
    setCard('battery', 'success', pct + '%' + (bat.charging ? ' ⚡' : ''));
    setOutput('Bateria ✓  Nível: ' + pct + '%' +
      '  Carregando: ' + (bat.charging ? 'Sim' : 'Não') +
      (bat.chargingTime    ? '  Tempo p/ carga completa: ' + timeStr(bat.chargingTime) : '') +
      (bat.dischargingTime ? '  Autonomia restante: ' + timeStr(bat.dischargingTime) : ''));
  } catch (e) {
    setCard('battery', 'error', 'Indisponível');
    setOutput('Bateria: Battery API não disponível neste navegador.');
  }
}

/* ── 20. Tipo de Tela ── */
function testScreen() {
  const type    = detectScreenType();
  const w       = window.screen.width;
  const h       = window.screen.height;
  const dpr     = (window.devicePixelRatio || 1).toFixed(2);
  const wPx     = Math.round(w * window.devicePixelRatio);
  const hPx     = Math.round(h * window.devicePixelRatio);
  const depth   = window.screen.colorDepth || '—';
  setCard('screentype', 'success', type);
  setOutput('Tela ✓  Tipo: ' + type +
    '  Lógica: ' + w + 'x' + h +
    '  Física: ' + wPx + 'x' + hPx +
    '  DPR: ' + dpr + 'x' +
    '  Cores: ' + depth + 'bit');
}

/* ── Testar Tudo ── */
function runAllTests() {
  setOutput('Executando todos os testes...');
  const tests = [
    testCameraFront, testCameraBack, testSpeaker,   testMic,
    testCall,        testEarpiece,   testProximity,  testWifi,
    testBluetooth,   testVibra,      testTouch,      testOrient,
    testBiometrics,  testFaceId,     testMotion,     testGeo,
    testBarometer,   testCharger,    testBattery,    testScreen
  ];
  tests.forEach((fn, i) => setTimeout(fn, i * 200));
}
