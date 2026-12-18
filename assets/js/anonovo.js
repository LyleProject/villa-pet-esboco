// Villa Pet: decoração de Ano Novo.
// Céu noturno com estrelas, fogos de artifício em canvas (rastros e faíscas que caem com a gravidade),
// confete metálico, serpentinas em SVG e contagem regressiva para a virada. Tudo gerado em código.

const TAU = Math.PI * 2;
const mistura = (a, b, t) => a + (b - a) * t;
const limite = (v, a, b) => (v < a ? a : v > b ? b : v);
const sorteio = (a, b) => a + Math.random() * (b - a);
const escolher = (lista) => lista[(Math.random() * lista.length) | 0];

// Sorteio com semente: estrelas e serpentinas saem sempre no mesmo lugar.
function sorteador(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* =====================================================================
   Estrelas
   ===================================================================== */

function criarEstrelas(tela, heroi) {
  const ctx = tela.getContext('2d');
  const CORES = ['rgb(255, 255, 255)', 'rgb(206, 222, 255)', 'rgb(255, 233, 190)'];
  let L = 0, A = 0, dpr = 1, estrelas = [], chave = '';

  function montar() {
    const l = heroi.clientWidth, a = heroi.clientHeight;
    const nova = `${l}x${a}`;
    if (!l || !a || nova === chave) return false;
    chave = nova; L = l; A = a;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1500000 / (L * A)));
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    const rnd = sorteador(20270101);
    const quantas = limite(Math.round((L * A) / 3600), 90, 300);
    estrelas = [];
    for (let i = 0; i < quantas; i++) {
      const grande = rnd() < 0.055;
      estrelas.push({
        x: rnd() * L,
        y: Math.pow(rnd(), 1.6) * A * 0.94,           // mais estrelas no alto do céu
        r: grande ? mistura(1.25, 1.85, rnd()) : mistura(0.45, 1.15, rnd()),
        a: mistura(0.45, 1, rnd()), w: mistura(0.5, 2.2, rnd()), f: rnd() * TAU,
        cor: rnd() < 0.2 ? 2 : rnd() < 0.5 ? 1 : 0, grande,
      });
    }
    return true;
  }

  function desenhar(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Apaga só o entorno de cada estrela, em vez da tela inteira
    for (const e of estrelas) { const c = e.grande ? e.r * 4.4 + 2 : e.r + 2; ctx.clearRect(e.x - c, e.y - c, c * 2, c * 2); }
    ctx.lineWidth = 0.6;
    for (const e of estrelas) {
      const pisca = 0.62 + 0.38 * Math.sin(t * e.w + e.f);
      ctx.globalAlpha = e.a * pisca;
      ctx.fillStyle = CORES[e.cor];
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill();
      if (e.grande) {
        const c = e.r * 4.4 * pisca;
        ctx.globalAlpha = e.a * pisca * 0.5;
        ctx.strokeStyle = CORES[e.cor];
        ctx.beginPath(); ctx.moveTo(e.x - c, e.y); ctx.lineTo(e.x + c, e.y); ctx.moveTo(e.x, e.y - c); ctx.lineTo(e.x, e.y + c); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function limpar() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, tela.width, tela.height); chave = ''; estrelas = []; }
  return { montar, desenhar, limpar };
}

/* =====================================================================
   Fogos de artifício
   ===================================================================== */

// Cada paleta: tom quente do início, cor principal e cor do fim do rastro.
const PALETAS = [
  ['#FFF6D8', '#F8D474', '#E2AC3C'],   // dourado
  ['#FFFFFF', '#E6EDF8', '#B4C1D6'],   // prateado
  ['#FFF9EA', '#F8E2B4', '#DDB872'],   // champanhe
  ['#FFE6B8', '#FFB347', '#F39200'],   // laranja da marca
  ['#FFF5C2', '#FFD84F', '#FFC20E'],   // amarelo da marca
  ['#E2ECFF', '#86B2FF', '#3F78DC'],   // azul da marca, clareado para o céu noturno
];
const SORTEIO_PALETA = [0, 0, 0, 1, 1, 2, 3, 4, 5, 5];
const TIPOS = ['peonia', 'peonia', 'crisantemo', 'crisantemo', 'salgueiro', 'anel', 'cometas'];
const NIVEIS = [1, 0.6, 0.28];

