// Villa Pet: decoração de Natal.
// Guirlanda de pinheiro desenhada em canvas (galhos em camadas, bolas de vidro, laços, pinhas),
// cordão de luzes com piscar orgânico e neve com profundidade. Tudo gerado em código.

const TAU = Math.PI * 2;
const mistura = (a, b, t) => a + (b - a) * t;
const limite = (v, a, b) => (v < a ? a : v > b ? b : v);

// Sorteio com semente: a guirlanda sai sempre igual, em qualquer aparelho.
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
   Enfeites
   ===================================================================== */

const VIDROS = {
  vermelho: ['#FFB3A6', '#DC2433', '#860D1B', '#4C0510'],
  ouro: ['#FFF7CC', '#F3BC2E', '#A8690A', '#6A4104'],
  azul: ['#BCD6FF', '#2D69CC', '#143A82', '#0A2050'],
  laranja: ['#FFE0A8', '#F39200', '#A65300', '#6B3400'],
  creme: ['#FFFFFF', '#F4E8CF', '#B9A479', '#8A744C'],
};

function desenharPata(c, x, y, t, cor) {
  c.save();
  c.translate(x, y);
  c.fillStyle = cor;
  c.beginPath(); c.ellipse(0, t * 0.22, t * 0.3, t * 0.25, 0, 0, TAU); c.fill();
  const dedos = [[-0.36, -0.08, -0.35], [-0.13, -0.33, -0.1], [0.13, -0.33, 0.1], [0.36, -0.08, 0.35]];
  for (const [dx, dy, giro] of dedos) {
    c.beginPath(); c.ellipse(dx * t, dy * t, t * 0.11, t * 0.15, giro, 0, TAU); c.fill();
  }
  c.restore();
}

function desenharBola(c, x, y, r, cor, comPata) {
  // Corpo de vidro
  const g = c.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.04, x, y, r);
  g.addColorStop(0, cor[0]); g.addColorStop(0.3, cor[1]); g.addColorStop(0.78, cor[2]); g.addColorStop(1, cor[3]);
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();

  c.save();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  // Reflexo dos galhos escuros logo acima
  c.fillStyle = 'rgba(4, 26, 15, .26)';
  c.beginPath(); c.ellipse(x + r * 0.2, y - r * 0.62, r * 0.9, r * 0.36, -0.25, 0, TAU); c.fill();
  // Luz quente rebatida por baixo (as lâmpadas do cordão)
  const g2 = c.createRadialGradient(x + r * 0.34, y + r * 0.66, 0, x + r * 0.34, y + r * 0.66, r * 0.85);
  g2.addColorStop(0, 'rgba(255, 220, 160, .62)'); g2.addColorStop(1, 'rgba(255, 190, 100, 0)');
  c.fillStyle = g2; c.fillRect(x - r, y - r, r * 2, r * 2);
  if (comPata) desenharPata(c, x + r * 0.08, y + r * 0.12, r * 0.95, 'rgba(255, 232, 160, .92)');
  // Borda mais clara (efeito do vidro na beirada)
  c.strokeStyle = 'rgba(255, 255, 255, .2)'; c.lineWidth = r * 0.08;
  c.beginPath(); c.arc(x, y, r * 0.95, 0, TAU); c.stroke();
  c.restore();

  // Brilho especular
  const g3 = c.createRadialGradient(x - r * 0.4, y - r * 0.44, 0, x - r * 0.4, y - r * 0.44, r * 0.44);
  g3.addColorStop(0, 'rgba(255, 255, 255, .98)'); g3.addColorStop(0.3, 'rgba(255, 255, 255, .55)'); g3.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = g3;
  c.beginPath(); c.arc(x - r * 0.4, y - r * 0.44, r * 0.44, 0, TAU); c.fill();
  // Reflexo curvo da "janela" e pontinhos das lâmpadas
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255, 255, 255, .5)'; c.lineWidth = Math.max(0.8, r * 0.07);
  c.beginPath(); c.arc(x, y, r * 0.74, Math.PI * 1.07, Math.PI * 1.33); c.stroke();
  c.fillStyle = 'rgba(255, 240, 200, .95)';
  c.beginPath(); c.arc(x + r * 0.46, y + r * 0.16, Math.max(0.6, r * 0.055), 0, TAU); c.fill();
  c.beginPath(); c.arc(x + r * 0.2, y + r * 0.56, Math.max(0.5, r * 0.04), 0, TAU); c.fill();

  // Tampa dourada e argola
  const gt = c.createLinearGradient(x - r * 0.24, 0, x + r * 0.24, 0);
  gt.addColorStop(0, '#7C5606'); gt.addColorStop(0.35, '#FFEAA3'); gt.addColorStop(0.6, '#D6A235'); gt.addColorStop(1, '#6F4B05');
  c.fillStyle = gt;
  c.beginPath(); c.rect(x - r * 0.22, y - r * 1.17, r * 0.44, r * 0.26); c.fill();
  c.strokeStyle = '#E2BB56'; c.lineWidth = Math.max(0.8, r * 0.07);
  c.beginPath(); c.arc(x, y - r * 1.27, r * 0.13, 0, TAU); c.stroke();
}

