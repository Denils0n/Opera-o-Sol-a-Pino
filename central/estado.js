'use strict';

/*
 * Estado da Central (as variações têm uma cópia própria, em caixa alta).
 * Lê o progresso salvo pelo rádio (mesma origem) e expõe tudo pronto para exibir.
 */
window.SolAPino = (() => {
  const CHAVE_RADIO = 'sol-a-pino:radio:v2';
  const CHAVE_INICIO = 'sol-a-pino:operacao:inicio';
  const DURACAO_MIN = 180;

  const CHAVES = [
    { n: 1, dona: 'Dr. Cristiano Lima', curto: 'C. LIMA' },
    { n: 2, dona: 'Dra. Ana Julia', curto: 'A. JULIA' },
    { n: 3, dona: 'Dra. Tayane Alves', curto: 'T. ALVES' },
  ];

  const dd = (n) => String(n).padStart(2, '0');
  const sorteio = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

  function lerRadio() {
    try { return JSON.parse(localStorage.getItem(CHAVE_RADIO)) ?? null; } catch { return null; }
  }

  function inicio() {
    let t = Number(localStorage.getItem(CHAVE_INICIO));
    const r = lerRadio();
    if (r?.inicio && (!t || r.inicio < t)) t = r.inicio;
    if (!t) t = Date.now();
    try { localStorage.setItem(CHAVE_INICIO, String(t)); } catch { /* privado */ }
    return t;
  }
  const t0 = inicio();
  const fim = t0 + DURACAO_MIN * 60000;

  let cacheEnlace = { ate: 0 };
  function enlace(liberado) {
    if (Date.now() > cacheEnlace.ate || cacheEnlace.liberado !== liberado) {
      cacheEnlace = {
        ate: Date.now() + 4000, liberado,
        sinal: liberado ? sorteio(-78, -70) : sorteio(-114, -106),
        perda: liberado ? sorteio(1, 4) : sorteio(35, 78),
      };
    }
    return cacheEnlace;
  }

  function ler() {
    const r = lerRadio();
    const aceitas = r?.chaves ?? [];
    const liberado = aceitas.length === 3;
    const minutos = (Date.now() - t0) / 60000;
    const resta = Math.max(0, fim - Date.now());
    const decorrido = Date.now() - t0;

    const eventos = [
      { t: t0 - 13 * 60000, texto: 'Transponder da E.N.E.D.I.N.A. danificado', tom: 'alerta' },
      { t: t0 - 12 * 60000, texto: 'B.E.R.T.H.A. ativou o lockdown', tom: 'perigo' },
      { t: t0, texto: 'Sua equipe entrou na operação' },
    ];
    for (const m of r?.log ?? []) {
      if (!/^\[B\.E\.R\.T\.H\.A\.\]/.test(m.texto ?? '')) continue;
      const ok = m.variante === 'ok';
      const num = (m.texto.match(/Chave (\d)/) ?? [])[1];
      eventos.push({ hora: m.hora, texto: `Chave ${num} ${ok ? 'aceita' : 'recusada'}`, tom: ok ? 'ok' : 'perigo' });
    }
    if (liberado) eventos.push({ hora: null, texto: 'Quórum completo, lockdown anulado', tom: 'ok' });

    return {
      liberado,
      chaves: CHAVES.map((c) => ({ ...c, aceita: aceitas.includes(c.n) })),
      quorum: aceitas.length,
      temperatura: liberado ? 24 : Math.min(31 + minutos * 0.1, 49),
      restante: resta,
      restanteTexto: `${dd(Math.floor(resta / 3600000))}:${dd(Math.floor((resta % 3600000) / 60000))}:${dd(Math.floor((resta % 60000) / 1000))}`,
      decorridoTexto: `${dd(Math.floor(decorrido / 3600000))}:${dd(Math.floor((decorrido % 3600000) / 60000))}:${dd(Math.floor((decorrido % 60000) / 1000))}`,
      utc: (() => { const d = new Date(); return `${dd(d.getUTCHours())}:${dd(d.getUTCMinutes())}:${dd(d.getUTCSeconds())}`; })(),
      sinal: enlace(liberado).sinal,
      perda: enlace(liberado).perda,
      eventos: eventos.map((e) => {
        const d = e.t ? new Date(e.t) : null;
        return { ...e, hora: e.hora ?? (d ? `${dd(d.getUTCHours())}:${dd(d.getUTCMinutes())}:${dd(d.getUTCSeconds())}` : '--:--:--') };
      }).reverse(),
    };
  }

  /** Chama fn agora, a cada segundo e quando o rádio salvar algo em outra aba. */
  function aoVivo(fn) {
    const rodar = () => fn(ler());
    rodar();
    setInterval(rodar, 1000);
    window.addEventListener('storage', rodar);
  }

  const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  return { aoVivo, escapar, RADIO: (document.currentScript?.dataset.radio ?? '../radio-emergencia/') };
})();