function criarFogos(tela, heroi) {
  const ctx = tela.getContext('2d');
  let L = 0, A = 0, dpr = 1, chave = '', movel = false, escala = 1, maximo = 900, densidade = 110;
  let particulas = [], foguetes = [], claroes = [], fila = [], proximo = 0, ocioso = 0, sujo = false, economia = 0;
  const lotes = Array.from({ length: PALETAS.length * 9 }, () => []);
  const pontos = [], cabecas = [];

  // Brilho usado no clarão da explosão e na ponta do foguete
  const halo = document.createElement('canvas');
  halo.width = halo.height = 128;
  {
    const h = halo.getContext('2d');
    const g = h.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 252, 240, 1)');
    g.addColorStop(0.12, 'rgba(255, 236, 190, .72)');
    g.addColorStop(0.4, 'rgba(255, 205, 120, .2)');
    g.addColorStop(1, 'rgba(255, 190, 90, 0)');
    h.fillStyle = g; h.fillRect(0, 0, 128, 128);
  }
  // Um brilho pequeno na cor de cada paleta, para a ponta das faíscas
  const pontas = PALETAS.map(([quente, cor]) => {
    const t = document.createElement('canvas');
    t.width = t.height = 32;
    const h = t.getContext('2d');
    const g = h.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, quente); g.addColorStop(0.22, cor + 'CC'); g.addColorStop(0.55, cor + '33'); g.addColorStop(1, cor + '00');
    h.fillStyle = g; h.fillRect(0, 0, 32, 32);
    return t;
  });

  function montar() {
    const l = heroi.clientWidth, cheio = heroi.clientHeight;
    const a = Math.min(cheio, Math.round((window.innerHeight || cheio) * 0.96));
    const nova = `${l}x${cheio}`;
    if (!l || !a || nova === chave) return false;
    chave = nova; L = l; A = a;
    tela.style.height = A + 'px';
    movel = L < 700;
    escala = movel ? 0.6 : limite(L / 1440, 0.76, 1.12);
    maximo = movel ? 340 : 1000;
    densidade = movel ? 54 : 116;
    economia = 0;
    dpr = Math.min(window.devicePixelRatio || 1, movel ? 1.25 : 1.5, Math.sqrt(1300000 / (L * A)));
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    particulas = []; foguetes = []; claroes = []; fila = [];
    return true;
  }

  function nova(x, y, vx, vy, vida, arr, g, pal, cintila) {
    const p = { x, y, px: x, py: y, vx, vy, vida, total: vida, arr, g, pal, cintila, grosso: false, emite: 0 };
    particulas.push(p);
    return p;
  }

  function esfera(x, y, n, V, vida0, vida1, arr, g, pal, cintila) {
    for (let i = 0; i < n && particulas.length < maximo; i++) {
      const ang = Math.random() * TAU, z = Math.random() * 2 - 1;
      const v = V * Math.sqrt(1 - z * z) * sorteio(0.94, 1.06);
      nova(x, y, Math.cos(ang) * v, Math.sin(ang) * v, sorteio(vida0, vida1), arr, g, pal, cintila);
    }
  }

  function estourar(x, y, tipo = escolher(TIPOS), pal = escolher(SORTEIO_PALETA)) {
    if (maximo - particulas.length < 30) return;
    const V = sorteio(300, 440) * escala;
    const n = Math.round(sorteio(0.82, 1.15) * densidade);
    claroes.push({ x, y, r: V * 0.7, vida: 0.34, total: 0.34 });
    if (tipo === 'peonia') {
      esfera(x, y, n, V, 1.0, 1.5, 2.0, 58 * escala + 20, pal, false);
      if (Math.random() < 0.55) esfera(x, y, Math.round(n * 0.32), V * 0.45, 0.9, 1.3, 2.0, 50 * escala + 20, escolher(SORTEIO_PALETA), true);
    } else if (tipo === 'crisantemo') {
      esfera(x, y, n, V * 0.92, 1.5, 2.1, 1.55, 46 * escala + 20, pal, true);
    } else if (tipo === 'salgueiro') {
      esfera(x, y, Math.round(n * 0.8), V * 0.74, 2.2, 3.0, 1.15, 92 * escala + 28, Math.random() < 0.7 ? 0 : 2, true);
    } else if (tipo === 'anel') {
      const giro = Math.random() * TAU, achata = sorteio(0.4, 0.9), m = Math.round(n * 0.55);
      const cg = Math.cos(giro), sg = Math.sin(giro);
      for (let i = 0; i < m && particulas.length < maximo; i++) {
        const a = (i / m) * TAU, ex = Math.cos(a) * V * 0.95, ey = Math.sin(a) * V * 0.95 * achata;
        nova(x, y, ex * cg - ey * sg, ex * sg + ey * cg, sorteio(1.1, 1.4), 2.0, 50 * escala + 20, pal, false);
      }
      esfera(x, y, Math.round(n * 0.36), V * 0.4, 0.9, 1.3, 2.0, 50 * escala + 20, escolher(SORTEIO_PALETA), true);
    } else {
      const m = movel ? 9 : 13, desvio = Math.random() * TAU;
      for (let i = 0; i < m; i++) {
        const a = desvio + (i / m) * TAU + sorteio(-0.12, 0.12), v = V * sorteio(0.86, 1.04);
        nova(x, y, Math.cos(a) * v, Math.sin(a) * v, sorteio(1.3, 1.7), 1.6, 62 * escala + 20, pal, false).grosso = true;
      }
    }
  }

  // Região do céu onde os fogos estouram: a parte alta do topo, visível sem rolar a página
  function alvo() {
    const visivel = Math.min(A, window.innerHeight || A);
    return [sorteio(L * 0.1, L * 0.9), sorteio(visivel * 0.13, visivel * 0.5)];
  }

  function lancar() {
    if (foguetes.length >= (movel ? 2 : 4)) return;
    const [ax, ay] = alvo();
    const x0 = ax + sorteio(-70, 70) * escala, y0 = A + 6;
    const T = 0.85 + (y0 - ay) / 1000;
    foguetes.push({ x: x0, y: y0, x0, y0, vx: (ax - x0) / T, vy: (-2 * (y0 - ay)) / T, g: (2 * (y0 - ay)) / (T * T), t: 0, T, emite: 0, fase: Math.random() * TAU });
  }

  function agendar(t) {
    lancar();
    if (Math.random() < (movel ? 0.2 : 0.34)) fila.push(t + sorteio(0.22, 0.5));
    proximo = t + (movel ? sorteio(1.5, 2.9) : sorteio(0.9, 2.1)) * (economia > 1 ? 1.5 : 1);
  }

  // Abertura: uma pequena salva assim que a página aparece
  function abrir(t) { fila.push(t + 0.15, t + 0.55, t + 1.0); proximo = t + 2.2; }

  function passo(t, dt, semLancar) {
    if (!semLancar) {
      while (fila.length && fila[0] <= t) { fila.shift(); lancar(); }
      if (t >= proximo) agendar(t);
    }

    const vazio = !particulas.length && !foguetes.length && !claroes.length;
    if (vazio) {
      ocioso += dt;
      if (sujo && ocioso > 0.7) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, tela.width, tela.height); sujo = false; }
      if (!sujo) return;
    } else { ocioso = 0; sujo = true; }

    // Esmaece o quadro anterior: é o que deixa os rastros
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1 - Math.exp(-dt * 6.4);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, tela.width, tela.height);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // Foguetes subindo
    for (let i = foguetes.length - 1; i >= 0; i--) {
      const f = foguetes[i];
      f.t += dt;
      const tt = Math.min(f.t, f.T), px = f.x, py = f.y;
      f.x = f.x0 + f.vx * tt + Math.sin(tt * 17 + f.fase) * 1.1;
      f.y = f.y0 + f.vy * tt + 0.5 * f.g * tt * tt;
      const some = 1 - Math.pow(tt / f.T, 3) * 0.6;
      ctx.globalAlpha = 0.9 * some; ctx.strokeStyle = '#FFE7AE'; ctx.lineWidth = movel ? 1.7 : 2.1;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(f.x, f.y); ctx.stroke();
      ctx.globalAlpha = 0.85 * some; ctx.drawImage(halo, f.x - 7, f.y - 7, 14, 14);
      f.emite += dt * (movel ? 34 : 58);
      while (f.emite >= 1) {
        f.emite -= 1;
        if (particulas.length < maximo) nova(f.x, f.y, sorteio(-12, 12), sorteio(8, 46), sorteio(0.22, 0.5), 3, 70, 0, true);
      }
      if (f.t >= f.T) { foguetes.splice(i, 1); estourar(f.x, f.y); }
    }

    // Faíscas (o brilho na ponta fica só no começo do voo; em aparelho lento, sai de cena)
    const corte = economia ? 2 : movel ? 0.58 : 0.42;
    for (const l of lotes) l.length = 0;
    pontos.length = 0; cabecas.length = 0;
    for (let i = particulas.length - 1; i >= 0; i--) {
      const p = particulas[i];
      p.vida -= dt;
      if (p.vida <= 0) { particulas[i] = particulas[particulas.length - 1]; particulas.pop(); continue; }
      const k = Math.exp(-p.arr * dt);
      p.vx *= k; p.vy = p.vy * k + p.g * dt;
      p.px = p.x; p.py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const f = p.vida / p.total;
      if (p.grosso) {
        ctx.globalAlpha = Math.min(1, f * 2.2); ctx.strokeStyle = PALETAS[p.pal][0]; ctx.lineWidth = movel ? 2.3 : 3;
        ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        p.emite += dt * (movel ? 22 : 36);
        while (p.emite >= 1) {
          p.emite -= 1;
          if (particulas.length < maximo) nova(p.x, p.y, p.vx * 0.12 + sorteio(-16, 16), p.vy * 0.12 + sorteio(-16, 16), sorteio(0.35, 0.75), 2.4, 74, p.pal, true);
        }
        continue;
      }
      if (p.cintila && f < 0.5) {
        const r = Math.random();
        if (r < 0.2) pontos.push(p.x, p.y);
        if (r < 0.46) continue;                      // some por um instante: é o cintilar
      }
      const estagio = f > 0.78 ? 0 : f > 0.3 ? 1 : 2;
      const nivel = f > 0.5 ? 0 : f > 0.2 ? 1 : 2;
      lotes[(p.pal * 3 + estagio) * 3 + nivel].push(p.px, p.py, p.x, p.y);
      if (f > corte) cabecas.push(p.pal, p.x, p.y);
    }
    ctx.lineWidth = movel ? 1.7 : 1.9;
    for (let i = 0; i < lotes.length; i++) {
      const l = lotes[i];
      if (!l.length) continue;
      ctx.globalAlpha = NIVEIS[i % 3];
      ctx.strokeStyle = PALETAS[(i / 9) | 0][((i / 3) | 0) % 3];
      ctx.beginPath();
      for (let j = 0; j < l.length; j += 4) { ctx.moveTo(l[j], l[j + 1]); ctx.lineTo(l[j + 2], l[j + 3]); }
      ctx.stroke();
    }
    if (cabecas.length) {
      const r = movel ? 3.4 : 4.4;
      ctx.globalAlpha = 0.5;
      for (let j = 0; j < cabecas.length; j += 3) ctx.drawImage(pontas[cabecas[j]], cabecas[j + 1] - r, cabecas[j + 2] - r, r * 2, r * 2);
    }
    if (pontos.length) {
      ctx.globalAlpha = 0.95; ctx.fillStyle = '#FFFFFF';
      for (let j = 0; j < pontos.length; j += 2) ctx.fillRect(pontos[j] - 1, pontos[j + 1] - 1, 2, 2);
    }

    // Clarão de cada explosão
    for (let i = claroes.length - 1; i >= 0; i--) {
      const c = claroes[i];
      c.vida -= dt;
      if (c.vida <= 0) { claroes.splice(i, 1); continue; }
      const a = c.vida / c.total;
      ctx.globalAlpha = a * a * 0.3;
      ctx.drawImage(halo, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // Quadro parado, para quem prefere menos movimento: três fogos já abertos no céu
  function parado() {
    const visivel = Math.min(A, window.innerHeight || A);
    const cena = [[0.2, 0.3, 'crisantemo', 0], [0.56, 0.17, 'peonia', 1], [0.84, 0.36, 'salgueiro', 0]];
    for (const [fx, fy, tipo, pal] of cena) estourar(L * fx, visivel * fy, tipo, pal);
    for (let i = 0; i < 34; i++) passo(0, 1 / 60, true);
    particulas = []; claroes = [];
  }

  function limpar() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, tela.width, tela.height);
    tela.style.height = '';
    chave = ''; particulas = []; foguetes = []; claroes = []; fila = [];
  }

  // Chamado quando o aparelho não está dando conta: menos faíscas por explosão
  function aliviar() {
    if (economia >= 2) return;
    economia++;
    maximo = Math.round(maximo * 0.62);
    densidade = Math.round(densidade * 0.72);
  }

  return { montar, passo, abrir, parado, limpar, aliviar };
}