function desenharLaco(c, x, y, t) {
  // t = largura total do laço
  const e = t / 200;
  c.save();
  c.translate(x, y);
  c.scale(e, e);
  c.lineCap = 'round'; c.lineJoin = 'round';

  // Pontas caídas
  for (const d of [-1, 1]) {
    const g = c.createLinearGradient(d * 8, 0, d * 58, 128);
    g.addColorStop(0, '#9E1425'); g.addColorStop(0.45, '#C02234'); g.addColorStop(0.75, '#8A0F1F'); g.addColorStop(1, '#5C0813');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(d * -4, 4);
    c.bezierCurveTo(d * 12, 44, d * 30, 82, d * 54, 118);
    c.lineTo(d * 40, 108); c.lineTo(d * 30, 130);
    c.bezierCurveTo(d * 12, 96, d * 0, 60, d * -12, 14);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255, 150, 160, .32)'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(d * 2, 14); c.bezierCurveTo(d * 16, 50, d * 32, 84, d * 50, 112); c.stroke();
  }

  // Alças de veludo: miolo escuro, beirada mais clara
  for (const d of [-1, 1]) {
    const g = c.createRadialGradient(d * 54, -10, 6, d * 52, -8, 66);
    g.addColorStop(0, '#5A0812'); g.addColorStop(0.5, '#A01527'); g.addColorStop(0.85, '#CC2A3D'); g.addColorStop(1, '#E24B5C');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(d * 6, -4);
    c.bezierCurveTo(d * 28, -58, d * 94, -64, d * 102, -24);
    c.bezierCurveTo(d * 108, 10, d * 60, 34, d * 6, 12);
    c.closePath(); c.fill();
    // Dobra interna
    c.fillStyle = 'rgba(44, 2, 9, .6)';
    c.beginPath();
    c.moveTo(d * 12, 2);
    c.bezierCurveTo(d * 36, -30, d * 72, -36, d * 84, -18);
    c.bezierCurveTo(d * 64, -14, d * 38, -6, d * 12, 2);
    c.closePath(); c.fill();
    // Brilho aveludado na beirada
    c.strokeStyle = 'rgba(255, 160, 170, .42)'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(d * 16, -16); c.bezierCurveTo(d * 36, -52, d * 88, -56, d * 98, -24); c.stroke();
    c.strokeStyle = 'rgba(60, 4, 12, .5)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(d * 100, -10); c.bezierCurveTo(d * 96, 12, d * 58, 28, d * 14, 12); c.stroke();
  }

  // Nó
  const gn = c.createLinearGradient(-16, -18, 16, 20);
  gn.addColorStop(0, '#E24B5C'); gn.addColorStop(0.5, '#B01A2C'); gn.addColorStop(1, '#6E0A17');
  c.fillStyle = gn;
  c.beginPath();
  c.moveTo(-14, -14); c.quadraticCurveTo(0, -22, 14, -14); c.quadraticCurveTo(20, 2, 14, 18);
  c.quadraticCurveTo(0, 26, -14, 18); c.quadraticCurveTo(-20, 2, -14, -14);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255, 170, 178, .5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(0, -15, 8, -11); c.stroke();
  c.restore();
}

