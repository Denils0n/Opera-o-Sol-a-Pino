'use strict';

/*
 * Cenas em volta do monitor.
 * A cena dos jogadores é "caos", que acalma a cada chave aceita (nível 0 a 3).
 * Alerta e espaço ficam guardados para a organização: ?cena=alerta, ?cena=espaco.
 * O seletor só aparece com ?demo=1. Com "reduzir movimento", tudo fica parado.
 */
(() => {
  const CENAS = { caos: 'Caos', alerta: 'Alerta', espaco: 'Espaço' };
  const ARMAZEM = 'sol-a-pino:radio:cena';
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const busca = new URLSearchParams(location.search);
  const daUrl = busca.get('cena');
  const demo = busca.has('demo');
  let atual = CENAS[daUrl] ? daUrl : (demo && CENAS[localStorage.getItem(ARMAZEM)] ? localStorage.getItem(ARMAZEM) : 'caos');

  // Progresso salvo pelo rádio: quantas chaves já foram aceitas.
  const CHAVE_RADIO = 'sol-a-pino:radio:v2';
  function nivelAtual() {
    try { return Math.min(3, (JSON.parse(localStorage.getItem(CHAVE_RADIO))?.chaves ?? []).length); } catch { return 0; }
  }
  let nivel = nivelAtual();

  const raiz = document.createElement('div');
  raiz.className = 'cena';
  raiz.setAttribute('aria-hidden', 'true');
  document.body.prepend(raiz);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  function medir() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', medir);

  const aleat = (a, b) => a + Math.random() * (b - a);
  let quadro = null;       // função de desenho da cena atual
  let timers = [];
  let rafId = 0;

  function limpar() {
    cancelAnimationFrame(rafId);
    timers.forEach(clearInterval);
    timers = [];
    raiz.replaceChildren();
    quadro = null;
    document.body.classList.remove(...Object.keys(CENAS).map((c) => `cena-${c}`));
  }

  function laco(t) {
    ctx.clearRect(0, 0, W, H);
    quadro?.(t / 1000);
    if (!parado) rafId = requestAnimationFrame(laco);
  }

  // ------------------------------------------------------------------ ALERTA
  function alerta() {
    raiz.insertAdjacentHTML('beforeend', `
      <div class="alerta-pulso"></div>
      <div class="sirene sirene--e"></div><div class="sirene sirene--d"></div>
      <div class="sirene__lampada sirene__lampada--e" style="position:fixed;top:36px"></div>
      <div class="sirene__lampada sirene__lampada--d" style="position:fixed;top:36px"></div>
      <div class="faixa"><span class="faixa__texto"></span></div>
      ${['e', 'd'].map((lado) => `
        <div class="console console--${lado}">
          <span class="console__rotulo">${lado === 'e' ? 'SUP. VIDA' : 'ENLACE'}</span>
          <div class="lampadas">${Array.from({ length: 16 }, () =>
            `<span class="lamp" data-r="${Math.random().toFixed(3)}" style="animation-delay:-${aleat(0, 2).toFixed(2)}s"></span>`).join('')}</div>
          <canvas class="osc" data-osc="${lado}"></canvas>
          <div class="medidor"><i style="animation-delay:-${aleat(0, 2).toFixed(2)}s"></i></div>
          <div class="medidor"><i style="animation-delay:-${aleat(0, 2).toFixed(2)}s"></i></div>
          <div class="chaves-alav"><span></span><span></span><span></span><span></span><span></span></div>
          <div class="lampadas">${Array.from({ length: 8 }, () =>
            `<span class="lamp" data-r="${Math.random().toFixed(3)}" style="animation-delay:-${aleat(0, 1).toFixed(2)}s"></span>`).join('')}</div>
        </div>`).join('')}
    `);
    aplicarNivel();
    // osciloscópios: sinal ruidoso que "falha" (limpa conforme o nível)
    const oscs = [...raiz.querySelectorAll('canvas.osc')].map((c) => {
      c.width = 104 * dpr; c.height = 62 * dpr;
      const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { x, fase: aleat(0, 6) };
    });
    quadro = (t) => {
      for (const o of oscs) {
        const { x } = o;
        x.clearRect(0, 0, 104, 62);
        x.strokeStyle = 'rgba(80, 255, 140, .9)';
        x.shadowColor = 'rgba(80,255,140,.8)'; x.shadowBlur = 4;
        x.lineWidth = 1.4; x.beginPath();
        for (let i = 0; i <= 104; i += 2) {
          const caos = [1, .6, .3, 0][nivel];
          const ruido = Math.sin(i * .9 + t * 13) * (Math.sin(t * 3 + o.fase) > .6 ? 9 * caos : 1.5 * caos);
          const y = 31 + Math.sin(i * .12 + t * (4 - nivel) + o.fase) * 14 + ruido;
          i ? x.lineTo(i, y) : x.moveTo(i, y);
        }
        x.stroke();
      }
    };
  }

  const LETREIROS = [
    'ALERTA · LOCKDOWN NÍVEL 4 · B.E.R.T.H.A. SELOU A ESTAÇÃO JUREMA · SUPORTE À VIDA EM MODO MÍNIMO · AGUARDANDO QUÓRUM DAS CHAVES MESTRAS ·',
    'ALERTA · QUÓRUM 1/3 · PRIMEIRA CHAVE ACEITA · LOCKDOWN MANTIDO · AGUARDANDO DUAS CHAVES ·',
    'ATENÇÃO · QUÓRUM 2/3 · SISTEMAS ESTABILIZANDO · FALTA UMA CHAVE MESTRA ·',
    'LOCKDOWN ANULADO · QUÓRUM 3/3 · REFRIGERAÇÃO RESTABELECIDA · DRA. ALINE MAIA EM SEGURANÇA ·',
  ];
  // Probabilidade de cada cor por nível: [vermelho, âmbar, verde]
  const CORES = [[.45, .25, .15], [.3, .3, .25], [.1, .35, .4], [0, 0, .75]];

  const AVISOS_CAOS = [
    ['FALHA DE CONTENÇÃO', 'TEMP. CRÍTICA'],
    ['CONTENÇÃO PARCIAL', 'TEMP. ALTA'],
    ['ESTABILIZANDO', 'TEMP. EM QUEDA'],
    ['LOCKDOWN ANULADO', 'TEMP. NORMAL'],
  ];

  function aplicarNivel() {
    document.body.dataset.nivel = String(nivel);
    const a1 = raiz.querySelector('.aviso-caos--1');
    if (a1) {
      a1.textContent = AVISOS_CAOS[nivel][0];
      raiz.querySelector('.aviso-caos--2').textContent = AVISOS_CAOS[nivel][1];
    }
    if (atual !== 'alerta') return;
    const texto = raiz.querySelector('.faixa__texto');
    if (texto) texto.textContent = LETREIROS[nivel];
    const [pv, pa, pg] = CORES[nivel];
    raiz.querySelectorAll('.lamp').forEach((l) => {
      const r = Number(l.dataset.r);
      l.className = `lamp ${r < pv ? 'v' : r < pv + pa ? 'a' : r < pv + pa + pg ? 'g' : ''}`;
    });
  }

  // O rádio salva na mesma aba (sem evento "storage"): confere a cada segundo.
  setInterval(() => {
    const n = nivelAtual();
    if (n !== nivel) { nivel = n; aplicarNivel(); }
  }, 1000);
  addEventListener('storage', () => { nivel = nivelAtual(); aplicarNivel(); });

  // ------------------------------------------------------------------ ESPAÇO
  function espaco() {
    raiz.append(canvas);
    raiz.insertAdjacentHTML('beforeend', `
      <div class="lua"></div>
      <div class="planeta"></div>
      <div class="satelite"><svg viewBox="0 0 120 60">
        <rect x="2" y="22" width="40" height="16" fill="#2B4C7E" stroke="#8FB3E8" stroke-width="1"/>
        <path d="M12 22v16M22 22v16M32 22v16" stroke="#8FB3E8" stroke-width=".6"/>
        <rect x="78" y="22" width="40" height="16" fill="#2B4C7E" stroke="#8FB3E8" stroke-width="1"/>
        <path d="M88 22v16M98 22v16M108 22v16" stroke="#8FB3E8" stroke-width=".6"/>
        <path d="M42 30h36" stroke="#AAA" stroke-width="2"/>
        <rect x="50" y="18" width="20" height="24" rx="2" fill="#C9B27A" stroke="#6E5E36"/>
        <path d="M60 18V8" stroke="#bbb" stroke-width="1.5"/><circle cx="60" cy="7" r="3" fill="none" stroke="#bbb"/>
        <circle class="luz" cx="66" cy="23" r="2" fill="#FF4433"/>
      </svg></div>
    `);
    medir();
    const camadas = [0.15, 0.35, 0.8].map((vel, i) => Array.from({ length: [180, 90, 40][i] }, () => ({
      x: Math.random(), y: Math.random(), r: aleat(.3, .9) * (i + 1) * .6, vel, b: aleat(0, 6),
    })));
    const riscos = [];
    if (!parado) {
      // chuva de micrometeoroides: rajadas de riscos
      timers.push(setInterval(() => {
        const n = Math.random() < .25 ? 6 : 1;
        for (let i = 0; i < n; i++) {
          riscos.push({ x: aleat(W * .3, W * 1.1), y: aleat(-60, H * .4), vx: -aleat(9, 15), vy: aleat(4, 7), vida: 1 });
        }
      }, 1400));
    }
    quadro = (t) => {
      for (const camada of camadas) {
        for (const s of camada) {
          const x = ((s.x * W - t * s.vel * 12) % W + W) % W;
          const brilho = .55 + .45 * Math.sin(t * 2 + s.b);
          ctx.fillStyle = `rgba(220, 230, 255, ${brilho})`;
          ctx.beginPath(); ctx.arc(x, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (let i = riscos.length - 1; i >= 0; i--) {
        const m = riscos[i];
        m.x += m.vx; m.y += m.vy; m.vida -= .012;
        const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 9, m.y - m.vy * 9);
        g.addColorStop(0, `rgba(255, 230, 190, ${m.vida})`);
        g.addColorStop(1, 'rgba(255, 200, 120, 0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 9, m.y - m.vy * 9); ctx.stroke();
        if (m.vida <= 0 || m.x < -200) riscos.splice(i, 1);
      }
    };
  }

  // ------------------------------------------------------------------ CAOS
  function caos() {
    raiz.insertAdjacentHTML('beforeend', `
      <div class="caos-luz"></div>
      <div class="caos-sirene"></div>
    `);
    raiz.append(canvas);
    raiz.insertAdjacentHTML('beforeend', `
      <span class="aviso-caos aviso-caos--1"></span>
      <span class="aviso-caos aviso-caos--2"></span>
    `);
    medir();
    aplicarNivel();
    const faiscas = [];
    const fumaca = Array.from({ length: 18 }, () => ({ x: aleat(0, 1), y: aleat(0, 1), r: aleat(90, 200), v: aleat(.2, .5), a: aleat(.07, .14) }));
    const papeis = Array.from({ length: 9 }, () => ({ x: aleat(0, 1), y: aleat(-1, 1), w: aleat(18, 30), h: aleat(24, 38), rot: aleat(0, 6), vr: aleat(-.03, .03), vy: aleat(.4, .9), osc: aleat(0, 6) }));
    const cabos = [{ ox: () => W * .09, comp: 190, fase: 0 }, { ox: () => W * .9, comp: 150, fase: 2 }];

    // Intensidade por nível de quórum (0 = caos total, 3 = sala calma).
    const INT = [
      { rajada: .4, faiscas: 26, goteja: .08, balanco: .45, fumaca: 1, papeis: 9, tremor: 1 },
      { rajada: .22, faiscas: 16, goteja: .045, balanco: .3, fumaca: .7, papeis: 6, tremor: .5 },
      { rajada: .08, faiscas: 8, goteja: .015, balanco: .14, fumaca: .4, papeis: 3, tremor: .2 },
      { rajada: 0, faiscas: 0, goteja: 0, balanco: .04, fumaca: .12, papeis: 0, tremor: 0 },
    ];
    const int = () => INT[nivel];

    function pontaDoCabo(c, t) {
      const ang = Math.sin(t * 1.6 + c.fase) * int().balanco;
      return { x: c.ox() + Math.sin(ang) * c.comp, y: Math.cos(ang) * c.comp, ang };
    }

    if (!parado) {
      const monitor = document.querySelector('.monitor');
      const tela = document.querySelector('.monitor__tela');
      timers.push(setInterval(() => {
        // estouro de faíscas em um dos cabos, mais raro conforme o quórum
        if (Math.random() > int().rajada) return;
        const c = cabos[Math.random() < .5 ? 0 : 1];
        const p = pontaDoCabo(c, performance.now() / 1000);
        for (let i = 0; i < int().faiscas; i++) faiscas.push({ x: p.x, y: p.y, vx: aleat(-3.5, 3.5), vy: aleat(-4, 1), vida: 1 });
      }, 450));
      timers.push(setInterval(() => {
        if (Math.random() > int().tremor) return;
        monitor.classList.remove('treme'); void monitor.offsetWidth; monitor.classList.add('treme');
        tela.classList.remove('falha'); void tela.offsetWidth; tela.classList.add('falha');
      }, 6500));
    }

    quadro = (t) => {
      // fumaça
      for (const f of fumaca) {
        f.y -= f.v / H * 2; if (f.y < -.3) { f.y = 1.2; f.x = aleat(0, 1); }
        const x = f.x * W + Math.sin(t * .3 + f.r) * 30, y = f.y * H;
        const g = ctx.createRadialGradient(x, y, 0, x, y, f.r);
        g.addColorStop(0, `rgba(120, 110, 100, ${f.a * int().fumaca})`); g.addColorStop(1, 'rgba(120,110,100,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      // papéis caindo
      papeis.forEach((p, i) => { p.ativo = i < int().papeis || (p.ativo && p.y < 1.1); });
      for (const p of papeis) {
        if (!p.ativo) continue;
        p.y += p.vy / H * 1.5; p.rot += p.vr;
        if (p.y > 1.1) { p.y = -.1; p.x = aleat(0, 1); if (papeis.indexOf(p) >= int().papeis) p.ativo = false; }
        ctx.save();
        ctx.translate(p.x * W + Math.sin(t + p.osc) * 40, p.y * H);
        ctx.rotate(p.rot); ctx.scale(1, Math.cos(t * 1.4 + p.osc));
        ctx.fillStyle = 'rgba(225, 218, 200, .55)'; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.fillStyle = 'rgba(80, 70, 60, .35)';
        for (let l = 0; l < 4; l++) ctx.fillRect(-p.w / 2 + 3, -p.h / 2 + 5 + l * 5, p.w - 6, 1);
        ctx.restore();
      }
      // cabos soltos
      for (const c of cabos) {
        const p = pontaDoCabo(c, t);
        ctx.strokeStyle = '#3B3734'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(c.ox(), 0);
        ctx.quadraticCurveTo(c.ox() + Math.sin(p.ang) * c.comp * .3, c.comp * .6, p.x, p.y); ctx.stroke();
        ctx.fillStyle = nivel === 3 ? '#6B6258' : '#E0A060'; ctx.shadowColor = '#FFB060'; ctx.shadowBlur = nivel === 3 ? 0 : 12; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        if (!parado && Math.random() < int().goteja) faiscas.push({ x: p.x, y: p.y, vx: aleat(-2, 2), vy: aleat(-2, 0), vida: .7 });
      }
      // faíscas
      for (let i = faiscas.length - 1; i >= 0; i--) {
        const s = faiscas[i];
        s.vy += .18; s.x += s.vx; s.y += s.vy; s.vida -= .025;
        ctx.strokeStyle = `rgba(255, ${180 + Math.random() * 60 | 0}, 90, ${s.vida})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 3, s.y - s.vy * 3); ctx.stroke();
        if (s.vida <= 0 || s.y > H) faiscas.splice(i, 1);
      }
    };
  }

  // ------------------------------------------------------------------ troca
  const MONTAR = { alerta, espaco, caos };

  function trocar(nome) {
    limpar();
    atual = nome;
    if (demo) { try { localStorage.setItem(ARMAZEM, nome); } catch { /* privado */ } }
    document.body.classList.add(`cena-${nome}`);
    medir();
    MONTAR[nome]();
    seletor.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cena === nome)));
    rafId = requestAnimationFrame(laco);
  }

  const seletor = document.createElement('div');
  seletor.className = 'seletor';
  seletor.innerHTML = `<span>CENA</span>${Object.entries(CENAS).map(([k, v]) =>
    `<button type="button" data-cena="${k}" aria-pressed="false">${v}</button>`).join('')}`;
  seletor.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-cena]');
    if (b) trocar(b.dataset.cena);
  });
  if (demo) document.body.append(seletor);

  trocar(atual);
})();
