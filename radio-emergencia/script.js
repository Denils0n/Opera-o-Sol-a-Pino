'use strict';

/*
 * Rádio de Emergência · Operação Sol a Pino
 *
 * Tudo roda no navegador, sem backend. O que a organização edita fica nos
 * dois blocos de configuração logo abaixo: CHAVES (validação do quórum) e
 * FALAS (respostas da Dra. Aline e dicas por membro do conselho).
 */

(() => {
  // -------------------------------------------------------------------------
  // Configuração: chaves mestras
  // -------------------------------------------------------------------------
  // A chave nunca aparece em texto puro: guardamos só PBKDF2-SHA256 com sal
  // próprio e 150 mil iterações, para que ler o script não entregue a
  // resposta e testar milhões de valores fique caro. Gere o hash com:
  //   node ferramentas/gerar-hash.mjs 2 "VALOR-DA-CHAVE"
  // Chave com hash null aparece como "não configurada" no rádio.
  const ITERACOES = 150000;
  const CHAVES = {
    1: { dona: 'Dr. Cristiano Lima', sal: 'sol-a-pino:chave-1',
         hash: 'e52e97ff4f9ea775c78534926fc17d706de5702955df2f20996a0c76a0803fe2' },
    2: { dona: 'Dra. Ana Julia', sal: 'sol-a-pino:chave-2', hash: '8441a4c94f49c40dc61be72b8aef435f521a585b2afe2533c31d94d670d59911' },
    3: { dona: 'Dra. Tayane Alves', sal: 'sol-a-pino:chave-3', hash: '936ad0e82dfc096f1e630db590577b396bd2cf6b9968f278e1073e89665e520e' },
  };

  // -------------------------------------------------------------------------
  // Configuração: falas
  // -------------------------------------------------------------------------
  // Dicas progressivas: cada repetição do comando libera a próxima.
  // A última dica aponta o caminho sem dar a resposta.
  const DICAS = {
    cristiano: [
      'O Cristiano não confia em nada que tenha "nuvem" no nome. Fez o próprio portal com ajuda de IA, sem entender nada de segurança. Se ele não trocou nem a senha do roteador, imagina a do site.',
      'Ele vive mandando charada no grupo. A última falava de base dezesseis e de café. Na base dezesseis mora a minha proteção, Onde os números dançam e viram expressão. Some quatro bilhões e duzentos e sete milhões, Com quinhentos e noventa e quatro mil, duzentos e trinta e oito, sem ilusões. Converta o resultado para a base onde o F é o rei, E uma lâmina quente na xícara revelará a minha lei.',
      'Se você já tem os dois números, some e converta. A chave dele é uma palavra que dá para ler em hexadecimal.',
    ],
    anajulia: [
      'A Ana Julia passa a madrugada jogando. Mês passado ela reclamou que o computador ficou lento depois de baixar um jogo "de graça". Se vazaram as senhas dela, vazaram em algum fórum por aí.',
      'Ela anota tudo num quadro de tarefas pessoal. E adora esconder recados em print de jogo, mania que pegou com aquele enigma da cigarra, o Cicada.',
      'Num print, que os hacker mandaram pode ter algo, ela não achou nada, mas tenta ai (Cicada_3301.jpg) Esta no portal Enedina. Talvez ajude em algo.',
    ],
    tayane: [
      'A Tayane escreveu o software de telemetria da E.N.E.D.I.N.A. Antes de sumir, estava "negociando" a chave pelas redes sociais. Isso não acaba bem.',
      'Ela publica as bibliotecas do SDK num repositório aberto. Disse uma vez que subiu um arquivo errado e apagou na hora.',
      'Apagar um arquivo não apaga o passado dele. Repositório lembra de tudo, commit por commit.',
    ],
  };

  const BOAS_VINDAS = [
    { tipo: 'sistema', texto: 'Enlace estabelecido · 145,800 MHz · qualidade crítica' },
    { tipo: 'aline', texto: 'Alguém na escuta? Aqui é a Aline, da Jurema. A B.E.R.T.H.A. selou a estação depois que a telemetria da E.N.E.D.I.N.A. caiu. Estou presa no módulo de pesquisa e a refrigeração está no mínimo.' },
    { tipo: 'aline', texto: 'Só consigo anular o lockdown com as três Chaves Mestras do conselho. Quando achar uma, transmita assim:\n/chave 1 VALOR\n\nDigite /ajuda para ver o que eu consigo fazer daqui.' },
  ];

  const AJUDA = [
    '/status            estado do quórum e da estação',
    '/cristiano         o que sei do Dr. Cristiano (chave 1)',
    '/anajulia          o que sei da Dra. Ana Julia (chave 2)',
    '/tayane            o que sei da Dra. Tayane (chave 3)',
    '/chave N VALOR     transmitir a chave N',
    '/teste             diagnóstico do enlace',
    '/limpar            limpar a conversa',
    '/reiniciar         apagar progresso (pede confirmação)',
    '',
    'Teclado: ↑ ↓ histórico · Tab completa · Esc pula a digitação',
  ].join('\n');

  // Conversa livre: primeira regra que casar responde.
  const CONVERSA = [
    [/\b(oi|ol[aá]|bom dia|boa tarde|boa noite|al[oô]|c[oô]pia|na escuta)\b/i,
      'Copio você! Que alívio ouvir alguém. Digite /ajuda que eu explico como me tirar daqui.'],
    [/calor|quente|temperatura|refrigera|ar condicionado/i,
      'Está ficando difícil respirar. O sol da Caatinga bate direto no módulo e a B.E.R.T.H.A. só mantém o mínimo. Por favor, foca nas chaves.'],
    [/bertha|berta/i,
      'A B.E.R.T.H.A. cuida do suporte à vida. Ela não está com defeito: está seguindo o protocolo. Perdeu a telemetria, entendeu como falha de contenção e trancou tudo. Só cede ao quórum.'],
    [/enedina|sat[eé]lite|transponder|telemetria/i,
      'A E.N.E.D.I.N.A. é o satélite de telemetria. Os micrometeoroides pegaram o transponder principal. O portal dela ainda responde, mas sei que tinha coisa mal configurada lá.'],
    [/aline|quem [eé] voc[eê]|seu nome/i,
      'Aline Maia, pesquisadora da Jurema. Agora sou só a pessoa trancada aqui dentro esperando vocês.'],
    [/conselho|quorum|qu[oó]rum|chaves?/i,
      'Cada membro do conselho técnico tem uma chave: Cristiano, Ana Julia e Tayane. Pergunte por eles: /cristiano, /anajulia, /tayane.'],
    [/senha|resposta|me d[aá]|qual [eé] a chave/i,
      'Se eu soubesse as chaves já tinha saído! Só sei o que conheço deles. Pergunte pelos nomes.'],
    [/obrigad|valeu|vlw/i,
      'Eu que agradeço. Continua comigo.'],
  ];

  const NAO_ENTENDI = [
    'Não entendi, o sinal cortou no meio. Pode repetir? Se precisar, /ajuda.',
    'Chiado demais aqui... Tenta de novo ou digite /ajuda.',
    'Recebi só pedaços. Usa os comandos, eles passam melhor no enlace fraco.',
  ];

  // -------------------------------------------------------------------------
  // Estado (persistido no navegador)
  // -------------------------------------------------------------------------
  const ARMAZEM = 'sol-a-pino:radio:v2';
  // O início é compartilhado com a Central de Comando (mesma origem).
  const INICIO = 'sol-a-pino:operacao:inicio';
  function inicioOperacao() {
    let t = Number(localStorage.getItem(INICIO)) || Date.now();
    try { localStorage.setItem(INICIO, String(t)); } catch { /* modo privado */ }
    return t;
  }
  const estado = carregar() ?? {
    inicio: inicioOperacao(),
    chaves: [],            // números das chaves já validadas
    dicas: { cristiano: 0, anajulia: 0, tayane: 0 },
    log: [],               // últimas mensagens, para sobreviver ao F5
    erros: 0,
    bloqueioAte: 0,
  };

  function carregar() {
    try { return JSON.parse(localStorage.getItem(ARMAZEM)); } catch { return null; }
  }
  function salvar() {
    try { localStorage.setItem(ARMAZEM, JSON.stringify(estado)); } catch { /* modo privado */ }
  }

  // -------------------------------------------------------------------------
  // Elementos
  // -------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const el = {
    conversa: $('conversa'), form: $('compositor'), entrada: $('entrada'), enviar: $('enviar'),
    atalhos: $('atalhos'), barras: $('sinal-barras'), dbm: $('sinal-dbm'), perda: $('perda'),
    temp: $('temperatura'), tempBarra: $('temperatura-barra'),
    relogio: $('relogio'), relogioData: $('relogio-data'),
    aviso: $('aviso'), avisoTexto: $('aviso-texto'),
    quorum: $('quorum-contagem'), seloQuorum: $('selo-quorum'),
    seloLock: $('selo-lockdown'), seloLockTexto: $('selo-lockdown-texto'),
    aoVivo: document.querySelector('.ao-vivo'),
  };

  const semAnimacao = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const sorteio = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const doisDigitos = (n) => String(n).padStart(2, '0');
  const horaUtc = (d = new Date()) =>
    `${doisDigitos(d.getUTCHours())}:${doisDigitos(d.getUTCMinutes())}:${doisDigitos(d.getUTCSeconds())}`;

  // -------------------------------------------------------------------------
  // Telemetria
  // -------------------------------------------------------------------------
  function liberado() { return estado.chaves.length === 3; }

  function atualizarSinal() {
    const forte = liberado();
    const barras = forte ? sorteio(3, 4) : sorteio(1, 2);
    el.barras.querySelectorAll('span').forEach((b, i) => b.classList.toggle('ativa', i < barras));
    el.dbm.textContent = `${forte ? sorteio(-78, -70) : sorteio(-114, -106)} dBm`;
    el.perda.textContent = `${forte ? sorteio(1, 4) : sorteio(35, 78)}%`;
  }

  function atualizarTemperatura() {
    // Sobe 0,1 °C por minuto desde a primeira visita, até 49 °C. Só ambientação.
    const minutos = (Date.now() - estado.inicio) / 60000;
    const t = liberado() ? 24 : Math.min(31 + minutos * 0.1, 49);
    el.temp.textContent = `${t.toFixed(1).replace('.', ',')} °C`;
    el.temp.classList.toggle('quente', t >= 38 && t < 44);
    el.temp.classList.toggle('critico', t >= 44);
    el.tempBarra.style.width = `${((t - 20) / 30) * 100}%`;
  }

  function atualizarRelogio() {
    const d = new Date();
    el.relogio.textContent = horaUtc(d);
    el.relogioData.textContent =
      `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())} UTC`;
  }

  function atualizarQuorum(animar = false) {
    el.quorum.textContent = String(estado.chaves.length);
    if (animar) {
      el.seloQuorum.classList.remove('selo--pulso');
      void el.seloQuorum.offsetWidth;
      el.seloQuorum.classList.add('selo--pulso');
    }
    if (liberado()) {
      document.body.classList.add('liberado');
      el.seloLock.className = 'ponto ponto--ok';
      el.seloLockTexto.textContent = 'Lockdown anulado';
      el.seloQuorum.classList.add('selo--ok');
      el.aviso.classList.add('ok');
      el.avisoTexto.textContent = 'Quórum completo. Portas destravadas e refrigeração restabelecida.';
    }
  }

  function iniciarTelemetria() {
    const ciclo = () => { atualizarSinal(); setTimeout(ciclo, sorteio(2200, 3800)); };
    ciclo();
    atualizarRelogio(); atualizarTemperatura(); atualizarQuorum();
    setInterval(atualizarRelogio, 1000);
    setInterval(atualizarTemperatura, 15000);
  }

  // -------------------------------------------------------------------------
  // Mensagens
  // -------------------------------------------------------------------------
  const AUTORES = { aline: 'Aline', equipe: 'Equipe', sistema: 'Rádio' };
  let pular = false;

  function criarMensagem({ tipo, texto, variante, hora }) {
    const base = tipo === 'equipe' || tipo === 'aline' ? tipo : 'sistema';
    const msg = document.createElement('div');
    msg.className = `msg msg--${base}${variante ? ` msg--${variante}` : ''}`;

    if (base !== 'sistema') {
      const meta = document.createElement('div');
      meta.className = 'msg__meta';
      const autor = document.createElement('span');
      autor.className = 'msg__autor';
      autor.textContent = AUTORES[base];
      const h = document.createElement('span');
      h.className = 'msg__hora';
      h.textContent = hora ?? horaUtc();
      meta.append(autor, h);
      msg.append(meta);
    }

    const balao = document.createElement('div');
    balao.className = 'msg__balao';
    balao.textContent = texto;
    msg.append(balao);
    el.conversa.append(msg);
    el.conversa.scrollTop = el.conversa.scrollHeight;
    return { msg, balao };
  }

  function registrar(m) {
    estado.log.push({ ...m, hora: horaUtc() });
    if (estado.log.length > 80) estado.log.splice(0, estado.log.length - 80);
    salvar();
  }

  /** Mostra a mensagem; falas da Aline são "digitadas" (Esc ou clique pula). */
  async function dizer(m) {
    registrar(m);
    if (m.tipo !== 'aline' || semAnimacao) { criarMensagem(m); return; }

    const { msg, balao } = criarMensagem({ ...m, texto: '' });
    msg.classList.add('digitando');
    pular = false;
    for (const letra of m.texto) {
      if (pular) break;
      balao.textContent += letra;
      el.conversa.scrollTop = el.conversa.scrollHeight;
      await esperar(letra === '\n' || letra === '.' ? 90 : 18);
    }
    balao.textContent = m.texto;
    msg.classList.remove('digitando');
  }

  async function falas(lista) {
    for (const m of lista) {
      await dizer(m);
      await esperar(semAnimacao ? 0 : 250);
    }
  }

  // -------------------------------------------------------------------------
  // Limite de transmissão (a regra "sem força bruta" vira mecânica do jogo)
  // -------------------------------------------------------------------------
  const envios = [];
  function enlaceCaiu() {
    const agora = Date.now();
    if (agora < estado.bloqueioAte) return Math.ceil((estado.bloqueioAte - agora) / 1000);
    while (envios.length && agora - envios[0] > 10000) envios.shift();
    envios.push(agora);
    if (envios.length > 6) {
      estado.bloqueioAte = agora + 20000;
      salvar();
      return 20;
    }
    return 0;
  }

  function sinalizarQueda(segundos) {
    el.aoVivo.classList.add('caiu');
    el.aoVivo.lastChild.textContent = 'Sem sinal';
    setTimeout(() => {
      el.aoVivo.classList.remove('caiu');
      el.aoVivo.lastChild.textContent = 'Em escuta';
    }, segundos * 1000);
  }

  // -------------------------------------------------------------------------
  // Validação de chave
  // -------------------------------------------------------------------------
  async function derivar(valor, sal) {
    const codificar = new TextEncoder();
    const material = await crypto.subtle.importKey('raw', codificar.encode(valor), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: codificar.encode(sal), iterations: ITERACOES },
      material, 256,
    );
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /** Normaliza o que a equipe digitou: sem espaços nas pontas, sem prefixo 0x, maiúsculas. */
  function normalizarChave(v) {
    return v.trim().replace(/^0x/i, '').toUpperCase();
  }

  async function transmitirChave(args) {
    const [numTexto, ...resto] = args;
    const numero = Number(numTexto);
    const valor = normalizarChave(resto.join(' '));

    if (![1, 2, 3].includes(numero) || !valor) {
      return dizer({ tipo: 'sistema', variante: 'info', texto: 'Formato: /chave N VALOR\nExemplo: /chave 1 ABC123' });
    }
    if (estado.chaves.includes(numero)) {
      return dizer({ tipo: 'aline', texto: `A chave ${numero} já entrou no quórum. Faltam ${3 - estado.chaves.length}.` });
    }
    const chave = CHAVES[numero];
    if (!chave.hash) {
      return dizer({ tipo: 'sistema', variante: 'erro', texto: `[CONFIG] A chave ${numero} ainda não foi cadastrada pela organização.` });
    }
    if (!window.crypto?.subtle) {
      return dizer({ tipo: 'sistema', variante: 'erro', texto: '[ERRO] Este navegador não valida chaves. Abra o rádio por http://localhost ou https.' });
    }

    await dizer({ tipo: 'sistema', texto: `Transmitindo chave ${numero} para a B.E.R.T.H.A....` });
    const confere = (await derivar(valor, chave.sal)) === chave.hash;

    if (!confere) {
      estado.erros += 1;
      salvar();
      return dizer({ tipo: 'sistema', variante: 'erro', texto: `[B.E.R.T.H.A.] Chave ${numero} rejeitada. Assinatura não confere com o registro de ${chave.dona}.` });
    }

    estado.chaves.push(numero);
    estado.chaves.sort();
    salvar();
    atualizarQuorum(true);
    await dizer({ tipo: 'sistema', variante: 'ok', texto: `[B.E.R.T.H.A.] Chave ${numero} aceita · ${chave.dona} · quórum ${estado.chaves.length}/3` });

    if (liberado()) {
      atualizarSinal(); atualizarTemperatura();
      await falas([
        { tipo: 'sistema', variante: 'ok', texto: 'PROTOCOLO DE LOCKDOWN ANULADO · portas destravadas · refrigeração em potência máxima' },
        { tipo: 'aline', texto: 'Ouvi as travas! O ar gelado voltou. Vocês conseguiram. Obrigada, de verdade. Estou saindo do módulo agora.' },
      ]);
    } else {
      await dizer({ tipo: 'aline', texto: `Senti um clique no painel! Faltam ${3 - estado.chaves.length}.` });
    }
  }

  // -------------------------------------------------------------------------
  // Comandos
  // -------------------------------------------------------------------------
  let confirmarReinicio = false;

  const COMANDOS = {
    '/ajuda': () => dizer({ tipo: 'sistema', variante: 'info', texto: AJUDA }),
    '/help': () => COMANDOS['/ajuda'](),

    '/teste': () => {
      const perda = el.perda.textContent;
      return dizer({ tipo: 'sistema', variante: liberado() ? 'ok' : 'info',
        texto: `DIAGNÓSTICO DO ENLACE\nportadora   145,800 MHz (VHF)\nsinal       ${el.dbm.textContent}\nperda       ${perda}\ntransponder ${liberado() ? 'operacional' : 'DEGRADADO'}\nresultado   ${liberado() ? 'enlace estável' : 'enlace instável · use mensagens curtas'}` });
    },

    '/status': () => {
      const linhas = [1, 2, 3].map((n) =>
        `chave ${n}  ${estado.chaves.includes(n) ? '[ACEITA] ' : '[------] '} ${CHAVES[n].dona}`);
      return dizer({ tipo: 'sistema', variante: liberado() ? 'ok' : 'info',
        texto: `QUÓRUM ${estado.chaves.length}/3\n${linhas.join('\n')}\ntemperatura ${el.temp.textContent}` });
    },

    '/chave': (args) => transmitirChave(args),

    '/limpar': () => {
      el.conversa.replaceChildren();
      estado.log = [];
      salvar();
      return dizer({ tipo: 'sistema', texto: 'Conversa limpa. O progresso do quórum continua salvo.' });
    },

    '/reiniciar': (args) => {
      if (args[0] === 'confirmar' && confirmarReinicio) {
        localStorage.removeItem(ARMAZEM);
        location.reload();
        return undefined;
      }
      confirmarReinicio = true;
      return dizer({ tipo: 'sistema', variante: 'erro', texto: 'Isso apaga chaves aceitas e dicas liberadas neste navegador.\nPara confirmar: /reiniciar confirmar' });
    },
  };

  for (const pessoa of Object.keys(DICAS)) {
    COMANDOS[`/${pessoa}`] = () => {
      const nivel = estado.dicas[pessoa];
      const lista = DICAS[pessoa];
      const texto = lista[Math.min(nivel, lista.length - 1)];
      const ultima = nivel >= lista.length - 1;
      estado.dicas[pessoa] = Math.min(nivel + 1, lista.length);
      salvar();
      return falas([
        { tipo: 'aline', texto },
        { tipo: 'sistema', texto: ultima
          ? 'Todas as dicas sobre essa pessoa já foram liberadas.'
          : `Dica ${nivel + 1}/${lista.length} · repita o comando para outra` },
      ]);
    };
  }
  // Aceita também a grafia com espaço/acento mais comum.
  COMANDOS['/ana'] = COMANDOS['/anajulia'];

  async function processar(bruto) {
    const texto = bruto.trim();
    if (!texto) return;

    await dizer({ tipo: 'equipe', texto });

    const queda = enlaceCaiu();
    if (queda) {
      sinalizarQueda(queda);
      await dizer({ tipo: 'sistema', variante: 'erro', texto: `[ESTÁTICA] Transmissões demais em sequência. Enlace fora por ${queda}s.` });
      return;
    }

    await esperar(semAnimacao ? 0 : sorteio(350, 800));

    if (texto.startsWith('/')) {
      const [cmd, ...args] = texto.split(/\s+/);
      const fn = COMANDOS[cmd.toLowerCase()];
      if (cmd.toLowerCase() !== '/reiniciar') confirmarReinicio = false;
      if (fn) return fn(args);
      return dizer({ tipo: 'sistema', texto: `Comando ${cmd} desconhecido. Digite /ajuda.` });
    }

    const regra = CONVERSA.find(([padrao]) => padrao.test(texto));
    return dizer({ tipo: 'aline', texto: regra ? regra[1] : NAO_ENTENDI[sorteio(0, NAO_ENTENDI.length - 1)] });
  }

  // -------------------------------------------------------------------------
  // Entrada: histórico, autocompletar e atalhos
  // -------------------------------------------------------------------------
  const historico = [];
  let posHistorico = 0;
  let ocupado = false;

  function travar(sim) {
    // Não usar disabled no botão: isso bloqueia o envio por Enter no campo.
    ocupado = sim;
    el.enviar.classList.toggle('ocupado', sim);
    el.conversa.setAttribute('aria-busy', String(sim));
  }

  // Enviar enquanto a Aline ainda "digita" não perde nada: a mensagem entra
  // na fila e a fala atual termina na hora.
  const fila = [];

  async function enviar(texto) {
    if (!texto.trim()) return;
    historico.push(texto);
    posHistorico = historico.length;
    el.entrada.value = '';
    fila.push(texto);
    if (ocupado) { pular = true; return; }
    await drenar();
  }

  async function drenar() {
    travar(true);
    try {
      while (fila.length) {
        try {
          await processar(fila.shift());
        } catch (erro) {
          await dizer({ tipo: 'sistema', variante: 'erro', texto: `[ERRO DE ENLACE] ${erro.message}` });
        }
      }
    } finally {
      travar(false);
      el.entrada.focus();
    }
  }

  function montarAtalhos() {
    for (const cmd of ['/ajuda', '/status', '/chave ']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'atalho';
      b.textContent = cmd.trim();
      b.addEventListener('click', () => {
        if (cmd.endsWith(' ')) { el.entrada.value = cmd; el.entrada.focus(); } else enviar(cmd);
      });
      el.atalhos.append(b);
    }
  }

  function ligarEventos() {
    el.form.addEventListener('submit', (ev) => { ev.preventDefault(); enviar(el.entrada.value); });

    el.entrada.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowUp' && historico.length) {
        ev.preventDefault();
        posHistorico = Math.max(0, posHistorico - 1);
        el.entrada.value = historico[posHistorico];
      } else if (ev.key === 'ArrowDown' && historico.length) {
        ev.preventDefault();
        posHistorico = Math.min(historico.length, posHistorico + 1);
        el.entrada.value = historico[posHistorico] ?? '';
      } else if (ev.key === 'Tab' && el.entrada.value.startsWith('/')) {
        const inicio = el.entrada.value.toLowerCase();
        const achado = Object.keys(COMANDOS).find((c) => c.startsWith(inicio) && c !== inicio);
        if (achado) { ev.preventDefault(); el.entrada.value = `${achado} `; }
      }
    });

    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') pular = true; });
    el.conversa.addEventListener('click', () => { pular = true; });
  }

  // -------------------------------------------------------------------------
  // Início
  // -------------------------------------------------------------------------
  async function iniciar() {
    iniciarTelemetria();
    montarAtalhos();
    ligarEventos();

    if (estado.log.length) {
      for (const m of estado.log) criarMensagem(m);
      criarMensagem({ tipo: 'sistema', texto: 'Enlace retomado' });
    } else {
      travar(true);
      await falas(BOAS_VINDAS);
      travar(false);
      if (fila.length) await drenar();
    }
    el.entrada.focus();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