function desenharPinha(c, x, y, t, giro, rnd) {
  // t = largura da pinha; ela pende para baixo a partir de (x, y)
  const e = t / 40;
  c.save();
  c.translate(x, y); c.rotate(giro); c.scale(e, e);
  const g = c.createLinearGradient(-20, 0, 20, 0);
  g.addColorStop(0, '#24130A'); g.addColorStop(0.45, '#5C3B1F'); g.addColorStop(1, '#1F1008');
  c.fillStyle = g;
  c.beginPath(); c.ellipse(0, 31, 18.5, 31, 0, 0, TAU); c.fill();
  for (let linha = 0; linha < 9; linha++) {
    const yy = 5 + linha * 6.3;
    const meio = 18.5 * Math.sqrt(Math.max(0, 1 - Math.pow((yy - 31) / 31, 2)));
    const n = Math.max(1, Math.round((meio * 2) / 8.5));
    for (let i = 0; i < n; i++) {
      const xx = -meio + ((i + 0.5) * meio * 2) / n + (linha % 2 ? 1.6 : -1.6);
      const luz = 0.5 + 0.5 * (1 - Math.abs(xx + 5) / 22);
      c.fillStyle = `rgb(${Math.round(92 + 70 * luz)}, ${Math.round(56 + 48 * luz)}, ${Math.round(28 + 28 * luz)})`;
      c.beginPath();
      c.moveTo(xx - 5.2, yy - 2.5); c.quadraticCurveTo(xx, yy + 8.5, xx + 5.2, yy - 2.5); c.quadraticCurveTo(xx, yy + 0.8, xx - 5.2, yy - 2.5);
      c.closePath(); c.fill();
      c.strokeStyle = rnd() < 0.3 ? 'rgba(255, 255, 255, .7)' : 'rgba(228, 186, 132, .75)';
      c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(xx - 3.8, yy + 1.2); c.quadraticCurveTo(xx, yy + 6.6, xx + 3.8, yy + 1.2); c.stroke();
    }
  }
  c.restore();
}

function desenharFrutinhas(c, x, y, r) {
  const pos = [[0, 0], [r * 1.55, r * 0.5], [r * 0.55, r * 1.45]];
  for (const [dx, dy] of pos) {
    const g = c.createRadialGradient(x + dx - r * 0.3, y + dy - r * 0.35, r * 0.05, x + dx, y + dy, r);
    g.addColorStop(0, '#FF9A8C'); g.addColorStop(0.35, '#D81F2F'); g.addColorStop(1, '#6E0714');
    c.fillStyle = g;
    c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill();
  }
}

/* =====================================================================
   Guirlanda
   ===================================================================== */

