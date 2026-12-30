const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Luz da abertura: fios soltos à esquerda que se juntam num feixe só */
{
  const tela = document.getElementById('luz'), gl = tela.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;uniform float alto;
  void main(){
    vec2 u=gl_FragCoord.xy/r;float x=u.x,y=u.y,soma=0.,turq=0.;
    float junta=smoothstep(0.,mix(.62,.8,alto),x);
    float centro=mix(.46,.34,alto)+.05*sin(x*3.+t*.35)+m.y*.03*(1.-junta);
    for(int i=0;i<34;i++){
      float k=float(i)/33.-.5,f=float(i);
      float aberto=k*mix(.95,.035,junta)+(1.-junta)*.09*sin(x*(4.+mod(f,5.))+t*(.35+mod(f,7.)*.05)+f*1.7+m.x);
      float d=abs(y-centro-aberto)*r.y;
      float pulso=.55+.9*pow(.5+.5*sin(x*7.-t*1.6+f*2.4),8.);
      soma+=pulso*(.55/(d+.7)+.05*exp(-d*.03));
      turq+=pulso*.55/(d+.7)*junta;
    }
    vec3 cor=vec3(.05,.33,1.)*soma*.55+vec3(.16,.95,.9)*turq*.5;
    cor*=mix(.42,1.,smoothstep(.25,.6,x));
    cor=1.-exp(-cor*1.15);
    gl_FragColor=vec4(cor,max(cor.r,max(cor.g,cor.b)));
  }`;
  if (gl) {
    const prog = gl.createProgram();
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
      const U = n => gl.getUniformLocation(prog, n), ur = U('r'), ut = U('t'), um = U('m'), ua = U('alto');
      let leve = 1, lentos = 0, id = 0, visivel = false, antes = 0, mx = 0, my = 0, ax = 0, ay = 0;
      const pintar = t => {
        ax += (mx - ax) * .05; ay += (my - ay) * .05;
        gl.uniform2f(ur, tela.width, tela.height); gl.uniform1f(ut, t / 1000 + 20); gl.uniform2f(um, ax, ay); gl.uniform1f(ua, tela.height > tela.width ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const quadro = t => { id = visivel && !parado ? requestAnimationFrame(quadro) : 0; if (t - antes < 12) return;
        // computador fraco: desenha a luz com menos detalhe
        if (leve > .5 && t - antes > 26 && t - antes < 200 && ++lentos > 20) { leve -= .25; lentos = 0; medir(); }
        antes = t; pintar(t); };
      const medir = () => { const d = Math.min(devicePixelRatio || 1, 1.5) * leve, b = tela.getBoundingClientRect(); tela.width = b.width * d; tela.height = b.height * d; gl.viewport(0, 0, tela.width, tela.height); pintar(antes); };
      new ResizeObserver(medir).observe(tela);
      new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && !id) id = requestAnimationFrame(quadro); }).observe(tela);
      tela.parentElement.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; });
    }
  }
}

/* Envio: o relógio acompanha os arquivos */
if (!parado) {
  const caixa = document.querySelector('.envio'), relogio = document.getElementById('relogio');
  caixa.classList.add('roda');
  const inicio = performance.now() + 500;
  const contar = t => { const k = Math.min(1, Math.max(0, (t - inicio) / 2700)); relogio.textContent = Math.round(k * 29) + ' min'; if (k < 1) requestAnimationFrame(contar); };
  requestAnimationFrame(contar);
}

/* Como faço: o passo que está sendo lido define o que a mesa mostra */
{
  const mesa = document.getElementById('mesa'), passos = [...document.querySelectorAll('.passos li')];
  const ler = () => {
    const alvo = innerHeight * (innerWidth > 860 ? .55 : .8);
    let n = 0; passos.forEach((p, i) => { const r = p.getBoundingClientRect(); if (r.top + r.height * .25 < alvo) n = i; });
    if (mesa.dataset.passo !== String(n) || !passos[n].classList.contains('lendo')) { mesa.dataset.passo = n; passos.forEach((p, i) => p.classList.toggle('lendo', i === n)); }
  };
  addEventListener('scroll', ler, { passive: true }); addEventListener('resize', ler); ler();
}

/* Casos: abrir um problema roda a demonstração dele */
{
  const casos = [...document.querySelectorAll('.caso')], lista = document.getElementById('casos');
  const abrir = i => casos.forEach((c, j) => {
    const cena = c.querySelector('.cena-caso');
    c.querySelector('button').setAttribute('aria-expanded', i === j);
    cena.hidden = i !== j; cena.classList.remove('roda');
    if (i === j) { void cena.offsetWidth; cena.classList.add('roda'); }
  });
  casos.forEach((c, i) => c.querySelector('button').addEventListener('click', e => { abrir(i); if (e.currentTarget.getBoundingClientRect().top < 60) e.currentTarget.scrollIntoView({ block: 'start', behavior: 'instant' }); }));
  abrir(0);
  const ver = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ver.disconnect(); abrir(casos.findIndex(c => !c.querySelector('.cena-caso').hidden)); } }, { threshold: .35 });
  ver.observe(lista);

  const custo = document.getElementById('custo');
  const simular = () => {
    const v = +custo.value, c = .6 * (1 + v / 100);
    document.getElementById('quanto').textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%';
    [['b-receita', 1], ['b-custo', c], ['b-res', 1 - c]].forEach(([id, k]) => document.getElementById(id).style.transform = `scaleY(${k})`);
  };
  custo.addEventListener('input', simular); simular();
}

/* Menu: mostra em que parte da página a pessoa está */
{
  const links = [...document.querySelectorAll('.topo nav a')];
  const ver = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  addEventListener('scroll', () => { if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) links.forEach(a => a.hash === '#contato' ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }, { passive: true });
  ['inicio', ...links.map(a => a.hash.slice(1))].forEach(id => ver.observe(document.getElementById(id)));
}

/* Projetos: um detalhe vivo por cartão, e só no cartão que está à vista */
{
  const cartoes = [...document.querySelectorAll('.projeto')], pilha = document.querySelector('.pilha');
  const limita = (v, a, b) => Math.min(b, Math.max(a, v));
  let atual = null, id = 0, antes = 0, giroRolagem = 0, yAntes = scrollY;
  const rato = { x: 0, y: 0, perto: false };

  // Cafunezin: a bolinha rola pela borda da tela atrás do mouse; sem mouse, acompanha a rolagem
  const bolinha = document.getElementById('bolinha'), rola = bolinha.querySelector('.rola'), olhos = bolinha.querySelector('.aberto');
  let bx = 0, giro = 0, fimMimo = 0;
  const cafune = () => {
    const m = bolinha.parentElement.getBoundingClientRect(), lado = bolinha.offsetWidth, max = m.width - lado;
    const lido = limita((innerHeight - m.top) / (innerHeight + m.height * .3), 0, 1);
    const alvo = limita(rato.perto ? rato.x - m.left - lado / 2 : max * lido * .8, 0, max);
    const passo = parado ? alvo - bx : limita((alvo - bx) * .06, -14, 14); bx += passo;
    giro += ((bx - alvo) / (lado * .42) - giro) * .25; // termina sempre de pé
    bolinha.style.transform = `translateX(${bx}px)`;
    rola.style.transform = parado ? '' : `rotate(${giro}rad)`;
    const ox = rato.perto ? limita((rato.x - m.left - bx - lado / 2) / 30, -6, 6) : 3, oy = rato.perto ? limita((rato.y - m.bottom + lado / 2) / 40, -6, 5) : -3;
    olhos.style.transform = `translate(${ox}px, ${oy}px)`;
    bolinha.classList.toggle('atenta', rato.perto || Math.abs(alvo - bx) > 3);
  };
  bolinha.addEventListener('click', () => { bolinha.classList.remove('mimo'); void bolinha.offsetWidth; bolinha.classList.add('mimo'); clearTimeout(fimMimo); fimMimo = setTimeout(() => bolinha.classList.remove('mimo'), 2100); });

  // Enredia: a onda da marca, com os fios que se cruzam. Ela se abre perto do mouse e anda com a rolagem
  const onda = document.getElementById('onda'), c = onda.getContext('2d');
  let L = 0, A = 0, mx = .3, my = 0, forca = 0;
  const pintarOnda = t => {
    if (!L) return;
    const s = t / 1000 + giroRolagem, r = onda.getBoundingClientRect(), k = 680 / Math.max(L, 520), esc = A / 540 * 1.5;
    forca += ((rato.perto ? 1 : 0) - forca) * .06;
    if (rato.perto) { mx += ((rato.x - r.left) / L - mx) * .08; my += ((rato.y - r.top) / A - .5 - my) * .08; }
    c.clearRect(0, 0, L, A); c.globalCompositeOperation = 'lighter'; c.lineWidth = 1;
    const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(124,58,237,0)'); g.addColorStop(.12, '#8b5cf6'); g.addColorStop(.75, '#a78bfa'); g.addColorStop(1, 'rgba(167,139,250,.7)'); c.strokeStyle = g;
    for (let i = 0; i < 34; i++) {
      const v = i / 33 * Math.PI; c.beginPath();
      for (let x = -10; x <= L + 10; x += 10) {
        const T = x * k, perto = Math.exp(-(((x / L - mx) * 5) ** 2)) * forca;
        const meio = A * (L > 700 ? .7 : .6) + esc * (34 * Math.sin(T * .005 + s * .25) + 16 * Math.sin(T * .011 - s * .18) - (T - 340) * .1) + perto * my * A * .5;
        const y = meio + esc * (60 + 34 * Math.sin(T * .004 + s * .12) + perto * 46) * Math.cos(T * .0065 + s * .35 + v);
        x < 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.globalAlpha = .16 + .34 * Math.abs(Math.cos(v + s * .2)); c.stroke();
    }
  };
  new ResizeObserver(() => { const d = Math.min(devicePixelRatio || 1, 2); L = onda.clientWidth; A = onda.clientHeight; onda.width = L * d; onda.height = A * d; c.setTransform(d, 0, 0, d, 0, 0); pintarOnda(0); }).observe(onda);

  // Write Insonia: a agulha passa pelas faixas, como se a música tocasse
  const agulha = document.getElementById('agulha');
  const tocar = t => { agulha.style.transform = `translateX(${(t / 9000 % 1) * 100 - 100}%)`; };

  const quadro = t => {
    id = 0; if (!atual) return;
    if (t - antes >= 12) { antes = t; atual.classList.contains('cafune') ? cafune() : atual.classList.contains('enredia') ? pintarOnda(t) : atual.classList.contains('escreve') && tocar(t); }
    if (!parado && !atual.classList.contains('sem-cena')) id = requestAnimationFrame(quadro);
  };
  const escolher = () => {
    giroRolagem += limita(scrollY - yAntes, -80, 80) * .0025; yAntes = scrollY;
    const p = pilha.getBoundingClientRect();
    const novo = p.bottom < 0 || p.top > innerHeight ? null : cartoes.filter(e => e.getBoundingClientRect().top < innerHeight * .6).pop() || null;
    if (novo !== atual) { atual = novo; rato.perto = false; }
    if (atual && !id) id = requestAnimationFrame(quadro);
  };
  cartoes[0].classList.add('sem-cena'); // o Palco já tem a própria interação
  cartoes.forEach(e => {
    e.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' && e === atual) { rato.x = ev.clientX; rato.y = ev.clientY; rato.perto = true; } });
    e.addEventListener('pointerleave', () => { rato.perto = false; });
  });
  addEventListener('scroll', escolher, { passive: true }); addEventListener('resize', escolher); escolher();
}
