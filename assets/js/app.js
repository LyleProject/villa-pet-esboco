// Villa Pet: comportamento da página.
// Selo aberto/fechado, cabeçalho, entrada das seções e troca das versões de época.

const raiz = document.documentElement;
const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Horário de funcionamento (America/Sao_Paulo) ---------- */
// Para trocar o horário, altere aqui e no texto da seção "Horário e endereço".
const HORARIOS = {
  0: [8, 14], // domingo
  1: [9, 20], 2: [9, 20], 3: [9, 20], 4: [9, 20], 5: [9, 20], 6: [9, 20], // segunda a sábado
};
const DIAS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function agoraEmSaoPaulo() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date());
  const v = {};
  for (const p of partes) v[p.type] = p.value;
  return { dia: DIAS[v.weekday], hora: +v.hour % 24, minuto: +v.minute, ano: +v.year, mes: +v.month, diaDoMes: +v.day };
}

const hora = (h) => `${h}h`;

function situacao() {
  const a = agoraEmSaoPaulo();
  const [abre, fecha] = HORARIOS[a.dia];
  const minutos = a.hora * 60 + a.minuto;
  if (minutos >= abre * 60 && minutos < fecha * 60) {
    return { aberto: true, curto: 'Aberto agora', longo: `Aberto agora · fecha às ${hora(fecha)}`, dia: a.dia };
  }
  if (minutos < abre * 60) {
    return { aberto: false, curto: 'Fechado agora', longo: `Fechado agora · abre hoje às ${hora(abre)}`, dia: a.dia };
  }
  const amanha = HORARIOS[(a.dia + 1) % 7];
  return { aberto: false, curto: 'Fechado agora', longo: `Fechado agora · abre amanhã às ${hora(amanha[0])}`, dia: a.dia };
}

function atualizarStatus() {
  let s;
  try { s = situacao(); } catch (erro) { return; }
  document.querySelectorAll('[data-status]').forEach((el) => {
    el.hidden = false;
    el.classList.toggle('aberto', s.aberto);
    el.classList.toggle('fechado', !s.aberto);
    el.querySelector('[data-status-texto]').textContent = el.dataset.status === 'longo' ? s.longo : s.curto;
  });
  document.querySelectorAll('.horarios [data-dias]').forEach((linha) => {
    linha.classList.toggle('hoje', linha.dataset.dias.split(',').includes(String(s.dia)));
  });
}
atualizarStatus();
setInterval(atualizarStatus, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizarStatus(); });

/* ---------- Ano no rodapé ---------- */
try {
  const { ano } = agoraEmSaoPaulo();
  document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = ano; });
} catch (erro) { /* mantém o ano escrito no HTML */ }

/* ---------- Cabeçalho: ganha fundo ao rolar ---------- */
const cabecalho = document.querySelector('[data-cabecalho]');
const zona = document.querySelector('.topo-epoca');
let agendado = false;
function conferirCabecalho() {
  agendado = false;
  cabecalho.classList.toggle('preso', window.scrollY > zona.offsetHeight + 6);
}
window.addEventListener('scroll', () => {
  if (!agendado) { agendado = true; requestAnimationFrame(conferirCabecalho); }
}, { passive: true });
conferirCabecalho();

/* ---------- Entrada suave das seções ---------- */
if ('IntersectionObserver' in window) {
  const observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      observador.unobserve(el);
      el.classList.add('visivel');
      const atraso = (parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0) * 90;
      // Depois da entrada, devolve o elemento ao estilo normal (para as reações ao toque ficarem rápidas).
      setTimeout(() => el.classList.remove('revelar', 'visivel'), 950 + atraso);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  document.querySelectorAll('.revelar').forEach((el) => observador.observe(el));
}
// As animações do topo descansam quando o topo sai da tela
const heroi = document.querySelector('.heroi');
if (heroi && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { raiz.classList.toggle('topo-fora', !e.isIntersecting); }).observe(heroi);
}

// O aquário só se mexe quando está na tela
const aquario = document.querySelector('[data-aquario]');
if (aquario && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { aquario.classList.toggle('dormindo', !e.isIntersecting); }).observe(aquario);
}
window.villaPetPronto = true;

/* ---------- Versões de época ---------- */
const CORES_DO_NAVEGADOR = { padrao: '#FFF8EC', natal: '#113A2E', anonovo: '#030817' };
const NOMES_NA_URL = { natal: 'natal', anonovo: 'ano-novo', padrao: 'ano-todo' };
const MODULOS = {
  natal: () => import('./natal.js'),
  anonovo: () => import('./anonovo.js'),
};
let decoracao = null;
let pedido = 0;

async function aplicarEpoca(epoca) {
  const meu = ++pedido;
  raiz.dataset.epoca = epoca;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', CORES_DO_NAVEGADOR[epoca]);
  document.querySelectorAll('[data-epoca-botao]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.epocaBotao === epoca));
  });
  if (decoracao) { decoracao.parar(); decoracao = null; }
  conferirCabecalho();
  if (!MODULOS[epoca]) return;
  try {
    const modulo = await MODULOS[epoca]();
    if (meu !== pedido) return;
    decoracao = modulo.iniciar({ reduzido: movimentoReduzido.matches });
  } catch (erro) {
    console.error('Não foi possível carregar a decoração:', erro);
  }
}

document.querySelectorAll('[data-epoca-botao]').forEach((botao) => {
  botao.addEventListener('click', () => {
    const epoca = botao.dataset.epocaBotao;
    abrirPrevia(false);
    if (epoca === raiz.dataset.epoca) return;
    const url = new URL(location.href);
    url.searchParams.set('previa', NOMES_NA_URL[epoca]);
    history.replaceState(null, '', url);
    aplicarEpoca(epoca);
    window.scrollTo({ top: 0, behavior: movimentoReduzido.matches ? 'auto' : 'smooth' });
  });
});

// O seletor fica recolhido na margem e só abre ao clicar na aba
const previa = document.querySelector('[data-previa]');
const aba = document.querySelector('[data-previa-aba]');
function abrirPrevia(aberta) {
  previa.classList.toggle('fechada', !aberta);
  aba.setAttribute('aria-expanded', String(aberta));
}
aba.addEventListener('click', () => abrirPrevia(previa.classList.contains('fechada')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirPrevia(false); });
document.addEventListener('pointerdown', (e) => { if (!previa.contains(e.target)) abrirPrevia(false); });

movimentoReduzido.addEventListener?.('change', () => aplicarEpoca(raiz.dataset.epoca));
aplicarEpoca(raiz.dataset.epoca || 'padrao');