function desenharGuirlanda(c, L, Z) {
  const rnd = sorteador(20261225);
  const u = Z / 140;
  const arcos = Math.max(2, Math.round(L / (Z * 1.95)));
  const vao = L / arcos;
  const topo = Z * 0.16, flecha = Z * 0.36, raio = Z * 0.215;
  const fracao = (x) => (((x % vao) + vao) % vao) / vao;
  const yEm = (x) => { const t = fracao(x); return topo + flecha * 4 * t * (1 - t); };
  const inclinacao = (x) => Math.atan((flecha * 4 * (1 - 2 * fracao(x))) / vao);
  const onda = (x) => Math.sin(x / (11 * u)) * raio * 0.42;

  // Lâmpadas do cordão (posições primeiro, para os galhos próximos ficarem iluminados)
  const luzes = [];
  for (let x = 14 * u + rnd() * 10 * u; x < L - 6 * u; x += mistura(38, 56, rnd()) * u) {
    luzes.push({
      x, y: yEm(x) + onda(x) + (rnd() - 0.5) * 4 * u, r: mistura(14, 19, rnd()) * u,
      b0: mistura(0.74, 0.86, rnd()), a1: mistura(0.08, 0.15, rnd()), f1: mistura(0.6, 1.5, rnd()), p1: rnd() * TAU,
      a2: mistura(0.03, 0.07, rnd()), f2: mistura(2.4, 5.2, rnd()), p2: rnd() * TAU,
      prox: rnd() * 7, ini: -9, dur: 1, prof: 0,
    });
  }
  const iluminacao = (x, y) => {
    let melhor = 0;
    for (const l of luzes) {
      const dx = l.x - x;
      if (dx > raio * 1.4 || dx < -raio * 1.4) continue;
      const d = Math.hypot(dx, l.y - y);
      const f = 1 - d / (raio * 1.25);
      if (f > melhor) melhor = f;
    }
    return melhor;
  };

  const camadas = [
    { passo: 4.2, comp: [1.35, 2.5], abre: 1.3, larg: 1.75, agulha: 0.5, cores: ['#04150D', '#071D12', '#0A2618', '#0C2D1C'], claras: null, quentes: null },
    { passo: 4.2, comp: [1.0, 1.95], abre: 1.02, larg: 1.3, agulha: 0.45, cores: ['#0F3A25', '#14492C', '#1A5733', '#1F6439'], claras: ['#2C7A45'], quentes: ['#4F8A42', '#7C9A48'] },
    { passo: 4.9, comp: [0.8, 1.65], abre: 0.86, larg: 1.12, agulha: 0.42, cores: ['#1F6A3B', '#287A44', '#33894D', '#419A58'], claras: ['#6FB868', '#97CF82'], quentes: ['#9DBB5C', '#C9CC6E', '#F2DC8C'] },
  ];

  const tracarCamada = (cam) => {
    const lotes = new Map();
    const lote = (cor) => { let p = lotes.get(cor); if (!p) { p = new Path2D(); lotes.set(cor, p); } return p; };
    const galhos = new Path2D();
    for (let x = -raio * 1.2; x < L + raio * 1.2; x += cam.passo * u * mistura(0.7, 1.3, rnd())) {
      const t = fracao(x);
      const bx = x, by = yEm(x) + (rnd() - 0.5) * raio * 0.55;
      let dir = inclinacao(x) + (t < 0.5 ? 0 : Math.PI);
      dir += (rnd() * 2 - 1) * cam.abre;
      const comp = raio * mistura(cam.comp[0], cam.comp[1], rnd());
      const px = bx + Math.cos(dir) * comp, py = by + Math.sin(dir) * comp + comp * 0.14;
      const desvio = (rnd() - 0.5) * comp * 0.36;
      const cx = (bx + px) / 2 - Math.sin(dir) * desvio, cy = (by + py) / 2 + Math.cos(dir) * desvio;
      galhos.moveTo(bx, by); galhos.quadraticCurveTo(cx, cy, px, py);
      const quente = cam.quentes ? iluminacao((bx + px) / 2, (by + py) / 2) : 0;
      const n = Math.max(5, Math.floor(comp / (2.05 * u)));
      for (let i = 1; i <= n; i++) {
        const f = (i - rnd() * 0.5) / n, g = 1 - f;
        const qx = g * g * bx + 2 * g * f * cx + f * f * px, qy = g * g * by + 2 * g * f * cy + f * f * py;
        const ang = Math.atan2(2 * g * (cy - by) + 2 * f * (py - cy), 2 * g * (cx - bx) + 2 * f * (px - cx));
        const tam = raio * cam.agulha * (1 - 0.55 * f) * mistura(0.75, 1.25, rnd());
        for (const lado of [-1, 1]) {
          const a = ang + lado * mistura(0.5, 0.86, rnd());
          let cor = cam.cores[(rnd() * cam.cores.length) | 0];
          if (cam.quentes && rnd() < quente * quente * 0.62) cor = cam.quentes[(rnd() * cam.quentes.length) | 0];
          else if (cam.claras && Math.sin(a) < -0.2 && rnd() < 0.42) cor = cam.claras[(rnd() * cam.claras.length) | 0];
          const p = lote(cor);
          p.moveTo(qx, qy); p.lineTo(qx + Math.cos(a) * tam, qy + Math.sin(a) * tam);
        }
      }
    }
    c.lineCap = 'round';
    c.strokeStyle = cam.claras ? '#3A2A14' : '#0B160E'; c.lineWidth = cam.larg * u * 1.15; c.stroke(galhos);
    c.lineWidth = Math.max(0.9, cam.larg * u);
    for (const [cor, p] of lotes) { c.strokeStyle = cor; c.stroke(p); }
  };

  // 1. Galhos do fundo e do meio
  tracarCamada(camadas[0]);
  tracarCamada(camadas[1]);

  // 2. Fio do cordão de luzes
  c.strokeStyle = '#06130C'; c.lineWidth = Math.max(1, 1.3 * u); c.lineCap = 'round';
  c.beginPath();
  for (let x = -4; x <= L + 4; x += 3) { const y = yEm(x) + onda(x); if (x === -4) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();

  // 3. Enfeites aninhados nos galhos
  const sequencia = ['vermelho', 'ouro', 'azul', 'laranja', 'creme'];
  let k = 0;
  for (let i = 0; i < arcos; i++) {
    const x0 = i * vao;
    for (const t of [0.2, 0.36, 0.66, 0.82]) {
      const x = x0 + (t + (rnd() - 0.5) * 0.05) * vao;
      desenharBola(c, x, yEm(x) + raio * mistura(0.42, 0.78, rnd()), raio * mistura(0.34, 0.43, rnd()), VIDROS[sequencia[k++ % sequencia.length]], false);
    }
    const xc = x0 + vao / 2, yc = yEm(xc);
    desenharPinha(c, xc - raio * 0.62, yc - raio * 0.2, raio * 0.92, 0.42, rnd);
    desenharPinha(c, xc + raio * 0.6, yc - raio * 0.28, raio * 0.86, -0.36, rnd);
    desenharFrutinhas(c, x0 + vao * 0.27, yEm(x0 + vao * 0.27) - raio * 0.3, raio * 0.15);
    desenharFrutinhas(c, x0 + vao * 0.74, yEm(x0 + vao * 0.74) - raio * 0.1, raio * 0.15);
  }
  for (const xb of [raio * 0.5, L - raio * 0.5]) desenharPinha(c, xb, yEm(xb) + raio * 0.1, raio * 0.9, xb < L / 2 ? 0.3 : -0.3, rnd);

  // 4. Galhos da frente, cobrindo parte dos enfeites
  tracarCamada(camadas[2]);

  // 5. Enfeites pendurados no centro de cada arco, com patinha
  for (let i = 0; i < arcos; i++) {
    const xc = (i + 0.5) * vao, yc = yEm(xc) + raio * 0.72;
    const r = raio * 0.62;
    c.strokeStyle = 'rgba(226, 187, 86, .9)'; c.lineWidth = Math.max(0.8, u);
    c.beginPath(); c.moveTo(xc, yc - raio * 0.7); c.lineTo(xc, yc + r * 0.2); c.stroke();
    desenharBola(c, xc, yc + r * 1.42, r, VIDROS[i % 2 ? 'ouro' : 'vermelho'], true);
  }

  // 6. Laços de veludo nos pontos altos
  for (let i = 1; i < arcos; i++) desenharLaco(c, i * vao, topo + raio * 0.3, raio * 3.5);

  // 7. Lâmpadas (o brilho é somado quadro a quadro)
  for (const l of luzes) {
    c.save();
    c.translate(l.x, l.y); c.rotate((rnd() - 0.5) * 1.6);
    c.fillStyle = '#0A1A10';
    c.fillRect(-1.5 * u, -5.2 * u, 3 * u, 3 * u);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 3.4 * u);
    g.addColorStop(0, '#FFFDF2'); g.addColorStop(0.55, '#FFE7A8'); g.addColorStop(1, '#FFB648');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(0, 0, 2.3 * u, 3.3 * u, 0, 0, TAU); c.fill();
    c.restore();
  }

  // 8. Geada e floquinhos de neve por cima dos galhos
  for (let x = 0; x < L; x += 2.6 * u) {
    if (rnd() < 0.5) continue;
    const y = yEm(x) - raio * mistura(0.15, 1.05, rnd());
    c.fillStyle = `rgba(255, 255, 255, ${mistura(0.35, 0.9, rnd()).toFixed(2)})`;
    c.beginPath(); c.arc(x + rnd() * 3 * u, y, mistura(0.6, 1.8, rnd()) * u, 0, TAU); c.fill();
  }
  for (let x = raio; x < L; x += mistura(16, 34, rnd()) * u) {
    const y = yEm(x) - raio * mistura(0.55, 0.95, rnd());
    const rx = mistura(4, 9, rnd()) * u, ry = rx * mistura(0.32, 0.46, rnd());
    const g = c.createRadialGradient(x, y - ry * 0.4, 0, x, y, rx);
    g.addColorStop(0, 'rgba(255, 255, 255, .95)'); g.addColorStop(0.6, 'rgba(236, 243, 252, .8)'); g.addColorStop(1, 'rgba(220, 232, 248, 0)');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rx, ry, (rnd() - 0.5) * 0.5, 0, TAU); c.fill();
  }

  return luzes;
}