/* =====================================================================
   Confete metálico
   ===================================================================== */

// brilho, frente e verso de cada papel metalizado
const METAIS = [
  ['#FFF4C9', '#E9BC4E', '#9C6F1C'],
  ['#FFFFFF', '#D9E2EF', '#8493AB'],
  ['#FFF8E6', '#F2D9A6', '#B8935A'],
  ['#D3E2FF', '#4C86E6', '#1F4E9C'],
  ['#FFE4B5', '#FFA92E', '#C56F00'],
];
const SORTEIO_METAL = [0, 0, 0, 1, 1, 2, 2, 3, 4];

function criarConfete(tela, heroi) {
  const ctx = tela.getContext('2d');
  let L = 0, A = 0, dpr = 1, pecas = [], chave = '';

  function novaPeca(espalhar) {
    const z = sorteio(0.6, 1.3), sorte = Math.random();
    const forma = sorte < 0.16 ? 1 : sorte < 0.34 ? 2 : 0;       // 1 = lantejoula, 2 = tirinha, 0 = retângulo
    return {
      x: Math.random() * L, y: espalhar ? Math.random() * A : -16,
      w: (forma === 2 ? sorteio(11, 17) : forma === 1 ? sorteio(4.5, 7) : sorteio(5.5, 9.5)) * z,
      h: (forma === 2 ? sorteio(2, 3) : sorteio(3.5, 5.5)) * z,
      z, vy: sorteio(34, 82) * z, rot: Math.random() * TAU, vr: sorteio(-2.2, 2.2),
      vira: Math.random() * TAU, vv: sorteio(2.2, 6.5) * (Math.random() < 0.5 ? -1 : 1),
      amp: sorteio(14, 46), freq: sorteio(0.6, 1.7), fase: Math.random() * TAU,
      metal: METAIS[escolher(SORTEIO_METAL)], forma, alfa: mistura(0.6, 1, (z - 0.6) / 0.7),
    };
  }

  function montar() {
    const l = heroi.clientWidth, a = heroi.clientHeight;
    const nova = `${l}x${a}`;
    if (!l || !a || nova === chave) return false;
    chave = nova; L = l; A = a;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1500000 / (L * A)));
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    pecas = Array.from({ length: limite(Math.round((L * A) / 14500), 28, 78) }, () => novaPeca(true));
    return true;
  }

  function desenhar(t, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const p of pecas) if (p.lado) ctx.clearRect(p.ex, p.ey, p.lado, p.lado);
    const vento = 9 * Math.sin(t * 0.17) + 5 * Math.sin(t * 0.41 + 2);
    for (let i = 0; i < pecas.length; i++) {
      const p = pecas[i];
      p.y += p.vy * dt;
      p.x += (vento * p.z + Math.cos(t * p.freq + p.fase) * p.amp * p.freq) * dt;
      p.rot += p.vr * dt; p.vira += p.vv * dt;
      if (p.y > A + 18) { pecas[i] = novaPeca(false); continue; }
      if (p.x < -20) p.x += L + 40; else if (p.x > L + 20) p.x -= L + 40;
      const c = Math.cos(p.rot) * dpr, s = Math.sin(p.rot) * dpr, fy = Math.cos(p.vira);
      ctx.setTransform(c, s, -s * fy, c * fy, p.x * dpr, p.y * dpr);
      ctx.globalAlpha = p.alfa;
      ctx.fillStyle = fy > 0.9 ? p.metal[0] : fy > 0 ? p.metal[1] : p.metal[2];
      if (p.forma === 1) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, TAU); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      const raio = (Math.max(p.w, p.h) / 2 + 2) * dpr;
      p.ex = Math.floor(p.x * dpr - raio); p.ey = Math.floor(p.y * dpr - raio); p.lado = Math.ceil(raio * 2) + 1;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }

  function limpar() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, tela.width, tela.height); chave = ''; pecas = []; }
  return { montar, desenhar, limpar };
}

