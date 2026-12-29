(function(){
  'use strict';
  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs){ var e = document.createElementNS(NS, tag); for(var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function fmt(n, d){ return n.toLocaleString('es-MX', {maximumFractionDigits: d == null ? 0 : d}); }
  function psi(bar){ return Math.round(bar * 14.5038 / 50) * 50; }
  $('#yr').textContent = new Date().getFullYear();

  requestAnimationFrame(function(){ setTimeout(function(){ document.documentElement.classList.add('loaded'); }, 60); });

  /* ===== header, botón flotante y parallax ===== */
  var hdr = $('#hdr'), fab = $('#fab'), par = $('#parallax'), ticking = false;
  function onScroll(){
    ticking = false;
    var y = window.scrollY;
    hdr.classList.toggle('solid', y > 40 || document.body.classList.contains('menu-open'));
    if(fab) fab.classList.toggle('show', y > window.innerHeight * .7);
    if(par && !reduce){
      var r = par.closest('.sectors').getBoundingClientRect();
      if(r.bottom > 0 && r.top < innerHeight){ par.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - innerHeight / 2) * -0.15 - 40).toFixed(1) + 'px,0)'; }
    }
  }
  window.addEventListener('scroll', function(){ if(!ticking){ ticking = true; requestAnimationFrame(onScroll); } }, {passive:true});
  onScroll();
  var burger = $('#burger');
  function setMenu(open){
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    onScroll();
  }
  burger.addEventListener('click', function(){ setMenu(!document.body.classList.contains('menu-open')); });
  $$('#nav a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && document.body.classList.contains('menu-open')){ setMenu(false); burger.focus(); } });

  /* ===== aparición al hacer scroll ===== */
  if('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.12, rootMargin:'0px 0px -40px 0px'});
    $$('.reveal').forEach(function(n){ io.observe(n); });
  } else { $$('.reveal').forEach(function(n){ n.classList.add('in'); }); }

  /* contador de cifras del hero */
  if(!reduce){
    $$('[data-count]').forEach(function(n){
      var end = +n.getAttribute('data-count'), t0 = null;
      n.textContent = '0';
      function f(t){ if(!t0) t0 = t; var k = Math.min(1, (t - t0) / 1400); n.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if(k < 1) requestAnimationFrame(f); }
      setTimeout(function(){ requestAnimationFrame(f); }, 900);
    });
  }

  /* ===== clases de presión: corte de manguera ===== */
  var CLASSES = {
    baja:   {t:'baja', c:'#5CC0C7', r:'Hasta 1,000 psi · 70 bar', d:'Para succión, retorno y líneas de baja presión. Su refuerzo textil, a veces con alambre helicoidal, evita que la manguera se colapse cuando la bomba succiona.', ref:'Trenza textil y alambre helicoidal', n:'SAE 100R4 · 100R6', u:'Succión, retorno, aire y agua', di:'½″ a 4″', layers:[{p:'textile', w:18}], lg:'#E6D3A8', lgt:'Trenza textil'},
    media:  {t:'mediana', c:'#86D3D8', r:'1,000 – 3,000 psi · 70 – 210 bar', d:'La manguera de uso general en maquinaria: una malla de acero trenzado le da fuerza sin perder flexibilidad. Ideal para circuitos de mediana presión y equipo agrícola.', ref:'1 malla de acero trenzado', n:'SAE 100R1AT · EN 853 1SN', u:'Implementos, dirección, equipo agrícola', di:'¼″ a 2″', layers:[{p:'braid', w:20}], lg:'#9FB1B0', lgt:'Malla de acero'},
    alta:   {t:'alta', c:'#F5A04A', r:'3,000 – 5,000 psi · 210 – 350 bar', d:'Dos mallas de acero separadas por una capa de hule. Es la más usada en retroexcavadoras, grúas y prensas por su balance entre presión, flexibilidad y precio.', ref:'2 mallas de acero trenzado', n:'SAE 100R2AT · EN 853 2SN', u:'Maquinaria de obra, prensas, volteos', di:'¼″ a 2″', layers:[{p:'braid', w:15},{p:'braid', w:15}], lg:'#9FB1B0', lgt:'Mallas de acero'},
    extrema:{t:'extrema', c:'#FF7A1F', r:'5,000 – 6,500 psi · 350 – 450 bar', d:'Cuatro o seis capas de alambre en espiral, cada una en sentido contrario. Resisten los picos y golpes de presión constantes de la maquinaria más pesada.', ref:'4 o 6 espirales de acero', n:'EN 856 4SP · 4SH · SAE 100R13', u:'Tractores de oruga, excavadoras, minería', di:'¼″ a 2″', layers:[{p:'spiral', w:9},{p:'spiral', w:9},{p:'spiral', w:9},{p:'spiral', w:9}], lg:'#B9C7C6', lgt:'Espirales de acero'}
  };
  var ringsG = $('#rings'), panel = $('#cls-panel'), curCls = null;
  function drawRings(L, instant){
    $$('.ring', ringsG).forEach(function(o){ o.classList.add('off'); setTimeout(function(){ o.remove(); }, 500); });
    var total = L.reduce(function(a, l){ return a + l.w; }, 0), gap = (98 - total) / (L.length + 1), r = 98;
    L.forEach(function(l, i){
      r += gap;
      var g = el('g', {'class': instant ? 'ring' : 'ring off'});
      g.appendChild(el('circle', {cx:250, cy:250, r:(r + l.w / 2).toFixed(1), fill:'none', stroke:'url(#' + l.p + ')', 'stroke-width':l.w}));
      ringsG.appendChild(g);
      if(!instant) setTimeout(function(){ g.classList.remove('off'); }, 120 + i * 140);
      r += l.w;
    });
  }
  function setCls(k, first){
    if(k === curCls) return; curCls = k;
    var c = CLASSES[k];
    $$('.tab').forEach(function(t){ var on = t.getAttribute('data-k') === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if(on) panel.setAttribute('aria-labelledby', t.id); });
    function fill(){
      $('#c-title').innerHTML = 'Presión <span style="color:' + c.c + '">' + c.t + '</span>';
      $('#c-range').textContent = c.r; $('#c-desc').textContent = c.d;
      $('#c-ref').textContent = c.ref; $('#c-norm').textContent = c.n; $('#c-use').textContent = c.u; $('#c-dia').textContent = c.di;
      $('#lg-ref').style.background = c.lg; $('#lg-reft').textContent = c.lgt;
    }
    if(first || reduce){ fill(); } else { panel.classList.add('out'); setTimeout(function(){ fill(); panel.classList.remove('out'); }, 280); }
    drawRings(c.layers, first || reduce);
  }
  var tabs = $$('.tab');
  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ setCls(t.getAttribute('data-k')); });
    t.addEventListener('keydown', function(e){
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if(d){ e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click(); }
    });
  });
  setCls('media', true);

  /* ===== manómetro ===== */
  var MAXP = 6500;
  function ang(v){ return -120 + v / MAXP * 240; }
  function pt(v, R){ var a = ang(v) * Math.PI / 180; return [200 + R * Math.sin(a), 205 - R * Math.cos(a)]; }
  function arc(a, b, R){ var p1 = pt(a, R), p2 = pt(b, R), large = (ang(b) - ang(a)) > 180 ? 1 : 0; return 'M' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2); }
  var ZONES = [
    {from:0, to:1000, c:'#3FA2A8', t:'Presión baja'},
    {from:1000, to:3000, c:'#0E747A', t:'Presión mediana'},
    {from:3000, to:5000, c:'#F59A1E', t:'Presión alta'},
    {from:5000, to:6500, c:'#E85500', t:'Presión extrema'}
  ];
  ZONES.forEach(function(z){ z.el = el('path', {d:arc(z.from, z.to, 147), stroke:z.c, 'stroke-width':12, fill:'none', opacity:.45}); $('#zones').appendChild(z.el); });
  for(var v = 0; v <= MAXP; v += 250){
    var major = v % 1000 === 0, a = pt(v, 139), b = pt(v, major ? 123 : v % 500 === 0 ? 128 : 132);
    $('#ticks').appendChild(el('line', {x1:a[0].toFixed(2), y1:a[1].toFixed(2), x2:b[0].toFixed(2), y2:b[1].toFixed(2), stroke:'#06363B', 'stroke-width': major ? 2.4 : 1.1, 'stroke-linecap':'round', opacity: major ? 1 : .55}));
    if(major){ var q = pt(v, 106), t = el('text', {x:q[0].toFixed(2), y:(q[1] + 6).toFixed(2)}); t.textContent = v / 1000; $('#nums').appendChild(t); }
  }
  var needle = $('#needle'), gv = $('#gv'), gu = $('#gu');
  var cur = 0, vel = 0, target = 0, raf = null, gaugeLive = false;
  function render(x){
    needle.setAttribute('transform', 'rotate(' + ang(Math.max(-90, Math.min(6590, x))).toFixed(2) + ' 200 205)');
    var s = Math.max(0, x);
    gv.textContent = fmt(Math.round(s / 10) * 10);
    gu.textContent = fmt(s / 14.5038, 1) + ' bar';
  }
  function step(){
    vel = (vel + (target - cur) * 0.085) * 0.8; cur += vel; render(cur);
    if(Math.abs(target - cur) > 0.2 || Math.abs(vel) > 0.2){ raf = requestAnimationFrame(step); } else { cur = target; render(cur); raf = null; }
  }
  function gaugeTo(v){ target = v; if(!gaugeLive) return; if(reduce){ cur = v; render(v); return; } if(!raf) raf = requestAnimationFrame(step); }
  function zoneOf(bar){ bar = bar * 14.5038; for(var i = 0; i < ZONES.length; i++){ if(bar <= ZONES[i].to) return ZONES[i]; } return ZONES[3]; }

  /* ===== calculadora de presión ===== */
  var SIZES = ['¼″','⅜″','½″','⅝″','¾″','1″','1¼″','1½″','2″'];
  var SIZES_TXT = ['1/4','3/8','1/2','5/8','3/4','1','1-1/4','1-1/2','2'];
  var MM = [6.4, 9.5, 12.7, 15.9, 19.0, 25.4, 31.8, 38.1, 50.8];
  var DASH = [4, 6, 8, 10, 12, 16, 20, 24, 32];
  /* bar de trabajo por diámetro (null = no se fabrica en esa medida) */
  var HOSES = [
    {n:'R4', d:'Succión y retorno, trenza textil', p:[null,null,null,null,21,17,14,10,7]},
    {n:'R1AT', d:'1 malla de acero · 1SN', p:[225,180,160,130,105,88,63,50,40]},
    {n:'R2AT', d:'2 mallas de acero · 2SN', p:[400,330,275,250,215,165,125,90,80]},
    {n:'R12', d:'4 espirales, servicio pesado', p:[null,280,280,280,280,280,210,175,175]},
    {n:'4SP', d:'4 espirales de acero', p:[450,445,415,350,350,280,210,185,165]},
    {n:'R13', d:'6 espirales, presión constante', p:[null,null,null,null,350,350,350,350,350]},
    {n:'4SH', d:'6 espirales de acero', p:[null,null,null,null,420,380,350,290,250]}
  ];
  var TO_BAR = {psi:1/14.5038, bar:1, mpa:10, kg:0.980665};
  var dIdx = 2, dp = $('#dpills');
  SIZES.forEach(function(s, i){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = s;
    b.setAttribute('aria-pressed', i === dIdx); b.setAttribute('aria-label', SIZES_TXT[i] + ' de pulgada');
    b.addEventListener('click', function(){ dIdx = i; $$('.pill', dp).forEach(function(o, j){ o.setAttribute('aria-pressed', j === i); }); calcP(); });
    dp.appendChild(b);
  });
  var resBox = $('#results');
  HOSES.forEach(function(h){
    h.el = document.createElement('div'); h.el.className = 'res';
    h.el.innerHTML = '<div><b>' + h.n + '</b><div class="bwrap"></div></div><div class="d">' + h.d + '</div><div class="p"></div>';
    resBox.appendChild(h.el);
  });
  var okArc = $('#okarc');
  function calcP(){
    var raw = parseFloat($('#pv').value), unit = $('#pu').value;
    var bar = isFinite(raw) && raw > 0 ? raw * TO_BAR[unit] : 0;
    var best = null;
    HOSES.forEach(function(h){
      var p = h.p[dIdx];
      h.el.classList.remove('best', 'no'); h.el.hidden = p == null;
      h.el.querySelector('.bwrap').innerHTML = '';
      if(p == null) return;
      if(p < bar) h.el.classList.add('no');
      else if(!best || p < best.p[dIdx]) best = h;
      h.el.querySelector('.p').innerHTML = fmt(psi(p)) + ' psi<small>' + fmt(p) + ' bar</small>';
    });
    if(bar && best){ best.el.classList.add('best'); best.el.querySelector('.bwrap').innerHTML = '<span class="badge">IDEAL</span>'; }
    gaugeTo(Math.min(bar * 14.5038, 6800));
    var z = zoneOf(bar);
    ZONES.forEach(function(o){ var on = bar && o === z; o.el.setAttribute('opacity', on ? 1 : .3); o.el.setAttribute('stroke-width', on ? 16 : 12); });
    var vd = $('#verdict');
    if(!bar){ vd.style.setProperty('--zc', '#5B6B68'); $('#vt').textContent = 'Escriba la presión de su equipo'; $('#vs').textContent = 'Le mostramos qué mangueras la resisten.'; okArc.setAttribute('opacity', 0); return; }
    vd.style.setProperty('--zc', z.c);
    if(best){
      var bp = best.p[dIdx];
      okArc.setAttribute('d', arc(Math.min(bar * 14.5038, MAXP), Math.min(bp * 14.5038, MAXP), 158)); okArc.setAttribute('opacity', bp > bar + 2 ? .9 : 0);
      $('#vt').textContent = z.t + ': use ' + best.n + ' de ' + SIZES[dIdx];
      $('#vs').textContent = 'Resiste hasta ' + fmt(psi(bp)) + ' psi (' + fmt(bp) + ' bar), ' + Math.round((bp / bar - 1) * 100) + '% arriba de su presión de trabajo.';
    } else {
      okArc.setAttribute('opacity', 0);
      $('#vt').textContent = 'Ninguna manguera de ' + SIZES[dIdx] + ' alcanza esa presión';
      $('#vs').textContent = 'Pruebe un diámetro menor o consúltenos: le ayudamos a encontrar la solución.';
    }
  }
  var pu = $('#pu'), prevUnit = 'psi';
  $('#pv').addEventListener('input', calcP);
  pu.addEventListener('change', function(){
    var v = parseFloat($('#pv').value);
    if(isFinite(v)){ var conv = v * TO_BAR[prevUnit] / TO_BAR[pu.value]; $('#pv').value = +conv.toFixed(pu.value === 'mpa' ? 2 : pu.value === 'psi' ? 0 : 1); }
    prevUnit = pu.value; calcP();
  });

  /* ===== caudal → diámetro ===== */
  var lineV = 4.5;
  var LH = {'4.5':'Velocidad recomendada del aceite en línea de presión: 4.5 m/s.', '3':'Velocidad recomendada en línea de retorno: 3 m/s.', '1.2':'Velocidad recomendada en línea de succión: 1.2 m/s.'};
  $$('#lpills .pill').forEach(function(b){
    b.addEventListener('click', function(){ $$('#lpills .pill').forEach(function(o){ o.setAttribute('aria-pressed', o === b); }); lineV = +b.getAttribute('data-v'); $('#lhint').textContent = LH[b.getAttribute('data-v')]; calcF(); });
  });
  var dropsG = $('#drops'), drops = [];
  for(var i = 0; i < 9; i++){ var c = el('circle', {r:4, cy:60, cx:0, fill:'#FF6600'}); dropsG.appendChild(c); drops.push({e:c, x:i * 40}); }
  var flowSpeed = 1.5, flowRaf = null, flowVis = false;
  function placeDrops(){ drops.forEach(function(d){ d.e.setAttribute('cx', (20 + d.x * 320 / 360).toFixed(1)); }); }
  function flowLoop(){ drops.forEach(function(d){ d.x = (d.x + flowSpeed) % 360; }); placeDrops(); flowRaf = flowVis ? requestAnimationFrame(flowLoop) : null; }
  placeDrops();
  function calcF(){
    var q = parseFloat($('#qv').value); if($('#qu').value === 'gpm') q *= 3.78541;
    var fv = $('#fverdict'), pipe = $('#pipe-in');
    if(!isFinite(q) || q <= 0){ $('#fo-in').textContent = '–'; $('#fo-s').textContent = 'Escriba el caudal de su bomba'; fv.style.setProperty('--zc', '#5B6B68'); $('#fvt').textContent = 'Sin datos'; $('#fvs').textContent = 'Lo encuentra en la placa de la bomba o en el manual del equipo.'; flowSpeed = 0; return; }
    var dmin = 4.607 * Math.sqrt(q / lineV), idx = -1;
    for(var j = 0; j < MM.length; j++){ if(MM[j] >= dmin){ idx = j; break; } }
    if(idx < 0){
      $('#fo-in').textContent = '> 2″'; $('#fo-s').textContent = 'Diámetro mínimo calculado: ' + fmt(dmin, 1) + ' mm';
      fv.style.setProperty('--zc', '#E85500'); $('#fvt').textContent = 'Caudal muy alto para una sola manguera'; $('#fvs').textContent = 'Considere dos líneas en paralelo o consúltenos.';
      pipe.setAttribute('y', 30); pipe.setAttribute('height', 60); pipe.setAttribute('rx', 30); flowSpeed = 6; return;
    }
    var d = MM[idx], vreal = (q / 60000) / (Math.PI / 4 * Math.pow(d / 1000, 2));
    $('#fo-in').textContent = SIZES[idx];
    $('#fo-s').textContent = 'Mínimo calculado: ' + fmt(dmin, 1) + ' mm · Elegido: ' + fmt(d, 1) + ' mm';
    fv.style.setProperty('--zc', '#0E747A');
    $('#fvt').textContent = 'Manguera de ' + SIZES[idx] + ' (medida -' + DASH[idx] + ')';
    $('#fvs').textContent = 'El aceite correrá a ' + fmt(vreal, 1) + ' m/s, dentro del límite de ' + fmt(lineV, 1) + ' m/s para esta línea.';
    var h = 16 + idx * 5.5; pipe.setAttribute('y', (60 - h / 2).toFixed(1)); pipe.setAttribute('height', h.toFixed(1)); pipe.setAttribute('rx', (h / 2).toFixed(1));
    flowSpeed = Math.max(.6, Math.min(6, vreal * 1.1));
  }
  $('#qv').addEventListener('input', calcF); $('#qu').addEventListener('change', calcF);

  /* ===== convertidor ===== */
  var convIn = $$('#conv .inp');
  function setConv(bar, src){
    convIn.forEach(function(inp){ if(inp !== src){ var f = +inp.getAttribute('data-f'), val = bar * f; inp.value = +val.toFixed(f > 10 ? 0 : f < 1 ? 2 : 1); } });
    $('#co-n').textContent = fmt(bar * 14.5038); $('#co-s').textContent = 'psi · ' + fmt(bar, 1) + ' bar · ' + fmt(bar / 10, 2) + ' MPa';
    var z = zoneOf(bar); $('#cverdict').style.setProperty('--zc', z.c); $('#cvt').textContent = z.t; $('#cvs').textContent = 'Según nuestra guía, ' + fmt(bar * 14.5038) + ' psi corresponde a esta clase de presión.';
  }
  convIn.forEach(function(inp){ inp.addEventListener('input', function(){ var v = parseFloat(inp.value); if(isFinite(v) && v >= 0) setConv(v / +inp.getAttribute('data-f'), inp); }); });
  setConv(200, null);

  /* pestañas de la calculadora */
  var ctabs = $$('.ctab'), outs = {'ct-pres':'o-pres', 'ct-flow':'o-flow', 'ct-conv':'o-conv'};
  function selCtab(t){
    ctabs.forEach(function(o){ var on = o === t; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; $('#' + o.getAttribute('aria-controls')).hidden = !on; $('#' + outs[o.id]).hidden = !on; });
    flowVis = t.id === 'ct-flow' && !reduce; if(flowVis && !flowRaf) flowRaf = requestAnimationFrame(flowLoop);
  }
  ctabs.forEach(function(t, i){
    t.addEventListener('click', function(){ selCtab(t); });
    t.addEventListener('keydown', function(e){ var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if(d){ e.preventDefault(); var n = ctabs[(i + d + ctabs.length) % ctabs.length]; n.focus(); selCtab(n); } });
  });

  /* resultados listos desde el inicio; la aguja hace su barrido al entrar en pantalla */
  render(0); calcP(); calcF();
  function startGauge(){
    if(gaugeLive) return; gaugeLive = true;
    if(reduce){ cur = target; render(cur); return; }
    var final = target; target = MAXP; raf = requestAnimationFrame(step);
    setTimeout(function(){ gaugeTo(final); }, 700);
  }
  if('IntersectionObserver' in window){ var io2 = new IntersectionObserver(function(es){ if(es[0].isIntersecting){ startGauge(); io2.disconnect(); } }, {threshold:.35}); io2.observe($('.gauge')); } else startGauge();


  /* ===== video del taller: empieza solo al llegar a él =====
     Los navegadores bloquean el sonido hasta que el visitante toca la página:
     se intenta con sonido y, si no se permite, arranca en silencio. */
  var rv = $('#reel-v');
  if(rv){
    var rf = $('#reel'), rErr = $('#reel-err'), rBtns = $$('.reel-list button'), pp = $('#reel-pp'), snd = $('#reel-snd');
    var auto = !reduce && !(navigator.connection && navigator.connection.saveData);
    var userPaused = false, userMuted = false;
    var label = function(b, ic, t){ $('use', b).setAttribute('href', '#i-' + ic); $('span', b).textContent = t; };
    var sync = function(){
      label(pp, rv.paused ? 'play' : 'pausa', rv.paused ? 'Reproducir' : 'Pausar');
      label(snd, rv.muted ? 'mudo' : 'sonido', rv.muted ? 'Activar sonido' : 'Silenciar');
    };
    rv.controls = false;
    var playReel = function(t){
      rErr.textContent = '';
      if(rv.error) rv.load();
      if(!rf.classList.contains('on')) rf.classList.add('wait');
      if(t != null){
        if(rv.readyState > 0) rv.currentTime = t;
        else rv.addEventListener('loadedmetadata', function(){ rv.currentTime = t; }, {once:true});
      }
      rv.muted = userMuted;
      var p = rv.play();
      if(p) p.catch(function(e){
        if(e.name === 'NotAllowedError' && !rv.muted){
          rv.muted = true;
          rv.play().catch(function(){ rf.classList.remove('wait'); });
        } else rf.classList.remove('wait');
      });
    };
    var userPlay = function(t){ userPaused = false; playReel(t); };
    var toggle = function(){ if(rv.paused) userPlay(null); else { userPaused = true; rv.pause(); } };
    $('#reel-play').addEventListener('click', function(){ userPlay(null); });
    pp.addEventListener('click', toggle);
    rv.addEventListener('click', toggle);
    snd.addEventListener('click', function(){
      userMuted = !rv.muted; rv.muted = userMuted;
      if(!userMuted && rv.paused) userPlay(null);
    });
    rBtns.forEach(function(b){
      b.addEventListener('click', function(){
        userPlay(+b.getAttribute('data-t'));
        var r = rf.getBoundingClientRect();
        if(r.top < hdr.offsetHeight || r.bottom > innerHeight) rf.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block:'center'});
      });
    });
    ['play', 'pause', 'volumechange'].forEach(function(n){ rv.addEventListener(n, sync); });
    rv.addEventListener('playing', function(){
      var hadFocus = document.activeElement === $('#reel-play');
      rf.classList.remove('wait'); rf.classList.add('on');
      if(hadFocus) pp.focus({preventScroll:true});
    });
    rv.addEventListener('timeupdate', function(){
      var on = null;
      rBtns.forEach(function(b){ if(rv.currentTime >= +b.getAttribute('data-t') - .1) on = b; });
      rBtns.forEach(function(b){ if(b === on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    });
    rv.addEventListener('error', function(){
      rf.classList.remove('wait', 'on');
      rErr.textContent = 'No se pudo cargar el video. Revise su conexión e intente de nuevo.';
    });
    sync();
    /* arranca con medio video a la vista, se pausa al salir de la pantalla y esconde el botón flotante para no taparlo */
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){
      var e = es[es.length - 1];
      if(fab) fab.classList.toggle('away', e.isIntersecting);
      if(!e.isIntersecting){ if(!rv.paused) rv.pause(); }
      else if(e.intersectionRatio >= .5 && auto && !userPaused && rv.paused && !rv.error) playReel(null);
    }, {threshold:[0, .5]}).observe(rf);
  }

  /* ===== formulario → WhatsApp ===== */
  $('#form').addEventListener('submit', function(e){
    e.preventDefault();
    var n = $('#f-name').value.trim(), m = $('#f-msg').value.trim(), err = $('#f-err');
    if(!n){ err.textContent = 'Escriba su nombre.'; $('#f-name').focus(); return; }
    if(!m){ err.textContent = 'Cuéntenos qué necesita.'; $('#f-msg').focus(); return; }
    err.textContent = '';
    var tel = $('#f-tel').value.trim();
    var txt = 'Hola MOYRO, soy ' + n + (tel ? ' (tel. ' + tel + ')' : '') + '.\nMe interesa: ' + $('#f-int').value + '.\n' + m;
    window.open('https://wa.me/' + $('#form').getAttribute('data-wa') + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  });
})();