function criarHalo(tam) {
  const t = Math.max(32, Math.round(tam));
  const tela = document.createElement('canvas');
  tela.width = tela.height = t;
  const c = tela.getContext('2d');
  const g = c.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
  g.addColorStop(0, 'rgba(255, 244, 214, 1)');
  g.addColorStop(0.07, 'rgba(255, 226, 160, .92)');
  g.addColorStop(0.2, 'rgba(255, 184, 88, .36)');
  g.addColorStop(0.45, 'rgba(255, 150, 50, .11)');
  g.addColorStop(0.75, 'rgba(255, 130, 40, .04)');
  g.addColorStop(1, 'rgba(255, 120, 30, 0)');
  c.fillStyle = g; c.fillRect(0, 0, t, t);
  return tela;
}

function intensidade(l, t) {
  let v = l.b0 + l.a1 * Math.sin(t * l.f1 + l.p1) + l.a2 * Math.sin(t * l.f2 + l.p2);
  if (t >= l.prox) {
    l.ini = t; l.dur = 0.35 + Math.random() * 0.85; l.prof = 0.4 + Math.random() * 0.5;
    l.prox = t + 2.5 + Math.random() * 9;
  }
  const k = (t - l.ini) / l.dur;
  if (k >= 0 && k < 1) {
    const e = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7;
    v *= 1 - l.prof * e * e * (3 - 2 * e);
  }
  return limite(v, 0.12, 1);
}