/* =====================================================================
   Serpentinas
   ===================================================================== */

const FITAS = [
  ['#FBE7A8', '#B9872A'],   // dourada
  ['#F4F7FB', '#8E9CB3'],   // prateada
  ['#FFD25F', '#D98A00'],   // amarelo e laranja da marca
  ['#7FAAF2', '#1F4E9C'],   // azul da marca
  ['#FBEBCB', '#C2A064'],   // champanhe
];

function desenharFita(comp, amp, volta, [clara, escura], espessura) {
  const cx = amp + espessura;
  const n = (v) => v.toFixed(1);
  let frente = '', verso = '';
  const meias = Math.ceil(comp / (volta / 2));
  for (let k = 0; k < meias; k++) {
    const y0 = (k * volta) / 2, y1 = Math.min(comp, ((k + 1) * volta) / 2);
    const lado = k % 2 ? 1 : -1;
    const x0 = cx + lado * amp * (0.45 + (0.55 * y0) / comp), x1 = cx - lado * amp * (0.45 + (0.55 * y1) / comp);
    const d = `M${n(x0)} ${n(y0)}C${n(x0)} ${n(y0 + (y1 - y0) * 0.56)} ${n(x1)} ${n(y0 + (y1 - y0) * 0.44)} ${n(x1)} ${n(y1)}`;
    if (k % 2) verso += d; else frente += d;
  }
  return `<path d="${verso}" stroke="${escura}" stroke-width="${n(espessura * 0.86)}"/>`
    + `<path d="${frente}" stroke="${clara}" stroke-width="${n(espessura)}"/>`
    + `<path d="${frente}" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="${n(espessura * 0.2)}"/>`;
}

