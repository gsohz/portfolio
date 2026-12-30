// Miniatura do Palco: a posição de cada voz define lado, volume e brilho do som.
const cena = document.getElementById('cena');
const botao = document.getElementById('tocar');
const VOZES = [ // nota, frequência, x e y de 0 a 1 (y = 0 é o fundo do palco), cor por altura da nota
  ['Dó', 130.81, .14, .66, '#a78bfa'], ['Sol', 196.00, .27, .38, '#a78bfa'],
  ['Dó', 261.63, .42, .24, '#f59e6c'], ['Mi', 329.63, .58, .24, '#f59e6c'],
  ['Sol', 392.00, .73, .38, '#ffcb52'], ['Si', 493.88, .86, .66, '#ffcb52'],
];
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
let audio, saida, tocando = false;

const vozes = VOZES.map(([nota, freq, x, y, cor]) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'voz';
  el.style.setProperty('--cor', cor);
  el.innerHTML = `<span>${nota}</span>`;
  const v = { el, nota, freq, x, y };
  el.addEventListener('pointerdown', e => el.setPointerCapture(e.pointerId));
  el.addEventListener('pointermove', e => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    const r = cena.getBoundingClientRect();
    mover(v, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  el.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key];
    if (d) { e.preventDefault(); mover(v, v.x + d[0], v.y + d[1]); }
  });
  cena.append(el);
  mover(v, x, y);
  return v;
});

function mover(v, x, y) {
  v.x = limitar(x, .07, .93);
  v.y = limitar(y, .16, .82);
  v.el.style.left = v.x * 100 + '%';
  v.el.style.top = v.y * 100 + '%';
  const lado = v.x < .4 ? 'à esquerda' : v.x > .6 ? 'à direita' : 'no centro';
  v.el.setAttribute('aria-label', `Voz ${v.nota}, ${lado}, ${v.y < .45 ? 'longe' : 'perto'}. Use as setas para mover.`);
  if (v.pan) ajustar(v);
}

function ajustar(v) {
  const t = audio.currentTime, perto = (v.y - .16) / .66;
  v.pan.pan.setTargetAtTime((v.x - .5) * 2, t, .05);
  v.ganho.gain.setTargetAtTime(.025 + perto * .11, t, .05);
  v.filtro.frequency.setTargetAtTime(350 + perto * perto * 3200, t, .05);
}

function montar() {
  audio = new AudioContext();
  saida = audio.createGain();
  saida.gain.value = 0;
  saida.connect(audio.destination);
  for (const v of vozes) {
    v.filtro = new BiquadFilterNode(audio, { type: 'lowpass', Q: .6 });
    v.ganho = new GainNode(audio, { gain: 0 });
    v.pan = new StereoPannerNode(audio);
    v.filtro.connect(v.ganho).connect(v.pan).connect(saida);
    for (const desvio of [-7, 6]) { // duas ondas desafinadas soam como mais de uma pessoa
      const o = new OscillatorNode(audio, { type: 'sawtooth', frequency: v.freq, detune: desvio + Math.random() * 4 });
      o.connect(v.filtro);
      o.start();
    }
    ajustar(v);
  }
}

function alternar(ligar) {
  if (ligar && !audio) montar();
  if (!audio || ligar === tocando) return;
  tocando = ligar;
  if (ligar) audio.resume();
  saida.gain.setTargetAtTime(ligar ? .5 : 0, audio.currentTime, ligar ? .4 : .12);
  cena.classList.toggle('tocando', ligar);
  botao.textContent = ligar ? 'Parar o som' : 'Ouvir o coro';
  botao.setAttribute('aria-pressed', ligar);
}
botao.addEventListener('click', () => alternar(!tocando));
// O som para sozinho quando o palco sai da tela ou a aba é escondida.
new IntersectionObserver(([e]) => { if (!e.isIntersecting) alternar(false); }).observe(cena);
document.addEventListener('visibilitychange', () => { if (document.hidden) alternar(false); });