function criarGuirlanda(tela, zona) {
  const ctx = tela.getContext('2d');
  let dpr = 1, base = null, halo = null, luzes = [], chave = '';

  function montar() {
    const L = tela.clientWidth, A = tela.clientHeight, Z = zona.clientHeight;
    const novaDpr = Math.min(window.devicePixelRatio || 1, 2);
    const nova = `${L}x${A}@${novaDpr}`;
    if (!L || !Z || nova === chave) return false;
    chave = nova; dpr = novaDpr;
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);

    const folhagem = document.createElement('canvas');
    folhagem.width = tela.width; folhagem.height = tela.height;
    const f = folhagem.getContext('2d');
    f.scale(dpr, dpr);
    luzes = desenharGuirlanda(f, L, Z);

    // Sombra projetada na parede atrás da guirlanda
    base = document.createElement('canvas');
    base.width = tela.width; base.height = tela.height;
    const b = base.getContext('2d');
    b.shadowColor = 'rgba(0, 10, 6, .6)';
    b.shadowBlur = Z * 0.13 * dpr; b.shadowOffsetY = Z * 0.085 * dpr;
    b.drawImage(folhagem, 0, 0);
    halo = criarHalo(Z * 0.9 * dpr);
    return true;
  }

  function desenhar(t, fixo) {
    if (!base) return;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, tela.width, tela.height);
    ctx.drawImage(base, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (const l of luzes) {
      const b = fixo ? 0.9 : intensidade(l, t);
      const x = l.x * dpr, y = l.y * dpr;
      const R = l.r * 2.9 * dpr;
      ctx.globalAlpha = b * 0.34;
      ctx.drawImage(halo, x - R, y - R, R * 2, R * 2);
      const r = l.r * (0.95 + 0.4 * b) * dpr;
      ctx.globalAlpha = b * 0.92;
      ctx.drawImage(halo, x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  function limpar() { ctx.clearRect(0, 0, tela.width, tela.height); chave = ''; base = null; }
  return { montar, desenhar, limpar };
}

/* =====================================================================
   Neve
   ===================================================================== */

function criarNeve(tela, heroi) {
  const ctx = tela.getContext('2d');
  let L = 0, A = 0, dpr = 1, flocos = [], figuras = [], chave = '';

  function figura(paradas) {
    const t = 64, c = document.createElement('canvas');
    c.width = c.height = t;
    const g2 = c.getContext('2d');
    const g = g2.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
    for (const [p, a] of paradas) g.addColorStop(p, `rgba(255, 255, 255, ${a})`);
    g2.fillStyle = g; g2.fillRect(0, 0, t, t);
    return c;
  }

  function novoFloco(espalhar) {
    const z = Math.random();
    const frente = Math.random() < 0.07;
    return {
      x: Math.random() * L,
      y: espalhar ? Math.random() * A : -24,
      r: frente ? mistura(7, 15, Math.random()) : mistura(1, 3.5, z * z),
      v: frente ? mistura(90, 150, Math.random()) : mistura(16, 66, z),
      amp: mistura(5, 22, Math.random()), w: mistura(0.5, 1.6, Math.random()), fase: Math.random() * TAU,
      alfa: frente ? mistura(0.1, 0.22, Math.random()) : mistura(0.35, 0.95, z),
      fig: frente ? 2 : z > 0.55 ? 0 : 1,
      z: frente ? 1.7 : 0.3 + z,
    };
  }

  function montar() {
    const l = heroi.clientWidth, a = heroi.clientHeight;
    const nova = `${l}x${a}`;
    if (!l || !a || nova === chave) return false;
    chave = nova; L = l; A = a;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1700000 / (L * A)));
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    if (!figuras.length) {
      figuras = [
        figura([[0, 1], [0.45, 0.95], [1, 0]]),          // floco nítido
        figura([[0, 0.9], [0.2, 0.6], [1, 0]]),          // floco macio, ao longe
        figura([[0, 0.75], [0.55, 0.62], [1, 0]]),       // floco desfocado, bem à frente
      ];
    }
    const quantos = limite(Math.round((L * A) / 5200), 48, 190);
    flocos = Array.from({ length: quantos }, () => novoFloco(true));
    return true;
  }

  function desenhar(t, dt) {
    ctx.clearRect(0, 0, tela.width, tela.height);
    const vento = 13 * Math.sin(t * 0.11) + 7 * Math.sin(t * 0.31 + 1);
    for (let i = 0; i < flocos.length; i++) {
      const f = flocos[i];
      f.y += f.v * dt;
      f.x += (vento * f.z + Math.cos(t * f.w + f.fase) * f.amp * f.w) * dt;
      if (f.y - f.r > A) { flocos[i] = novoFloco(false); continue; }
      if (f.x < -20) f.x += L + 40; else if (f.x > L + 20) f.x -= L + 40;
      ctx.globalAlpha = f.alfa;
      const d = f.r * 2 * dpr;
      ctx.drawImage(figuras[f.fig], (f.x - f.r) * dpr, (f.y - f.r) * dpr, d, d);
    }
    ctx.globalAlpha = 1;
  }

  function limpar() { ctx.clearRect(0, 0, tela.width, tela.height); chave = ''; flocos = []; }
  return { montar, desenhar, limpar };
}