function montarSerpentinas(caixa, zona) {
  const L = caixa.clientWidth, Z = zona.clientHeight;
  if (!L || !Z) return;
  const rnd = sorteador(2027);
  const pedacos = [];
  const fita = (x, comp, amp, volta, cor, espessura, giro) => {
    const larg = (amp + espessura) * 2;
    pedacos.push(`<svg class="serp" viewBox="0 0 ${larg.toFixed(1)} ${comp.toFixed(1)}" width="${larg.toFixed(1)}" height="${comp.toFixed(1)}" fill="none" stroke-linecap="round" `
      + `style="left:${(x - larg / 2).toFixed(1)}px;--t:${mistura(4.2, 7.4, rnd()).toFixed(2)}s;--d:${(-rnd() * 7).toFixed(2)}s;--g:${giro.toFixed(1)}deg">`
      + desenharFita(comp, amp, volta, cor, espessura) + '</svg>');
  };
  // Franja curta ao longo do topo: fica toda acima do cabeçalho
  const passo = L < 700 ? 46 : 70;
  let i = 0;
  for (let x = passo * 0.9; x < L - passo * 0.6; x += passo * mistura(0.72, 1.28, rnd())) {
    fita(x, Z * mistura(0.5, 0.98, rnd()), mistura(4.5, 7.5, rnd()), mistura(15, 21, rnd()), FITAS[i++ % FITAS.length], mistura(3.4, 4.6, rnd()), mistura(2.2, 4.4, rnd()));
  }
  // Fitas compridas só nas margens, onde não há texto nem botão
  if (L < 700) {
    fita(7, Z + 46, 3.6, 17, FITAS[0], 3.4, 1.6);
    fita(L - 7, Z + 58, 3.6, 18, FITAS[3], 3.4, 1.6);
  } else {
    const margem = Math.max(20, (L - 1200) / 2);
    const n = margem > 90 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const x = 16 + k * Math.min(40, margem * 0.4);
      fita(x, Z + mistura(90, 150, rnd()), 6, mistura(19, 24, rnd()), FITAS[(k * 2) % FITAS.length], 4.6, 2);
      fita(L - x, Z + mistura(90, 150, rnd()), 6, mistura(19, 24, rnd()), FITAS[(k * 2 + 3) % FITAS.length], 4.6, 2);
    }
  }
  caixa.innerHTML = pedacos.join('');
}

/* =====================================================================
   Contagem regressiva
   ===================================================================== */

function criarContagem() {
  const caixa = document.querySelector('[data-contagem]');
  if (!caixa) return { parar() {} };
  const campos = {};
  caixa.querySelectorAll('[data-c]').forEach((e) => { campos[e.dataset.c] = e; });
  // A virada acontece à meia-noite de Caieiras (horário de Brasília, UTC-3)
  const ano = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(new Date());
  const virada = Date.UTC(ano + 1, 0, 1, 3, 0, 0);
  document.querySelectorAll('[data-proximo-ano]').forEach((e) => { e.textContent = String(ano + 1); });

  function atualizar() {
    const falta = Math.max(0, Math.floor((virada - Date.now()) / 1000));
    const valores = { dias: Math.floor(falta / 86400), horas: Math.floor((falta % 86400) / 3600), min: Math.floor((falta % 3600) / 60), seg: falta % 60 };
    for (const nome in campos) {
      const texto = String(valores[nome]).padStart(2, '0'), campo = campos[nome];
      if (campo.textContent === texto) continue;
      campo.textContent = texto;
      campo.classList.remove('tique');
      void campo.offsetWidth;
      campo.classList.add('tique');
    }
  }
  atualizar();
  const relogio = setInterval(atualizar, 1000);
  return { parar() { clearInterval(relogio); } };
}