/* =====================================================================
   Início
   ===================================================================== */

export function iniciar({ reduzido }) {
  const heroi = document.querySelector('.heroi');
  const zona = document.querySelector('.topo-epoca');
  const guirlanda = criarGuirlanda(document.querySelector('[data-guirlanda]'), zona);
  const neve = criarNeve(document.querySelector('[data-cena="frente"]'), heroi);

  let ativo = true, visivel = true, quadro = 0, anterior = 0, conta = 0;
  const inicio = performance.now();

  function montar() {
    const mudouG = guirlanda.montar();
    const mudouN = neve.montar();
    if (mudouG || reduzido) guirlanda.desenhar(0, true);
    if (mudouN || reduzido) neve.desenhar(0, 0);
  }

  function passo(agora) {
    quadro = 0;
    if (!ativo) return;
    const t = (agora - inicio) / 1000;
    const dt = anterior ? Math.min(0.05, t - anterior) : 0.016;
    anterior = t;
    neve.desenhar(t, dt);
    if (conta++ % 2 === 0) guirlanda.desenhar(t, false);
    agendar();
  }
  function agendar() {
    if (ativo && visivel && !document.hidden && !reduzido && !quadro) quadro = requestAnimationFrame(passo);
  }
  function retomar() { anterior = 0; agendar(); }

  const observador = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; retomar(); });
  observador.observe(heroi);
  document.addEventListener('visibilitychange', retomar);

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
      redimensionador.disconnect();
      document.removeEventListener('visibilitychange', retomar);
      guirlanda.limpar();
      neve.limpar();
    },
  };
}