/* =====================================================================
   Início
   ===================================================================== */

export function iniciar({ reduzido }) {
  const heroi = document.querySelector('.heroi');
  const zona = document.querySelector('.topo-epoca');
  const caixaSerp = document.querySelector('[data-serpentinas]');
  const estrelas = criarEstrelas(document.querySelector('[data-cena="estrelas"]'), heroi);
  const fogos = criarFogos(document.querySelector('[data-cena="fundo"]'), heroi);
  const confete = criarConfete(document.querySelector('[data-cena="frente"]'), heroi);
  const contagem = criarContagem();

  let ativo = true, visivel = true, quadro = 0, anterior = 0, conta = 0, larguraSerp = 0, media = 0.0167, amostras = 0;
  const inicio = performance.now();
  const agora = () => (performance.now() - inicio) / 1000;

  function montar() {
    const mudouE = estrelas.montar();
    const mudouF = fogos.montar();
    const mudouC = confete.montar();
    if (caixaSerp && caixaSerp.clientWidth !== larguraSerp) { larguraSerp = caixaSerp.clientWidth; montarSerpentinas(caixaSerp, zona); }
    if (mudouE) estrelas.desenhar(agora());
    if (mudouC) confete.desenhar(agora(), 0);
    if (mudouF) { if (reduzido) fogos.parado(); else fogos.abrir(agora()); }
  }

  function passo(instante) {
    quadro = 0;
    if (!ativo) return;
    const t = (instante - inicio) / 1000;
    const dt = anterior ? Math.min(0.05, Math.max(0, t - anterior)) : 0.016;
    anterior = t;
    // Se os quadros estão demorando, alivia os fogos para a página continuar fluida
    media = media * 0.94 + dt * 0.06;
    if (++amostras > 90 && media > 0.0245) { fogos.aliviar(); amostras = 0; media = 0.0167; }
    fogos.passo(t, dt, false);
    confete.desenhar(t, dt);
    if (conta++ % 5 === 0) estrelas.desenhar(t);
    agendar();
  }
  function agendar() {
    if (ativo && visivel && !document.hidden && !reduzido && !quadro) quadro = requestAnimationFrame(passo);
  }
  function retomar() { anterior = 0; amostras = 0; media = 0.0167; agendar(); }

  const observador = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; retomar(); });
  observador.observe(heroi);
  document.addEventListener('visibilitychange', retomar);

  // As bolhas das taças só se mexem quando o convite está na tela
  const cartao = document.querySelector('.convite__cartao');
  const vigia = new IntersectionObserver(([e]) => { cartao.classList.toggle('dormindo', !e.isIntersecting); });
  if (cartao) vigia.observe(cartao);

  let espera = 0;
  const redimensionador = new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(montar, 160); });
  redimensionador.observe(heroi);

  montar();
  agendar();

  return {
    parar() {
      ativo = false;
      cancelAnimationFrame(quadro);
      clearTimeout(espera);
      observador.disconnect();
      vigia.disconnect();
      if (cartao) cartao.classList.remove('dormindo');
      redimensionador.disconnect();
      document.removeEventListener('visibilitychange', retomar);
      contagem.parar();
      estrelas.limpar(); fogos.limpar(); confete.limpar();
      if (caixaSerp) caixaSerp.innerHTML = '';
    },
  };
}
