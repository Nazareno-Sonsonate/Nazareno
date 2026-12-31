// ==================== app.js (route data is in routes-data.js, loaded first) ====================

// ========== LOCAL STORAGE ==========
const SAVE_KEY = 'semanaSanta_v47';
function getWPs(){return currentDay===0?LUN_WP_REF:currentDay===1?MART_WP_REF:currentDay===2?MIER_WP_REF:currentDay===3?VIER_WP_REF:currentDay===4?SE_WP_REF:[];}
// All references visible on the current map = global pool + this day's own.
function getAllRefs(){var g=(typeof GLOBAL_WP_REF!=='undefined'&&GLOBAL_WP_REF)?GLOBAL_WP_REF:[];return g.concat(getWPs());}

// Radius (m) to consider a reference a naming candidate for this route.
var REF_NEAR = 250;
// Tighter radius (m) for DRAWING a reference: only those right on the
// procession line are shown, so parallel-street references stay hidden.
var RENDER_NEAR = 25;
// Bumped whenever any reference is added/removed/renamed so caches refresh.
var _refVer = 0;

// Shortest distance (m) from a point to the route POLYLINE (point-to-segment),
// so a reference between two sparse route vertices is still measured correctly.
function _distToRouteM(wp, route){
  if(!route || !route.length) return 0;
  var latR=wp.lat*Math.PI/180;
  var mLat=111320, mLng=111320*Math.cos(latR);
  var wx=wp.lng*mLng, wy=wp.lat*mLat, best=1e9;
  if(route.length===1){ return Math.hypot(wx-route[0].lng*mLng, wy-route[0].lat*mLat); }
  for(var i=0;i<route.length-1;i++){
    var ax=route[i].lng*mLng, ay=route[i].lat*mLat;
    var bx=route[i+1].lng*mLng, by=route[i+1].lat*mLat;
    var dx=bx-ax, dy=by-ay, len2=dx*dx+dy*dy;
    var t = len2>0 ? ((wx-ax)*dx+(wy-ay)*dy)/len2 : 0;
    if(t<0)t=0; else if(t>1)t=1;
    var d=Math.hypot(wx-(ax+t*dx), wy-(ay+t*dy));
    if(d<best) best=d;
  }
  return best;
}
var _activeRefsCache=null, _activeRefsSig='';
function _refSig(){
  var rh=positions.length;
  for(var r=0;r<positions.length;r++){ rh += positions[r].lat + positions[r].lng; }
  return currentDay+'|'+_refVer+'|'+positions.length+'|'+rh.toFixed(2);
}
// References relevant to THIS map: day-specific ones plus the general ones that
// fall near the current route. Cached so naming/render stay cheap on live ticks.
function getActiveRefs(){
  var sig=_refSig();
  if(sig===_activeRefsSig && _activeRefsCache) return _activeRefsCache;
  var all=getAllRefs(), route=positions||[], out=[];
  for(var a=0;a<all.length;a++){
    var wp=all[a];
    if(!wp.g || !route.length){ out.push(wp); continue; }
    for(var k=0;k<route.length;k++){ if(hd(wp,route[k])<REF_NEAR){ out.push(wp); break; } }
  }
  _activeRefsCache=out; _activeRefsSig=sig;
  return out;
}
function saveAll() {
  try {
    savedPositions[currentDay] = positions.map(_serPt);
    if(positionsW.length>0) savedPositionsW[currentDay] = positionsW.map(p=>({lat:p.lat,lng:p.lng,n:p.n||''}));
    savedRefs[currentDay] = getWPs().map(w=>({lat:w.lat,lng:w.lng,n:w.n}));
    const data = {
      sp: savedPositions, sr: savedRefs, spw: savedPositionsW,
      gr: (typeof GLOBAL_WP_REF!=='undefined'?GLOBAL_WP_REF.map(function(w){return{lat:w.lat,lng:w.lng,n:w.n||''};}):[]),
      sc: daySaca, sh: _ensayoGuardar(dayHours,'hora'), sm: daySacaManual, sd: _ensayoGuardar(dayDates,'fecha'), smj: daySacaMuj,
      cfg: {g:+$('cG').value,t:+$('cType').value,mn:+$('cMn').value,color:+($('cColor')?$('cColor').value:0),cortH:VIER_CORTESIAS_CHANGE,cortM:VIER_CORTESIAS_CHANGE_M,cortMin:VIER_CORTESIAS_MIN},
      cd: currentDay,
      ga: liveGrupoData ? {d:currentDay, data:liveGrupoData} : null
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch(e) {}
}
// Separate function to sync positions - only call after actual edits
function syncAndSave(){
  saveAll();
  if(typeof syncPositions==='function') syncPositions();
}
function loadSaved() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if(!raw){
      for(let v=44;v>=13;v--){
        raw=localStorage.getItem('semanaSanta_v'+v);
        if(raw){
          localStorage.setItem(SAVE_KEY,raw);
          localStorage.removeItem('semanaSanta_v'+v);
          break;
        }
      }
    }
    if(!raw) return false;
    const d = JSON.parse(raw);
    // Load saved positions (admin uses these, shared users use KML)
    if(d.sp) savedPositions = d.sp;
    if(d.spw) savedPositionsW = d.spw;
    // Only load refs if user added custom ones
    if(d.sr) savedRefs = d.sr;
    if(d.gr && typeof GLOBAL_WP_REF!=='undefined'){ GLOBAL_WP_REF.length=0; d.gr.forEach(function(r){ if(r&&r.lat&&r.lng) GLOBAL_WP_REF.push({n:r.n||'',lat:r.lat,lng:r.lng,g:1}); }); }
    if(d.sc) daySaca = d.sc;
    if(d.sh) dayHours = d.sh;
    if(d.sm) daySacaManual = d.sm;
    if(d.sd) dayDates = d.sd;
    if(d.smj) daySacaMuj = d.smj;
    if(d.cfg){$('cG').value=d.cfg.g||5;$('cType').value=d.cfg.t||21;$('cMn').value=d.cfg.mn||6;if(d.cfg.color!==undefined)$('cColor').value=d.cfg.color;$('colorDiv').style.display=(+$('cType').value===27)?'block':'none';if(d.cfg.cortH)VIER_CORTESIAS_CHANGE=d.cfg.cortH;if(d.cfg.cortM)VIER_CORTESIAS_CHANGE_M=d.cfg.cortM;if(d.cfg.cortMin)VIER_CORTESIAS_MIN=d.cfg.cortMin;}
    // currentDay is now managed by lastViewedDay in localStorage, not saved data
    // Restore grupo actual
    if(d.ga&&d.ga.data&&d.ga.d===currentDay){
      liveGrupoData=d.ga.data;
      currentGrupoActual=d.ga.data.cambio||0;
      if(d.ga.data.desfase!==undefined) virgenDesfase=d.ga.data.desfase;
      if(d.ga.data.movidos!==undefined) virgenMovidos=d.ga.data.movidos;
      if(d.ga.data.sacaMuj) daySacaMuj[currentDay]=d.ga.data.sacaMuj;
      // Validate: cambio can't exceed day's total points
      var dayTotals=[LUN_PTS.length,MART_PTS.length,MIER_PTS.length,VIER_PTS.length];
      var maxForDay=dayTotals[currentDay]||44;
      if(currentGrupoActual>maxForDay+30){currentGrupoActual=0;liveGrupoData=null;}
    }
    if(savedRefs[0]&&savedRefs[0].length){LUN_WP_REF.length=0;savedRefs[0].forEach(r=>LUN_WP_REF.push(r));}
    if(savedRefs[1]&&savedRefs[1].length){MART_WP_REF.length=0;savedRefs[1].forEach(r=>MART_WP_REF.push(r));}
    if(savedRefs[2]&&savedRefs[2].length){MIER_WP_REF.length=0;savedRefs[2].forEach(r=>MIER_WP_REF.push(r));}
    if(savedRefs[3]&&savedRefs[3].length){VIER_WP_REF.length=0;savedRefs[3].forEach(r=>VIER_WP_REF.push(r));}
    if(savedRefs[4]&&savedRefs[4].length){SE_WP_REF.length=0;savedRefs[4].forEach(r=>SE_WP_REF.push(r));}
    return true;
  } catch(e){return false;}
}
async function resetData(){
  if(!await customConfirm('¿Borrar TODO el progreso guardado?')) return;
  localStorage.removeItem(SAVE_KEY);
  savedPositions=[null,null,null,null,null];savedRefs=[null,null,null,null,null];
  location.reload();
}

// Touch guard
let lastMulti = 0;
document.addEventListener('touchstart', e => { if(e.touches.length>1) lastMulti=Date.now(); }, {passive:true});
function isZoom() { return Date.now()-lastMulti<500; }

// ========== SEMANA SANTA CALENDAR + APP MODE ==========
// Computus (Gregorian Easter algorithm) — exact date for any year. From there
// every procession day is a fixed offset from Domingo de Resurrección.
function easterDate(year){
  var a=year%19, b=Math.floor(year/100), c=year%100;
  var d=Math.floor(b/4), e=b%4;
  var f=Math.floor((b+8)/25), g=Math.floor((b-f+1)/3);
  var h=(19*a+b-d-g+15)%30;
  var i=Math.floor(c/4), k=c%4;
  var L=(32+2*e+2*i-h-k)%7;
  var m=Math.floor((a+11*h+22*L)/451);
  var month=Math.floor((h+L-7*m+114)/31);  // 3=March, 4=April
  var day=((h+L-7*m+114)%31)+1;
  return new Date(year, month-1, day);
}
function semanaSanta(year){
  var easter=easterDate(year);
  function offset(days){ var d=new Date(easter); d.setDate(d.getDate()+days); return d; }
  return {
    domingoRamos:        offset(-7),
    lunesSanto:          offset(-6),
    martesSanto:         offset(-5),
    miercolesSanto:      offset(-4),
    juevesSanto:         offset(-3),
    viernesSanto:        offset(-2),
    sabadoSanto:         offset(-1),
    domingoResurreccion: easter
  };
}
function _ymd(d){
  var y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), dd=String(d.getDate()).padStart(2,'0');
  return y+'-'+m+'-'+dd;
}
// Returns true while the real clock is within Holy Week (Domingo de Ramos
// 00:00 through Sábado Santo 23:59 — the window where the app's processions
// happen). Domingo de Resurrección itself is excluded because there's no
// procession on the app's calendar that day.
function _isInSemanaSanta(d){
  if(!d) d=new Date();
  var ss=semanaSanta(d.getFullYear());
  return d>=ss.domingoRamos && d<=new Date(ss.sabadoSanto.getFullYear(), ss.sabadoSanto.getMonth(), ss.sabadoSanto.getDate(), 23, 59, 59);
}
// Map a year's Semana Santa to the 5 day-date strings the app uses.
// El Santo Entierro sale el mismo Viernes Santo, a las 5 p. m., y termina el sábado en la mañana.
function _semanaSantaDayDates(year){
  var ss=semanaSanta(year);
  return [_ymd(ss.lunesSanto), _ymd(ss.martesSanto), _ymd(ss.miercolesSanto), _ymd(ss.viernesSanto), _ymd(ss.viernesSanto)];
}

// Mode preference: 'auto' (follow calendar), 'procesion' (forced real),
// Modo ensayo: lo enciende un administrador desde su panel, cualquier día del año.
// Mientras está puesto, nada de lo que toque se escribe en la base (no le llega a
// nadie). Se apaga solo a las 12 horas para que no quede puesto por descuido.
var ENSAYO_KEY='ensayoMode_v1';
var ENSAYO_HORAS=12;
function _ensayoOn(){
  try{
    var v=localStorage.getItem(ENSAYO_KEY);
    if(!v) return false;
    if(v==='1') return _isInSemanaSanta(new Date()); // marca vieja, sin hora: vale como antes
    var t=+v;
    if(!(t>0)||Date.now()-t>ENSAYO_HORAS*3600000){ localStorage.removeItem(ENSAYO_KEY); return false; }
    return true;
  }catch(e){ return false; }
}
function _setEnsayo(on){
  try{ if(on) localStorage.setItem(ENSAYO_KEY,String(Date.now())); else localStorage.removeItem(ENSAYO_KEY); }catch(e){}
}
// Una página que se abrió en ensayo sigue aislada hasta recargar aunque el ensayo venza:
// lleva en memoria la fecha y la hora simuladas, y esas no deben llegar a la base.
function _isolated(){ return _ensayoOn()||!!window._ensayoReal; }
function _canWrite(){ return !_isolated(); }

// ---- Ensayo con otros teléfonos ----
// Igual que el ensayo de un teléfono, pero el avance, la pausa, el reloj y las andas se llevan
// en un rincón aparte de la base (ensayo/…) que comparten los teléfonos que entraron: los
// administradores (les sale el aviso en su panel) y quien abra el enlace del ensayo. Lo de
// verdad no se toca: fuera de ese rincón, un teléfono en ensayo sigue sin escribir nada.
var ENSAYO_COMP_KEY='ensayoComp_v1';
// Se decide al abrir la página: entrar o salir del ensayo siempre la recarga.
window._ensComp=(function(){
  try{
    if(!localStorage.getItem(ENSAYO_COMP_KEY)) return false;
    if(_ensayoOn()) return true;
    localStorage.removeItem(ENSAYO_COMP_KEY); // venció: no queda la marca
  }catch(e){}
  return false;
})();
var _ENSAYO_VIVO=/^(grupoActual|jesus|virgen|broadcast|config\/pausa|config\/auto|config\/registro)(\/|$)/;
// En ensayo compartido: la ruta del rincón del ensayo para lo «en vivo»; null para lo demás.
function _ensayoRuta(path){
  if(!window._ensComp) return null;
  if(/^ensayo(\/|$)/.test(path)) return path;
  return _ENSAYO_VIVO.test(path)?'ensayo/'+path:null;
}
// Aislado y solo en este teléfono (el ensayo de siempre).
function _ensayoSolo(){ return _isolated()&&!window._ensComp; }

// ---- Ensayo: la procesión del día escogido arranca al encenderlo ----
// Al encender el ensayo se guarda qué día se estaba viendo y la hora simulada que se escogió
// («la salida», o cuánto llevaría ya caminando). Mientras dura, ese día lleva en memoria la
// fecha de hoy y una hora de salida corrida para que ahora mismo sea esa hora simulada (bajada
// a los 5 minutos, que es como va el selector de la hora): la app se porta como el día de la
// procesión, cualquier día del año, con reloj, a mano o con GPS. Lo que se guarda en el
// teléfono lleva siempre la fecha y la hora de verdad, y nada se escribe en la base.
var ENSAYO_DIA_KEY='ensayoDia_v1', ENSAYO_ADEL_KEY='ensayoAdel_v1';
function _ensayoDesde(){ try{ var t=+localStorage.getItem(ENSAYO_KEY); return t>1?t:0; }catch(e){ return 0; } }
function _ensayoDia(){ try{ var v=localStorage.getItem(ENSAYO_DIA_KEY); return (v===null||v==='')?-1:+v; }catch(e){ return -1; } }
// Minutos que la procesión llevaría ya caminando al encender el ensayo (0 = arranca en la salida).
function _ensayoAdel(){ try{ var v=+localStorage.getItem(ENSAYO_ADEL_KEY); return v>0?v:0; }catch(e){ return 0; } }
function _ensayoSalida(){ var d=new Date(_ensayoDesde()-_ensayoAdel()*60000); d.setMinutes(Math.floor(d.getMinutes()/5)*5,0,0); return d; }
// ¿Se está viendo el día que se ensaya?
function _ensayoAqui(){ var r=window._ensayoReal; return !!r&&r.dia===currentDay; }
// Al abrir la app, ya con las fechas del año puestas: le pone al día ensayado la fecha y la hora simuladas.
function _ensayoPoner(){
  try{
    if(window._ensayoReal||!_ensayoOn()) return;
    var dia=_ensayoDia(), desde=_ensayoDesde();
    if(!(desde>0)||!(dia>=0&&dia<=4)) return;
    var s=_ensayoSalida();
    window._ensayoReal={dia:dia,fecha:dayDates[dia],hora:dayHours[dia]};
    dayDates[dia]=localDateStr(s);
    dayHours[dia]=String(s.getHours()).padStart(2,'0')+':'+String(s.getMinutes()).padStart(2,'0');
  }catch(e){ _logErr('ensayoPoner',e); }
}
// Para guardar en el teléfono: la lista con la fecha (o la hora) de verdad del día ensayado.
function _ensayoGuardar(lista,campo){
  var r=window._ensayoReal;
  if(!r||!lista||r[campo]===undefined) return lista;
  var c=Array.isArray(lista)?lista.slice():Object.assign({},lista);
  c[r.dia]=r[campo];
  return c;
}
// Vigía del ensayo. Si vence (12 horas) con la app abierta, se recarga: vuelven la fecha y la
// hora de verdad. Y una sola vez, ya como administrador, enciende el reloj automático igual que
// el día de la procesión, para que las andas se vean caminar.
setInterval(function(){
  try{
    if(!window._ensayoReal) return;
    if(!_ensayoOn()){ location.reload(); return; }
    // Recién empezado (o recién entrado): un aviso corto que dice qué pasó.
    if(!window._ensIniVisto){
      window._ensIniVisto=true;
      try{
        var cual=sessionStorage.getItem('ensIni');
        if(cual){
          sessionStorage.removeItem('ensIni');
          _ensAviso(cual==='a'?'🧪 Ensayo empezado: la procesión arranca ahora. Muévala en el menú, en «Administrador».':'🧪 Entró al ensayo de la app. No es la procesión de verdad.');
        }
      }catch(e3){}
    }
    if(!window._ensayoRelojIni&&!isShared&&_ensayoAqui()&&positions.length>1){ window._ensayoRelojIni=true; startAutoIfNeeded(); }
  }catch(e){ _logErr('vigiaEnsayo',e); }
},5000);

// Firebase ref wrapper. Reads pass through unchanged so the UI still sees the
// real procession state; writes (set/update/push/remove/onDisconnect/
// transaction) become no-ops while _isolated() — so a local rehearsal during
// the real Semana Santa never leaks to production.
function _dbref(path){
  var er=_ensayoRuta(path), realRef=db.ref(er||path);
  var no=function(){ return !er&&_isolated(); }; // aislado: no se escribe, salvo en el rincón del ensayo
  return {
    set:function(v){ return no()?Promise.resolve():realRef.set(v); },
    update:function(v){ return no()?Promise.resolve():realRef.update(v); },
    push:function(v){ return no()?{key:null,set:function(){return Promise.resolve();}}:realRef.push(v); },
    remove:function(){ return no()?Promise.resolve():realRef.remove(); },
    on:function(){ return realRef.on.apply(realRef, arguments); },
    off:function(){ return realRef.off.apply(realRef, arguments); },
    once:function(){ return realRef.once.apply(realRef, arguments); },
    child:function(p){ return _dbref(path+'/'+p); },
    onDisconnect:function(){
      var od=realRef.onDisconnect();
      return {
        set:function(v){ return no()?Promise.resolve():od.set(v); },
        update:function(v){ return no()?Promise.resolve():od.update(v); },
        remove:function(){ return no()?Promise.resolve():od.remove(); },
        cancel:function(){ return od.cancel(); }
      };
    },
    transaction:function(fn){ return no()?Promise.resolve({committed:false}):realRef.transaction(fn); },
    key:realRef.key,
    toString:function(){ return realRef.toString(); }
  };
}

// ========== URL PARAMS & SHARING ==========
// Default to PUBLIC (shared) — admin status comes from Firebase Auth
let isShared = true;
// Detect Santo Entierro at parse time so the rest of the script sees the
// right value. The dedicated /santo-entierro/index.html sets window._forceSE
// before loading us; otherwise fall back to the legacy ?se=1 query string.
let isSEMode = (typeof window!=='undefined' && window._forceSE === true);
let explicitDay = isSEMode;
if(isSEMode) currentDay = 4;
// Mode-aware accent: green for Jesús Nazareno, muted gold for the Santo Entierro
// mourning theme. Called at render time so it tracks the current procession.
function seAccent(){ return isSEMode?'#b49963':'#a855f7'; }
function seAccentTxt(){ return isSEMode?'#d4c08a':'#c084fc'; }
// ¿La app está en modo oscuro? (lo fija applyTheme en <html data-theme>).
function _isDarkTheme(){ return document.documentElement.getAttribute('data-theme')==='dark'; }
// Estilo del mapa de Google. Siempre se esconden los comercios y el transporte
// (meten ruido y obligan a redibujar al mover); se dejan iglesias y escuelas,
// que sirven de referencia. En modo oscuro el mapa va en grises oscuros.
function _mapStyles(){
  var base=[
    {featureType:'poi.business',stylers:[{visibility:'off'}]},
    {featureType:'poi.medical',stylers:[{visibility:'simplified'}]},
    {featureType:'transit',stylers:[{visibility:'off'}]}
  ];
  if(!_isDarkTheme()) return base;
  return [
    {elementType:'geometry',stylers:[{color:'#1c1d21'}]},
    {elementType:'labels.text.stroke',stylers:[{color:'#1c1d21'}]},
    {elementType:'labels.text.fill',stylers:[{color:'#a9adb5'}]},
    {elementType:'labels.icon',stylers:[{saturation:-60},{lightness:-10}]},
    {featureType:'administrative',elementType:'geometry',stylers:[{color:'#4a4d55'}]},
    {featureType:'poi',elementType:'geometry',stylers:[{color:'#24262b'}]},
    {featureType:'poi',elementType:'labels.text.fill',stylers:[{color:'#c2b79d'}]},
    {featureType:'road',elementType:'geometry',stylers:[{color:'#3b3e46'}]},
    {featureType:'road',elementType:'geometry.stroke',stylers:[{color:'#17181c'}]},
    {featureType:'road',elementType:'labels.text.fill',stylers:[{color:'#d0d3d9'}]},
    {featureType:'road.highway',elementType:'geometry',stylers:[{color:'#575b66'}]},
    {featureType:'water',elementType:'geometry',stylers:[{color:'#0f151c'}]},
    {featureType:'water',elementType:'labels.text.fill',stylers:[{color:'#6b7785'}]}
  ].concat(base);
}
// Color de la línea de la ruta. Santo Entierro no lleva morado: gris oscuro
// sobre el mapa claro y dorado sobre el oscuro.
function _routeColor(){ var dark=_isDarkTheme(); return isSEMode?(dark?'#d4c08a':'#3a3630'):(dark?'#c084fc':'#9333ea'); }
// Al cambiar de tema, el mapa y la línea de la ruta cambian con él.
function _applyMapTheme(){
  try{
    if(typeof gmap==='undefined'||!gmap) return;
    gmap.setOptions({styles:_mapStyles()});
    if(typeof routeLine!=='undefined'&&routeLine) routeLine.setOptions({strokeColor:_routeColor()});
    renderWPmarkers(); // los nombres de las referencias cambian de color con el tema
  }catch(e){}
}
function seAccentBg(a){ return (isSEMode?'rgba(180,153,99,':'rgba(168,85,247,')+a+')'; }
function seCheck(){ return ''; }
function readParams(){
  const p = new URLSearchParams(window.location.search);
  // Legacy: ?se=1 → day 4 + SE theme (kept for backward compatibility with
  // shared links from before the santo-entierro/ subdirectory existed)
  if(p.has('se')){
    currentDay=4;isSEMode=true;explicitDay=true;
  }
  // Legacy: ?dia=N
  if(p.has('dia')){
    const d=parseInt(p.get('dia'));
    if(d>=0&&d<=4){currentDay=d;explicitDay=true;}
    if(d===4) isSEMode=true;
  }
  // Legacy: ?saca=N sets default group
  if(p.has('saca')) $('cS').value=p.get('saca');
  // Public group picker: shown for everyone except admins (auth flips this later)
  if(isShared && _spectatorMode){
    // Spectator: no group needed; use sensible defaults and skip the picker.
    var savedSpec=localStorage.getItem(isSEMode?'sharedUserSE':'sharedUser');
    if(savedSpec){ try{ var ss=JSON.parse(savedSpec); $('cType').value=ss.t||21; $('cG').value=ss.g||5; }catch(e){} }
  } else if(isShared){
    var storageKey=isSEMode?'sharedUserSE':'sharedUser';
    const saved=localStorage.getItem(storageKey);
    if(saved){
      const s=JSON.parse(saved);
      sharedPickedType=+s.t||21;
      sharedPickedColor=+s.color||0;
      sharedLastGroup=+s.g||0;
      $('cType').value=s.t;
      $('cG').value=s.g;
      if(s.color!==undefined) $('cColor').value=s.color;
      $('colorDiv').style.display=(+s.t===27)?'block':'none';
      if(isSEMode){
        var isM3=(+s.t===27);
        $('cS').value=isM3?defaultSacaM[4]:defaultSacaH[4];
      }
    } else {
      if(isSEMode){
        var step1El=document.getElementById('step1');
        if(step1El){
          // Mismo marcado que santo-entierro/index.html (los estilos van en app.css).
          step1El.innerHTML='<div class="sm-brand">Santo Entierro</div><div class="sm-day" id="sharedDayLabel"></div><div class="sm-q">¿Qué carga?</div>'
            +'<div class="shared-type-grid">'
            +'<button type="button" class="shared-type-card" onclick="pickType(21)"><img src="'+_asset('se-entierro-v2.webp')+'" alt="Urna del Santo Entierro"><div class="stc-name">Cargador</div><div class="stc-sub">'+_nGrupos('seH')+' grupos</div></button>'
            +'<button type="button" class="shared-type-card" onclick="pickType(27)"><img src="'+_asset('se-virgen-v2.webp')+'" alt="Virgen Dolorosa"><div class="stc-name">Cargadora</div><div class="stc-sub">'+_nGrupos('seM')+' grupos</div></button>'
            +'</div>'
            +'<div class="sm-alt" id="btnSpectatorWrap"><button id="btnSpectator" class="btn-ghost" onclick="pickSpectator()"><svg class="ui-icon ui-icon-inline"><use href="#ui-watch"/></svg>Espectador</button><div class="hint">Modo espectador · sin grupo</div></div>';
        }
      }
      // Persona nueva: no se le pregunta nada, entra viendo la procesión. El que carga toca
      // «Soy cargador/a». No se guarda, para no cambiarle el modo que tenga en la otra app.
      _spectatorMode=true; window._espAuto=true;
      ensureSpectatorButton();
    }
  }
  // Apply SE theme if day 4
  if(isSEMode){
    $('hTitle').textContent='Santo Entierro';
    $('hTitle').style.color='#e8e8e8';
    document.body.classList.add('se-mode');
    var opts=$('cType').options;
    for(var oi=0;oi<opts.length;oi++){
      if(opts[oi].value==='21') opts[oi].textContent='Hombres ('+_nGrupos('seH')+' grupos)';
      if(opts[oi].value==='27') opts[oi].textContent='Mujeres ('+_nGrupos('seM')+' grupos)';
    }
    var ds2=document.getElementById('daySelector');
    if(ds2) ds2.value=4;
  }
}

let sharedPickedType=21;
let sharedPickedColor=0;
let sharedLastGroup=0;

var _vg=null, _vgL=null, _vgM=[]; // «Ver un grupo» del espectador (ver _vgCalcula)
// Spectator mode: a viewer who only follows the procession, no group/carries.
var _spectatorMode = (function(){ try{ return localStorage.getItem('procMode')==='espectador'; }catch(e){ return false; } })();
function setSpectatorMode(on){
  window._espAuto=false;
  _spectatorMode = !!on;
  _vg=null; _vgL=null;
  try{ localStorage.setItem('procMode', on?'espectador':'cargador'); }catch(e){}
}
function pickSpectator(){
  setSpectatorMode(true);
  var sm=document.getElementById('sharedModal'); if(sm) sm.style.display='none';
  if(typeof calc==='function') calc();
}
// Inject the "Espectador" button into step1 of the shared modal once it is
// visible (SE mode rebuilds step1's HTML, so we append after it shows).
function ensureSpectatorButton(){
  var step1=document.getElementById('step1');
  if(!step1 || document.getElementById('btnSpectator')) return;
  var wrap=document.createElement('div');
  wrap.id='btnSpectatorWrap';
  wrap.className='sm-alt';
  var b=document.createElement('button');
  b.id='btnSpectator';
  b.onclick=pickSpectator;
  b.className='btn-ghost';
  b.innerHTML='<svg class="ui-icon ui-icon-inline"><use href="#ui-watch"/></svg>Espectador';
  wrap.appendChild(b);
  var hint=document.createElement('div');
  hint.className='hint';
  hint.textContent='Modo espectador · sin grupo';
  wrap.appendChild(hint);
  step1.appendChild(wrap);
}

function pickType(t){
  sharedPickedType=t;
  $('step1').style.display='none';
  if(t===27){
    $('step2').style.display='block';
  } else {
    showGroupGrid(t);
  }
}

function pickColor(c){
  sharedPickedColor=c;
  $('step2').style.display='none';
  showGroupGrid(sharedPickedType);
}

function showGroupGrid(t){
  $('step3').style.display='block';
  const colores=['🟡','🔴','🔵'];
  var gridCount=(t===27)?getMujCount():getHomCount();
  $('step3label').textContent=isSEMode?(t===27?gridCount+' grupos · Virgen Dolorosa':gridCount+' grupos · Santo Entierro'):t===27?'Cargadora '+colores[sharedPickedColor]+' · '+gridCount+' grupos':gridCount+' grupos';
  let h='';
  for(let i=1;i<=gridCount;i++){
    // .last resalta el grupo que la persona eligió la vez anterior.
    const isLast=(i===sharedLastGroup);
    h+='<button class="gg-btn'+(isLast?' last':'')+'" onclick="pickGroup('+i+')">'+i+'</button>';
  }
  $('groupGrid').innerHTML=h;
}

function pickGroup(g){
  // Choosing a group means the user is a carrier, not a spectator.
  setSpectatorMode(false);
  $('cType').value=sharedPickedType;
  $('cG').value=g;
  if(sharedPickedType===27) $('cColor').value=sharedPickedColor;
  $('colorDiv').style.display=(sharedPickedType===27)?'block':'none';
  const isM=(sharedPickedType===27);
  $('cS').value=isM?defaultSacaM[currentDay]:defaultSacaH[currentDay];
  localStorage.setItem(isSEMode?'sharedUserSE':'sharedUser',JSON.stringify({t:sharedPickedType,g:g,color:sharedPickedColor}));
  $('sharedModal').style.display='none';
  calc();
  _pushAuto('callado'); // si el teléfono ya tenía el permiso, las alertas quedan con este grupo
}

function reopenGroupSelector(){
  // Reset modal to step 1 (type selection)
  $('step1').style.display='block';
  $('step2').style.display='none';
  $('step3').style.display='none';
  $('sharedDayLabel').textContent=isSEMode?'Santo Entierro de Cristo':dayNames[currentDay];
  $('sharedModal').style.display='flex';
}

function shareWhatsApp(){
  // Two installable PWAs from this codebase, both under a common root.
  // Build the canonical link for the current mode by trimming the current
  // app's directory off the path and appending the target's directory.
  const isSE = isSEMode || currentDay === 4;
  let pn = window.location.pathname;
  pn = pn.replace(/index\.html$/, '');
  pn = pn.replace(/(jesus-nazareno|santo-entierro)\/$/, '');
  if(!pn.endsWith('/')) pn += '/';
  const root = window.location.origin + pn;
  const link = root + (isSE ? 'santo-entierro/' : 'jesus-nazareno/');
  const msg=(isSE?'✝️ *Santo Entierro de Cristo · Sonsonate*\n\n':'✝️ *Jesús Nazareno · Sonsonate*\n\n')
    +'Rastreo en vivo de la procesión\n'
    +'Abra el link, elija su grupo y mire sus cargadas:\n'+link;
  if(navigator.share){
    navigator.share({title:isSE?'Santo Entierro · Sonsonate':'Jesús Nazareno · Sonsonate',text:msg,url:link}).catch(function(){});
  } else {
    window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank');
  }
}

// Filter the day-selector options to match the current mode for public users.
// Admins keep all options so they can edit any day from a single view.
function applyDayFilter(){
  var sel = document.getElementById('daySelector');
  if(!sel) return;
  var seOpt = document.getElementById('seOpt');
  var procOpts = sel.querySelectorAll('option:not(#seOpt)');
  if(isAdmin){
    // Admin: every option visible — EXCEPT when the PWA scope is locked
    // (santo-entierro/ sets _forceSE), where switching to a Nazareno day
    // would silently load the wrong procession's data. Keep them on SE.
    if(window._forceSE===true){
      procOpts.forEach(function(o){ o.hidden = true; });
      if(seOpt) seOpt.hidden = false;
      sel.style.display = 'none';
    var dayControl=sel.closest('.day-control');
    if(dayControl) dayControl.style.display='none';
      return;
    }
    if(seOpt) seOpt.hidden = false;
    procOpts.forEach(function(o){ o.hidden = false; });
    sel.style.display = '';
    var dayControl=sel.closest('.day-control');
    if(dayControl) dayControl.style.display='block';
    return;
  }
  if(isSEMode){
    // Public viewer locked to Santo Entierro
    procOpts.forEach(function(o){ o.hidden = true; });
    if(seOpt) seOpt.hidden = false;
    // Only one option left — hide the dropdown entirely to reduce clutter
    sel.style.display = 'none';
    var dayControl=sel.closest('.day-control');
    if(dayControl) dayControl.style.display='none';
  } else {
    // Public viewer locked to the regular procession days
    if(seOpt) seOpt.hidden = true;
    procOpts.forEach(function(o){ o.hidden = false; });
    sel.style.display = '';
    var dayControl=sel.closest('.day-control');
    if(dayControl) dayControl.style.display='block';
  }
}

function showOffSeasonBanner(){
  if(document.getElementById('offSeasonBanner')) return;
  var b=document.createElement('div');
  b.id='offSeasonBanner';
  b.className='off-season';
  b.innerHTML='Semana Santa terminó. Está viendo el resultado del último día. Vuelva el próximo año.';
  var hdr=document.querySelector('.hdr');
  if(hdr&&hdr.nextSibling) hdr.parentNode.insertBefore(b,hdr.nextSibling);
  else document.body.insertBefore(b,document.body.firstChild);
}

// Offline indicator: red banner under the header whenever the device drops
// its network connection. We keep it minimal and pure-CSS so it can render
// even if the rest of the app is mid-load.
(function(){
  function _ensureBanner(){
    var b=document.getElementById('offlineBanner');
    if(b) return b;
    b=document.createElement('div');
    b.id='offlineBanner';
    b.style.cssText='padding:9px 12px;background:rgba(220,38,38,.18);border-bottom:1px solid rgba(220,38,38,.45);text-align:center;font-size:13px;color:#ff8a8a;font-weight:600;line-height:1.4;display:none';
    b.innerHTML='Sin conexión: los datos pueden estar desactualizados';
    return b;
  }
  function _attach(){
    var b=_ensureBanner();
    if(b.parentNode) return; // already inserted
    var hdr=document.querySelector('.hdr');
    if(hdr && hdr.nextSibling) hdr.parentNode.insertBefore(b, hdr.nextSibling);
    else if(document.body) document.body.insertBefore(b, document.body.firstChild);
  }
  function _show(){ _attach(); var b=document.getElementById('offlineBanner'); if(b) b.style.display='block'; }
  function _hide(){ var b=document.getElementById('offlineBanner'); if(b) b.style.display='none'; }
  // Wait for body to exist before trying to attach
  function _init(){
    _attach();
    if(!navigator.onLine) _show();
    window.addEventListener('offline', _show);
    window.addEventListener('online', _hide);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', _init);
  else _init();
})();

// Pull-to-refresh: when scrolled to the top of the page, dragging downward
// past the threshold reloads the page. Skipped if the touch starts on the
// Google Map (Google Maps handles its own pan gestures and we don't want
// to fight it). Designed to feel native on Android Chrome.
(function(){
  var startY=0, currentY=0, pulling=false, indicator=null;
  var THRESHOLD=72;
  function _ind(){
    if(indicator) return indicator;
    indicator=document.createElement('div');
    indicator.id='ptrIndicator';
    indicator.style.cssText='position:fixed;top:52px;left:0;right:0;height:0;background:rgba(26,10,31,.96);color:#aaa;text-align:center;z-index:3000;font-size:13px;font-weight:600;overflow:hidden;display:flex;align-items:center;justify-content:center;pointer-events:none;border-bottom:1px solid rgba(255,255,255,.08);transition:height .12s ease-out';
    indicator.innerHTML='↓ Tire para refrescar';
    document.body.appendChild(indicator);
    return indicator;
  }
  function _set(distance){
    var ind=_ind();
    var h=Math.min(distance,90);
    ind.style.height=h+'px';
    if(distance>THRESHOLD){
      ind.innerHTML='↑ Suelte para refrescar';
      ind.style.color=seAccent();
    } else {
      ind.innerHTML='↓ Tire para refrescar';
      ind.style.color='#aaa';
    }
  }
  function _reset(){
    var ind=_ind();
    ind.style.transition='height .2s ease-out';
    ind.style.height='0';
    setTimeout(function(){ if(ind) ind.style.transition='height .12s ease-out'; },220);
  }
  document.addEventListener('touchstart',function(e){
    if(window.scrollY>5) return;
    if(e.touches.length!==1) return;
    // Skip when the gesture starts inside the Google Map — Maps handles
    // its own pan and we mustn't hijack it
    var t=e.target;
    if(t && (t.closest && (t.closest('#map') || t.closest('.gm-style')))) return;
    // Dentro de un menú o una ventana no: al regresar hacia arriba en un menú largo recargaba la app.
    if(t && t.closest && (t.closest('.modal') || t.closest('.mm-overlay') || t.closest('.modal-overlay') || t.closest('#spiritualModal'))) return;
    startY=e.touches[0].pageY;
    currentY=startY;
    pulling=true;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!pulling) return;
    if(window.scrollY>0){ pulling=false; _reset(); return; }
    currentY=e.touches[0].pageY;
    var distance=currentY-startY;
    if(distance<0){ pulling=false; _reset(); return; }
    if(distance>4) _set(distance);
  },{passive:true});
  document.addEventListener('touchend',function(){
    if(!pulling) return;
    pulling=false;
    var distance=currentY-startY;
    if(distance>THRESHOLD){
      var ind=_ind();
      ind.style.height='44px';
      ind.style.color='#c084fc';
      ind.innerHTML='⟳ Refrescando...';
      setTimeout(function(){ location.reload(); },180);
    } else {
      _reset();
    }
  },{passive:true});
})();

const $ = id => document.getElementById(id);
function _escapeHtml(s){
  return String(s==null?'':s).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});
}

// Static asset prefix. The procession and Santo Entierro PWAs live in
// /jesus-nazareno/ and /santo-entierro/ subdirectories; their HTML and
// markers reference shared images that live in the parent directory.
var _ASSET_PREFIX = (function(){
  var pn = window.location.pathname;
  return (pn.indexOf('/jesus-nazareno/') !== -1 || pn.indexOf('/santo-entierro/') !== -1) ? '../' : './';
})();
function _asset(name){ return _ASSET_PREFIX + name; }

// Mobile detection — used to apply tighter marker culling and stricter
// label thresholds, since phones have far less GPU/CPU headroom for
// 100+ Google Maps markers than a desktop browser.
var _MOBILE = (function(){
  var ua = navigator.userAgent || '';
  if(/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) return true;
  // Some Android tablets identify as Linux but expose touch + small DPI
  if(navigator.maxTouchPoints > 1 && window.innerWidth < 900) return true;
  return false;
})();

// Resolve a time-of-day (hour h, minute m) to the closest real Date around
// "now". Procession days routinely cross midnight (Lun/Mar/Mié/Vie often go
// past 1 AM, Santo Entierro past 5 AM), so a naive new Date() + setHours()
// puts the timestamp 22+ hours in the future when the user enters a
// pre-midnight time after midnight has already passed.
//
//   mode='past'   → the time refers to something that already happened.
//                   If naive parse lands >12h in the future, it was
//                   actually yesterday; subtract a day.
//   mode='future' → the time is an upcoming estimate.
//                   If naive parse lands >12h in the past, it's actually
//                   tomorrow; add a day.
function _resolveTimeOfDay(h, m, mode){
  var now = new Date();
  var d = new Date();
  d.setHours(h, m, 0, 0);
  var diff = d.getTime() - now.getTime();
  var TWELVE_H = 12 * 3600 * 1000;
  if(mode === 'past' && diff > TWELVE_H){
    d.setDate(d.getDate() - 1);
  } else if(mode === 'future' && diff < -TWELVE_H){
    d.setDate(d.getDate() + 1);
  }
  return d;
}

// Initialize early so any later GPS-active comparison
// (Date.now() - window._lastRealGPS < GPS_TIMEOUT) is well-defined even
// before the auto-time bootstrap block runs further down.
if(typeof window._lastRealGPS !== 'number') window._lastRealGPS = 0;

// Stable per-tab session id used as the Firebase key for the GPS keep-
// alive ping, replacing the timestamp%10000 scheme that could collide
// across two GPS-tracking phones pinging on the same millisecond.
var _GPS_SESSION_ID = 'gps_' + Math.random().toString(36).substring(2, 10)
  + '_' + Date.now().toString(36);

// Convert an FCM push token into a Firebase-safe key. FCM tokens can
// contain '/' '.' '$' '#' '[' ']' which are forbidden in Realtime
// Database keys. Replace those with underscores so we can use the FULL
// token as the key — the previous .substring(0,20) truncation collided
// across phones whose tokens happened to share a prefix.
function _tokenToKey(t){
  return String(t || '').replace(/[.\#$\[\]\/]/g, '_');
}

// Non-blocking alert that replaces the native one. Native browser alerts
// pause the entire JS thread and on PWAs are sometimes suppressed entirely;
// this modal shows the same message without freezing the page.
function customAlert(message){
  var overlay = document.createElement('div');
  overlay.className='dlg-overlay';
  overlay.innerHTML='<div class="dlg"><div id="customAlertMsg" class="dlg-msg"></div><button id="customAlertOK" class="btn-primary">Entendido</button></div>';
  document.body.appendChild(overlay);
  overlay.querySelector('#customAlertMsg').textContent = String(message==null?'':message);
  var btn = overlay.querySelector('#customAlertOK');
  var close = function(){ overlay.remove(); document.removeEventListener('keydown', onKey); };
  var onKey = function(e){ if(e.key==='Enter'||e.key==='Escape') close(); };
  btn.addEventListener('click', close);
  overlay.addEventListener('click', function(e){ if(e.target===overlay) close(); });
  document.addEventListener('keydown', onKey);
  setTimeout(function(){ btn.focus(); }, 0);
}
window.alert = customAlert;

function _customDialog(opts){
  // Shared modal scaffold for confirm/prompt. Returns a Promise.
  return new Promise(function(resolve){
    var overlay = document.createElement('div');
    overlay.className='dlg-overlay';
    var inputHtml = opts.input ? '<input id="cdInput" type="text" class="input">' : '';
    var okLabel = opts.okLabel || 'Aceptar';
    var cancelLabel = opts.cancelLabel || 'Cancelar';
    overlay.innerHTML =
      '<div class="dlg">' +
      '<div id="cdMsg" class="dlg-msg"></div>' +
      inputHtml +
      '<div class="dlg-actions">' +
      '<button id="cdCancel" class="btn-ghost">'+cancelLabel+'</button>' +
      '<button id="cdOK" class="btn-primary">'+okLabel+'</button>' +
      '</div>' +
      (opts.extraLabel ? '<button id="cdExtra" class="btn-tonal" style="width:100%;min-height:48px;margin-top:10px">'+opts.extraLabel+'</button>' : '') +
      '</div>';
    document.body.appendChild(overlay);
    overlay.querySelector('#cdMsg').textContent = String(opts.message==null?'':opts.message);
    var input = overlay.querySelector('#cdInput');
    if(input){ input.value = opts.defaultValue || ''; setTimeout(function(){ input.focus(); input.select(); }, 0); }
    else { setTimeout(function(){ overlay.querySelector('#cdOK').focus(); }, 0); }
    var close = function(result){
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    var doOK = function(){ close(opts.input ? input.value : true); };
    var doCancel = function(){ close(opts.input ? null : false); };
    var onKey = function(e){
      if(e.key==='Enter'){ e.preventDefault(); doOK(); }
      else if(e.key==='Escape'){ e.preventDefault(); doCancel(); }
    };
    overlay.querySelector('#cdOK').addEventListener('click', doOK);
    overlay.querySelector('#cdCancel').addEventListener('click', doCancel);
    // Tercer botón (opcional): devuelve {valor, extra:true}.
    if(opts.extraLabel) overlay.querySelector('#cdExtra').addEventListener('click', function(){ close({valor:opts.input?input.value:'',extra:true}); });
    overlay.addEventListener('click', function(e){ if(e.target===overlay) doCancel(); });
    document.addEventListener('keydown', onKey);
  });
}

function customConfirm(message){
  return _customDialog({message: message, input: false, okLabel: 'Sí', cancelLabel: 'No'});
}

function customPrompt(message, defaultValue){
  return _customDialog({message: message, input: true, defaultValue: defaultValue, okLabel: 'OK', cancelLabel: 'Cancelar'});
}

// Centralized error logger for swallowed exceptions. Silent by default; turn on
// in the browser console with `window._debug = true` to surface every catch
// that was previously empty. Useful for diagnosing field issues without
// flooding logs in production.
function _logErr(label, err){
  try{
    if(window._debug || (typeof localStorage!=='undefined' && localStorage.getItem('debug')==='1')){
      console.warn('['+label+']', err);
    }
  }catch(_){/* localStorage unavailable in private mode */}
}
function cfg() {
  var mujGrupos=getMujCount();
  var st=getStartTime();
  return {g:+$('cG').value||5, t:+$('cType').value||21, s:+$('cS').value||19, h:st.h, hm:st.m, mn:+$('cMn').value||6, color:+($('cColor')?$('cColor').value:0), mujG:mujGrupos};
}
// ===== Cantidad de grupos =====
// Cada año puede cambiar. La pone un administrador («Grupos de hombres / de mujeres») y les llega
// a todos por la base (config/grupos: jnH, jnM = Jesús Nazareno; seH, seM = Santo Entierro).
// Sin dato en la base valen las de siempre.
var GRUPOS_DEF={jnH:21,jnM:27,seH:22,seM:23};
var gruposCfg={};
try{ var _gLS=JSON.parse(localStorage.getItem('gruposCfg')||'null'); if(_gLS&&typeof _gLS==='object') gruposCfg=_gLS; }catch(e){ gruposCfg={}; }
function _nGruposOk(v){ v=+v; return (v>=2&&v<=60&&v===Math.floor(v))?v:0; }
function _nGrupos(k){ return _nGruposOk(gruposCfg[k])||GRUPOS_DEF[k]; }
function getMujCount(){return _nGrupos(isSEMode?'seM':'jnM');}
function getHomCount(){return _nGrupos(isSEMode?'seH':'jnH');}
// Para encadenar la saca de un día con el anterior (días del Nazareno): la cantidad del tipo que se ve.
function _cantGruposTipo(){ return _nGrupos((+$('cType').value===27)?'jnM':'jnH'); }
// Pone la cantidad en los letreros: solo se cambia el número, la frase queda como está.
function _pintaCantGrupos(){
  try{
    var nH=getHomCount(), nM=getMujCount();
    var sel=$('cType');
    if(sel) for(var i=0;i<sel.options.length;i++){ var o=sel.options[i]; o.textContent=o.textContent.replace(/\d+/,(o.value==='27')?nM:nH); }
    document.querySelectorAll('.shared-type-card').forEach(function(b){
      var s=b.querySelector('.stc-sub'); if(!s) return;
      s.textContent=s.textContent.replace(/\d+/,/pickType\(27\)/.test(b.getAttribute('onclick')||'')?nM:nH);
    });
    if($('cNH')&&document.activeElement!==$('cNH')) $('cNH').value=nH;
    if($('cNM')&&document.activeElement!==$('cNM')) $('cNM').value=nM;
  }catch(e){_logErr('pintaCantGrupos',e);}
}
// La cantidad cambió: se rehacen la lista, el mapa y lo que está en vivo.
function _alCambiarGrupos(){
  _pintaCantGrupos();
  try{ calc(); }catch(e){_logErr('grupos calc',e);}
  try{ if(typeof updateGrupoUI==='function') updateGrupoUI(); }catch(e){_logErr('grupos ui',e);}
  try{ if(typeof renderLive==='function') renderLive(); }catch(e){_logErr('grupos live',e);}
  // El aviso con la app cerrada se calcula con la cantidad de grupos: se vuelve a registrar.
  try{ if(typeof updatePushToken==='function') updatePushToken(); }catch(e){_logErr('grupos aviso',e);}
}
// Llega de la base la cantidad de grupos (o nada: valen las de siempre).
function _takeGrupos(d){
  var claves=['jnH','jnM','seH','seM'];
  var antes=claves.map(function(k){return _nGrupos(k);}).join(',');
  var n={}; claves.forEach(function(k){ var v=_nGruposOk(d&&d[k]); if(v) n[k]=v; });
  gruposCfg=n;
  try{ localStorage.setItem('gruposCfg',JSON.stringify(n)); }catch(e){_logErr("swallow",e);}
  if(claves.map(function(k){return _nGrupos(k);}).join(',')!==antes) _alCambiarGrupos(); else _pintaCantGrupos();
}
// El administrador cambia cuántos grupos hay este año (cual: 'h' hombres, 'm' mujeres) en la
// procesión que está viendo. Les cambia a todos.
async function changeGroupCount(cual,val){
  if(isShared){ _pintaCantGrupos(); return; }
  var k=(isSEMode?'se':'jn')+(cual==='m'?'M':'H');
  var n=_nGruposOk(val), antes=_nGrupos(k);
  if(!n){ _pintaCantGrupos(); customAlert('La cantidad de grupos va de 2 a 60.'); return; }
  if(n===antes){ _pintaCantGrupos(); return; }
  // En plena procesión les cambia el orden a todos: se pregunta antes.
  if(_procesionEnCurso()){
    var okG=false;
    try{ okG=await customConfirm('La procesión ya va en camino.\n\n¿Cambiar la cantidad de grupos? El orden de las cargadas les cambia a todos.'); }catch(eG){_logErr('confirmGrupos',eG);}
    if(!okG){ _pintaCantGrupos(); return; }
  }
  gruposCfg[k]=n;
  if(!_isolated()){ try{ localStorage.setItem('gruposCfg',JSON.stringify(gruposCfg)); }catch(e){_logErr("swallow",e);} }
  _dbref('config/grupos/'+k).set(n);
  // El grupo de hombres que va cargando se guarda con el avance: se vuelve a sacar con la cantidad nueva.
  if(cual!=='m'&&liveGrupoData&&liveGrupoData.cambio>0){
    liveGrupoData.grp=(((daySaca[currentDay]||defaultSacaH[currentDay])-1+liveGrupoData.cambio-1)%getHomCount())+1;
    saveAll();
    _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  }
  _logAdmin('Grupos de '+(cual==='m'?'mujeres':'hombres')+': '+antes+' → '+n);
  _alCambiarGrupos();
  if(k==='jnH') _ordenaGrupos(0); // con otra cantidad, cada día asienta otro grupo
}
// ===== Orden de los grupos de un día a otro (Jesús Nazareno) =====
// El que levanta un día es el que sigue después del que asentó el día anterior. Si un administrador
// cambia el recorrido, la cantidad de grupos o quién levanta un día, los días que faltan se acomodan
// solos en la base (config/dayN/s). El que se puso a mano porque así lo dijo la hermandad
// (config/sacaFija/dayN) manda y de ahí sigue la cuenta. El día que ya salió no se toca.
// El Santo Entierro es un solo día: no arrastra a ninguno.
var _DIA_NOM=['Lunes','Martes','Miércoles','Viernes','Santo Entierro'];
// Quién levanta cada día según la base; se guarda para cuando no hay señal.
var _sacaBase={};
try{ var _sbLS=JSON.parse(localStorage.getItem('sacaBase')||'null'); if(_sbLS&&typeof _sbLS==='object') _sacaBase=_sbLS; }catch(e){ _sacaBase={}; }
function _sacaBasePon(){ for(var k=0;k<5;k++){ var v=_nGruposOk(_sacaBase[k])||(+_sacaBase[k]===1?1:0); if(v) daySaca[k]=v; } }
function _sacaBaseOir(){
  if(window._sacaBaseRefs) return;
  window._sacaBaseRefs=[0,1,2,3,4].filter(function(k){ return (window._forceSE===true)?k===4:k<4; }).map(function(k){
    var ref=_dbref('config/day'+k+'/s');
    ref.on('value',function(snap){
      var v=+snap.val(); if(!(v>=1&&v<=60)) return;
      _sacaBase[k]=v;
      if(k!==currentDay) daySaca[k]=v; // el día que se está viendo lo pone su propio oyente
      try{ localStorage.setItem('sacaBase',JSON.stringify(_sacaBase)); }catch(e){_logErr("swallow",e);}
    });
    return ref;
  });
}
function _ultimoGrupo(saca,tot,n){ return tot>0?((saca-1+tot-1)%n)+1:0; }
// ¿Ese día ya salió (o ya pasó)?
function _diaYaSalio(k,cfgD){
  var f=dayDates[k]||(cfgD&&cfgD.date); if(!f) return false;
  var h=(cfgD&&cfgD.h!==undefined)?+cfgD.h:15, m=(cfgD&&+cfgD.hm)||0;
  return Date.now()>=new Date(f+'T'+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':00').getTime();
}
// Lo que hay en la base de los cuatro días; del que se está viendo vale lo de la pantalla.
async function _ordenLeer(){
  var pide=[_dbref('config/sacaFija').once('value')];
  for(var k=0;k<4;k++){ pide.push(_dbref('config/day'+k).once('value')); pide.push(_dbref('positions/day'+k).once('value')); }
  var x=(await Promise.all(pide)).map(function(q){ return q.val(); });
  var o={n:_nGrupos('jnH'),fija:{},dias:[]};
  for(var d=0;d<4;d++){
    var c=x[1+d*2]||{}, pts=x[2+d*2]||[];
    var tot=(Array.isArray(pts)?pts:Object.keys(pts).map(function(q){return pts[q];})).filter(function(p){return p&&p.lat&&p.lng;}).length;
    // Un recorrido que nadie ha movido no está en la base: vale el que trae la app.
    if(!tot) tot=([LUN_PTS,MART_PTS,MIER_PTS,VIER_PTS][d]||[]).length;
    var s=+c.s||0;
    if(d===currentDay&&!isSEMode){ if(positions.length>1) tot=positions.length; s=+daySaca[d]||s; }
    var fj=x[0]?+x[0]['day'+d]||0:0;
    if(fj) o.fija[d]=fj;
    o.dias.push({s:s,tot:tot,salio:_diaYaSalio(d,c)});
  }
  return o;
}
// Acomoda los días que siguen a «desde». Devuelve lo que cambió: [{d,antes,ahora}].
function _ordenCalcula(o,desde){
  var cambios=[];
  for(var k=desde+1;k<4;k++){
    var a=o.dias[k-1], b=o.dias[k];
    // Sin el recorrido o el grupo del día anterior no se sabe quién sigue: no se adivina.
    if(!a.s||!a.tot){ continue; }
    var sig=(_ultimoGrupo(a.s,a.tot,o.n)%o.n)+1;
    b.cuenta=sig;
    if(b.salio||o.fija[k]) continue;
    if(b.s!==sig){ cambios.push({d:k,antes:b.s,ahora:sig}); b.s=sig; }
  }
  return cambios;
}
var _ordenTurno=0;
async function _ordenaGrupos(desde){
  if(isShared||_isolated()||isSEMode) return [];
  var mio=++_ordenTurno;
  try{
    var o=await _ordenLeer();
    if(mio!==_ordenTurno||isShared||isSEMode) return []; // llegó otro cambio después: ese lo acomoda
    var cs=_ordenCalcula(o,Math.max(0,+desde||0));
    if(cs.length){
      var up={}; cs.forEach(function(c){ up['day'+c.d+'/s']=c.ahora; });
      await _dbref('config').update(up);
      cs.forEach(function(c){ if(c.d!==currentDay) daySaca[c.d]=c.ahora; });
      var tx=cs.map(function(c){ return _DIA_NOM[c.d]+' el '+c.ahora; }).join(', ');
      _logAdmin('Orden acomodado, levanta: '+tx);
      _ordenAviso('Se acomodó quién levanta: '+tx);
    }
    _ordenNota(o);
    return cs;
  }catch(e){ _logErr('ordenaGrupos',e); return []; }
}
// Un administrador puso a mano quién levanta: si no es el que toca por la cuenta, ese queda fijo.
async function _sacaAMano(v){
  if(isShared||_isolated()||isSEMode||+$('cType').value===27||!(+v>=1)) return;
  var d=currentDay;
  try{
    if(d>0){
      var o=await _ordenLeer();
      _ordenCalcula(o,d-1);
      if(currentDay!==d) return;
      await _dbref('config/sacaFija/day'+d).set(o.dias[d].cuenta===+v?null:+v);
    }
    await _ordenaGrupos(d);
  }catch(e){ _logErr('sacaAMano',e); }
}
// Quita el grupo puesto a mano: ese día vuelve a seguir al anterior.
async function volverALaCuenta(){
  if(isShared||_isolated()||isSEMode||currentDay<1) return;
  var d=currentDay;
  try{
    await _dbref('config/sacaFija/day'+d).set(null);
    await _ordenaGrupos(d-1);
  }catch(e){ _logErr('volverALaCuenta',e); }
}
// Debajo de «Grupo que saca»: de dónde sale ese número.
async function _ordenNota(o){
  var el=$('sacaNota'); if(!el) return;
  if(isShared||isSEMode||+$('cType').value===27){ el.innerHTML=''; return; }
  try{
    if(!o){ var d0=currentDay; o=await _ordenLeer(); if(currentDay!==d0||isSEMode) return; }
    var d=currentDay, h='';
    if(d===0) h='De aquí sigue la cuenta de los otros días.';
    else{
      var a=o.dias[d-1], ult=(a.s&&a.tot)?_ultimoGrupo(a.s,a.tot,o.n):0, sig=ult?(ult%o.n)+1:0;
      if(!sig) h='';
      else if(o.fija[d]&&o.fija[d]!==sig) h='Puesto a mano. El '+_DIA_NOM[d-1].toLowerCase()+' asienta el '+ult+': por la cuenta levantaría el '+sig+'.'+(o.dias[d].salio?'':'<button type="button" class="btn-ghost adm-mt" onclick="volverALaCuenta()">Volver al '+sig+'</button>');
      else h='El '+_DIA_NOM[d-1].toLowerCase()+' asienta el '+ult+': sigue el '+sig+'.';
    }
    el.innerHTML=h;
  }catch(e){ _logErr('ordenNota',e); }
}
function _ordenAviso(tx){
  var t=$('ordenAviso');
  if(!t){ t=document.createElement('div'); t.id='ordenAviso'; t.setAttribute('role','status'); document.body.appendChild(t); }
  t.textContent=tx; t.classList.add('on');
  clearTimeout(t._timer); t._timer=setTimeout(function(){ t.classList.remove('on'); },6000);
}
// Default sacas: [lun, mar, mie, vie] per type
const defaultSacaH = [18, 16, 12, 15, 20]; // hombres 21 grupos
const defaultSacaM = [19, 27, 13, 22, 14]; // mujeres 27 grupos
function localDateStr(dt){var y=dt.getFullYear();var m=String(dt.getMonth()+1).padStart(2,'0');var d=String(dt.getDate()).padStart(2,'0');return y+'-'+m+'-'+d;}
function getStartTime(){
  var h=+($('cHour')?$('cHour').value:15);
  var m=+($('cMin')?$('cMin').value:0);
  return{h:h,m:m};
}
function parseTimeStr(v){
  if(typeof v==='number') return{h:v,m:0};
  if(typeof v==='string'&&v.indexOf(':')>=0){var p=v.split(':'),hh=parseInt(p[0]);return{h:isNaN(hh)?15:hh,m:parseInt(p[1])||0};} // las 12 a. m. (0) valen: un ensayo puede arrancar a esa hora
  return{h:parseInt(v)||15,m:0};
}
async function updateStartTime(){
  var st=getStartTime();
  // En plena procesión, cambiar la hora vuelve a calcular el cambio de todos: se pregunta antes.
  if(!isShared&&_procesionEnCurso()){
    window._horaEnDuda=true;
    var okH=false;
    try{ okH=await customConfirm('La procesión ya va en camino.\n\n¿Cambiar la hora de salida? El cambio en que van se vuelve a calcular con la hora nueva y les cambia a todos.'); }catch(eH){_logErr('confirmHora',eH);}
    window._horaEnDuda=false;
    if(!okH){
      // Se deja la hora que está guardada.
      try{
        _dbref('config/day'+currentDay).once('value',function(s){
          var dH=s.val();
          if(dH&&dH.h!==undefined) setStartTimeUI(dH.h,dH.hm||0);
        });
      }catch(eR){_logErr('restaurarHora',eR);}
      return;
    }
    st=getStartTime();
  }
  dayHours[currentDay]=String(st.h).padStart(2,'0')+':'+String(st.m).padStart(2,'0');
  calc();
  
  // Only auto-position if this day is TODAY
  var isToday=_esSuDia(currentDay)||_ensayoAqui();
  
  if(positions.length>0&&!isShared&&isToday){
    var mn=+$('cMn').value||6;
    var departMs=new Date(dayDates[currentDay]+'T'+String(st.h).padStart(2,'0')+':'+String(st.m).padStart(2,'0')+':00').getTime();
    var elapsed=Date.now()-departMs;
    
    if(elapsed>0){
      var expectedCambio=_cambioEnMin(elapsed/60000,mn);
      expectedCambio=Math.min(expectedCambio,positions.length);
      expectedCambio=Math.max(1,expectedCambio);
      
      if(expectedCambio!==currentGrupoActual){
        currentGrupoActual=expectedCambio;
        var sacaH=daySaca[currentDay]||16;
        var grp=((sacaH-1+expectedCambio-1)%getHomCount())+1;
        var nombre=_nomCambioJ(expectedCambio);
        // Set timestamp to the calculated time for this cambio (not Date.now)
        var correctTs=departMs+_minDeCambio(expectedCambio,mn)*60000;
        liveGrupoData={cambio:expectedCambio,grp:grp,nombre:nombre,tot:positions.length,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:correctTs,autoSet:true};
        try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
        saveAll();
        _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
      }
      window._autoTimeOffset=0;
      if(typeof syncAutoState==='function') syncAutoState();
    } else {
      currentGrupoActual=0;
      liveGrupoData={cambio:0,grp:0,nombre:'',tot:positions.length,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
      _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
      window._autoTimeOffset=0;
      if(typeof syncAutoState==='function') syncAutoState();
    }
  }
  
  if(typeof renderLive==='function') renderLive();
  if(typeof syncConfig==='function') syncConfig();
  if(window._autoTimeRunning) autoTimeStep();
  forceAndaPosition();
  _logAdmin('Hora de salida: '+dayHours[currentDay]);
}
function updateRhythm(){
  calc();
  _logAdmin('Minutos por cambio: '+$('cMn').value);
  if(typeof renderLive==='function') renderLive();
  if(typeof syncConfig==='function') syncConfig();
  if(window._autoTimeRunning) autoTimeStep();
  forceAndaPosition();
}
function forceAndaPosition(){
  if(!positions.length) return;
  _offsetDeBase();
  if(Date.now()-window._lastRealGPS<GPS_TIMEOUT) return;
  var _stF=getStartTime();
  var mn=window._realRhythm||(+$('cMn').value)||6;
  var dateStr=dayDates[currentDay]||localDateStr(new Date());
  var startTime=new Date(dateStr+'T'+String(_stF.h).padStart(2,'0')+':'+String(_stF.m).padStart(2,'0')+':00').getTime();
  var now=Date.now()+(window._autoTimeOffset*60000);
  var elapsed=now-startTime;
  if(elapsed<0) return;
  var mnMs=mn*60000;
  // Mismo horario que la lista: en la pausa de cortesías el anda se queda en su punto.
  var _eMinF=elapsed/60000;
  var _camF=_cambioEnMin(_eMinF,mn);
  var exactPos=(_camF-1)+Math.max(0,Math.min(0.999,(_eMinF-_minDeCambio(_camF,mn))/_durCambio(_camF,mn)));
  var camb=Math.floor(exactPos)+1;
  var frac=exactPos-Math.floor(exactPos);
  camb=Math.min(camb,positions.length);
  camb=Math.max(1,camb);
  // Interpolate Jesus
  var idxA=Math.min(camb-1,positions.length-1);
  var idxB=Math.min(camb,positions.length-1);
  var ptA=positions[idxA],ptB=positions[idxB];
  var jLat=ptA.lat+(ptB.lat-ptA.lat)*frac;
  var jLng=ptA.lng+(ptB.lng-ptA.lng)*frac;
  _ponerAnda('jesus',{lat:jLat,lng:jLng,t:Date.now(),sim:1});
  // Interpolate Virgen
  var vRoute=(positionsW.length>=2)?positionsW:positions;
  var vExact=Math.max(0,_vDeJx(exactPos+1,virgenDesfase)-1);
  var vC=Math.floor(vExact);
  var vF=vExact-vC;
  var vA=Math.min(vC,vRoute.length-1);
  var vB=Math.min(vC+1,vRoute.length-1);
  var vLat=vRoute[vA].lat+(vRoute[vB].lat-vRoute[vA].lat)*vF;
  var vLng=vRoute[vA].lng+(vRoute[vB].lng-vRoute[vA].lng)*vF;
  _ponerAnda('virgen',{lat:vLat,lng:vLng,t:Date.now(),sim:1});
}
function setStartTimeUI(h,m){
  if($('cHour')) $('cHour').value=h;
  if($('cMin')){
    // Snap to nearest 5
    var snapped=Math.round(m/5)*5;if(snapped>=60)snapped=55;
    $('cMin').value=snapped;
  }
}
async function changeDayDate(val){
  // Cambiar la fecha reinicia el avance del día: se pregunta antes.
  if(!val||val===dayDates[currentDay]){ if($('cDate')) $('cDate').value=dayDates[currentDay]||''; return; }
  var okF=false;
  try{ okF=await customConfirm('¿Cambiar la fecha de este día?\n\nSe acomodan las fechas de los otros días. El avance y la distancia de la Virgen de este día vuelven a cero.'); }catch(eF){_logErr('confirmFecha',eF);}
  if(!okF){ if($('cDate')) $('cDate').value=dayDates[currentDay]||''; return; }
  var otroAnio=String(dayDates[currentDay]||'').slice(0,4)!==String(val).slice(0,4);
  dayDates[currentDay]=val;
  // Any saved Auto offset was anchored to the OLD date — drop it so the auto
  // clock realigns with the new date instead of carrying over a stale shift.
  window._autoTimeOffset=0;
  // Auto-fill using Semana Santa intervals
  // Gaps: Lun→Mar:1, Mar→Mie:1, Mie→Vie:2 (skip Jueves), Vie→SE:0
  var gaps=[0,1,1,2,0]; // gap FROM previous day TO this day
  var d=new Date(val+'T12:00:00');
  for(var i=currentDay-1;i>=0;i--){
    d.setDate(d.getDate()-gaps[i+1]);
    dayDates[i]=localDateStr(d);
  }
  d=new Date(val+'T12:00:00');
  for(var j=currentDay+1;j<dayDates.length;j++){
    d.setDate(d.getDate()+gaps[j]);
    dayDates[j]=localDateStr(d);
    d=new Date(dayDates[j]+'T12:00:00');
  }
  // Auto-complete past days in Firebase
  var now=new Date();
  for(var p=0;p<dayDates.length;p++){
    var ddPast=isDayPast(p);
    if(ddPast&&p!==currentDay){
      var dayPts=[LUN_PTS,MART_PTS,MIER_PTS,VIER_PTS,SE_PTS];
      var pts=dayPts[p]||[];
      var totP=savedPositions[p]?savedPositions[p].length:pts.length;
      if(totP>0){
        var sacaP=daySaca[p]||17;
        var lastGrpP=((sacaP-1+totP-1)%getHomCount())+1;
        var pastData={cambio:totP,grp:lastGrpP,nombre:'',tot:totP,desfase:0,movidos:0,sacaMuj:daySacaMuj[p]||22,t:Date.now()};
        _dbref('grupoActual/day'+p).set(pastData);
      }
    }
  }
  detectToday();
  // Reset avance for current day
  currentGrupoActual=0;
  liveGrupoData={cambio:0,grp:0,nombre:'',tot:positions.length||44,desfase:0,movidos:0,sacaMuj:daySacaMuj[currentDay]||6,t:Date.now()};
  _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  var bc2=document.getElementById('bannersContainer');if(bc2) bc2.innerHTML='';
  // Update UI
  var isM2=(+$('cType').value===27);
  $('cS').value=isM2?daySacaMuj[currentDay]:daySaca[currentDay];
  if($('cDate')) $('cDate').value=dayDates[currentDay];
  calc();
  renderLive();
  updateBanners();
  saveAll();
  syncConfig();
  _logAdmin('Fecha del día: '+val);
  // Los días que siguen se acomodan; lo puesto a mano era de ese año.
  if(!isSEMode){
    if(otroAnio) _dbref('config/sacaFija').remove().then(function(){ _ordenaGrupos(0); }).catch(function(e){_logErr('fechaOrden',e);});
    else _ordenaGrupos(0);
  }
  if(typeof updateAdminLiveControls==='function') updateAdminLiveControls();
}
// Cortesías del Viernes: solo se ven ese día (van en Administrador → «Antes de salir»).
function _cortesiasPrep(){
  var cc=document.getElementById('cortesiasConfig');
  if(cc) cc.style.display=(currentDay===3)?'block':'none';
  if(cc&&currentDay===3){
    var ch=document.getElementById('cortCambioH');if(ch) ch.value=VIER_CORTESIAS_CHANGE;
    var cm=document.getElementById('cortCambioM');if(cm) cm.value=VIER_CORTESIAS_CHANGE_M;
    var cmin=document.getElementById('cortMinutos');if(cmin) cmin.value=VIER_CORTESIAS_MIN;
  }
}
// Configuración: solo lo de cada quien (grupo, apariencia, letra y actualizar). Lo del
// administrador va aparte, en «Administrador» (openAdmin).
function openCfg(){
  $('cfgP').style.display='block';
  $('cfgOverlay').style.display='block';
  // Lazily inject a "mode switch" section — only for public (non-admin) users.
  if(isShared && !document.getElementById('cfgModeSection')){
    var panelM=document.getElementById('cfgP');
    if(panelM){
      var msec=document.createElement('div');
      msec.id='cfgModeSection';
      msec.className='modal-sec';
      msec.innerHTML='<div class="field-label">Modo de uso</div><div id="cfgModeBtns" class="seg"></div>'
        +'<div class="hint">Espectador: sigue la procesión sin grupo. Cargador: registra sus cargadas.</div>';
      panelM.appendChild(msec);
    }
  }
  renderModeButtons();
  // Apariencia: claro, oscuro o según el teléfono.
  if(!document.getElementById('cfgThemeSection')){
    var panelTh=document.getElementById('cfgP');
    if(panelTh){
      var thsec=document.createElement('div');
      thsec.id='cfgThemeSection';
      thsec.className='modal-sec';
      thsec.innerHTML='<div class="field-label">Apariencia</div><div id="cfgThemeBtns" class="seg"></div>'
        +'<div class="hint">Automático: fondo claro, y oscuro cuando el teléfono está en modo oscuro.</div>';
      panelTh.appendChild(thsec);
    }
  }
  renderThemeButtons();
  // Lazily inject the "reading size" toggle.
  if(!document.getElementById('cfgTextSection')){
    var panelT=document.getElementById('cfgP');
    if(panelT){
      var tsec=document.createElement('div');
      tsec.id='cfgTextSection';
      tsec.className='modal-sec';
      tsec.innerHTML='<div class="field-label">Tamaño de letra</div><div id="cfgTextBtns" class="seg"></div>'
        +'<div class="hint">Agranda todos los textos de la app para leerlos más fácil.</div>';
      panelT.appendChild(tsec);
    }
  }
  renderTextSizeButtons();
  // Actualizar la app: un solo renglón a la vista (antes iba guardado en «Avanzado»).
  if(!document.getElementById('cfgAdvancedSection')){
    var panelAdv=document.getElementById('cfgP');
    if(panelAdv){
      var adv=document.createElement('div');
      adv.id='cfgAdvancedSection';
      adv.className='modal-sec';
      adv.innerHTML='<button id="forceUpdateBtn" class="adv-toggle" onclick="forceUpdateApp()"><span>Actualizar la app</span><span>›</span></button>';
      panelAdv.appendChild(adv);
    }
  }
}
function toggleAdvanced(){
  var body=document.getElementById('cfgAdvBody');
  var car=document.getElementById('cfgAdvCaret');
  if(!body) return;
  var open=body.style.display!=='none';
  body.style.display=open?'none':'block';
  if(car) car.textContent=open?'▸':'▾';
}
function renderAdvancedBody(){
  var body=document.getElementById('cfgAdvBody');
  if(!body) return;
  var html='';
  // Ensayo: only meaningful WHILE we're really in Semana Santa. Outside SS
  // there's nothing to protect, so the toggle is hidden entirely.
  html+='<div class="field-label">Actualizar la app</div>'
    +'<button id="forceUpdateBtn" class="btn-tonal" onclick="forceUpdateApp()">Actualizar ahora</button>'
    +'<div class="hint">Descarga la versión más reciente de la app. Útil si los cambios no aparecen solos.</div>';
  body.innerHTML=html;
}
function toggleEnsayoMode(){
  var enc=!_ensayoOn();
  if(window._ensComp){ ensayoSalir(); return; }
  if(enc&&_ensQuien()==='1'){ ensayoEmpezarComp(); return; }
  try{
    if(enc){
      // Se ensaya el día que se está viendo, desde la hora simulada que se escogió.
      var sE=document.getElementById('ensHora'), adE=sE?+sE.value:(+window._ensAdel||0);
      localStorage.setItem(ENSAYO_DIA_KEY,String(currentDay));
      localStorage.setItem(ENSAYO_ADEL_KEY,String(adE>0?adE:0));
      localStorage.removeItem('grupoActual_day'+currentDay);
      liveGrupoData=null; saveAll(); // sin avance viejo: el ensayo parte limpio
    } else {
      // Al apagarlo no queda nada del ensayo en este teléfono.
      var dE=_ensayoDia(); if(dE>=0) localStorage.removeItem('grupoActual_day'+dE);
      localStorage.removeItem(ENSAYO_DIA_KEY); localStorage.removeItem(ENSAYO_ADEL_KEY);
      liveGrupoData=null; saveAll();
    }
  }catch(e){ _logErr('ensayo',e); }
  try{ if(enc) sessionStorage.setItem('ensIni','a'); }catch(e){}
  _setEnsayo(enc);
  location.reload();
}

// ---- Ensayo con otros teléfonos: empezar, entrar, salir, terminar ----
function _ensQuien(){ var s=document.getElementById('ensQuien'); return s?s.value:(window._ensQuienSel||'0'); }
function _ensAviso(msg){
  try{
    var d=document.createElement('div'); d.className='ens-aviso'; d.setAttribute('role','status'); d.textContent=msg;
    document.body.appendChild(d);
    setTimeout(function(){ try{ d.remove(); }catch(e){} },6000);
  }catch(e){ _logErr('ensAviso',e); }
}
// ¿Sirve esa ficha para este teléfono? Vigente (12 horas) y de esta misma procesión.
function _ensayoVale(est){
  return !!est&&!!est.id&&est.desde>0&&(Date.now()-est.desde)<ENSAYO_HORAS*3600000&&est.dia>=0&&est.dia<=4&&(isSEMode?(est.dia===4):(est.dia<=3));
}
// Lo empieza un administrador: el rincón del ensayo queda limpio, solo con su ficha (qué día y
// desde qué hora simulada); de ahí la leen los que entran. No lleva nombres ni correos.
function ensayoEmpezarComp(){
  if(isShared||_isolated()) return;
  if(isSEMode?(currentDay!==4):(currentDay>3)){ _ensAviso('Este día se ensaya desde la otra app.'); return; }
  var sE=document.getElementById('ensHora'), adE=sE?+sE.value:(+window._ensAdel||0), ahora=Date.now();
  var est={id:String(ahora),dia:currentDay,desde:ahora,adel:adE>0?adE:0};
  _dbref('ensayo').set({estado:est}).then(function(){ try{ sessionStorage.setItem('ensIni','a'); }catch(e){} _ensayoEntrar(est); }).catch(function(e){
    _logErr('ensayoComp',e);
    _ensAviso('No se pudo empezar el ensayo con otros teléfonos. Revise su internet, o escoja «Privado».');
  });
}
function _ensayoEntrar(est){
  if(!_ensayoVale(est)) return;
  try{
    localStorage.setItem(ENSAYO_KEY,String(est.desde));
    localStorage.setItem(ENSAYO_DIA_KEY,String(est.dia));
    localStorage.setItem(ENSAYO_ADEL_KEY,String(est.adel>0?est.adel:0));
    localStorage.setItem(ENSAYO_COMP_KEY,String(est.id));
    localStorage.removeItem('grupoActual_day'+est.dia);
    if(est.dia===currentDay){ liveGrupoData=null; saveAll(); } // sin avance viejo: el ensayo parte limpio
  }catch(e){ _logErr('ensayoEntrar',e); }
  try{ if(!sessionStorage.getItem('ensIni')) sessionStorage.setItem('ensIni','e'); }catch(e){}
  location.replace(location.pathname); // sin el «?ensayo=1» del enlace
}
// Sale solo este teléfono; el ensayo sigue para los demás. fin=true: lo terminaron para todos.
function ensayoSalir(fin){
  try{
    var dE=_ensayoDia(); if(dE>=0) localStorage.removeItem('grupoActual_day'+dE);
    localStorage.removeItem(ENSAYO_DIA_KEY); localStorage.removeItem(ENSAYO_ADEL_KEY); localStorage.removeItem(ENSAYO_COMP_KEY);
    if(fin) sessionStorage.setItem('ensFin','1');
    liveGrupoData=null; saveAll();
  }catch(e){ _logErr('ensayoSalir',e); }
  _setEnsayo(false);
  location.reload();
}
// Lo termina un administrador para todos: se borra el rincón del ensayo y cada teléfono sale solo.
async function ensayoTerminar(){
  if(!window._ensComp||isShared) return;
  var ok=await _customDialog({message:'¿Terminar el ensayo para todos?\n\nLos teléfonos que entraron al ensayo salen solos y vuelven a ver la app normal.',okLabel:'Terminar',cancelLabel:'No'});
  if(!ok) return;
  _dbref('ensayo').remove().then(function(){ ensayoSalir(true); }).catch(function(e){
    _logErr('ensayoTerminar',e);
    _ensAviso('No se pudo terminar el ensayo. Revise su internet.');
  });
}
function ensayoEnlace(){
  var link=location.origin+location.pathname.replace(/index\.html$/,'')+'?ensayo=1';
  var msg='🧪 Ensayo de la app de la procesión\nAbra este enlace para entrar al ensayo:\n'+link;
  if(navigator.share){ navigator.share({title:'Ensayo de la app',text:msg,url:link}).catch(function(){}); }
  else { window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank'); }
}
// Vigila la ficha del ensayo. Quien está dentro sale cuando lo terminan; a un administrador
// que está fuera le avisa en su panel; quien abrió el enlace del ensayo entra de una vez.
function _ensayoVigilar(){
  if(window._ensVig) return;
  window._ensVig=true;
  try{ window._ensQuiere=/[?&]ensayo\b/.test(location.search); }catch(e){ window._ensQuiere=false; }
  try{
    _dbref('ensayo/estado').on('value',function(snap){
      var est=snap.val();
      if(window._ensComp){
        var mio=''; try{ mio=localStorage.getItem(ENSAYO_COMP_KEY)||''; }catch(e){}
        if(!est||String(est.id)!==mio) ensayoSalir(true); // lo terminaron, o empezaron otro
        return;
      }
      window._ensHay=_ensayoVale(est)?est:null;
      if(window._ensQuiere){
        window._ensQuiere=false;
        if(window._ensHay&&!_isolated()){ _ensayoEntrar(window._ensHay); return; }
        _ensAviso(window._ensHay?'Apague primero el ensayo de este teléfono.':'No hay ningún ensayo en marcha.');
        try{ history.replaceState(null,'',location.pathname); }catch(e){}
      }
      if(!isShared&&typeof updateAdminLiveControls==='function') updateAdminLiveControls();
    },function(){ /* sin permiso para leer el rincón del ensayo: es como si no hubiera ensayo */ });
  }catch(e){ _logErr('ensayoVigilar',e); }
}

// Amber chip pinned to the top whenever Ensayo is on, so the admin can never
// forget their actions aren't reaching production.
function _renderAppModeChip(){
  var chip=document.getElementById('appModeChip');
  if(_isolated()){
    if(!chip){
      chip=document.createElement('div');
      chip.id='appModeChip';
      chip.style.cssText='position:fixed;top:calc(4px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:10000;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.4)';
      document.body.appendChild(chip);
    }
    chip.textContent='🧪 Ensayo';
    chip.title=window._ensComp?'Ensayo con otros teléfonos — lo ven solo los que entraron al ensayo':'Modo ensayo activo — lo que toque se queda en este dispositivo, no llega a otros usuarios';
    chip.style.background='rgba(245,158,11,.95)';
    chip.style.color='#1a0a1f';
  } else if(chip){
    chip.remove();
  }
  // Con el letrero puesto, la cabecera baja un poco para que no tape el título.
  try{ document.body.classList.toggle('en-ensayo',_isolated()); if(typeof syncHeaderPad==='function') syncHeaderPad(); }catch(eC){ _logErr('swallow',eC); }
}
function renderModeButtons(){
  var el=document.getElementById('cfgModeBtns');
  if(!el) return;
  var specOn=_spectatorMode;
  el.className='seg';
  el.innerHTML=
    '<button onclick="switchToCargador()"'+(!specOn?' class="on"':'')+'>Cargador</button>'
        +'<button onclick="switchToSpectator()"'+(specOn?' class="on"':'')+'>Espectador</button>';
}
// ===== Tema: claro de fábrica; oscuro si el teléfono está en modo oscuro =====
// 'auto' sigue al teléfono; 'light' / 'dark' es lo que la persona fijó en
// Configuración → Apariencia. El <head> de cada página lo aplica antes de
// pintar (sin parpadeo); acá se mantiene al día. Los colores están en app.css
// (:root y :root[data-theme="dark"]).
var _themePref=(function(){ try{ var t=localStorage.getItem('procTheme'); return (t==='light'||t==='dark')?t:'auto'; }catch(e){ return 'auto'; } })();
function _systemDark(){ try{ return !!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches); }catch(e){ return false; } }
function applyTheme(){
  var dark=_themePref==='dark'||(_themePref==='auto'&&_systemDark());
  document.documentElement.setAttribute('data-theme',dark?'dark':'light');
  // Color de la barra del navegador, igual al fondo.
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content',dark?'#000000':'#f4f1ec');
  _applyMapTheme();
}
function setTheme(pref){
  _themePref=(pref==='light'||pref==='dark')?pref:'auto';
  try{ if(_themePref==='auto') localStorage.removeItem('procTheme'); else localStorage.setItem('procTheme',_themePref); }catch(e){}
  applyTheme();
  renderThemeButtons();
}
function renderThemeButtons(){
  var el=document.getElementById('cfgThemeBtns');
  if(!el) return;
  el.className='seg';
  el.innerHTML=
    '<button onclick="setTheme(\'auto\')"'+(_themePref==='auto'?' class="on"':'')+'>Automático</button>'
    +'<button onclick="setTheme(\'light\')"'+(_themePref==='light'?' class="on"':'')+'>Claro</button>'
    +'<button onclick="setTheme(\'dark\')"'+(_themePref==='dark'?' class="on"':'')+'>Oscuro</button>';
}
var _bigText=(function(){ try{ return localStorage.getItem('bigText')==='1'; }catch(e){ return false; } })();
function applyBigText(){ document.body.classList.toggle('big-text', _bigText); }
function setBigText(on){
  _bigText=!!on;
  try{ localStorage.setItem('bigText', on?'1':'0'); }catch(e){}
  applyBigText();
  renderTextSizeButtons();
}
function renderTextSizeButtons(){
  var el=document.getElementById('cfgTextBtns');
  if(!el) return;
  el.className='seg';
  el.innerHTML=
    '<button onclick="setBigText(false)"'+(!_bigText?' class="on"':'')+'>Normal</button>'
    +'<button onclick="setBigText(true)" class="big'+(_bigText?' on':'')+'">Grande</button>';
}
function switchToSpectator(){
  setSpectatorMode(true);
  renderModeButtons();
  if(typeof calc==='function') calc();
}
function switchToCargador(){
  setSpectatorMode(false);
  renderModeButtons();
  // If no group was ever chosen, reopen the picker so they configure one.
  var saved=localStorage.getItem(isSEMode?'sharedUserSE':'sharedUser');
  if(!saved && isShared){
    closeCfg();
    var sm=document.getElementById('sharedModal'); if(sm){ sm.style.display='flex'; ensureSpectatorButton(); }
    return;
  }
  if(typeof calc==='function') calc();
}
// ¿Hay un menú o una ventana abierta? Mientras tanto la app no se actualiza sola (lo sacaría
// de lo que está haciendo): espera a que la cierre.
function _menuAbierto(){
  try{
    var ids=['cfgP','admP','alertPanel','spiritualModal','mainMenuOverlay'];
    for(var i=0;i<ids.length;i++){
      var e=document.getElementById(ids[i]);
      if(e&&e.style.display&&e.style.display!=='none') return true;
    }
  }catch(e2){}
  return false;
}
function closeCfg(){
  $('cfgP').style.display='none';
  $('cfgOverlay').style.display='none';
}
// ---- Va con GPS o sin señal de GPS ----
// Ya no hay interruptores. Si llega la señal del GPS del anda, el cambio avanza solo y − y +
// quedan guardados en «Mover a mano». Si no llega, la app avanza por la hora y − y + van a la
// vista: lo que se mueva a mano les llega a todos. La Virgen, igual, en su propia pantalla.
// Estado de la señal de la Virgen, para el panel.
function _gpsSenalVTxt(){
  if(_gpsVViva()) return '📡 Llega la señal del GPS de la Virgen. Avanza sola.';
  if(window._lastRealGPSV>0){
    var min=Math.max(2,Math.floor((Date.now()-window._lastRealGPSV)/60000));
    return '⚠️ Sin señal del GPS de la Virgen hace '+min+' min. Mientras vuelve, avanza junto con Jesús.';
  }
  return 'Sin GPS de la Virgen: avanza junto con Jesús.';
}
function _gpsFirma(){ return _gpsSenal()+'|'+(_gpsVViva()?1:0); }
// _gpsSenal(): 'no' = no se sigue el GPS · 'viva' = llega · 'sin' = se sigue pero no llega.
function _gpsSenal(){
  if(!autoAdvanceGPS) return 'no';
  if(window._lastRealGPS>0&&Date.now()-window._lastRealGPS<GPS_TIMEOUT) return 'viva';
  // Santo Entierro: el GPS oficial de la hermandad también es señal.
  var m=window._ahsecJMov;
  return (m>0&&Date.now()-m<GPS_TIMEOUT)?'viva':'sin';
}
function _gpsSenalTxt(){
  if(window._lastRealGPS>0){
    var min=Math.max(2,Math.floor((Date.now()-window._lastRealGPS)/60000));
    return '⚠️ Sin señal del GPS del anda hace '+min+' min. Mientras vuelve, la app sigue por la hora.';
  }
  return _procesionEnCurso()?'⚠️ No llega la señal del GPS del anda. La app sigue por la hora.':'📡 Esperando la señal del GPS del anda.';
}
// Abre o cierra los ajustes a mano de la Virgen (en modo GPS).
function toggleAjustesVirgen(){
  window._virgenAbierto=!window._virgenAbierto;
  updateAdminLiveControls();
}
function toggleManual(abrir){
  window._manualAbierto=(typeof abrir==='boolean')?abrir:!window._manualAbierto;
  updateAdminLiveControls();
  if(window._manualAbierto){ var m=$('admManual'); try{ if(m&&m.scrollIntoView) m.scrollIntoView({block:'nearest'}); }catch(e){} }
}
// Que la señal se pierda no lo avisa nadie: cada 10 s se mira. Si llegó o se fue, se arma
// el panel otra vez; si sigue sin llegar, solo se ponen al día los minutos del aviso.
var _gpsSenalVista='';
setInterval(function(){
  try{
    if(isShared||!autoAdvanceGPS||!$('adminLiveControls')) return;
    if(_gpsFirma()!==_gpsSenalVista) updateAdminLiveControls();
  }catch(e2){ _logErr('swallow',e2); }
},10000);
// ===== Administrador: una pantalla, y cada tema en la suya =====
// Arriba va lo único que se usa en plena procesión: en qué cambio van, si va con GPS o sin
// señal, − y + y la pausa. Lo demás son renglones que abren cada uno su pantalla: Antes de
// salir, La Virgen, Ensayo, Últimos cambios y Editores. window._admVista dice cuál se ve
// ('' = la principal).
var _ADM_TIT={antes:'Antes de salir',virgen:'La Virgen',mensaje:'Mensaje para todos',gps:'GPS',ensayo:'Ensayo',registro:'Últimos cambios',editores:'Editores',avanzado:'Avanzado',manual:'Mover a mano',mapa:'Mapa'};
// Lo complicado va en «Avanzado», que no sale a la vista: aparece tocando 5 veces seguidas el título
// «Administrador» y se vuelve a esconder al cerrar esa pantalla: hay que activarlo cada vez.
var _ADM_AVZ={manual:1,virgen:1,ensayo:1,registro:1,mapa:1};
var _avzToques=0, _avzToqueT=0;
function _avzToque(){
  if(window._admVista) return;
  var ya=Date.now(); _avzToques=(ya-_avzToqueT<1500)?_avzToques+1:1; _avzToqueT=ya;
  if(_avzToques<5||window._avzVisto) return;
  _avzToques=0; window._avzVisto=true; admVista('');
}
function admAtras(){ admVista(window._avzVisto&&_ADM_AVZ[window._admVista]?'avanzado':''); }
function openAdmin(v){
  if(isShared) return;
  var p=$('admP'), o=$('admOverlay');
  if(!p||!o) return;
  p.style.display='block'; o.style.display='block';
  window._antesAbierto=false; window._manualAbierto=false;
  var el=$('adminLiveControls');
  if(el&&!el._admOido){
    el._admOido=true;
    // Lo que quedó sin pintar mientras había una lista abierta se pinta al soltarla.
    el.addEventListener('focusout',function(){ if(window._admPend){ window._admPend=false; setTimeout(updateAdminLiveControls,0); } });
  }
  admVista(typeof v==='string'?v:'');
}
function closeAdmin(){
  var p=$('admP'), o=$('admOverlay');
  if(p) p.style.display='none';
  if(o) o.style.display='none';
  window._avzVisto=false; _avzToques=0;
}
function admVista(v){
  if(!_ADM_TIT[v]||(v==='editores'&&!isSuperAdmin)) v='';
  var tt=$('admTitulo'); if(tt&&!tt._oido){ tt._oido=true; tt.addEventListener('click',_avzToque); }
  var at=$('admAtras'); if(at) at.setAttribute('onclick','admAtras()');
  window._admVista=v; window._admPend=false;
  var t=$('admTitulo'), a=$('admAtras'), va=$('admVAntes'), ve=$('admVEditores'), p=$('admP');
  if(t) t.textContent=v?_ADM_TIT[v]:'Administrador';
  if(a) a.style.display=v?'':'none';
  if(va) va.style.display=(v==='antes')?'':'none';
  if(ve) ve.style.display=(v==='editores')?'':'none';
  var vm=$('admVMensaje'); if(vm) vm.style.display=(v==='mensaje')?'':'none';
  var vg=$('admVGps'); if(vg) vg.style.display=(v==='gps')?'':'none';
  if(v==='mensaje') _admMsgPon();
  if(v==='gps') _gpsEstadoPon();
  if(v==='antes'){ _cortesiasPrep(); _ordenNota(); }
  _admPinta();
  if(v==='registro') verRegistroAdmin();
  if(p) p.scrollTop=0;
}
// GPS: abre la aplicación «GPS Procesión» de este teléfono ya con la sesión del editor, sin contraseña.
// Le pasa el pase largo de la sesión (el mismo que guarda el navegador); va directo a esa aplicación.
function _gpsEnlace(){
  var u=null; try{ u=firebase.auth().currentUser; }catch(e){ _logErr('swallow',e); }
  if(!u||!u.refreshToken) return '';
  // Si la aplicación no está instalada, el teléfono vuelve a esta página con «?gps=falta» (y no a la tienda).
  var vuelta=location.origin+location.pathname+'?gps=falta';
  return 'intent://entrar#Intent;scheme=gpsprocesion;package=org.nazarenosonsonate.gps;S.pase='+encodeURIComponent(u.refreshToken)+';S.correo='+encodeURIComponent(u.email||'')+';S.browser_fallback_url='+encodeURIComponent(vuelta)+';end';
}
// ---- Estado del GPS de cada anda, para que el administrador vea de un vistazo si está llegando ----
function _gpsEstado(tipo){
  try{
    var d=(_andaLast[tipo]&&_andaLast[tipo].val)?_andaLast[tipo].val():null;
    if(!d||!d.lat||!d.t||d.sim) return {ok:false,txt:'Sin señal'};
    var s=Math.max(0,Math.round((Date.now()-d.t)/1000));
    if(s>120) return {ok:false,txt:'Sin señal hace '+Math.max(2,Math.round(s/60))+' min'};
    return {ok:true,txt:'Con señal · hace '+s+' s'+(d.acc?(' · precisión ±'+Math.round(d.acc)+' m'):'')};
  }catch(e){ return {ok:false,txt:'Sin señal'}; }
}
function _gpsResumen(){
  var j=_gpsEstado('jesus').ok, v=_gpsEstado('virgen').ok;
  var nj=isSEMode?'Santo Entierro':'Jesús', nv='Virgen';
  if(j&&v) return 'Con señal: '+nj+' y '+nv;
  if(j) return 'Con señal: '+nj;
  if(v) return 'Con señal: '+nv;
  return 'Sin señal';
}
function _gpsEstadoPon(){
  try{
    var c=$('admVGps'); if(!c) return;
    var e=$('gpsEstado');
    if(!e){ e=document.createElement('div'); e.id='gpsEstado'; e.className='gps-estado'; e.setAttribute('aria-live','polite'); c.insertBefore(e,c.firstChild); }
    var f=function(nom,tipo){ var s=_gpsEstado(tipo); return '<div class="gps-fila'+(s.ok?' ok':'')+'"><span class="gps-punto"></span><span class="gps-nom">'+nom+'</span><span class="gps-txt">'+s.txt+'</span></div>'; };
    e.innerHTML=f(isSEMode?'Santo Entierro':'Jesús Nazareno','jesus')+f(isSEMode?'Virgen Dolorosa':'María Santísima','virgen');
    if(!window._gpsEstT) window._gpsEstT=setInterval(function(){ if(window._admVista==='gps'&&$('admVGps')&&$('admVGps').offsetParent) _gpsEstadoPon(); },3000);
  }catch(e2){ _logErr('gpsEstado',e2); }
}
// Volvió de «Conectar aplicación» sin tener la aplicación instalada.
(function(){
  try{
    if(!/[?&]gps=falta/.test(location.search)) return;
    history.replaceState(null,'',location.pathname);
    window.addEventListener('load',function(){ setTimeout(function(){
      try{ customAlert('Falta instalar la aplicación «GPS Procesión». En Administrador → GPS toque «Descargar aplicación», instálela y vuelva a tocar «Conectar aplicación».'); }catch(e){ _logErr('gpsFalta',e); }
    },1500); });
  }catch(e){}
})();
function gpsConectar(){
  var e=_gpsEnlace();
  if(!e){ customAlert('Para conectar la aplicación hace falta la sesión de editor en este teléfono.'); return; }
  if(!/Android/i.test(navigator.userAgent)){ customAlert('La aplicación es solo para Android. Abra esta pantalla en el teléfono que la tiene instalada.'); return; }
  _logAdmin('Conectó la aplicación del GPS en un teléfono');
  location.href=e;
}
// Mensaje para todos: dice si hay uno puesto y solo entonces ofrece quitarlo.
function _admMsgPon(){
  var p=$('admMsgPuesto'), q=$('admMsgQuitar'), m=window._msgTodos||'';
  if(p){ p.textContent=m?('Mensaje puesto: «'+m+'»'):''; p.style.display=m?'':'none'; }
  if(q) q.style.display=m?'':'none';
}
// Pinta aunque haya una lista abierta (lo pide quien acaba de tocar algo).
function _admPinta(){ window._admForzar=true; try{ updateAdminLiveControls(); }finally{ window._admForzar=false; } }
// Ensayo: tipo ('0' privado, solo este teléfono · '1' compartido, con otros teléfonos).
function ensQuienPon(v){ window._ensQuienSel=(v==='1')?'1':'0'; _admPinta(); }
function updateAdminLiveControls(){
  var el=$('adminLiveControls');
  if(!el||isShared) return;
  // Con una lista abierta no se rearma: se le cerraría en la mano. Se pinta al soltarla.
  var ae=document.activeElement;
  if(!window._admForzar&&ae&&ae.tagName==='SELECT'&&el.contains(ae)){ window._admPend=true; return; }
  var v=window._admVista||'';
  var tot=positions.length||changes.length;
  var cam=(liveGrupoData&&liveGrupoData.cambio>0)?liveGrupoData.cambio:0;
  var sacaDef=daySaca[currentDay]||16;
  var mnTxt=($('cMn')&&$('cMn').value)||6;
  var t0=(changes&&changes[0]&&changes[0].time)?changes[0].time:'';
  if(!t0){ try{ var st0=getStartTime(); t0=fmt(st0.h*60+st0.m); }catch(e0){ t0=''; } }
  // «Antes de salir»: en plena procesión se guarda, para no moverlo sin querer.
  var res=$('cfgAntesResumen'), cuerpo=$('cfgAntesBody');
  if(res&&cuerpo){
    var cerrado=_procesionEnCurso()&&!window._antesAbierto;
    res.style.display=cerrado?'':'none';
    cuerpo.style.display=cerrado?'none':'';
    if(cerrado&&$('cfgAntesTxt')) $('cfgAntesTxt').textContent='Salida '+t0+' · levanta el grupo '+sacaDef+' · '+(_horario()?'horario de la hermandad':mnTxt+' min por cambio');
  }
  // Con el horario de la hermandad los minutos por cambio no se usan.
  var cMnF=$('cMn')&&$('cMn').parentNode; if(cMnF) cMnF.style.display=_horario()?'none':'';
  _gpsSenalVista=_gpsFirma();
  // Últimos cambios: la lista se pide una vez al abrirla; un dato nuevo no la borra.
  if(v==='registro'){ if(!$('admRegistro')) el.innerHTML='<div id="admRegistro"></div>'; return; }
  var h='';
  if(v==='virgen') h=_admVirgenHtml();
  else if(v==='ensayo') h=_admEnsayoHtml();
  else if(v==='avanzado') h=_admAvanzadoHtml();
  else if(v==='manual') h=_admManualHtml(tot,cam,sacaDef);
  else if(v==='mapa') h=_admMapaHtml();
  else if(v==='') h=_admInicioHtml(tot,cam,sacaDef,t0);
  el.innerHTML=h;
}
// La pantalla principal del administrador.
function _admInicioHtml(tot,cam,sacaDef,t0){
  var h='';
  if(_isolated()){
    h+='<div class="adm-warn">'+(window._ensComp?'🧪 Ensayo con otros teléfonos: lo que toque lo ven solo los que entraron al ensayo.':'🧪 Ensayo: lo que toque NO le llega a nadie.')+'</div>';
  }
  h+=_admCambioHtml(tot,cam,sacaDef,false);
  if(_gpsSenal()==='viva'){
    h+='<div class="adm-note" id="admGpsEstado">📡 Va con GPS</div>';
    if(!_esHoyLaProcesion()) h+='<div class="adm-sub">Hoy no es día de esta procesión: el cambio no se mueve.</div>';
    else if(window._realRhythm) h+='<div class="adm-sub">Ritmo real: '+window._realRhythm+' min por cambio</div>';
  } else {
    h+='<div class="adm-sub" id="admGpsEstado"><b>Sin señal de GPS</b> · avanza por la hora</div>';
  }
  // Pausa
  if(_enPausa()){
    var minP=Math.max(0,Math.floor((Date.now()-window._pausaDesde)/60000));
    h+='<div class="adm-warn adm-pausa">⏸ PROCESIÓN EN PAUSA'+(minP>0?' · hace '+minP+' min':'')+'. Todos los teléfonos están detenidos en este cambio.</div>';
    h+='<div class="adm-row"><button onclick="continuarProcesion()" class="adm-btn plus adm-wide">▶ Continuar</button></div>';
  } else if(_procesionEnCurso()&&!(tot&&cam>=tot)){
    h+='<div class="adm-row"><button onclick="pausarProcesion()" class="adm-btn adm-wide">⏸ Pausar</button></div>';
  }
  // Renglones: cada uno abre su pantalla.
  h+='<div class="adm-filas">';
  h+=_admFila('antes','Antes de salir','Sale '+t0+' · levanta el grupo '+sacaDef);
  var mT=window._msgTodos||'';
  h+=_admFila('mensaje','Mensaje para todos',mT?('Puesto: «'+_escapeHtml(mT.length>34?mT.slice(0,33)+'…':mT)+'»'):'Sin mensaje puesto');
  h+=_admFila('gps','GPS',_gpsResumen());
  // Un ensayo encendido o el mapa gratis puesto para todos no se esconden: hay que poder quitarlos.
  if(!window._avzVisto&&(_ensayoOn()||window._ensHay)) h+=_admFila('ensayo','Ensayo',_ensayoOn()?'Encendido':'Hay uno en marcha');
  if(!window._avzVisto&&window._mapaTodos) h+=_admFila('mapa','Mapa','Gratis para todos');
  if(isSuperAdmin) h+=_admFila('editores','Editores','Cuentas autorizadas');
  if(window._avzVisto) h+=_admFila('avanzado','Avanzado','Mover a mano, la Virgen, ensayo, mapa');
  h+='</div>';
  return h;
}
function _admFila(vista,tit,desc){
  return '<button class="mm-row" onclick="admVista(\''+vista+'\')"><span class="mm-tx"><b>'+tit+'</b><small>'+desc+'</small></span><span class="mm-arrow">›</span></button>';
}
// Cambio en que van: el número es el cambio; abajo, el grupo que carga. mano: con − y +.
function _admCambioHtml(tot,cam,sacaDef,mano){
  var camTxt, quien, h='<div class="adm-cap">Cambio en que van</div><div class="adm-row">';
  if(!cam){ camTxt='Por salir'; quien='Levanta el grupo '+sacaDef; }
  else if(tot&&cam>=tot){ camTxt=tot+' de '+tot; quien='Último cambio · grupo '+(((sacaDef-1+tot-1)%getHomCount())+1); }
  else { camTxt=cam+' de '+tot; quien='Carga el grupo '+(((sacaDef-1+cam-1)%getHomCount())+1); }
  if(mano){
    h+='<button onclick="advanceGrupo(-1);updateAdminLiveControls()" class="adm-btn" aria-label="Cambio anterior">−</button>';
    h+='<span onclick="setGrupoManual()" class="adm-val adm-val-big" role="button" tabindex="0">'+camTxt+'</span>';
    h+='<button onclick="advanceGrupo(1);updateAdminLiveControls()" class="adm-btn plus" aria-label="Cambio siguiente">+</button>';
  } else h+='<span class="adm-val adm-val-big adm-val-fijo">'+camTxt+'</span>';
  return h+'</div><div class="adm-sub">'+quien+'</div>';
}
function _admAvanzadoHtml(){
  var vd=+virgenDesfase||0, h='<div class="adm-filas">';
  h+=_admFila('manual','Mover a mano','Cambio en que van, con − y +');
  h+=_admFila('virgen','La Virgen',(_gpsVViva()?'Va con GPS · ':'')+vd+(vd===1?' cambio':' cambios')+' atrás de Jesús');
  h+=_admFila('ensayo','Ensayo',_ensayoOn()?'Encendido':(window._ensHay?'Hay uno en marcha':'Apagado'));
  h+=_admFila('mapa','Mapa',window._mapaTodos?'Gratis para todos':'Automático');
  h+=_admFila('registro','Últimos cambios','Registro de ajustes');
  return h+'</div>';
}
function _admManualHtml(tot,cam,sacaDef){
  return _admCambioHtml(tot,cam,sacaDef,true)+'<div class="adm-sub" id="admGpsEstado">'+(_gpsSenal()==='viva'?'📡 Va con GPS: el cambio avanza solo':'<b>Sin señal de GPS</b> · avanza por la hora')+'</div><div class="hint">Lo que mueva aquí les cambia a todos los teléfonos.</div>';
}
function _admMapaHtml(){
  var g=!!window._mapaTodos;
  return '<div class="adm-cap">Mapa para todos</div><div class="seg"><button onclick="mapaTodosPon(false)"'+(g?'':' class="on"')+'>Automático</button><button onclick="mapaTodosPon(true)"'+(g?' class="on"':'')+'>Gratis</button></div>'
    +'<div class="hint">'+(g?'Todos los teléfonos usan el mapa gratis hasta que se regrese a «Automático».':'Sale el de Google y, si falla o se acaba la cuota, entra solo el gratis.')+'</div>';
}
// Se guarda en la base y les llega a todos. Al regresar a «Automático», cada teléfono usa Google al volver a abrir la app.
function mapaTodosPon(g){
  if(isShared||!!window._mapaTodos===!!g) return;
  _dbref('config/mapa').set(g?'gratis':null).then(function(){ _logAdmin(g?'Puso el mapa gratis para todos':'Regresó el mapa a automático'); })
    .catch(function(e){ _logErr('mapaTodos',e); customAlert('No se pudo guardar. Revise la señal y pruebe de nuevo.'); });
}
// La Virgen: si va con GPS o sin señal, y sus ajustes a mano.
function _admVirgenHtml(){
  var h='', vd=+virgenDesfase||0;
  h+=_gpsVViva()?'<div class="adm-note" id="admGpsEstadoV">📡 Va con GPS</div>':'<div class="adm-sub" id="admGpsEstadoV"><b>Sin señal de GPS</b> · avanza junto con Jesús</div>';
  h+='<div class="adm-cap">La Virgen va atrás de Jesús</div>';
  h+='<div class="adm-row">';
  h+='<button onclick="changeDesfase(-1);updateAdminLiveControls()" class="adm-btn" aria-label="Un cambio menos">−</button>';
  h+='<span class="adm-val">'+vd+'</span><span class="adm-unit">'+(vd===1?'cambio':'cambios')+'</span>';
  h+='<button onclick="changeDesfase(1);updateAdminLiveControls()" class="adm-btn plus" aria-label="Un cambio más">+</button>';
  h+='</div>';
  // Turnos de las cargadoras: la Virgen no siempre cambia donde cambia Jesús.
  var mv=+virgenMovidos||0;
  var mvTxt=mv===0?'Van según la lista':('Van '+Math.abs(mv)+(Math.abs(mv)===1?' turno ':' turnos ')+(mv>0?'atrasadas':'adelantadas'));
  h+='<div class="adm-cap">Turnos de las cargadoras</div>';
  h+='<div class="adm-sub"><b>'+mvTxt+'</b></div>';
  h+='<div class="adm-row adm-wrap">';
  h+='<button onclick="changeMovidos(1);updateAdminLiveControls()" class="adm-btn sm">Cuadra larga</button>';
  h+='<button onclick="changeMovidos(-1);updateAdminLiveControls()" class="adm-btn sm">Cuadra corta</button>';
  h+='</div>';
  h+='<div class="adm-sub">Cuadra larga: un grupo cargó dos cambios seguidos. Cuadra corta: entraron dos grupos en un mismo cambio. La lista y los avisos de ellas se corren solos.</div>';
  // Ritmo propio de la Virgen: solo cuando ella lleva su propia ruta
  if(positionsW.length>=2){
    var vMnDisplay=virgenMn||+$('cMn').value||6;
    h+='<div class="adm-cap">Minutos por cambio de la Virgen</div>';
    h+='<div class="adm-row">';
    h+='<button onclick="changeVirgenMn(-1);updateAdminLiveControls()" class="adm-btn">−</button>';
    h+='<span class="adm-val">'+vMnDisplay+'</span><span class="adm-unit">min</span>';
    h+='<button onclick="changeVirgenMn(1);updateAdminLiveControls()" class="adm-btn plus">+</button>';
    h+='</div>';
  }
  return h;
}
// Ensayo: quién lo ve, desde qué hora y un botón. Encendido, solo cómo salir.
function _admEnsayoHtml(){
  var ens=_ensayoOn(), comp=!!window._ensComp, qE=(window._ensQuienSel==='1')?'1':'0', h='';
  if(ens){
    h+='<div class="adm-warn">🧪 Ensayo '+(comp?'compartido':'privado')+' encendido</div>';
    h+='<div class="hint">'+(comp?'Lo que toque lo ven los que entraron al ensayo.':'Lo que toque se queda en este teléfono.')+' A la procesión de verdad no le llega nada. Se apaga solo a las 12 horas.</div>';
    if(comp){
      h+='<button onclick="ensayoEnlace()" class="btn-tonal adm-mt">Compartir enlace</button>';
      h+='<button onclick="toggleEnsayoMode()" class="btn-ghost adm-mt">Salir del ensayo</button>';
      h+='<button onclick="ensayoTerminar()" class="btn-ghost adm-mt">Terminar para todos</button>';
    } else {
      h+='<button onclick="toggleEnsayoMode()" class="btn-tonal warn adm-mt">Apagar el ensayo</button>';
    }
    return h;
  }
  h+='<div class="hint">Para probar la app. A la procesión de verdad no le llega nada.</div>';
  if(window._ensHay){
    // Otro administrador tiene en marcha un ensayo con otros teléfonos.
    h+='<div class="adm-warn adm-mt">🧪 Hay un ensayo compartido en marcha.</div>';
    h+='<button onclick="_ensayoEntrar(window._ensHay)" class="btn-tonal">Entrar al ensayo</button>';
  }
  h+='<div class="adm-cap">Tipo de ensayo</div>';
  h+='<div class="seg">';
  h+='<button onclick="ensQuienPon(\'0\')"'+(qE==='0'?' class="on"':'')+'>Privado</button>';
  h+='<button onclick="ensQuienPon(\'1\')"'+(qE==='1'?' class="on"':'')+'>Compartido</button>';
  h+='</div>';
  h+='<div class="hint">'+(qE==='1'?'Lo ven los demás administradores y quien abra el enlace. La demás gente ve la app normal.':'Solo se ve en este teléfono.')+'</div>';
  // Hora simulada con que arranca el ensayo: la salida, o cada media hora del recorrido.
  var stE=getStartTime(), mnE=(+$('cMn').value)||6, durE=Math.max(0,_minDeCambio(positions.length||changes.length||1,mnE)), selE=+window._ensAdel||0, oE='';
  for(var aE=0;aE<=durE;aE+=30){ oE+='<option value="'+aE+'"'+(aE===selE?' selected':'')+'>'+(aE===0?'La salida ('+fmt(stE.h*60+stE.m)+')':fmt(stE.h*60+stE.m+aE))+'</option>'; }
  h+='<div class="adm-cap">Empieza en</div>';
  h+='<select id="ensHora" class="input" aria-label="Hora simulada del ensayo" onchange="window._ensAdel=+this.value">'+oE+'</select>';
  h+='<button onclick="toggleEnsayoMode()" class="btn-primary adm-mt">Empezar ensayo</button>';
  h+='<div class="hint">Al empezar, la procesión de este día arranca en ese momento y avanza sola. Se puede mover con − y +.</div>';
  return h;
}
function changeCortesias(delta){
  var isMujC=(+$('cType').value===27);
  if(isMujC){
    VIER_CORTESIAS_CHANGE_M=Math.max(1,Math.min(100,VIER_CORTESIAS_CHANGE_M+delta));
  } else {
    VIER_CORTESIAS_CHANGE=Math.max(1,Math.min(100,VIER_CORTESIAS_CHANGE+delta));
  }
  calc();
  if(typeof renderLive==='function') renderLive();
  if(typeof syncConfig==='function') syncConfig();
}
function onTypeChange(){
  // Touching the carrier type means the user is a carrier, not a spectator.
  if(_spectatorMode){ setSpectatorMode(false); if(typeof renderModeButtons==='function') renderModeButtons(); }
  $('colorDiv').style.display=(+$('cType').value===27)?'block':'none';
  const isM=(+$('cType').value===27);
  $('cS').value=isM?(daySacaMuj[currentDay]||defaultSacaM[currentDay]):(daySaca[currentDay]||defaultSacaH[currentDay]);
  calc();
}
// Called from the cfg "Tu grupo" input so editing the group exits spectator mode.
function onGroupChange(){
  if(_spectatorMode){ setSpectatorMode(false); if(typeof renderModeButtons==='function') renderModeButtons(); }
  calc();
  if(typeof closeCfg==='function') closeCfg();
}
function fmt(min) {
  let h=Math.floor(min/60), m=Math.round(min%60);
  if(m===60){h++;m=0;}
  // Normalize to 0-23 range (handles past midnight)
  h=h%24;if(h<0)h+=24;
  var ampm=h>=12?'PM':'AM';
  var h12=h%12;if(h12===0)h12=12;
  return h12+':'+String(m).padStart(2,'0')+' '+ampm;
}
function hd(a,b){const R=6371000,d1=(b.lat-a.lat)*Math.PI/180,d2=(b.lng-a.lng)*Math.PI/180;const x=Math.sin(d1/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));}
function placeAlong(path,intv){const r=[];if(path.length<2)return r;let a=0;for(let i=1;i<path.length;i++){const p=path[i-1],q=path[i],s=hd(p,q);if(s<.1)continue;let u=0;while(a+(s-u)>=intv){const ad=intv-a;u+=ad;const f=u/s;r.push({lat:p.lat+(q.lat-p.lat)*f,lng:p.lng+(q.lng-p.lng)*f});a=0;}a+=(s-u);}return r;}

// ========== ARRANQUE SIN GOOGLE MAPS ==========
// Todo el arranque de la app vive dentro de initMap(), que Google Maps llama
// cuando termina de cargar. En la procesión la señal se satura: si Maps no
// llega, la app se quedaba en blanco aunque «En vivo» no necesita mapa.
// Si Maps no cargó a tiempo (o su <script> falló) se instala un google.maps
// de relleno que acepta cualquier llamada sin hacer nada y se arranca igual.
// Si el Maps real llega después, se recarga la página una sola vez.
var _MAPS_WAIT_MS=7000;
function _mapsStub(){
  var real=null, shared;
  function prim(hint){ return hint==='string'?'':0; }
  function mkChild(){
    var store={};
    return new Proxy(function(){},{
      get:function(t,k){
        if(k in store) return store[k];
        if(k===Symbol.toPrimitive) return prim;
        if(k==='then'||k==='toJSON') return undefined;
        return shared;
      },
      set:function(t,k,v){ store[k]=v; return true; },
      apply:function(){ return shared; },
      construct:function(){ return mkChild(); }
    });
  }
  shared=mkChild();
  return new Proxy(function(){},{
    get:function(t,k){
      if(real&&(k in real)) return real[k];
      if(k===Symbol.toPrimitive) return prim;
      if(k==='then'||k==='toJSON') return undefined;
      return shared;
    },
    // Solo el cargador real de Maps escribe sobre google.maps: en ese momento
    // se le entrega un objeto de verdad para que termine de cargar.
    set:function(t,k,v){
      if(!real){ real={}; try{ window.google.maps=real; }catch(e){} window._mapsGap=true; }
      real[k]=v; return true;
    },
    apply:function(){ return shared; },
    construct:function(){ return mkChild(); }
  });
}
function _showMapOffline(msg, btn){
  try{
    var m=document.getElementById('map'); if(!m||!m.parentNode) return;
    var el=document.getElementById('mapOffline');
    if(!el){
      el=document.createElement('div'); el.id='mapOffline';
      el.style.cssText='position:absolute;inset:0;z-index:1500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:#120a16;color:#e8e8e8;font-size:15px;line-height:1.4';
      m.parentNode.appendChild(el);
    }
    el.innerHTML='<div style="max-width:300px">'+msg+'</div><button type="button" onclick="location.reload()" style="min-height:44px;padding:10px 18px;border-radius:10px;border:1px solid #888;background:rgba(255,255,255,.08);color:#fff;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer">'+btn+'</button>';
  }catch(e){_logErr('mapOffline',e);}
}
function _bootWithoutMap(){
  if(window._mapReady||window._gmapsStubbed) return;
  if(typeof google!=='undefined'&&google&&google.maps&&google.maps.Map) return; // el real ya está: initMap viene en camino
  window._gmapsStubbed=true;
  if(typeof window.google==='undefined'||!window.google) window.google={};
  window.google.maps=_mapsStub();
  try{ initMap(true); }catch(e){_logErr('arranque sin mapa',e);}
  _showMapOffline('El mapa no cargó por la señal. La pestaña «En vivo» sigue funcionando.','Reintentar mapa');
}
setTimeout(_bootWithoutMap,_MAPS_WAIT_MS);

// ========== EL MAPA SE PIDE SOLO CUANDO HACE FALTA ==========
// La página ya no trae el <script> de Google Maps: deja su dirección en
// window._MAPS_URL. La app arranca enseguida con el google.maps de relleno (el
// mismo de cuando Maps falla) y el mapa de verdad se baja la primera vez que
// alguien abre la pestaña «Mapa». Quien solo mira «En vivo» no lo descarga.
// Si la página todavía trae el <script> de Maps (una copia vieja guardada en
// el teléfono) no hay _MAPS_URL y todo sigue como antes.
//
// Entre que el cargador de Maps empieza a escribir en google.maps y que
// termina, google.maps está a medias (window._mapsGap): en ese rato las
// funciones que dibujan solas (por reloj o por datos) no tocan el mapa.
var _fitPend=false;         // quedó un encuadre general sin aplicar (mapa escondido)
var _mapLazy=null;          // null: modo de antes · 'idle' | 'loading' | 'failed' | 'ready'
var _mapQueue=null;         // lo último que se pidió hacer en el mapa mientras llegaba
var _mapLoadTimer=null;
var _mapTagFailed=false;
var _MAP_LOAD_WAIT_MS=15000;
// En ensayo no se escribe en la base: la posición del anda se le da directo al mapa de este
// teléfono, salvo que esté llegando una de verdad (para no pelear con ella).
var _andaBaseT={jesus:0,virgen:0};
function _ponerAnda(tipo,o){
  // Quien no es administrador no puede escribir el anda en la base: la base rechazaba el dato y el anda
  // aparecía y desaparecía en el mapa. Su posición calculada por la hora se dibuja solo en su teléfono.
  if(!_ensayoSolo()&&!isShared){ _dbref(tipo).set(o); return; }
  if(Date.now()-_andaBaseT[tipo]<20000) return;
  try{ if(_andaCb[tipo]) _andaCb[tipo]({val:function(){return o;},_local:true}); }catch(e){ _logErr('andaLocal',e); }
}
var _andaCb={}, _andaLast={}; // escucha y último dato de cada anda, para repetirlo al llegar el mapa
function _bootLazy(){
  if(window._mapReady||window._gmapsStubbed) return;
  if(!window._MAPS_URL) return;
  if(typeof google!=='undefined'&&google&&google.maps&&google.maps.Map) return;
  _mapLazy='idle';
  window._gmapsStubbed=true;
  if(typeof window.google==='undefined'||!window.google) window.google={};
  window.google.maps=_mapsStub();
  try{ initMap(true); }catch(e){_logErr('arranque sin mapa',e);}
  var abrir=false;
  try{ abrir=sessionStorage.getItem('openMapOnBoot')==='1'; sessionStorage.removeItem('openMapOnBoot'); }catch(e){}
  var v0=document.getElementById('v0');
  if(abrir) showView(0); else if(v0&&v0.classList.contains('a')) _needMap();
  // El teléfono que ya abrió el mapa alguna vez lo deja preparándose solo, un
  // momento después de arrancar, para no esperar al tocar «Mapa». El que nunca
  // lo abrió no lo descarga. Con «ahorro de datos» activado no se adelanta.
  var usa=false;
  try{ usa=localStorage.getItem('mapUsed')==='1'; var cn=navigator.connection; if(cn&&cn.saveData) usa=false; }catch(e){}
  if(usa) setTimeout(function(){ if(_mapLazy==='idle') _mapStartLoad(); },3000);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',_bootLazy);
else setTimeout(_bootLazy,0);
// Aviso sobre el mapa mientras llega o si falló. Sin texto, lo quita.
function _mapMsg(msg, btn){
  try{
    var m=document.getElementById('map'); if(!m||!m.parentNode) return;
    var el=document.getElementById('mapMsg');
    if(!msg){ if(el&&el.parentNode) el.parentNode.removeChild(el); return; }
    if(!el){ el=document.createElement('div'); el.id='mapMsg'; el.className='map-msg'; m.parentNode.appendChild(el); }
    el.innerHTML='<div class="map-msg-tx">'+msg+'</div>'+(btn?'<button type="button" class="btn" onclick="_mapRetry()">'+btn+'</button>':'');
  }catch(e){_logErr('mapMsg',e);}
}
// ¿Está el mapa de verdad? Si no, lo pide (solo en el modo «al tocar»).
function _needMap(){
  if(!window._gmapsStubbed) return true;
  if(!_mapLazy||_mapLazy==='ready'||_mapLazy==='loading') return false;
  if(_mapLazy==='failed'){ _mapLoadFailed(); return false; }
  _mapStartLoad();
  return false;
}
// ---- Mapa de respaldo (gratis) ----
// Entra solo cuando Google no carga o avisa que se acabó la cuota (o que hay problema con la cuenta).
// Dibuja lo mismo sobre calles de OpenStreetMap (mapa-gratis.js). El teléfono que se topó con la
// cuota usa el gratis por 3 horas y después vuelve a probar con Google. «?mapa=gratis» lo abre a propósito.
var _MAPA_LIBRE=[
  ['link','https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css','sha384-MinO0mNliZ3vwppuPOUnGa+iq619pfMhLVUXfC4LHwSCvF9H+6P/KO4Q7qBOYV5V'],
  ['script','https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js','sha384-SYKAG6cglRMN0RVvhNeBY0r3FYKNOJtznwA0v7B5Vp9tr31xAHsZC0DqkQ/pZDmj'],
  ['script','mapa-gratis.js','']];
window._mapaLibre=null;      // null · 'cargando' · 'puesto'
var _mapUltima=null;         // última acción hecha al llegar el mapa, por si hay que repetirla en el otro
function _tocaGratis(){
  try{
    if(window._mapaTodos||/[?&]mapa=gratis\b/.test(location.search)) return true;
    var h=+localStorage.getItem('mapaGratisHasta')||0; return h>Date.now()&&h-Date.now()<=10800000;
  }catch(e){ return false; }
}
function _mapaPieza(p){
  return new Promise(function(si,no){
    var e=document.createElement(p[0]), t=setTimeout(function(){ no(new Error('tardó: '+p[1])); },8000), u=p[2]?p[1]:_asset(p[1]);
    if(p[0]==='link'){ e.rel='stylesheet'; e.href=u; } else { e.async=true; e.src=u; }
    if(p[2]){ e.integrity=p[2]; e.crossOrigin='anonymous'; }
    e.onload=function(){ clearTimeout(t); si(); };
    e.onerror=function(){ clearTimeout(t); if(e.parentNode) e.parentNode.removeChild(e); no(new Error('no llegó: '+p[1])); };
    document.head.appendChild(e);
  });
}
// quitaGoogle: el de Google ya estaba puesto pero no sirve (cuota): se cambia por el gratis.
function _mapaGratis(quitaGoogle){
  if(window._mapaLibre) return;
  window._mapaLibre='cargando';
  clearTimeout(_mapLoadTimer);
  if(!quitaGoogle) _mapLazy='loading';
  _mapMsg('Cargando mapa…');
  // Si una pieza no llega de un sitio, se pide la misma en el otro.
  Promise.all(_MAPA_LIBRE.map(function(p){
    return _mapaPieza(p).catch(function(e){ _logErr('pieza del mapa',e); return _mapaPieza([p[0],p[1].replace('https://unpkg.com/','https://cdn.jsdelivr.net/npm/'),p[2]]); });
  })).then(function(){
    if(!quitaGoogle&&_mapLazy==='ready'){ window._mapaLibre=null; return; } // Google llegó mientras tanto
    var c=document.createElement('canvas'); if(!(c.getContext('webgl2')||c.getContext('webgl'))) throw new Error('sin WebGL');
    var piezas=window._mapaGratisPiezas();
    // Si el programa de Google llega tarde, no debe escribir encima de este.
    Object.defineProperty(window.google,'maps',{get:function(){ return piezas; },set:function(){},configurable:true});
    var m=document.getElementById('map'), n=m.cloneNode(false); n.removeAttribute('style'); n.className='';
    if(m.style.display) n.style.display=m.style.display;
    m.parentNode.replaceChild(n,m);
    window._mapaLibre='puesto'; window._mapsGap=false; window._gmapsStubbed=true; _mapLazy='loading';
    if(quitaGoogle&&_mapUltima&&Date.now()-_mapUltima.t<20000&&!_mapQueue) _mapQueue=_mapUltima.q;
    _mapsArrived();
  }).catch(function(e){
    _logErr('mapa gratis',e); window._mapaLibre=null;
    if(quitaGoogle){ _mapMsg('El mapa no está disponible ahora. La pestaña «En vivo» sigue funcionando.','Reintentar mapa'); window._mapsGap=true; _mapLazy='failed'; return; }
    _mapLoadFailed(true);
  });
}
// Mapa gratis para todos, puesto por un administrador (config/mapa). El teléfono lo recuerda para no
// pedir el de Google mientras llega el dato.
window._mapaTodos=(function(){ try{ return localStorage.getItem('mapaTodos')==='1'; }catch(e){ return false; } })();
function _mapaTodosOye(){
  if(window._mapaTodosRef) return;
  window._mapaTodosRef=_dbref('config/mapa');
  window._mapaTodosRef.on('value',function(s){
    var g=s.val()==='gratis'; window._mapaTodos=g;
    try{ if(g) localStorage.setItem('mapaTodos','1'); else localStorage.removeItem('mapaTodos'); }catch(e){}
    if(g&&!window._mapaLibre){ if(_mapLazy==='ready') _mapaGratis(true); else if(_mapLazy==='loading') _mapaGratis(); }
    if(!isShared&&typeof updateAdminLiveControls==='function') updateAdminLiveControls();
  },function(e){ _logErr('config/mapa',e); });
}
// Google avisa sus fallas solo en la consola o tapando el mapa con un letrero.
function _mapaFallo(cod){
  if(window._mapaLibre) return;
  _logErr('mapa de Google',new Error(cod));
  try{ localStorage.setItem('mapaGratisHasta',String(Date.now()+10800000)); }catch(e){}
  if(_mapLazy==='ready') _mapaGratis(true); else if(_mapLazy==='loading') _mapaGratis();
}
function _mapaVigila(){
  if(window._mapaOjo) return; window._mapaOjo=true;
  var ce=console.error;
  console.error=function(){ try{ var m=/Google Maps JavaScript API error: (\w+)/.exec(String(arguments[0])); if(m){ var c=m[1]; setTimeout(function(){ _mapaFallo(c); },0); } }catch(e){} return ce.apply(console,arguments); };
  window.gm_authFailure=function(){ _mapaFallo('cuenta'); };
}
function _mapaLetrero(){ [1500,4000,9000].forEach(function(t){ setTimeout(function(){ if(!window._mapaLibre&&document.querySelector('#map .gm-err-container')) _mapaFallo('letrero'); },t); }); }
function _mapStartLoad(){
  if(_tocaGratis()){ _mapaGratis(); return; }
  _mapaVigila();
  _mapLazy='loading';
  _mapMsg('Cargando mapa…');
  clearTimeout(_mapLoadTimer);
  _mapLoadTimer=setTimeout(function(){ if(_mapLazy==='loading') _mapLoadFailed(); },_MAP_LOAD_WAIT_MS);
  var old=document.getElementById('mapsLazyTag');
  if(old&&!_mapTagFailed) return;   // el pedido anterior sigue en camino: solo se espera
  if(old&&old.parentNode) old.parentNode.removeChild(old);
  _mapTagFailed=false;
  var s=document.createElement('script');
  s.id='mapsLazyTag'; s.async=true;
  s.src=window._MAPS_URL+'&callback=_mapsArrived';
  s.onerror=function(){ _mapTagFailed=true; _mapLoadFailed(); };
  document.head.appendChild(s);
}
function _mapLoadFailed(yaGratis){
  clearTimeout(_mapLoadTimer);
  if(_mapLazy==='ready'||window._mapaLibre) return;
  // Si nadie está mirando el mapa (se estaba preparando solo), no se avisa:
  // se vuelve a intentar cuando lo abran.
  var v0=document.getElementById('v0');
  if(!(v0&&v0.classList.contains('a'))){ _mapLazy='idle'; _mapMsg(''); return; }
  if(yaGratis!==true&&_mapLazy!=='failed'){ _mapaGratis(); return; } // primero se prueba con el de respaldo
  _mapLazy='failed';
  _mapMsg('El mapa no cargó por la señal. La pestaña «En vivo» sigue funcionando.','Reintentar mapa');
}
function _mapRetry(){
  if(_mapLazy==='ready') return;
  // Si el cargador de Maps alcanzó a empezar, lo limpio es recargar la página
  // (y volver a abrir el mapa); si ni llegó, se vuelve a pedir acá mismo.
  if(window._mapsGap){ try{ sessionStorage.setItem('openMapOnBoot','1'); }catch(e){} location.reload(); return; }
  _mapStartLoad();
}
// Para las funciones que llevan al mapa desde otra pestaña (tocar una cargada,
// buscar el anda): si el mapa de verdad todavía no está, abre «Mapa» (que lo
// pide) y deja anotada la acción para hacerla cuando llegue.
function _mapPend(fn){
  if(!window._gmapsStubbed||!_mapLazy) return false;
  _mapQueue=fn;
  showView(0);
  return true;
}
// Aplica, al abrir «Mapa», el encuadre general que quedó anotado mientras el
// mapa estaba escondido (ver fitBounds).
function _fitLater(){
  if(!_fitPend) return;
  setTimeout(function(){ if(_fitPend) fitBounds(); },0);
}
// El anda puede tardar unos segundos en dibujarse después de llegar el mapa.
function _whenAnda(tipo,n){
  if(urnaMarkers[tipo]){ buscarAnda(tipo); return; }
  if(n<24) setTimeout(function(){ _whenAnda(tipo,n+1); },500);
}
// El mapa de verdad llegó: se cambia el de relleno por el real y se vuelve a
// dibujar lo del día, sin recargar la página.
function _mapsArrived(){
  clearTimeout(_mapLoadTimer);
  if(_mapLazy==='ready'||!window._gmapsStubbed) return;
  if(!(window.google&&google.maps&&typeof google.maps.version==='string'&&typeof google.maps.Map==='function')){ _mapLoadFailed(); return; }
  window._mapsGap=false;
  window._gmapsStubbed=false;
  _mapLazy='ready';
  try{
    // Lo que se dibujó sobre el mapa de relleno no existe de verdad: se suelta.
    allMarkers=[]; wpMarkers=[]; wMarkers=[];
    routeLine=null; routeClickLine=null; routeLineW=null; routeClickLineW=null;
    _wpSig=''; _wpZoomHooked=false;
    gpsMarker=null; gpsCircle=null;
    urnaMarkers.jesus=null; urnaMarkers.virgen=null; rawGpsDots={};
    streetViewPano=null; _svService=null; _svMarca=null;
    _edMarca=null; _vgM=[]; window._vgFirma=''; window._sigueDrag=false; window._marcRehacer=true;
    _createMap();
    if(!window._mapaLibre) _mapaLetrero();
    if(positions&&positions.length>0){ drawRouteLine(); calc(); fitBounds(); }
    restoreMapView();
  }catch(e){_logErr('mapa al tocar',e);}
  // Las andas: se repite el último dato recibido para que aparezcan ya.
  window._andaReplay=true;
  try{ ['jesus','virgen'].forEach(function(t){ if(_andaCb[t]&&_andaLast[t]) _andaCb[t](_andaLast[t]); }); }catch(e){_logErr('andas al llegar el mapa',e);}
  window._andaReplay=false;
  try{ if(window._ahsecNow) window._ahsecNow(); }catch(e){_logErr('ahsec al llegar el mapa',e);}
  _mapMsg('');
  var q=_mapQueue; _mapQueue=null;
  if(q){
    _mapUltima={q:q,t:Date.now()};
    // La acción pendiente («ver en el mapa») se corre cuando el mapa ya acomodó
    // su primera vista; si se corre antes, el encuadre general le gana y la
    // deshace. Si el mapa no avisa, se corre igual a los 4 segundos.
    var hecho=false;
    var correr=function(){ if(hecho) return; hecho=true; try{ q(); }catch(e){_logErr('acción pendiente del mapa',e);} };
    try{ google.maps.event.addListenerOnce(gmap,'idle',function(){ setTimeout(correr,80); }); }catch(e){}
    setTimeout(correr,4000);
  }
}

// ========== INIT ==========
// Crea el mapa y sus escuchas. Lo llama initMap() al arrancar y _mapsArrived()
// cuando el mapa de verdad llega después (se pide al abrir «Mapa»).
function _createMap(){
  gmap = new google.maps.Map($('map'), {
    center:{lat:13.721,lng:-89.726}, zoom:15,
    mapTypeControl:false, streetViewControl:false, fullscreenControl:false,
    gestureHandling:'greedy',
    minZoom:15, maxZoom:21,
    clickableIcons:false,
    restriction:{
      latLngBounds:{north:13.732,south:13.714,east:-89.718,west:-89.735},
      strictBounds:true
    },
    styles:_mapStyles()
  });
  infoWin = new google.maps.InfoWindow();
  gmap.addListener('click',function(){ infoWin.close(); verCerrar(); }); // tocar el mapa cierra la ventanita o la hoja
  // Los circulitos son imágenes que Google pinta todas juntas (ver _circImg), así
  // que se quedan en el mapa mientras se acerca o se aleja; antes se quitaban todos
  // y volvían al soltar. Cuando el mapa queda quieto ('idle') se acomodan al
  // acercamiento nuevo.
  let zoomTimer=null;
  gmap.addListener('idle',function(){
    clearTimeout(zoomTimer);
    zoomTimer=setTimeout(function(){
      renderMarkers();
    },120);
  });
}
function initMap(_stubBoot) {
  if(window._gmapsStubbed&&_stubBoot!==true){
    // El Maps real llegó tarde, con la app ya arrancada sin mapa.
    var _n=0; try{ _n=+(sessionStorage.getItem('mapLateReload')||0); }catch(e){}
    if(_n<1){ try{ sessionStorage.setItem('mapLateReload',String(_n+1)); }catch(e){} location.reload(); }
    else _showMapOffline('El mapa ya está disponible.','Cargar mapa');
    return;
  }
  _createMap();
  const hasSaved = loadSaved();
  // Auto-fill dayDates from the Semana Santa calendar so the app rolls into
  // each new year without manual reconfiguration. If we're already a month
  // past Easter, look ahead to next year's Semana Santa.
  try{
    var _nowY=new Date().getFullYear();
    var _ssThis=semanaSanta(_nowY);
    var _easter1mo=new Date(_ssThis.domingoResurreccion.getFullYear(), _ssThis.domingoResurreccion.getMonth(), _ssThis.domingoResurreccion.getDate()+30);
    var _useY=(new Date() > _easter1mo) ? _nowY+1 : _nowY;
    var _haveY=(dayDates&&dayDates[0])?parseInt(dayDates[0].slice(0,4)):0;
    if(_haveY!==_useY){ dayDates=_semanaSantaDayDates(_useY); }
    // Teléfonos que guardaron el Santo Entierro en sábado: sin esto, un editor lo devolvería a la base.
    var _ssUse=semanaSanta(_useY);
    if(dayDates[4]===_ymd(_ssUse.sabadoSanto)) dayDates[4]=_ymd(_ssUse.viernesSanto);
  }catch(e){_logErr('semanaSanta-init',e);}
  // Con las fechas de este año ya puestas: quitar las horas anotadas en otra fecha.
  window._datesReady=true;
  _dropOldCarryTimes();
  readParams();
  _ensayoPoner();
  // Auto-detect today's day, constrained to the current mode so a public
  // viewer locked into SE mode never switches to a procession day, and
  // vice versa. Admins still have all days available via the day selector.
  if(!explicitDay){
    const todayIdx = detectToday();
    if(isSEMode){
      currentDay = 4;
      if(todayIdx !== 4){
        try{ showOffSeasonBanner(); }catch(e){_logErr("swallow",e);}
      }
    } else if(todayIdx >= 0 && todayIdx <= 3){
      currentDay = todayIdx;
    } else {
      // Either off-season or today is the SE day. In procession mode show
      // the most recently viewed procession day with the off-season notice.
      var lastDay=+(localStorage.getItem('lastViewedDay')||0);
      currentDay = (lastDay>=0&&lastDay<=3) ? lastDay : 0;
      try{ showOffSeasonBanner(); }catch(e){_logErr("swallow",e);}
    }
  }
  // Ensayo: se abre en el día que se está practicando, sin el aviso de fuera de temporada.
  if(!explicitDay&&window._ensayoReal&&(isSEMode?(window._ensayoReal.dia===4):(window._ensayoReal.dia<=3))){
    currentDay=window._ensayoReal.dia;
    var _obE=document.getElementById('offSeasonBanner'); if(_obE) _obE.remove();
  }
  // Ensayo con otros teléfonos: quien está dentro, o quien abrió el enlace del ensayo, vigila su ficha.
  try{ if(sessionStorage.getItem('ensFin')){ sessionStorage.removeItem('ensFin'); _ensAviso('El ensayo terminó.'); } }catch(e){}
  if(window._ensComp||/[?&]ensayo\b/.test(location.search)) _ensayoVigilar();
  // Apply admin/public UI based on current auth state
  applyAuthMode();
  // Restore day tabs and dropdown
  document.querySelectorAll('.day').forEach((b,i)=>b.classList.toggle('a',i===currentDay));
  var dsInit=document.getElementById('daySelector');
  if(dsInit) dsInit.value=currentDay;
  // Apply SE theme if needed
  if(currentDay===4){
    isSEMode=true;
    $('hTitle').textContent='Santo Entierro';
    $('hTitle').style.color='#e8e8e8';
    document.body.classList.add('se-mode');
    var optsInit=$('cType').options;
    for(var oii=0;oii<optsInit.length;oii++){
      if(optsInit[oii].value==='21') optsInit[oii].textContent='Hombres ('+_nGrupos('seH')+' grupos)';
      if(optsInit[oii].value==='27') optsInit[oii].textContent='Mujeres ('+_nGrupos('seM')+' grupos)';
    }
  }
  _sacaBasePon();
  $('cS').value = (+$('cType').value===27)?daySacaMuj[currentDay]:daySaca[currentDay];
  var _st1=parseTimeStr(dayHours[currentDay]);setStartTimeUI(_st1.h,_st1.m);
  if($('cDate')) $('cDate').value=dayDates[currentDay]||'';

  window.currentDay=currentDay;
  loadDay(currentDay);
  setTimeout(function(){restoreMapView();},1000);
  window._mapReady=true;
  // Show urna button only for admin (after isShared is set)
  if(typeof showUrnaButton==='function') showUrnaButton();
  if(typeof showAdminTools==='function') showAdminTools();
  if(typeof startDayListeners==='function') startDayListeners();
  // Editor: push dates to Firebase so shared users can detect today
  if(!isShared){
    setTimeout(function(){
      _dbref('config/dates').set(dayDates);
      syncConfig();
    },2000);
  }
  // Shared: fetch dates from Firebase FIRST, then detect today and switch
  if(isShared){
    _dbref('config/dates').once('value',function(snap){
      var dd=snap.val();
      if(dd&&Array.isArray(dd)){
        for(var ddi=0;ddi<dd.length;ddi++){if(dd[ddi]&&!(window._ensayoReal&&window._ensayoReal.dia===ddi)) dayDates[ddi]=dd[ddi];}
        var todayD=detectToday();
        if(todayD>=0&&todayD!==currentDay){
          switchDay(todayD);
        }
      }
    });
    // Also keep listening for future changes
    _dbref('config/dates').on('value',function(snap){
      var dd=snap.val();
      if(!dd||!Array.isArray(dd)) return;
      for(var ddi=0;ddi<dd.length;ddi++){if(dd[ddi]&&!(window._ensayoReal&&window._ensayoReal.dia===ddi)) dayDates[ddi]=dd[ddi];}
      var todayD=detectToday();
      if(todayD>=0&&todayD!==currentDay) switchDay(todayD);
    });
  }
  // Cantidad de grupos de este año: la misma para todos los días de cada procesión.
  if(!window._gruposRef){
    window._gruposRef=_dbref('config/grupos');
    window._gruposRef.on('value',function(snap){ if(_ensayoSolo()) return; _takeGrupos(snap.val()); });
  }
  try{ _mapaTodosOye(); }catch(e){ _logErr('mapaTodos',e); }
  _pintaCantGrupos();
  // Ensure grupo actual displays after everything loads
  if(typeof updateGrupoUI==='function') setTimeout(updateGrupoUI,500);
  // Auto-start if today is procession day and near departure (editor only)
  if(!isShared) setTimeout(function(){if(typeof startAutoIfNeeded==='function')startAutoIfNeeded();},3000);
}

// ========== DAY SWITCHING ==========
function getLastGroup(day){
  // Calculate which group "enters" (last change) for a given day
  const s=daySaca[day]||19;
  const t=_cantGruposTipo();
  const pts=day===0?LUN_PTS:day===1?MART_PTS:day===2?MIER_PTS:day===3?VIER_PTS:day===4?SE_PTS:[];
  const tot=pts.length;
  if(tot===0) return s;
  return ((s-1+tot-1)%t)+1;
}

function switchDay(d) {
  // The Auto offset is anchored to the previous day's start time; clear it so
  // it doesn't carry over and desynchronize the new day's clock.
  window._autoTimeOffset=0;
  // Save current day's state
  if(+$('cType').value===27){
    daySacaMuj[currentDay]=+$('cS').value||13;
  } else {
    daySaca[currentDay]=+$('cS').value||19;
  }
  var _st3=getStartTime();dayHours[currentDay]=String(_st3.h).padStart(2,'0')+':'+String(_st3.m).padStart(2,'0');
  saveAll();

  // Stop auto timer before switching day
  if(window._autoTimeTimer){clearInterval(window._autoTimeTimer);window._autoTimeTimer=null;}
  window._autoTimeRunning=false;
  window._autoTimeOffset=0;

  // Auto-calculate saca for the new day if not manually set
  if(d>0 && !daySacaManual[d] && !_sacaBase[d]){
    const prevDay=d-1;
    const lastGrp=getLastGroup(prevDay);
    const t=_cantGruposTipo();
    daySaca[d]=((lastGrp)%t)+1;
  }

  currentDay = d;
  window.currentDay=d;
  try{localStorage.setItem('lastViewedDay',d);}catch(e){_logErr("swallow",e);}
  // SE PWA scope wins over the day: even an admin staying on the SE PWA
  // shouldn't accidentally pull Nazareno data by picking another day in the
  // selector. To work on Nazareno days, open the Nazareno PWA explicitly.
  isSEMode=(window._forceSE===true)?true:(d===4);
  document.querySelectorAll('.day').forEach((b,i) => b.classList.toggle('a',i===d));
  var ds=document.getElementById('daySelector');
  if(ds) ds.value=d;

  // Apply/remove SE theme
  if(isSEMode){
    $('hTitle').textContent='Santo Entierro';
    $('hTitle').style.color='#e8e8e8';
    document.body.classList.add('se-mode');
    // Update group count labels
    var opts=$('cType').options;
    for(var oi=0;oi<opts.length;oi++){
      if(opts[oi].value==='21') opts[oi].textContent='Hombres ('+_nGrupos('seH')+' grupos)';
      if(opts[oi].value==='27') opts[oi].textContent='Mujeres ('+_nGrupos('seM')+' grupos)';
    }
  } else {
    document.body.classList.remove('se-mode');
    var opts2=$('cType').options;
    for(var oi2=0;oi2<opts2.length;oi2++){
      if(opts2[oi2].value==='21') opts2[oi2].textContent='Hombres ('+_nGrupos('jnH')+' grupos)';
      if(opts2[oi2].value==='27') opts2[oi2].textContent='Mujeres ('+_nGrupos('jnM')+' grupos)';
    }
  }
  _pintaCantGrupos();

  // Restore config for this day
  var isM=(+$('cType').value===27);
  $('cS').value = isM?daySacaMuj[d]:daySaca[d];
  var _st2=parseTimeStr(dayHours[d]);setStartTimeUI(_st2.h,_st2.m);
  if($('cDate')) $('cDate').value=dayDates[d]||'';

  // Save map view if locked before switching
  if(mapLocked[currentDay]&&!window._gmapsStubbed){
    mapSavedView[currentDay]={lat:gmap.getCenter().lat(),lng:gmap.getCenter().lng(),zoom:gmap.getZoom()};
  }

  // Reset grupo actual for new day BEFORE loading
  currentGrupoActual=0;
  liveGrupoData=null;
  var bc=document.getElementById('bannersContainer');if(bc) bc.innerHTML='';
  // If this day is TODAY, clear stale completed data from Firebase
  var nowDate=localDateStr(new Date());
  if(dayDates[d]===nowDate){
    // Clear any stale completed data
    try{localStorage.removeItem('grupoActual_day'+d);}catch(e){_logErr("swallow",e);}
    _dbref('grupoActual/day'+d).once('value',function(snap){
      var gd=snap.val();
      if(gd&&gd.cambio>0&&gd.cambio>=(positions.length||44)){
        // Stale completed data - reset
        var resetData={cambio:0,grp:0,nombre:'',tot:positions.length||44,desfase:0,movidos:0,sacaMuj:daySacaMuj[d]||22,t:Date.now()};
        _dbref('grupoActual/day'+d).set(resetData);
        currentGrupoActual=0;
        liveGrupoData=resetData;
        if(typeof renderLive==='function') renderLive();
        updateBanners();
      }
    });
  }
  loadDay(d);
  // Restore saved map view if locked
  restoreMapView();
  if(typeof stopDayListeners==='function') stopDayListeners();
  if(typeof startDayListeners==='function') startDayListeners();
  if(typeof populateAlertSelects==='function') populateAlertSelects();
  setTimeout(function(){
    if(typeof renderLive==='function') renderLive();
    updateBanners();
  },500);
}

function loadDay(d) {
  // Clear map
  allMarkers.forEach(m=>m.setMap(null));
  wpMarkers.forEach(m=>m.setMap(null));
  wMarkers.forEach(function(m){m.setMap(null);});
  allMarkers=[]; wpMarkers=[]; wMarkers=[];
  if(routeLine){routeLine.setMap(null);routeLine=null;}
  if(routeClickLine){routeClickLine.setMap(null);routeClickLine=null;}
  if(routeLineW){routeLineW.setMap(null);routeLineW=null;}
  if(routeClickLineW){routeClickLineW.setMap(null);routeClickLineW=null;}
  $('noti').classList.remove('show');
  editingWomen=false;
  var bw=document.getElementById('bRouteW');
  if(bw){bw.textContent='🔵 Ruta mujeres';bw.style.background='';}

  // Admin: load saved edits if available. Shared: always KML
  const dayPts=[LUN_PTS,MART_PTS,MIER_PTS,VIER_PTS,SE_PTS];
  if(!isShared && savedPositions[d] && savedPositions[d].length>0){
    positions = savedPositions[d].map(_serPt);
  } else if(dayPts[d] && dayPts[d].length>0){
    positions = dayPts[d].map(p=>({lat:p.lat,lng:p.lng,n:p.n}));
  } else {
    positions = [];
  }
  // Load women's positions
  if(savedPositionsW[d] && savedPositionsW[d].length>0){
    positionsW = savedPositionsW[d].map(p=>({lat:p.lat,lng:p.lng,n:p.n||''}));
  } else {
    positionsW = [];
  }
  if(positions.length>0){
    drawRouteLine();
    calc();
    fitBounds();
  }
}

// ========== MIÉRCOLES: draw polyline through exact points ==========
var routeClickLineW=null;
// Flechitas sobre la línea del recorrido: hacia dónde va la procesión. Se nota sobre
// todo donde pasa dos veces por la misma calle. Van dibujadas en la misma línea (no son
// piezas sueltas). No salen mientras se edita la ruta de mujeres.
function _routeArrows(){
  if(window._gmapsStubbed||editingWomen) return [];
  return [{icon:{path:google.maps.SymbolPath.FORWARD_CLOSED_ARROW,scale:3.6,fillColor:'#fff',fillOpacity:1,
    strokeColor:'#1a1a2e',strokeWeight:1,strokeOpacity:1},offset:'45px',repeat:'110px'}];
}
function drawRouteLine() {
  if(window._mapsGap) return;
  // Men's route (purple)
  var path = positions.map(function(p){return{lat:p.lat,lng:p.lng};});
  if(routeLine){
    routeLine.setPath(path);
    routeLine.setOptions({strokeOpacity:editingWomen?.4:.8,strokeWeight:editingWomen?3:5,icons:_routeArrows()});
  } else {
    routeLine = new google.maps.Polyline({path:path, map:gmap, strokeColor:_routeColor(), strokeWeight:editingWomen?3:5, strokeOpacity:editingWomen?.4:.8, zIndex:1, icons:_routeArrows()});
  }
  // Men's click line
  if(!editingWomen){
    if(routeClickLine){
      routeClickLine.setPath(path);
      routeClickLine.setMap(gmap);
    } else {
      routeClickLine = new google.maps.Polyline({path:path, map:gmap, strokeColor:_routeColor(), strokeWeight:25, strokeOpacity:0.01, zIndex:2});
      routeClickLine.addListener('click', function(e){
        if(isZoom()||!editMode) return;
        insertAtPosition(e.latLng.lat(), e.latLng.lng(), e.edge);
      });
    }
  } else if(routeClickLine){
    routeClickLine.setMap(null);
  }
  // Women's route (blue)
  if(positionsW.length>=2){
    var pathW=positionsW.map(function(p){return{lat:p.lat,lng:p.lng};});
    if(routeLineW){
      routeLineW.setPath(pathW);
      routeLineW.setOptions({strokeOpacity:editingWomen?.9:.6,strokeWeight:editingWomen?5:3,zIndex:editingWomen?3:0});
    } else {
      routeLineW=new google.maps.Polyline({path:pathW, map:gmap, strokeColor:'#3b82f6', strokeWeight:editingWomen?5:3, strokeOpacity:editingWomen?.9:.6, zIndex:editingWomen?3:0});
    }
    if(editingWomen){
      if(routeClickLineW){
        routeClickLineW.setPath(pathW);
        routeClickLineW.setMap(gmap);
      } else {
        routeClickLineW=new google.maps.Polyline({path:pathW, map:gmap, strokeColor:'#3b82f6', strokeWeight:25, strokeOpacity:0.01, zIndex:4});
        routeClickLineW.addListener('click', function(e){
          if(isZoom()||!editMode) return;
          insertAtPositionW(e.latLng.lat(), e.latLng.lng(), e.edge);
        });
      }
    } else if(routeClickLineW){
      routeClickLineW.setMap(null);
    }
  } else {
    if(routeLineW){routeLineW.setMap(null);routeLineW=null;}
    if(routeClickLineW){routeClickLineW.setMap(null);routeClickLineW=null;}
  }
}

var mapLocked=[false,false,false,false,false];
var mapSavedView=[null,null,null,null,null];
function fitBounds() {
  if(window._mapsGap) return;
  if(mapLocked[currentDay]) return;
  if(positions.length<2) return;
  // Con el mapa escondido (otra pestaña abierta) Google guarda el encuadre y lo
  // aplica recién al mostrarse el mapa: ahí le ganaba a «ver en el mapa» y dejaba
  // la vista general en vez de la cargada. Se anota y se aplica al abrir «Mapa».
  var mp=document.getElementById('map');
  if(mp&&!mp.offsetWidth){ _fitPend=true; return; }
  _fitPend=false;
  if(_vgL){ // viendo un grupo: encuadra solo sus puntos
    var bg=new google.maps.LatLngBounds(), hg=0;
    _vgL.forEach(function(x){ if(x.mine){ bg.extend({lat:x.lat,lng:x.lng}); hg++; } });
    if(hg){ gmap.fitBounds(bg,{top:190,bottom:40,left:50,right:50}); return; }
  }
  const b = new google.maps.LatLngBounds();
  positions.forEach(p=>b.extend(p));
  gmap.fitBounds(b,{top:80,bottom:80,left:20,right:20});
}
function toggleMapLock(){
  if(mapLocked[currentDay]){
    // Unlock: remove restrictions
    mapLocked[currentDay]=false;
    mapSavedView[currentDay]=null;
    gmap.setOptions({restriction:null,maxZoom:21});
  } else {
    // Lock: save current view and restrict
    var center=gmap.getCenter();
    var zoom=gmap.getZoom();
    var bounds=gmap.getBounds();
    mapLocked[currentDay]=true;
    mapSavedView[currentDay]={lat:center.lat(),lng:center.lng(),zoom:zoom,bounds:{north:bounds.getNorthEast().lat(),south:bounds.getSouthWest().lat(),east:bounds.getNorthEast().lng(),west:bounds.getSouthWest().lng()}};
    // Expand bounds slightly so user can pan a little
    var latPad=(bounds.getNorthEast().lat()-bounds.getSouthWest().lat())*0.3;
    var lngPad=(bounds.getNorthEast().lng()-bounds.getSouthWest().lng())*0.3;
    gmap.setOptions({
      restriction:{latLngBounds:{north:bounds.getNorthEast().lat()+latPad,south:bounds.getSouthWest().lat()-latPad,east:bounds.getNorthEast().lng()+lngPad,west:bounds.getSouthWest().lng()-lngPad},strictBounds:true},
      maxZoom:21,
      minZoom:zoom
    });
  }
  var btn=document.getElementById('mapLockBtn');
  if(btn){
    btn.textContent=mapLocked[currentDay]?'🔒 Mapa fijo':'🔓 Mapa libre';
    btn.style.background=mapLocked[currentDay]?seAccentBg('.85'):'';
  }
  try{localStorage.setItem('mapLocks',JSON.stringify({l:mapLocked,v:mapSavedView}));}catch(e){_logErr("swallow",e);}
  if(typeof syncConfig==='function') syncConfig();
}
function restoreMapView(){
  var sv=mapSavedView[currentDay];
  if(sv&&mapLocked[currentDay]){
    gmap.setCenter({lat:sv.lat,lng:sv.lng});
    gmap.setZoom(sv.zoom);
    // Un encuadre guardado sin `bounds` (el del Martes en la base) fija centro y
    // zoom pero no puede cercar el mapa. Antes fallaba aquí y cortaba switchDay
    // antes de reiniciar los escuchas del día.
    if(sv.bounds){
      var latPad=(sv.bounds.north-sv.bounds.south)*0.3;
      var lngPad=(sv.bounds.east-sv.bounds.west)*0.3;
      gmap.setOptions({
        restriction:{latLngBounds:{north:sv.bounds.north+latPad,south:sv.bounds.south-latPad,east:sv.bounds.east+lngPad,west:sv.bounds.west-lngPad},strictBounds:true},
        maxZoom:21,
        minZoom:sv.zoom
      });
    } else {
      gmap.setOptions({restriction:null,maxZoom:21,minZoom:sv.zoom});
    }
  } else {
    gmap.setOptions({restriction:null,maxZoom:21,minZoom:null});
  }
  var btn=document.getElementById('mapLockBtn');
  if(btn){
    btn.textContent=mapLocked[currentDay]?'🔒 Mapa fijo':'🔓 Mapa libre';
    btn.style.background=mapLocked[currentDay]?seAccentBg('.85'):'';
  }
}
// Load saved locks
try{var ml=JSON.parse(localStorage.getItem('mapLocks')||'{}');if(ml.l)mapLocked=ml.l;if(ml.v)mapSavedView=ml.v;}catch(e){_logErr("swallow",e);}

// ========== INSERT CHANGE (tap on route line) ==========
async function insertAtPosition(lat,lng,edge) {
  if(!editMode||isShared) return;
  if(positions.length<2) return;

  // Google Maps gives us the edge (segment) index that was clicked
  // edge = index of segment between positions[edge] and positions[edge+1]
  // El día de la procesión un toque de más corre los grupos de todos: se pregunta antes.
  if(_esHoyLaProcesion()){
    var okI=false;
    try{ okI=await customConfirm('Hoy es la procesión.\n\n¿Agregar un cambio aquí? Se corre el grupo de todos los cambios que siguen.'); }catch(eI){_logErr('confirmAgregar',eI);}
    if(!okI) return;
  }
  let insertIdx;
  if(typeof edge==='number' && edge>=0 && edge<positions.length){
    insertIdx=edge+1; // insert after the start of the clicked segment
  } else {
    // Fallback: find closest segment
    let bestSeg=0, bestD=Infinity;
    for(let i=0;i<positions.length-1;i++){
      const d=distToSegment({lat,lng},positions[i],positions[i+1]);
      if(d<bestD){bestD=d;bestSeg=i;}
    }
    insertIdx=bestSeg+1;
  }

  pushMapHistory();
  positions.splice(insertIdx,0,{lat,lng,n:''});

  drawRouteLine();
  calc();
  if(typeof syncPositions==='function') syncPositions();

  const c=cfg();
  const grp=((c.s-1+insertIdx)%((c.t===27)?getMujCount():getHomCount()))+1;
  const num=insertIdx+1;
  _logAdmin('Mapa: agregó el cambio #'+num);
  infoWin.setContent('<div style="text-align:center;font-family:Georgia;color:#111;font-size:13px"><b style="color:#2e7d32;font-size:15px">✅ Cambio #'+num+'</b><br>Grupo <b>#'+grp+'</b><br><span style="font-size:11px;color:#777">Secuencia actualizada</span></div>');
  infoWin.setPosition({lat,lng});
  infoWin.open(gmap);
  setTimeout(()=>infoWin.close(),2500);
}

// Distance from point p to line segment a→b
function distToSegment(p,a,b){
  const dx=b.lng-a.lng, dy=b.lat-a.lat;
  const len2=dx*dx+dy*dy;
  if(len2===0) return hd(p,a);
  let t=((p.lng-a.lng)*dx+(p.lat-a.lat)*dy)/len2;
  t=Math.max(0,Math.min(1,t));
  const proj={lat:a.lat+t*dy, lng:a.lng+t*dx};
  return hd(p,proj);
}

// ========== WOMEN'S ROUTE ==========
var mapHistory=[];
var mapHistoryW=[];

// Take a full snapshot of the editable state so any undo can restore both
// the route points AND the waypoint references for the current day.
function pushMapHistory(){
  var wps = (typeof getWPs==='function') ? getWPs() : [];
  var globals = (typeof GLOBAL_WP_REF!=='undefined' && GLOBAL_WP_REF)
    ? GLOBAL_WP_REF.map(function(w){return{lat:w.lat,lng:w.lng,n:w.n||''};})
    : [];
  mapHistory.push({
    positions: positions.map(_serPt),
    wps: wps.map(function(w){return{lat:w.lat,lng:w.lng,n:w.n||''};}),
    globals: globals,
    day: currentDay,
    t: Date.now()
  });
  if(mapHistory.length>30) mapHistory.shift();
  _updateUndoButton();
}
function pushMapHistoryW(){
  mapHistoryW.push(positionsW.map(function(p){return{lat:p.lat,lng:p.lng,n:p.n||''};}));
  if(mapHistoryW.length>30) mapHistoryW.shift();
  _updateUndoButton();
}

// Update the visible undo button to show how many steps back we can go
function _updateUndoButton(){
  var btn = document.querySelector('button[onclick="undoMapEdit()"]');
  if(!btn) return;
  var count = editingWomen ? mapHistoryW.length : mapHistory.length;
  if(count === 0){
    btn.textContent = '↩️ Deshacer';
    btn.style.opacity = '0.7';
  } else {
    btn.textContent = '↩️ Deshacer ('+count+')';
    btn.style.opacity = '1';
  }
}

function _showUndoToast(remaining){
  var t=document.getElementById('undoToast');
  if(!t){
    t=document.createElement('div');
    t.id='undoToast';
    t.style.cssText='position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:'+seAccentBg('.95')+';color:#fff;padding:10px 18px;border-radius:24px;font-size:14px;font-weight:600;z-index:99999;box-shadow:0 4px 12px rgba(0,0,0,.4);transition:opacity .3s;pointer-events:none';
    document.body.appendChild(t);
  }
  t.textContent='↩️ Deshecho · '+remaining+' paso'+(remaining===1?'':'s')+' restante'+(remaining===1?'':'s');
  t.style.opacity='1';
  clearTimeout(t._timer);
  t._timer=setTimeout(function(){ t.style.opacity='0'; },2200);
}

function undoMapEdit(){
  if(editingWomen){
    if(mapHistoryW.length===0){customAlert('No hay cambios para deshacer en la ruta de mujeres');return;}
    positionsW=mapHistoryW.pop();
    drawRouteLine();
    renderMarkersW();
    syncPositionsW();
    _updateUndoButton();
    _showUndoToast(mapHistoryW.length);
  } else {
    if(mapHistory.length===0){customAlert('No hay cambios para deshacer');return;}
    var snap=mapHistory.pop();
    if(snap.day !== currentDay){
      // Restore the day first so the snapshot makes sense
      mapHistory.push(snap);
      customAlert('Ese cambio era de '+(dayNames[snap.day]||'otro día')+'. Cambie a ese día y vuelva a presionar deshacer.');
      _updateUndoButton();
      return;
    }
    positions=snap.positions;
    // Restore waypoints if the snapshot has them (older snapshots without
    // wps stay backward-compatible — only positions get restored)
    if(snap.wps && typeof getWPs==='function'){
      var wps=getWPs();
      wps.length=0;
      snap.wps.forEach(function(w){wps.push(w);});
    }
    if(snap.globals && typeof GLOBAL_WP_REF!=='undefined'){
      GLOBAL_WP_REF.length=0;
      snap.globals.forEach(function(w){ GLOBAL_WP_REF.push({n:w.n||'',lat:w.lat,lng:w.lng,g:1}); });
      if(typeof _refVer!=='undefined') _refVer++;
      try{ if(typeof syncGlobalRefs==='function') syncGlobalRefs(); }catch(e){_logErr('syncGlobalRefs',e);}
    }
    try{ if(typeof renderWPmarkers==='function') renderWPmarkers(); }catch(e){_logErr('renderWPmarkers',e);}
    drawRouteLine();
    allMarkers.forEach(function(m){m.setMap(null);});
    allMarkers=[];
    calc();
    if(typeof syncPositions==='function') syncPositions();
    _updateUndoButton();
    _showUndoToast(mapHistory.length);
  }
}

// Keyboard shortcut for desktop admins editing in a browser
document.addEventListener('keydown', function(e){
  if(!editMode) return;
  // Ctrl+Z (Windows/Linux) or Cmd+Z (Mac)
  if((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey){
    e.preventDefault();
    undoMapEdit();
  }
});

function toggleEditWomen(){
  editingWomen=!editingWomen;
  var btn=document.getElementById('bRouteW');
  if(btn){
    btn.textContent=editingWomen?'🔵 Editando mujeres':'🔵 Ruta mujeres';
    btn.style.background=editingWomen?'rgba(59,130,246,.85)':'';
  }
  if(editingWomen&&positionsW.length===0){
    // Copy men's route as starting point
    positionsW=positions.map(function(p){return{lat:p.lat,lng:p.lng,n:p.n||''};});
    syncPositionsW();
  }
  _edNavPon(); // la hoja del editor es de los cambios del Nazareno
  // Redraw lines with correct emphasis and click targets
  drawRouteLine();
  if(editingWomen){
    renderMarkersW();
  } else {
    // Clear women's markers, show men's
    wMarkers.forEach(function(m){m.setMap(null);});
    wMarkers=[];
    allMarkers.forEach(function(m){m.setMap(null);});
    allMarkers=[];
    calc();
  }
}

var wMarkers=[];
function renderMarkersW(){
  if(window._mapsGap) return;
  // Recreate only if count changed
  if(wMarkers.length!==positionsW.length){
    wMarkers.forEach(function(m){m.setMap(null);});
    wMarkers=[];
    for(var i=0;i<positionsW.length;i++){
      var mk=new google.maps.Marker({
        position:{lat:positionsW[i].lat,lng:positionsW[i].lng},map:gmap,
        label:{text:String(i+1),color:'#fff',fontWeight:'bold',fontSize:'10px'},
        icon:{path:google.maps.SymbolPath.CIRCLE,scale:dragMode?14:10,fillColor:'#3b82f6',fillOpacity:1,strokeColor:'#fff',strokeWeight:2},
        zIndex:3000, draggable:dragMode&&editMode, optimized:true
      });
      (function(mk2,idx){
        mk2.addListener('click',function(){
          if(dragMode) return;
          var del=editMode?'<br><button onclick="deletePointW('+idx+')" style="margin-top:4px;padding:6px 12px;border:none;border-radius:5px;background:#c0392b;color:#fff;font-size:12px;cursor:pointer">🗑️ Eliminar</button>':'';
          infoWin.setContent('<div style="text-align:center;color:#111;font-size:13px"><b style="color:#3b82f6">🔵 Punto #'+(idx+1)+'</b><br><span style="font-size:11px">Ruta mujeres</span>'+del+'</div>');
          infoWin.open(gmap,mk2);
        });
        mk2.addListener('dragstart',function(){ pushMapHistoryW(); });
        mk2.addListener('dragend',function(){
          var p=mk2.getPosition();
          positionsW[idx]={lat:p.lat(),lng:p.lng(),n:positionsW[idx].n||''};
          drawRouteLine();
          syncPositionsW();
        });
        mk2.addListener('drag',function(){
          var p=mk2.getPosition();
          positionsW[idx]={lat:p.lat(),lng:p.lng(),n:positionsW[idx].n||''};
          // Update line in real-time during drag
          if(routeLineW) routeLineW.setPath(positionsW.map(function(pt){return{lat:pt.lat,lng:pt.lng};}));
        });
      })(mk,i);
      wMarkers.push(mk);
    }
  } else {
    // Just update positions and draggable state
    for(var j=0;j<wMarkers.length;j++){
      wMarkers[j].setPosition({lat:positionsW[j].lat,lng:positionsW[j].lng});
      wMarkers[j].setDraggable(dragMode&&editMode);
      wMarkers[j].setIcon({path:google.maps.SymbolPath.CIRCLE,scale:dragMode?14:10,fillColor:'#3b82f6',fillOpacity:1,strokeColor:'#fff',strokeWeight:2});
      wMarkers[j].setLabel({text:String(j+1),color:'#fff',fontWeight:'bold',fontSize:'10px'});
    }
  }
  // Hide men's markers when editing women
  allMarkers.forEach(function(m){m.setMap(null);});
}

function deletePointW(idx){
  if(idx<0||idx>=positionsW.length) return;
  pushMapHistoryW();
  positionsW.splice(idx,1);
  infoWin.close();
  drawRouteLine();
  renderMarkersW();
  syncPositionsW();
}

function insertAtPositionW(lat,lng,edge){
  if(!editMode||isShared) return;
  if(positionsW.length<2) return;
  var insertIdx;
  if(typeof edge==='number'&&edge>=0&&edge<positionsW.length){
    insertIdx=edge+1;
  } else {
    var bestSeg=0,bestD=Infinity;
    for(var i=0;i<positionsW.length-1;i++){
      var d=distToSegment({lat:lat,lng:lng},positionsW[i],positionsW[i+1]);
      if(d<bestD){bestD=d;bestSeg=i;}
    }
    insertIdx=bestSeg+1;
  }
  pushMapHistoryW();
  positionsW.splice(insertIdx,0,{lat:lat,lng:lng,n:''});
  drawRouteLine();
  renderMarkersW();
  syncPositionsW();
}

function syncPositionsW(){
  if(isShared) return;
  _dbref('positions_w/day'+currentDay).set(
    positionsW.map(function(p){return{lat:p.lat,lng:p.lng,n:p.n||''};})
  );
  savedPositionsW[currentDay]=positionsW.map(function(p){return{lat:p.lat,lng:p.lng,n:p.n||''};});
  saveAll();
}

// Snap a GPS point to the nearest position on the route
// Get effective cambio for current user (Virgen is ~5 behind Jesus)
function getEffCambio(tipo){
  // Use liveGrupoData.cambio, fall back to currentGrupoActual
  var c=0;
  if(window.liveGrupoData&&window.liveGrupoData.cambio){
    c=window.liveGrupoData.cambio;
  } else if(window.currentGrupoActual>0){
    c=window.currentGrupoActual;
  }
  if(c===0) return 0;
  var cc=cfg();
  if((tipo||cc.t)===27){
    var desf=(window.liveGrupoData&&window.liveGrupoData.desfase!==undefined)?window.liveGrupoData.desfase:virgenDesfase;
    c=_vDeJ(c,desf);
  }
  return c;
}

function snapToRoute(p){
  var pts=positions;
  if(!pts||pts.length<2){
    var dayPtsArr=[LUN_PTS,MART_PTS,MIER_PTS,VIER_PTS,SE_PTS];
    pts=dayPtsArr[currentDay]||[];
  }
  if(pts.length<2) return p;
  
  // If grupo actual is set, only search nearby segments (±15 changes)
  var startIdx=0, endIdx=pts.length-1;
  var effSnap=getEffCambio();
  if(effSnap>0){
    var curr=effSnap-1;
    startIdx=Math.max(0,curr-15);
    endIdx=Math.min(pts.length-1,curr+15);
  }
  
  let bestD=Infinity, bestProj=p;
  for(let i=startIdx;i<endIdx;i++){
    const a=pts[i], b=pts[i+1];
    const dx=b.lng-a.lng, dy=b.lat-a.lat;
    const len2=dx*dx+dy*dy;
    if(len2===0) continue;
    let t=((p.lng-a.lng)*dx+(p.lat-a.lat)*dy)/len2;
    t=Math.max(0,Math.min(1,t));
    const proj={lat:a.lat+t*dy, lng:a.lng+t*dx};
    const d=hd(p,proj);
    if(d<bestD){bestD=d;bestProj=proj;}
  }
  return bestProj;
}

// ========== CALCULATE ==========
// Viernes special timing
var VIER_CORTESIAS_CHANGE = 40; // cortesías at this change (hombres)
var VIER_CORTESIAS_CHANGE_M = 40; // cortesías for mujeres (different route)
var VIER_CORTESIAS_MIN = 45;    // 45 min pause (11:30-12:15)

function getCortesiasChange(){
  var isMuj=((window._vgTipo||+$('cType').value)===27);
  // El «Cambio (M)» puede ser de la ruta propia de la Virgen (más cambios que Jesús). Si esa ruta
  // no está en pantalla y ese cambio no existe en la lista, valen las cortesías del Nazareno.
  if(isMuj&&!_listaEsMuj&&positions.length>0&&VIER_CORTESIAS_CHANGE_M>positions.length) return VIER_CORTESIAS_CHANGE;
  return isMuj?VIER_CORTESIAS_CHANGE_M:VIER_CORTESIAS_CHANGE;
}
const VIER_LAST_EXTRA = 0.10;     // last change 10% longer

// ---- El Viernes, la Virgen con ruta propia ----
// Caminan igual hasta donde se separan (cambio S). De ahí ella hace más cambios que Jesús, más
// rápido, para llegar los dos a la misma hora al encuentro (su cambio M, el H de él). Esperan la
// misma pausa y salen juntos, así que también terminan juntos.
function _vProp(){
  if(currentDay!==3||!positionsW||positionsW.length<2||!positions||positions.length<2) return null;
  var S=0, H=VIER_CORTESIAS_CHANGE, M=VIER_CORTESIAS_CHANGE_M;
  while(S<positions.length&&S<positionsW.length&&hd(positions[S],positionsW[S])<5) S++;
  return (S>=1&&S<H-1&&S<M-1&&H<=positions.length&&M<=positionsW.length)?{S:S,H:H,M:M,n:positionsW.length}:null;
}
// En qué cambio de ella va la Virgen cuando Jesús va en el x (con decimales: a medio camino).
// d: cuántos cambios va atrás; en el tramo aparte esa distancia se va cerrando.
function _vDeJx(x,d){
  var P=_vProp(); d=+d||0;
  if(!P||x<=P.S) return x-d;
  if(x>=P.H-1) return Math.min(P.n,P.M+x-P.H);
  var v0=P.S-d; return v0+(x-P.S)*(P.M-1-v0)/(P.H-1-P.S);
}
function _vDeJ(c,d){ return c>0?Math.max(0,Math.round(_vDeJx(c,d))):0; }
// Al revés: en qué cambio de Jesús le toca a ella su cambio v.
function _jDeV(v,d){
  if(!_vProp()) return v+(+d||0);
  for(var c=1;c<positions.length;c++) if(_vDeJ(c,d)>=v) return c;
  return positions.length;
}
// Minuto, desde la salida, en que empieza el cambio v de ella.
function _minDeV(v,mn,d){
  var P=_vProp();
  if(!P||v<=P.S-(+d||0)) return _minDeCambio(v+(+d||0),mn);
  if(v>=P.M) return _minDeCambio(P.H+v-P.M,mn);
  var v0=P.S-(+d||0), t0=(P.S-1)*mn; return t0+(v-v0)*((P.H-1)*mn-t0)/(P.M-v0);
}

// Las cortesías: la hora del cambio es cuando vuelven a caminar, después de la pausa. A quien no
// carga ahí se le dice la hora a la que llegan al encuentro.
function _horaVer(ch){
  if(!ch||!ch.cortesia||(ch.mine&&!(_spectatorMode&&!_vgL))) return ch?(ch.time||''):'';
  return _cortLlega(ch);
}
function _cortLlega(ch){ return fmt(calcTime(ch.num,changes.length,cfg())-VIER_CORTESIAS_MIN); }

function calcTime(num, tot, c) {
  var departMin=c.h * 60 + (c.hm||0);
  if(_listaEsMuj&&_vProp()) return departMin+_minDeV(num,c.mn,0);
  if(currentDay !== 3) {
    return departMin + _minDeCambio(num,c.mn);
  }
  // VIERNES: uses c.mn rhythm but adds cortesías pause
  var cortChange=getCortesiasChange();
  var elapsed = 0;
  for(var i = 2; i <= num; i++) {
    elapsed += c.mn;
    if(i === cortChange) {
      elapsed += VIER_CORTESIAS_MIN;
    }
  }
  return departMin + elapsed;
}

// Lista de cambios que ve la persona. Es la del Nazareno, salvo para las cargadoras cuando la
// Virgen tiene ruta propia ese día (positionsW, «Ruta mujeres»): ellas ven los cambios de la
// Virgen. En el editor del mapa siempre es la del Nazareno (ahí se mueven esos puntos).
var _listaEsMuj=false;
function _rutaLista(c){
  if(c&&c.t===27&&positionsW&&positionsW.length>=2&&!editMode&&!editingWomen) return positionsW;
  return positions;
}
// Nombre del cambio n de Jesús (1, 2, …), aunque la lista en pantalla sea la de la Virgen.
function _nomCambioJ(n){
  var p=(n>0&&positions&&positions[n-1])?positions[n-1]:null;
  return p?(p.n||''):'';
}
function calc() {
  const c=cfg();
  const ruta=_rutaLista(c);
  const tot=ruta.length;
  // Al pasar de una lista a la otra, los puntos del mapa se vuelven a hacer.
  if((ruta!==positions)!==_listaEsMuj){ _listaEsMuj=(ruta!==positions); window._marcRehacer=true; }
  // Keep shared user prefs updated
  if(isShared&&!_spectatorMode) localStorage.setItem(isSEMode?'sharedUserSE':'sharedUser',JSON.stringify({t:c.t,g:c.g,color:c.color}));
  // Alertas activadas: si la persona cambió de grupo, que el aviso siga a su grupo nuevo.
  if(typeof _pushRegKey==='string'&&_pushRegKey) _pushResync();

  changes=ruta.map((p,i)=>{
    const num=i+1;
    const grupoCnt=(c.t===27)?getMujCount():getHomCount();
    const grp=(c.t===27)?_grupoMujEn(num,c.s):((c.s-1+i)%grupoCnt)+1;
    const timeMin=calcTime(num, tot, c);
    // w = cambio de la ruta propia de la Virgen.
    const esW=(ruta!==positions);
    const isCortesia=(currentDay===3 && num===getCortesiasChange());
    return {num,grp,time:fmt(timeMin),lat:p.lat,lng:p.lng,n:p.n||'',lk:!!p.lk,mine:grp===c.g,cortesia:isCortesia,w:esW};
  });
  myCarries=changes.filter(ch=>ch.mine);
  if(document.getElementById('edNav')||document.getElementById('verNav')) _edNavPon(); // las hojas de abajo siguen a los datos
  // Los puntos del mapa guardan el grupo y «es mi cargada» de cuando se crearon: si eso cambió
  // (otro grupo, otro tipo, otra saca, turnos corridos), se vuelven a hacer.
  var _firmaM=changes.map(function(ch){return ch.grp+(ch.mine?'*':'');}).join(',')+'|'+(c.t===27?c.color:'');
  if(_firmaM!==window._marcFirma){ window._marcFirma=_firmaM; window._marcRehacer=true; }
  const isMujeres=c.t===27;
  const colores=['🟡','🔴','🔵'];
  const colorNames=['Amarillo','Rojo','Azul'];
  const colorHex=['#fbbf24','#ef4444','#3b82f6'];
  myCarries.forEach((mc,i)=>{
    mc.ci=i+1;
    if(isMujeres){
      mc.colorIdx=c.color;
      mc.colorIcon=colores[mc.colorIdx];
      mc.colorName=colorNames[mc.colorIdx];
      mc.colorHex=colorHex[mc.colorIdx];
      // Santos rotate colors each change
      const santoColor=(mc.colorIdx+i)%3;
      mc.santoColorIcon=colores[santoColor];
      mc.carryLabel='👑 Virgen + '+mc.santoColorIcon+' Santo';
    }
  });

  let totalM=0;
  for(let i=1;i<ruta.length;i++) totalM+=hd(ruta[i-1],ruta[i]);
  const km=(totalM/1000).toFixed(2);

  // Estimated end time - use real average if available
  let endTime=tot>0?calcTime(tot,tot,c):c.h*60+(c.hm||0);
  let endLabel='Asienta (est.)';
  const realAvg=getRealAvg();
  if(realAvg && doneCount()>0){
    // Project from last recorded carry
    const recorded=myCarries.filter(x=>isDone(x.ci)).map(x=>({num:x.num,t:getEntry(x.ci).t})).sort((a,b)=>b.num-a.num);
    if(recorded.length>0){
      const last=recorded[0];
      const changesLeft=tot-last.num;
      const estMs=last.t+(_horario()?_minDeCambio(tot,realAvg)-_minDeCambio(last.num,realAvg):changesLeft*realAvg)*60000;
      const estDate=new Date(estMs);
      const h=estDate.getHours(),m=estDate.getMinutes();
      endTime=h*60+m;
      endLabel='Asienta (real)';
    }
  }
  // Fecha como se dice aquí («22 de marzo»). Las líneas largas (espectador y
  // editor) llevan la corta («22 mar») para que quepan en 390 px.
  const _dp=dayDates[currentDay]?dayDates[currentDay].split('-'):[];
  const _mesN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][parseInt(_dp[1],10)-1]||'';
  const dateStr=_mesN?(parseInt(_dp[2],10)+' de '+_mesN):'';
  const dateShort=_mesN?(parseInt(_dp[2],10)+' '+_mesN.slice(0,3)):'';
  var titleText=isSEMode?'Santo Entierro de Cristo':dayNames[currentDay];
  $('hTitle').textContent=titleText;
  $('hTitle').style.color=isSEMode?'#e8e8e8':'#c084fc';
  var depTimeStr=fmt(c.h*60+(c.hm||0));
  if(_spectatorMode){
    var totGrp=(c.t===27)?getMujCount():getHomCount();
    $('hSub').textContent=dateShort+' · Sale '+depTimeStr+' · '+totGrp+' grupos · Modo espectador';
  } else {
    // Igual para todos: los minutos y la saca del administrador están en «Configuración».
    $('hSub').textContent=dateStr+' · Sale '+depTimeStr+' · Grupo #'+c.g+(c.t===27?' '+(['🟡','🔴','🔵'][c.color]||''):'');
  }
  const isMuj=c.t===27;

  renderTable();
  renderLive();
  _vgCalcula();
  renderMarkers();
  renderWPmarkers();
  saveAll();
  if(typeof populateAlertSelects==='function') populateAlertSelects();
  if(typeof _irLlenar==='function') _irLlenar();
}

// ========== WAYPOINT REFERENCE MARKERS ==========
var _wpSig='';
// Acercamiento del mapa desde el que todos ven las referencias: primero solo
// el punto, y un nivel más cerca también el nombre (de lejos se encimarían).
var REF_DOT_ZOOM = 17;
var REF_LABEL_ZOOM = 18;
var _wpZoomHooked = false;
// El punto gris que ven todos: una misma imagen para todos los puntos (ver _circImg).
function _refIcon(){ return _circImg({r:5,fill:'#374151',op:.95,stroke:'#fff',sw:2}); }
// El nombre de la referencia también es una imagen (ver _circImg): de muy cerca había
// cientos de letreros sueltos y era donde más se trababa el mapa. Va en una pieza aparte
// del punto, 17 px debajo del lugar (donde siempre), con la misma letra, tamaño y borde
// de antes (.ref-label en app.css). Se guarda por texto y por tema (claro u oscuro).
var _refNomCache={};
function _refNombreImg(txt){
  if(window._gmapsStubbed) return {url:''};
  var dark=_isDarkTheme(), k=(dark?'o|':'c|')+txt;
  if(_refNomCache[k]) return _refNomCache[k];
  _letraLista();
  var F='700 13px Roboto, Arial, sans-serif', ALTO=34, CY=20; // CY: renglón del texto dentro de la imagen
  var esc=Math.min(3,Math.max(2,Math.ceil(window.devicePixelRatio||1)));
  var c=document.createElement('canvas'), x=c.getContext('2d');
  x.font=F; var w=Math.ceil(x.measureText(txt).width)+12;
  c.width=w*esc; c.height=ALTO*esc; // cambiar la medida borra lo puesto: se vuelve a poner
  x.scale(esc,esc); x.font=F; x.textAlign='center'; x.textBaseline='middle';
  x.fillStyle=dark?'#f3eef8':'#1d1522';
  // Borde de luz alrededor de la letra, como el text-shadow de .ref-label (cuatro pasadas).
  x.shadowColor=dark?'#000':'#fff'; x.shadowBlur=3*esc;
  for(var i=0;i<4;i++) x.fillText(txt,w/2,CY);
  x.shadowColor='transparent'; x.shadowBlur=0; x.fillText(txt,w/2,CY);
  var ic={url:c.toDataURL('image/png'),scaledSize:new google.maps.Size(w,ALTO),anchor:new google.maps.Point(w/2,CY-18.5)}; // 18.5: a esa altura quedaba la letra del letrero de antes
  return _refNomCache[k]=ic;
}
// Dibujar todos los nombres de golpe al llegar a 18 se sentía como un tirón la primera
// vez. Desde que salen los puntos (acercamiento 17) se van dibujando de a pocos en los
// ratos libres del teléfono, así al acercar más ya están hechos.
var _refNomCola=[], _refNomTurno=null;
function _refNomCalentar(lista){
  if(window._gmapsStubbed) return;
  var pre=_isDarkTheme()?'o|':'c|';
  _refNomCola=lista.filter(function(t){ return !_refNomCache[pre+t]; });
  if(_refNomTurno||!_refNomCola.length) return;
  var espera=window.requestIdleCallback?function(fn){ return window.requestIdleCallback(fn,{timeout:1500}); }:function(fn){ return setTimeout(fn,80); };
  var paso=function(){
    _refNomTurno=null;
    var t0=Date.now();
    while(_refNomCola.length&&Date.now()-t0<6){ _refNombreImg(_refNomCola.shift()); }
    if(_refNomCola.length) _refNomTurno=espera(paso);
  };
  _refNomTurno=espera(paso);
}
function renderWPmarkers() {
  if(window._mapsGap) return;
  var em=(dragMode&&editMode)?1:0;
  // Dos formas de ver las referencias:
  //  - Editores (modo edición): la capa completa, con botones para renombrar,
  //    mover y borrar. Se apaga con el botón de filtro.
  //  - Todos los demás: puntos chicos que aparecen al acercar el mapa, y su
  //    nombre al acercar un poco más, para no tapar el recorrido de lejos.
  var editGate=(editMode && showRefsLayer && !isShared)?1:0;
  var zoomNow=(gmap&&gmap.getZoom)?(gmap.getZoom()||0):0;
  var pubLevel=editMode?0:(zoomNow>=REF_LABEL_ZOOM?2:(zoomNow>=REF_DOT_ZOOM?1:0));
  var gate=(editGate||pubLevel)?1:0;
  // Volver a dibujar cuando el acercamiento cruza uno de los dos niveles.
  if(gmap&&!_wpZoomHooked){ _wpZoomHooked=true; gmap.addListener('zoom_changed',function(){ renderWPmarkers(); }); }
  // El tema va en la firma: los nombres son imágenes y cambian de color con él.
  var sig=_refSig()+'|'+em+'|'+editGate+'|'+pubLevel+'|'+(_isDarkTheme()?1:0);
  // Skip the full rebuild when nothing relevant changed (e.g. live ticks) —
  // recreating every reference marker each calc() was the main slowdown.
  if(sig===_wpSig && (wpMarkers.length || !gate)){ return; }
  _wpSig=sig;
  wpMarkers.forEach(m=>m.setMap(null));
  wpMarkers=[];
  if(!gate) return;
  const wps = getAllRefs();
  var route=positions||[];
  function nearRoute(wp){
    if(!route.length) return true;
    return _distToRouteM(wp,route) < RENDER_NEAR;
  }
  var labeled=[], porHacer=[];
  wps.forEach((wp,i)=>{
    var isG=!!wp.g;
    // Only general references near THIS route are drawn; far ones (from other
    // processions) stay hidden for speed and clarity. Day-specific refs always show.
    if(isG && !nearRoute(wp)) return;
    var mkOpts;
    if(editGate){
      mkOpts={
        position:{lat:wp.lat,lng:wp.lng}, map:gmap,
        // Imagen, como los circulitos (ver _circImg): pintada junto con ellos queda debajo
        // y no les tapa el número. Como dibujo suelto, Google la ponía encima de todos.
        icon:_circImg({r:(dragMode&&editMode)?16:9,fill:isG?'#0ea5e9':(isSEMode?'#57534e':'#7c3aed'),
          op:.85,stroke:'#fff',sw:1.5}),
        title:(wp.n||'Referencia')+(isG?' · general':''),
        zIndex:(dragMode&&editMode)?6000:40, draggable:dragMode&&editMode,
        optimized:!(dragMode&&editMode)
      };
    } else {
      // Vista de todos: punto gris chico (no compite con los números de los
      // cambios) y, de cerca, el nombre debajo. No se puede arrastrar.
      mkOpts={
        position:{lat:wp.lat,lng:wp.lng}, map:gmap,
        icon:_refIcon(),
        // optimized: que Google lo pinte junto con los circulitos (y debajo de ellos).
        title:wp.n||'Referencia', zIndex:30, draggable:false, optimized:true
      };
      if(pubLevel===1&&wp.n) porHacer.push(String(wp.n)); // se adelanta su imagen (ver _refNomCalentar)
      // El mismo lugar puede estar anotado dos veces muy cerca (una por cada
      // procesión); se rotula solo una vez para que los nombres no se encimen.
      if(pubLevel===2&&wp.n&&!labeled.some(function(o){return o.n===wp.n&&_distToRouteM(wp,[o])<60;})){
        labeled.push(wp);
        wpMarkers.push(new google.maps.Marker({
          position:{lat:wp.lat,lng:wp.lng}, map:gmap, icon:_refNombreImg(String(wp.n)),
          zIndex:30, clickable:false, draggable:false, optimized:true
        }));
      }
    }
    const mk=new google.maps.Marker(mkOpts);
    mk.addListener('click',function(){
      if(isZoom())return;
      const ren=editMode?'<button class="iw-btn alt" onclick="renameRef('+i+')">✏️ Renombrar</button>':'';
      const del=editMode?'<button class="iw-btn danger" onclick="deleteRef('+i+')">🗑️ Eliminar</button>':'';
      const scope=editMode?'<button class="iw-btn dark" onclick="toggleRefScope('+i+')">'+(isG?'📍 Hacer solo este mapa':'🌐 Hacer general')+'</button>':'';
      const drag=(dragMode&&editMode)?'<div class="iw-note">Arrastre para mover</div>':'';
      const svBtn='<button class="iw-btn" onclick="openStreetView('+wp.lat+','+wp.lng+')">Ver la calle</button>';
      const kind=editMode?(isG?'Referencia general':'Referencia de este mapa'):'Punto de referencia';
      infoWin.setContent('<div class="iw"><div class="iw-title">'+_escapeHtml(wp.n||'Referencia')+'</div><div class="iw-kind">'+kind+'</div>'+drag+ren+scope+del+svBtn+'</div>');
      infoWin.open(gmap,mk);
    });
    if(dragMode&&editMode){
      mk.addListener('dragstart',function(){ pushMapHistory(); });
      mk.addListener('dragend',function(){
        const p=mk.getPosition();
        wp.lat=p.lat(); wp.lng=p.lng();
        saveAll();
        if(isG&&typeof syncGlobalRefs==='function') syncGlobalRefs();
        if(typeof renderLiveImmediate==='function') renderLiveImmediate();
        if(typeof renderTable==='function') renderTable();
      });
    }
    wpMarkers.push(mk);
  });
  if(porHacer.length) _refNomCalentar(porHacer);
}

// Sync global references via the already-permitted "positions" path (rules let
// the app write positions/*), so they share across devices without a rules
// change. The listener below keeps local refs if the server value is empty, so
// even if this path were blocked the refs never disappear.
function syncGlobalRefs(){
  if(isShared) return;
  try{ _dbref('positions/refsGlobal').set(GLOBAL_WP_REF.map(function(w){return{lat:w.lat,lng:w.lng,n:w.n||''};})); }catch(e){_logErr('syncGlobalRefs',e);}
}
function _afterRefChange(){
  _refVer++;
  renderWPmarkers();
  saveAll();
  if(typeof renderLiveImmediate==='function') renderLiveImmediate();
  if(typeof renderTable==='function') renderTable();
}

// Extract a real landmark name from a point name, dropping the "Grupo N"/"Punto
// N" placeholder prefix and any "(5:00 p.m.)" time. Returns '' if nothing real.
function _landmarkFromName(raw){
  if(!raw) return '';
  var timeless=String(raw).replace(/\(\s*\d{1,2}:\d{2}[^)]*\)/ig,'').trim();
  var pm=timeless.match(/\(([^)]*)\)/);
  var paren=pm?pm[1].trim():'';
  var base=timeless.replace(/\([^)]*\)/g,'').replace(/^\s*(grupo|punto)\s*#?\s*\d+\s*[-–—:]?\s*/i,'').trim();
  var name=base||paren;
  if(!name || /^(grupo|punto)\s*#?\s*\d+$/i.test(name)) return '';
  return name;
}

// One click: build GENERAL references — one per unique place across ALL
// processions (deduped by name, route annotations skipped). The displayed name
// of every point then comes automatically from the nearest reference, so no
// need to touch the point names. Additive and idempotent.
async function generateRefsFromNames(){
  var ok=await customConfirm('Ordenar referencias automáticamente:\n\n• Unifica las que estén casi encima de otra (duplicadas).\n• Agrega una nueva solo donde la ruta no tenga ninguna cerca.\n\nAsí quedan pocas y repartidas a lo largo de los recorridos. ¿Continuar?');
  if(!ok) return;
  var DUP=40;   // refs closer than this are the same place → keep one
  // 1) Collapse near-duplicate general references.
  var kept=[];
  GLOBAL_WP_REF.forEach(function(w){
    if(!w||!w.lat||!w.lng) return;
    for(var j=0;j<kept.length;j++){ if(hd(w,kept[j])<DUP) return; }
    kept.push(w);
  });
  var removed=GLOBAL_WP_REF.length-kept.length;
  GLOBAL_WP_REF.length=0; kept.forEach(function(w){ GLOBAL_WP_REF.push(w); });
  // 2) Fill gaps: walk every procession's route and add a named reference only
  //    where there is no reference within GAP meters yet (≈ one per block).
  var GAP=110;
  var arrays=[];
  try{ arrays=[LUN_PTS,MART_PTS,MIER_PTS,VIER_PTS,SE_PTS]; }catch(e){ arrays=[]; }
  var skip=/^(esquina|poste|cruz|cruza|cruzona|giro|salida|entra|entrada|bajada|intersecci[oó]n|tornamesa|mitad|parada|v[ií]a|primer|segunda|levanta|saca|ida|altar|donde|alfombra|minuto|cortes[ií]as|regreso)\b/i;
  var added=0;
  arrays.forEach(function(arr){
    if(!arr||!arr.length) return;
    arr.forEach(function(p){
      if(!p||!p.lat||!p.lng) return;
      var name=_landmarkFromName(p.n);
      if(!name || skip.test(name)) return;
      for(var j=0;j<GLOBAL_WP_REF.length;j++){ if(hd(p,GLOBAL_WP_REF[j])<GAP) return; }
      GLOBAL_WP_REF.push({n:name,lat:p.lat,lng:p.lng,g:1});
      added++;
    });
  });
  _refVer++;
  renderWPmarkers(); calc(); saveAll(); syncGlobalRefs();
  customAlert('Listo. Se quitaron '+removed+' referencias repetidas y se agregaron '+added+' donde faltaban. El nombre de cada punto viene de la referencia más cercana de su ruta.');
}

async function addRef(){
  const name=await customPrompt('Nombre de la referencia:');
  if(!name) return;
  const general=await _customDialog({message:'¿En qué días debe salir esta referencia?', input:false, okLabel:'Todos los días', cancelLabel:'Solo este día'});
  pushMapHistory();
  const center=gmap.getCenter();
  const wp={n:name,lat:center.lat(),lng:center.lng()};
  if(general){ wp.g=1; GLOBAL_WP_REF.push(wp); } else { getWPs().push(wp); }
  _afterRefChange();
  if(general) syncGlobalRefs();
}

function deleteRef(i){
  const all=getAllRefs();
  if(i<0||i>=all.length) return;
  const wp=all[i];
  pushMapHistory();
  const g=GLOBAL_WP_REF.indexOf(wp);
  if(g>=0){ GLOBAL_WP_REF.splice(g,1); }
  else { const day=getWPs(); const j=day.indexOf(wp); if(j>=0) day.splice(j,1); }
  infoWin.close();
  _afterRefChange();
  if(wp.g) syncGlobalRefs();
}

async function renameRef(i){
  const all=getAllRefs();
  if(i<0||i>=all.length) return;
  const wp=all[i];
  const name=await customPrompt('Nuevo nombre para referencia:',wp.n);
  if(name===null) return;
  pushMapHistory();
  wp.n=name;
  infoWin.close();
  _afterRefChange();
  if(wp.g) syncGlobalRefs();
}

// Move a reference between the global pool and this map's own list.
function toggleRefScope(i){
  const all=getAllRefs();
  if(i<0||i>=all.length) return;
  const wp=all[i];
  pushMapHistory();
  if(wp.g){
    const g=GLOBAL_WP_REF.indexOf(wp); if(g>=0) GLOBAL_WP_REF.splice(g,1);
    delete wp.g; getWPs().push(wp);
    syncGlobalRefs();
  } else {
    const day=getWPs(); const j=day.indexOf(wp); if(j>=0) day.splice(j,1);
    wp.g=1; GLOBAL_WP_REF.push(wp);
    syncGlobalRefs();
  }
  infoWin.close();
  _afterRefChange();
}

// Separa lo que trae el punto: nombre limpio (sin «Grupo 16») y hora oficial «(5:00 p.m.)».
function _nomPartes(raw){
  raw=String(raw||'');
  var m=raw.match(/\(\s*\d{1,2}:\d{2}[^)]*\)/);
  return {nombre:_landmarkFromName(raw), hora:m?m[0]:''};
}
// Nombre que se ve arriba de un cambio; '' si arriba va la calle.
function _nomVisible(ci){
  var p=positions[ci]; if(!p) return '';
  var N=_nomPartes(p.n), mc={lat:p.lat,lng:p.lng,num:ci+1,lk:p.lk};
  if(N.nombre&&(p.lk||!_nombreSuelto(N.nombre))) return N.nombre;
  return _refEnElPunto(mc);
}
// Siguiente cambio sin nombre después de ci (da la vuelta); -1 si ya no queda ninguno.
// Salida, Regreso y Cortesías no cuentan: ahí la app siempre dice eso.
function _sinNombreSig(ci){
  var n=positions.length;
  for(var k=1;k<n;k++){
    var i=(ci+k)%n, p=positions[i];
    if(/^(Salida|Regreso|Cortesías)$/.test(autoCarryName({lat:p.lat,lng:p.lng,num:i+1}))) continue;
    if(!_nomVisible(i)) return i;
  }
  return -1;
}
async function renameChange(ci){
  if(ci<0||ci>=positions.length) return;
  var antes=_nomVisible(ci), dia=currentDay, punto=positions[ci];
  var calle=_streetRef({lat:punto.lat,lng:punto.lng,num:ci+1});
  const res=await _customDialog({message:'Nombre del cambio '+(ci+1)+(calle?'\n'+calle:'')+'\n\nEscriba el lugar como lo conoce la gente.',input:true,defaultValue:antes,okLabel:'Guardar',cancelLabel:'Cancelar',extraLabel:editMode?'Guardar y seguir':''});
  if(res===null) return;
  var seguir=!!(res&&res.extra), v=String(seguir?res.valor:res).trim();
  if(v!==antes){ // sin cambios no se escribe nada
    // Mientras se escribía pudo llegar otra ruta de la base: solo se guarda en el mismo punto.
    var q=positions[ci];
    if(dia!==currentDay||!q||q.lat!==punto.lat||q.lng!==punto.lng){ customAlert('El recorrido cambió mientras escribía. Abra el cambio otra vez.'); return; }
    pushMapHistory();
    var hora=_nomPartes(q.n).hora; // la hora oficial no se pierde al cambiar el nombre
    q.n=(v+(hora?' '+hora:'')).trim();
    q.lk = v ? true : false;
    infoWin.close();
    calc();
    if(typeof syncPositions==='function') syncPositions();
  }
  if(!seguir||!editMode||dia!==currentDay) return;
  // «Guardar y seguir»: pasa al que sigue sin nombre. Dejarlo vacío solo lo salta.
  var sig=_sinNombreSig(ci);
  if(sig<0){ customAlert('Todos los cambios ya tienen nombre.'); return; }
  openPointInfo(sig); renameChange(sig);
}

// Edit only the official-time parenthetical (e.g. "5:00 p.m.") embedded in a
// point's name, leaving the rest of the name intact. Works in both apps; in
// Nazareno it lets you add an official time to a point that didn't have one.
async function editHora(ci){
  if(ci<0||ci>=positions.length) return;
  var cur=positions[ci].n||'';
  var m=cur.match(/\(\s*(\d{1,2}:\d{2}[^)]*)\)/);
  var curTime=m?m[1].trim():'';
  var val=await customPrompt('Hora oficial de este punto (ej. 5:00 p.m.). Déjela vacía para quitarla:',curTime);
  if(val===null) return;
  pushMapHistory();
  var base=cur.replace(/\s*\(\s*\d{1,2}:\d{2}[^)]*\)\s*/g,' ').trim();
  val=val.trim();
  positions[ci].n = val ? (base ? base+' ('+val+')' : '('+val+')') : base;
  infoWin.close();
  calc();
  if(typeof syncPositions==='function') syncPositions();
}

// Open a point's info window. Used by the marker click and by the ◀/▶ buttons,
// so in edit mode you can step through points without closing/reopening each.
function openPointInfo(ci){
  var rutaPI=_verRuta();
  if(ci<0||ci>=rutaPI.length) return;
  // Editor: todo va en la hoja de abajo, que no tapa el punto.
  if(editMode&&!editingWomen){
    infoWin.close(); _edMover(null); window._edCi=ci; _edNavPon();
    if(gmap&&!window._gmapsStubbed){ if((gmap.getZoom()||0)<17) gmap.setZoom(17); gmap.panTo(_edCentro(rutaPI[ci])); } // de lejos no se distingue
    if(_svAbierta()) edCalleVer(); // viendo la calle, la foto pasa al mismo cambio
    return;
  }
  // Para la gente: la misma hoja de abajo, sin nada de editar.
  infoWin.close(); _sigueAndaPon(null);
  window._verCi=ci; window._verDia=currentDay; _edNavPon();
  if(gmap&&!window._gmapsStubbed){ if((gmap.getZoom()||0)<17) gmap.setZoom(17); gmap.panTo(_edCentro(rutaPI[ci])); }
  if(_svAbierta()) openStreetView(rutaPI[ci].lat,rutaPI[ci].lng);
}

// ---- Hoja de abajo para la gente: ◀ lugar ▶, calle, hora, cómo llegar y ver la calle ----
// Las flechas obedecen «Solo cargadas del grupo»: encendido, van de cargada en cargada del
// grupo; apagado, de cambio en cambio.
window._verCi=null;
function _verVecino(d){
  var chs=_vgL||changes, n=window._verCi+d, tot=_vgL?chs.length:_edTotal();
  if(!showAll||_vgL) while(n>=0&&n<tot&&!(chs[n]&&chs[n].mine)) n+=d;
  return (n>=0&&n<tot)?n:-1;
}
// Al elegir una cargada de la lista se enciende solo, y al cerrar la hoja vuelve a como estaba
// (si la persona toca el botón, queda como lo dejó).
window._soloLista=false;
function _soloDesdeLista(){ if(showAll&&!editMode&&!(isShared&&_spectatorMode)){ window._soloLista=true; _soloPon(true); } }
// Hojas de abajo achicadas: un solo renglón, para ver más mapa. Queda guardado en el teléfono.
var _hojaMini=(function(){ try{ return localStorage.getItem('hojaMini')==='1'; }catch(e){ return false; } })();
function _hojaMiniPon(b,boton){
  b.classList.toggle('mini',_hojaMini);
  var x=document.getElementById(boton); x.textContent=_hojaMini?'▴':'▾';
  x.setAttribute('aria-label',_hojaMini?'Ver todo':'Achicar'); x.setAttribute('aria-expanded',String(!_hojaMini));
}
function hojaMini(v){
  _hojaMini=(typeof v==='boolean')?v:!_hojaMini;
  try{ localStorage.setItem('hojaMini',_hojaMini?'1':'0'); }catch(e){}
  _edNavPon();
  var p=_verRuta()[window._verCi!==null?window._verCi:(+window._edCi||0)];
  if(p&&gmap&&!window._gmapsStubbed) gmap.panTo(_edCentro(p));
}
function verIr(d){ var n=_verVecino(d); if(n>=0) openPointInfo(n); }
function verCerrar(){ if(window._verCi===null) return; window._verCi=null; if(_svAbierta()) closeStreetView(); _edNavPon(); }
function verCalle(){ var p=_verRuta()[window._verCi]; if(_svAbierta()) closeStreetView(); else if(p) openStreetView(p.lat,p.lng); }
function verLlegar(){ var p=_verRuta()[window._verCi]; if(p) comoLlegar(p.lat,p.lng); }
function _verPon(){
  var b=document.getElementById('verNav'), ci=window._verCi, R=_verRuta(), chs=_vgL||changes;
  if(ci!==null&&(window._verDia!==currentDay||!R[ci]||(editMode&&!editingWomen))) ci=window._verCi=null;
  if(ci===null){ if(b) b.style.display='none'; document.body.classList.remove('viendo-punto'); if(window._soloLista){ window._soloLista=false; _soloPon(false); } if(!editMode) _edMarcaPon(null); return; }
  if(!b){
    b=document.createElement('div'); b.id='verNav'; b.className='ed-nav ver-nav';
    b.innerHTML='<div class="ver-top"><span id="verTag"></span><button type="button" id="verMini" class="ver-x" onclick="hojaMini()"></button><button type="button" class="ver-x" onclick="verCerrar()" aria-label="Cerrar">✕</button></div>'
      +'<div class="ed-fila"><button type="button" id="verAnt" class="ed-paso" onclick="verIr(-1)">◀</button>'
      +'<div class="ver-lugar" aria-live="polite"><div id="verNom"></div><div id="verCorto"></div><div id="verCalleTx"></div></div>'
      +'<button type="button" id="verSig" class="ed-paso" onclick="verIr(1)">▶</button></div>'
      +'<div class="ver-dato"><b id="verHora"></b><span id="verNum"></span></div>'
      +'<div class="ed-acc"><button type="button" onclick="verLlegar()">Cómo llegar</button><button type="button" id="verCalleB" onclick="verCalle()"></button>'
      +'<button type="button" id="verEd" class="ver-ed" onclick="editarCambio(window._verCi)">Editar este cambio</button></div>';
    document.querySelector('.map-wrap').appendChild(b);
  }
  var p=R[ci], ch=(chs&&chs[ci])||null, mia=!!(ch&&ch.mine)&&!(isShared&&_spectatorMode), $t=function(id,t){ document.getElementById(id).textContent=t; };
  var ref=(ch?_displayRef(ch.n||'',ch):(p.n||'')).replace(/\s*\(\s*\d{1,2}:\d{2}[^)]*\)\s*$/,'').trim(), m=ref.match(/^([^(]+?)\s*\((.*)\)$/);
  $t('verTag',mia?('Su cargada '+(myCarries.indexOf(ch)+1)+' de '+myCarries.length):(ch?'Grupo #'+ch.grp:''));
  if(_vgL&&ch){ var gs=_vgL.filter(function(x){return x.mine;}); $t('verTag','Grupo '+_vg.g+' · cargada '+(gs.indexOf(ch)+1)+' de '+gs.length+(ch.ahora?' · va cargando':ch.prox?' · la próxima':'')); }
  $t('verNom',m?m[1]:(ref||'Cambio #'+(ci+1)));
  $t('verCalleTx',m?m[2].replace(/\)\s*\(/g,' · '):'');
  $t('verHora',ch?'~'+_horaVer(ch):'');
  $t('verCorto',(ch?'~'+_horaVer(ch)+' · ':'')+(mia?'Cargada '+(myCarries.indexOf(ch)+1)+'/'+myCarries.length:'Cambio #'+(ch?ch.num:ci+1)));
  $t('verNum','Cambio #'+(ch?ch.num:ci+1)+(mia&&ch.santoColorIcon?' · 👑'+ch.santoColorIcon:''));
  $t('verCalleB',_svAbierta()?'Ver el mapa':'Ver la calle');
  document.getElementById('verEd').style.display=(isAdmin&&!isShared&&R===positions)?'':'none';
  [['verAnt',-1,'anterior'],['verSig',1,'siguiente']].forEach(function(x){ var e=document.getElementById(x[0]); e.disabled=_verVecino(x[1])<0; e.setAttribute('aria-label',((!showAll||_vgL)?'Cargada ':'Cambio ')+x[2]); });
  _hojaMiniPon(b,'verMini'); b.style.display=_hojaMini?'flex':'block';
  document.body.classList.add('viendo-punto'); document.body.classList.toggle('viendo-calle',_svAbierta());
  _edMarcaPon(p);
}

function editarCambio(ci){ infoWin.close(); if(!editMode) toggleEdit(); if(editMode) openPointInfo(ci); }

// ---- Editor: ir punto por punto, en orden ----
function _edTotal(){ try{ return _rutaLista(cfg()).length; }catch(e){ return positions.length; } }
// Hoja de abajo del editor: ◀ nombre ▶, dónde es, y lo que se puede hacer con ese cambio.
// Tocar el nombre lo cambia. Va pegada a la pantalla (no al mapa): cuando el letrero de
// arriba crece, el mapa baja y su borde queda detrás de las pestañas.
function _edNavPon(){
  try{
    var w=document.querySelector('.map-wrap'); if(!w) return;
    var b=document.getElementById('edNav');
    if(!b){
      if(!editMode){ _verPon(); return; }
      b=document.createElement('div'); b.id='edNav'; b.className='ed-nav';
      b.innerHTML='<div class="ed-ver">'
        +'<div class="ed-fila"><button type="button" class="ed-paso" onclick="edIr(-1)" aria-label="Cambio anterior">◀</button>'
        +'<button type="button" id="edNavNom" class="ed-nom" onclick="renameChange(window._edCi)"><span id="edNomTx"></span><span class="ed-lapiz" aria-hidden="true">✏️</span></button>'
        +'<button type="button" class="ed-paso" onclick="edIr(1)" aria-label="Cambio siguiente">▶</button><button type="button" id="edMini" class="ver-x" onclick="hojaMini()"></button></div>'
        +'<div id="edCalle" class="ed-calle"></div><div id="edNavNum" class="ed-num"></div>'
        +'<div class="ed-acc"><button type="button" onclick="moverPunto(window._edCi)">Mover punto</button>'
        +'<button type="button" id="edMasB" aria-expanded="false" aria-controls="edMas" onclick="edMas()">Más opciones</button></div>'
        +'<div id="edMas" class="ed-mas" hidden>'
        +'<button type="button" onclick="editHora(window._edCi)">Hora oficial</button>'
        +'<button type="button" id="edAgr" onclick="agregarDespues(window._edCi)">Agregar cambio</button>'
        +'<button type="button" onclick="edCalleVer()">Ver la calle</button>'
        +'<button type="button" onclick="edIrA()">Ir a otro cambio</button>'
        +'<button type="button" class="ed-borrar" onclick="deleteChange(window._edCi)">Eliminar cambio</button></div></div>'
        +'<div class="ed-moviendo"><div id="edMovTx"></div><button type="button" onclick="openPointInfo(window._edCi)">Cancelar</button></div>';
      w.appendChild(b);
    }
    var ver=editMode&&!editingWomen&&positions.length>0;
    b.style.display=ver?'block':'none'; _hojaMiniPon(b,'edMini');
    _verPon();
    if(!ver){ if(editMode) _edMarcaPon(null); return; }
    var tot=positions.length, ci=Math.max(0,Math.min(tot-1,+window._edCi||0));
    window._edCi=ci;
    var p=positions[ci], ch=(changes&&changes[ci])||null, mc={lat:p.lat,lng:p.lng,num:ci+1,lk:p.lk};
    var nom=_nomVisible(ci), calle=_streetRef(mc), of=_nomPartes(p.n).hora.replace(/[()]/g,'').trim();
    var nt=document.getElementById('edNomTx'), bn=document.getElementById('edNavNom');
    nt.textContent=nom||'Poner nombre'; bn.classList.toggle('vacio',!nom);
    bn.setAttribute('aria-label',(nom?'Cambiar nombre: '+nom:'Poner nombre'));
    document.getElementById('edCalle').textContent=calle||'';
    document.getElementById('edNavNum').textContent='Cambio '+(ci+1)+' de '+tot+(ch?' · Grupo '+ch.grp+(of&&_horario()?'':' · ~'+ch.time):'')+(of?' · Oficial '+of:'');
    document.getElementById('edAgr').style.display=(ci<tot-1)?'':'none';
    _edMarcaPon(p);
  }catch(e){ _logErr('edNav',e); }
}
function edMas(abrir){
  var m=document.getElementById('edMas'), b=document.getElementById('edMasB'); if(!m||!b) return;
  m.hidden=(typeof abrir==='boolean')?!abrir:!m.hidden;
  b.textContent=m.hidden?'Más opciones':'Menos opciones'; b.setAttribute('aria-expanded',m.hidden?'false':'true');
  var p=positions[+window._edCi||0]; if(p&&gmap) gmap.panTo(_edCentro(p));
}
function edCalleVer(){ var p=positions[+window._edCi||0]; if(p) openStreetView(p.lat,p.lng); }
// Aro amarillo en el cambio que se está editando.
var _edMarca=null;
function _edMarcaPon(p){
  if(!p||window._gmapsStubbed||!gmap){ if(_edMarca) _edMarca.setMap(null); return; }
  if(!_edMarca) _edMarca=new google.maps.Marker({clickable:false,zIndex:2,optimized:false,
    icon:{path:google.maps.SymbolPath.CIRCLE,scale:21,fillColor:'#fbbf24',fillOpacity:.35,strokeColor:'#fbbf24',strokeWeight:4}});
  _edMarca.setPosition({lat:p.lat,lng:p.lng});
  if(_edMarca.getMap()!==gmap) _edMarca.setMap(gmap);
}
// Centro del mapa para que ese punto quede a la vista, entre los botones de arriba y la hoja.
function _edCentro(p){
  try{
    var m=document.getElementById('map').getBoundingClientRect(), h=document.getElementById(window._verCi!==null?'verNav':'edNav').getBoundingClientRect(), t=window._verCi!==null?{}:document.getElementById('mapEditTools').getBoundingClientRect();
    if(!h.height) return {lat:p.lat,lng:p.lng};
    var arriba=Math.max(m.top,Math.min(t.bottom||m.top,h.top-90)), y=(arriba+h.top)/2, dy=(m.top+m.height/2)-y;
    var mpp=156543.03392*Math.cos(p.lat*Math.PI/180)/Math.pow(2,gmap.getZoom()||17);
    return {lat:p.lat-(dy*mpp)/111320,lng:p.lng};
  }catch(e){ return {lat:p.lat,lng:p.lng}; }
}
// Mientras se mueve un punto la hoja solo dice eso y deja cancelar. null: termina.
function _edMover(ci){
  var b=document.getElementById('edNav'), on=(ci!==null);
  if(b) b.classList.toggle('mueve',on);
  if(on){ document.getElementById('edMovTx').textContent='Arrastre el punto '+(ci+1)+' a su lugar'; if(_edMarca) _edMarca.setMap(null); return; }
  var hubo=false;
  allMarkers.forEach(function(m){ if(m._uno){ m._uno=false; m.setDraggable(!!dragMode); hubo=true; } });
  if(hubo) renderMarkers();
}
function edIr(d){
  var tot=_edTotal(); if(!tot) return;
  var ci=Math.max(0,Math.min(tot-1,(+window._edCi||0)+d));
  openPointInfo(ci);
}
async function edIrA(){
  var tot=_edTotal(); if(!tot) return;
  var v=await customPrompt('Número de cambio (1 a '+tot+'):',String((+window._edCi||0)+1));
  var n=parseInt(v,10);
  if(!(n>=1&&n<=tot)) return;
  openPointInfo(n-1);
}
// Agrega un cambio a media distancia entre ese punto y el que sigue (después se mueve a su lugar).
async function agregarDespues(ci){
  try{
    if(!editMode||editingWomen||ci<0||ci>=positions.length-1) return;
    var a=positions[ci], b=positions[ci+1], n0=positions.length;
    await insertAtPosition((a.lat+b.lat)/2,(a.lng+b.lng)/2,ci);
    if(positions.length===n0) return; // no se agregó (se canceló)
    setTimeout(function(){ if(editMode) openPointInfo(ci+1); },2700);
  }catch(e){ _logErr('agregarDespues',e); }
}
// Mueve solo ese punto: se arrastra a su lugar y al soltarlo queda guardado.
function moverPunto(ci){
  try{
    var mk=allMarkers[ci]; if(!mk||!editMode||editingWomen) return;
    infoWin.close(); if(_svAbierta()) closeStreetView(); // el punto se arrastra en el mapa
    allMarkers.forEach(function(m){ if(m._uno){ m._uno=false; m.setDraggable(false); } });
    mk._uno=true; mk.setMap(gmap); mk.setDraggable(true);
    renderMarkers();
    _edMover(ci);
    if(!mk._unoEsc){
      mk._unoEsc=true;
      mk.addListener('dragend',function(){ if(!mk._uno) return; mk._uno=false; mk.setDraggable(false); setTimeout(function(){ renderMarkers(); openPointInfo(ci); },150); });
    }
  }catch(e){ _logErr('moverPunto',e); }
}
function exportPoints(){
  // Generate JSON of current day's positions
  const day=dayNames[currentDay];
  const pts=positions.map((p,i)=>({n:p.n||'Punto '+(i+1),lat:Math.round(p.lat*10000000)/10000000,lng:Math.round(p.lng*10000000)/10000000}));
  const json=JSON.stringify(pts);
  
  // Also generate refs
  const wps=getWPs();
  const refs=wps.map(w=>({n:w.n,lat:Math.round(w.lat*10000000)/10000000,lng:Math.round(w.lng*10000000)/10000000}));
  
  const txt='📍 '+day+' ('+pts.length+' cambios, '+refs.length+' refs)\n\nPUNTOS:\n'+json+'\n\nREFS:\n'+JSON.stringify(refs);
  
  // Try share, fallback to clipboard
  if(navigator.share){
    navigator.share({title:day+' - Puntos exportados',text:txt}).catch(()=>{
      copyToClip(txt);
    });
  } else {
    copyToClip(txt);
  }
}

function copyToClip(txt){
  navigator.clipboard.writeText(txt).then(()=>{
    alert('✅ Copiado al portapapeles. Péguelo en WhatsApp y envíelo.');
  }).catch(()=>{
    // Fallback: show in modal so user can copy manually
    customPrompt('Copie este texto y envíelo por WhatsApp:',txt);
  });
}

// ========== MARKERS ==========
// Cada circulito del mapa es una imagen ya dibujada, con el número adentro. Como
// dibujo suelto (y el número como otra pieza) Google le hacía un lienzo propio a
// cada uno: con todo el recorrido a la vista el mapa movía más de 800 piezas en
// cada gesto y se trababa. Las imágenes iguales se dibujan una sola vez.
var _circCache={};
// La letra del mapa (Roboto negrita) la trae Google aparte y tarda un momento. Lo que se
// dibuje antes sale con la letra de reserva del teléfono: cuando llega la buena, esas
// imágenes se borran y se pintan otra vez, una sola vez. 0 sin pedir, 1 pedida, 2 lista.
var _letraMapa=0, _letraIntentos=0, _letraPendiente=false;
function _letraLista(){
  if(_letraMapa===2) return true;
  _letraPendiente=true;
  if(_letraMapa===0){ _letraMapa=1; _pedirLetra(); }
  return false;
}
function _pedirLetra(){
  // Si Google todavía no anunció su letra, se pregunta de nuevo al rato (hasta 8 veces).
  var otra=function(){ if(++_letraIntentos<8) setTimeout(_pedirLetra,1500); else _letraMapa=2; };
  try{
    document.fonts.load('700 13px Roboto','Aa1').then(function(caras){
      if(!caras||!caras.length){ otra(); return; }
      _letraMapa=2;
      if(_letraPendiente){ _letraPendiente=false; _repintarTextos(); }
    },otra);
  }catch(e){ _letraMapa=2; }
}
function _repintarTextos(){
  try{
    _circCache={}; _refNomCache={}; _wpSig='';
    allMarkers.forEach(function(mk){ mk._labeled=null; }); // obliga a renderMarkers a ponerles la imagen nueva
    if(!editingWomen) renderMarkers();
    renderWPmarkers();
  }catch(e){ _logErr('swallow',e); }
}
function _circLado(o){ return Math.ceil(o.r+o.sw/2+1)*2; } // lado de la imagen, en px de pantalla
function _circImg(o){
  // Con el mapa de relleno (antes de bajar el de Google) no hay nada que dibujar ni que guardar.
  if(window._gmapsStubbed) return {url:''};
  var k=[o.r,o.fill,o.op,o.stroke,o.sw,o.txt||'',o.tc||'',o.fs||0].join('|');
  if(_circCache[k]) return _circCache[k];
  if(o.txt) _letraLista();
  var t=_circLado(o);
  var esc=Math.min(3,Math.max(2,Math.ceil(window.devicePixelRatio||1))); // nítida en pantallas densas
  var c=document.createElement('canvas'); c.width=t*esc; c.height=t*esc;
  var x=c.getContext('2d'); x.scale(esc,esc);
  x.beginPath(); x.arc(t/2,t/2,o.r,0,Math.PI*2);
  x.globalAlpha=o.op; x.fillStyle=o.fill; x.fill();
  x.globalAlpha=1; x.lineWidth=o.sw; x.strokeStyle=o.stroke; x.stroke();
  if(o.txt){
    x.fillStyle=o.tc; x.font='bold '+o.fs+'px Roboto, Arial, sans-serif';
    x.textAlign='center'; x.textBaseline='middle'; x.fillText(o.txt,t/2,t/2+0.5);
  }
  return _circCache[k]={url:c.toDataURL('image/png'),scaledSize:new google.maps.Size(t,t),anchor:new google.maps.Point(t/2,t/2)};
}
// El espectador no tiene grupo: el mismo botón le dice «Ver un grupo» y él escoge cuál.
function _botonDelGrupo(){
  var b=$('bAll'); if(!b) return;
  var esp=isShared&&_spectatorMode;
  if(esp&&!showAll){ showAll=true; window._soloLista=false; }
  var on=esp?!!_vg:!showAll, sp=b.querySelector('span'), tx=!esp?'Solo cargadas del grupo':_vgTexto();
  if(sp&&sp.textContent!==tx) sp.textContent=tx;
  b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on));
  if(esp&&_vg) b.setAttribute('aria-label','Viendo el grupo '+_vg.g+'. Tocar para ver todos'); else b.removeAttribute('aria-label');
}

// ---- «Ver un grupo» (espectador) ----
// Escoge hombres o mujeres y un número: el mapa deja solo los puntos de ese grupo, con su hora,
// y resalta el próximo. Va aparte de `changes`, `cType` y `cG`: no toca «En vivo», las alertas
// ni el grupo guardado. Al cerrar la app se olvida: siempre se abre viendo todo.
function _verRuta(){ return _vg?_rutaLista({t:_vg.t}):_rutaLista(cfg()); }
function _vgCalcula(){
  if(!_vg){ _vgL=null; return; }
  var muj=_vg.t===27, R=_verRuta(), c=cfg(), tot=R.length, n=muj?getMujCount():getHomCount(), antes=_listaEsMuj, eff=0;
  var saca=muj?(daySacaMuj[currentDay]||defaultSacaM[currentDay]):(daySaca[currentDay]||defaultSacaH[currentDay]);
  if(_vg.g>n){ _vg=null; _vgL=null; return; }
  try{
    _listaEsMuj=(R!==positions); window._vgTipo=_vg.t; // las horas salen con la cuenta de ese tipo
    _vgL=R.map(function(p,i){
      var grp=muj?_grupoMujEn(i+1,saca):((saca-1+i)%n)+1;
      return {num:i+1,grp:grp,time:fmt(calcTime(i+1,tot,c)),lat:p.lat,lng:p.lng,n:p.n||'',lk:!!p.lk,mine:grp===_vg.g,w:R!==positions};
    });
  }finally{ _listaEsMuj=antes; window._vgTipo=0; }
  _vgMarca();
}
// Por dónde va: lo que ya cargó, lo que carga ahora y su próxima cargada.
function _vgMarca(){
  if(!_vgL) return '';
  var eff=isDayPast(currentDay)?_vgL.length+1:getEffCambio(_vg.t), falta=true, k='';
  if(eff>=_vgL.length) eff=_vgL.length+1; // ya asentó
  _vgL.forEach(function(x){ if(!x.mine) return;
    x.ya=x.num<eff; x.ahora=eff>0&&x.num===eff; x.prox=!x.ya&&!x.ahora&&falta; if(x.prox) falta=false; k+=x.num+(x.ya?'y':x.ahora?'a':x.prox?'p':'-')+x.time; });
  return currentDay+'|'+_vg.t+'|'+_vg.g+'|'+k;
}
function _vgQuitaPuntos(){ _vgM.forEach(function(m){ m.setMap(null); }); _vgM=[]; window._vgFirma=''; }
function _vgPinta(){
  if(!_vgL){ if(_vgM.length) _vgQuitaPuntos(); return false; }
  if(window._gmapsStubbed||!gmap) return true;
  allMarkers.forEach(function(m){ if(m.getMap()) m.setMap(null); });
  var k=_vgMarca(); if(k===window._vgFirma) return true;
  _vgQuitaPuntos(); window._vgFirma=k;
  _vgL.forEach(function(x,i){
    if(!x.mine) return;
    var fuerte=x.prox||x.ahora, mk=new google.maps.Marker({position:{lat:x.lat,lng:x.lng},map:gmap,icon:_vgImg(x.ahora?'Ahora':x.time,fuerte,x.ya),zIndex:(fuerte?6000:x.ya?4000:5000)+i,title:'Grupo '+_vg.g+' · '+x.time});
    mk.addListener('click',function(){ if(!isZoom()) openPointInfo(i); });
    _vgM.push(mk);
  });
  return true;
}
// La hora en una pastilla con su punta sobre el lugar. Dorada (o lila en Nazareno) = la próxima.
function _vgImg(txt,fuerte,ya){
  var k='vg|'+txt+'|'+fuerte+'|'+ya; if(_circCache[k]) return _circCache[k];
  _letraLista();
  var fs=fuerte?16:14, h=fuerte?32:28, c=document.createElement('canvas'), x=c.getContext('2d'), f='bold '+fs+'px Roboto, Arial, sans-serif';
  x.font=f; var w=Math.ceil(x.measureText(txt).width)+20, H=h+8, esc=Math.min(3,Math.max(2,Math.ceil(window.devicePixelRatio||1)));
  c.width=(w+4)*esc; c.height=(H+4)*esc; x.scale(esc,esc); x.translate(2,2);
  var r=h/2, m=w/2; x.beginPath(); x.moveTo(r,0); x.arcTo(w,0,w,h,r); x.arcTo(w,h,0,h,r); x.lineTo(m+7,h); x.lineTo(m,H); x.lineTo(m-7,h); x.arcTo(0,h,0,0,r); x.arcTo(0,0,w,0,r); x.closePath();
  x.fillStyle=fuerte?(isSEMode?'#e0c58a':'#c084fc'):ya?'#8a8a8a':'#1a1a1a'; x.fill(); x.lineWidth=2; x.strokeStyle='#fff'; x.stroke();
  x.fillStyle=fuerte?'#111':'#fff'; x.font=f; x.textAlign='center'; x.textBaseline='middle'; x.fillText(txt,m,h/2+0.5);
  return _circCache[k]={url:c.toDataURL('image/png'),scaledSize:new google.maps.Size(w+4,H+4),anchor:new google.maps.Point((w+4)/2,H+2)};
}
function vgPon(v){
  verCerrar(); if(typeof infoWin!=='undefined'&&infoWin&&infoWin.close) infoWin.close(); _sigueAndaPon(null);
  _vg=v; _vgCalcula(); renderMarkers(); renderLive();
  if(_vgL) try{ fitBounds(); }catch(e){ _logErr('vgPon',e); }
}
// Desde la lista: abre ese punto en el mapa sin quitar el grupo.
function vgIr(i){
  if(!_vgL||!_vgL[i]) return;
  if(_mapPend(function(){ vgIr(i); })) return;
  showView(0); _fitPend=false; setTimeout(function(){ if(_vgL) openPointInfo(i); },300);
}
function _vgTexto(){ return _vg?('Grupo '+_vg.g+' · '+(_vg.t===27?'Mujeres':'Hombres')+' ✕'):'Ver un grupo'; }
var _vgTipoSel=21;
function vgAbrir(tipo){
  var ov=document.getElementById('vgOverlay'), ult={}; try{ ult=JSON.parse(localStorage.getItem('verGrupo')||'{}'); }catch(e){}
  if(!ov){
    ov=document.createElement('div'); ov.id='vgOverlay'; ov.className='mm-overlay';
    ov.onclick=function(e){ if(e.target===ov) vgCerrar(); };
    document.body.appendChild(ov);
  }
  _vgTipoSel=tipo||ult.t||21;
  var n=_vgTipoSel===27?getMujCount():getHomCount(), h='';
  for(var i=1;i<=n;i++) h+='<button type="button" class="gg-btn'+(ult.g===i&&ult.t===_vgTipoSel?' last':'')+'" onclick="vgElige('+i+')" aria-label="Grupo '+i+'">'+i+'</button>';
  ov.innerHTML='<div class="mm-sheet vg-sheet" role="dialog" aria-label="Ver un grupo"><div class="mm-handle"></div>'
    +'<div class="vg-tit">¿Qué grupo quiere ver?</div>'
    +'<div class="seg"><button type="button" onclick="vgAbrir(21)"'+(_vgTipoSel===21?' class="on"':'')+'>Hombres</button><button type="button" onclick="vgAbrir(27)"'+(_vgTipoSel===27?' class="on"':'')+'>Mujeres</button></div>'
    +'<div class="vg-grid">'+h+'</div></div>';
  ov.style.display='flex';
}
function vgCerrar(){ var ov=document.getElementById('vgOverlay'); if(ov) ov.style.display='none'; }
function vgElige(g){
  try{ localStorage.setItem('verGrupo',JSON.stringify({t:_vgTipoSel,g:g})); }catch(e){}
  vgCerrar(); vgPon({t:_vgTipoSel,g:g});
}
function renderMarkers() {
  _botonDelGrupo();
  if(window._mapsGap) return;
  if(_vgPinta()) return;
  const zoom=gmap?gmap.getZoom():15;
  // Mobile gets tighter rules: hide other-group markers until zoom 16,
  // and labels appear at zoom 17 instead of 16. Desktop has plenty of
  // CPU headroom and keeps the original behaviour.
  const showOthersZoomThreshold = _MOBILE ? 16 : 15;
  const showLabelsZoomThreshold = _MOBILE ? 17 : 16;
  const showOthers=showAll&&(zoom>=showOthersZoomThreshold||editMode);
  const bounds=gmap?gmap.getBounds():null;
  // At low zoom we show small unlabeled dots so Google Maps can keep all
  // markers in its optimized canvas (labels force per-marker DOM nodes,
  // killing fluidity on phones with 100+ groups in view at once).
  const showLabels=zoom>=showLabelsZoomThreshold;
  // Buffer the viewport so markers near the edge don't pop in/out as you
  // pan. Mobile uses a smaller buffer (10%) to keep fewer markers in
  // memory; desktop a generous 25%.
  var paddedBounds=null;
  if(bounds){
    var pad = _MOBILE ? 0.10 : 0.25;
    var ne=bounds.getNorthEast(), sw=bounds.getSouthWest();
    var latPad=(ne.lat()-sw.lat())*pad, lngPad=(ne.lng()-sw.lng())*pad;
    paddedBounds=new google.maps.LatLngBounds(
      new google.maps.LatLng(sw.lat()-latPad, sw.lng()-lngPad),
      new google.maps.LatLng(ne.lat()+latPad, ne.lng()+lngPad)
    );
  }

  // Recreate if changes count changed
  // También cuando la lista cambió de ruta (Nazareno ↔ Virgen): otros lugares.
  if(allMarkers.length>0&&(allMarkers.length!==changes.length||window._marcRehacer)){
    allMarkers.forEach(function(m){m.setMap(null);});
    allMarkers=[];
  }
  window._marcRehacer=false;

  // Helper: build the icon descriptor for a marker given its state and zoom.
  // grp: número que va adentro (solo si labeled). big: tamaño para arrastrar (edición).
  function _iconFor(m, fc, labeled, grp, big){
    if(labeled||big){
      return _circImg({r:big?(m?20:14):(m?14:10),fill:fc,op:m?1:.85,stroke:m?'#fff':'#1a1a2e',sw:m?2:1.5,
        txt:labeled?String(grp):'',tc:m?'#111':'#fff',fs:m?13:11});
    }
    // Compact dots for the unlabeled (zoom <16) view
    return _circImg({r:m?9:6,fill:fc,op:m?1:.7,stroke:m?'#fff':'#1a1a2e',sw:m?1.5:0.8});
  }

  // First time: create all markers (without labels — we apply them below
  // based on the current zoom).
  if(allMarkers.length===0&&changes.length>0){
    changes.forEach(function(ch,ci){
      var m=ch.mine;
      var fc=m?(isSEMode?'#b49963':'#c084fc'):'#5599ff';
      if(m){var mc2=myCarries.find(function(x){return x.num===ch.num});if(mc2&&mc2.colorHex) fc=mc2.colorHex;}
      var mk=new google.maps.Marker({
        position:{lat:ch.lat,lng:ch.lng},map:null,
        icon:_iconFor(m, fc, showLabels, ch.grp),
        // +ci: donde el recorrido pasa dos veces por la misma esquina queda arriba,
        // siempre, el cambio más nuevo (pintados juntos, el orden ya no sale solo).
        zIndex:(m?3000:100)+ci, draggable:false,
        optimized:true, clickable:true
      });
      mk._isMine=m;mk._ci=ci;mk._ch=ch;mk._fc=fc;mk._labeled=showLabels;
      // Click handler
      (function(mk2,ch2,ci2,m2){
        mk2.addListener('click',function(){
          if(isZoom())return;
          openPointInfo(ci2);
        });
        mk2.addListener('dragstart',function(){ pushMapHistory(); });
        mk2.addListener('drag',function(){
          var p=mk2.getPosition();
          positions[ci2]={lat:p.lat(),lng:p.lng(),n:positions[ci2].n||'',lk:positions[ci2].lk};
          if(routeLine) routeLine.setPath(positions.map(function(pt){return{lat:pt.lat,lng:pt.lng};}));
          if(routeClickLine) routeClickLine.setPath(positions.map(function(pt){return{lat:pt.lat,lng:pt.lng};}));
        });
        mk2.addListener('dragend',function(){
          var p=mk2.getPosition();
          positions[ci2]={lat:p.lat(),lng:p.lng(),n:positions[ci2].n||'',lk:positions[ci2].lk};
          drawRouteLine();calc();
          if(typeof syncPositions==='function') syncPositions();
        });
      })(mk,ch,ci,m);
      allMarkers.push(mk);
    });
  }

  // Apply zoom-dependent style + visibility in a single pass
  for(var mi=0;mi<allMarkers.length;mi++){
    var mk=allMarkers[mi];
    var visible=true;
    if(!showGroupsLayer) visible=false;
    if(!mk._isMine&&!showOthers) visible=false;
    if(paddedBounds&&!paddedBounds.contains(mk.getPosition())) visible=false;
    // Change the image only when the zoom mode actually changes — avoids
    // the per-marker repaint cost of setIcon during pan.
    if(mk._labeled !== showLabels){
      mk._labeled = showLabels;
      mk.setIcon(_iconFor(mk._isMine, mk._fc, showLabels, mk._ch.grp));
    }
    // Avoid redundant setMap calls — they trigger unnecessary repaints.
    var current = mk.getMap();
    if(visible && !current) mk.setMap(gmap);
    else if(!visible && current) mk.setMap(null);
    // Update draggable for edit mode
    if(mk._uno&&editMode){
      // «Mover punto»: solo este se arrastra, y se ve grande aunque esté fuera de la capa.
      if(!mk.getMap()) mk.setMap(gmap);
      if(!mk._unoIc){ mk._unoIc=true; mk.setIcon(_iconFor(mk._isMine, mk._fc, true, mk._ch.grp, true)); }
    } else if(mk._unoIc){
      mk._unoIc=false; mk._uno=false; mk.setDraggable(false);
      mk.setIcon(_iconFor(mk._isMine, mk._fc, showLabels, mk._ch.grp));
    } else if(dragMode&&editMode&&mk.getDraggable()!==true){
      mk.setDraggable(true);
      mk.setIcon(_iconFor(mk._isMine, mk._fc, showLabels, mk._ch.grp, true));
    } else if(!dragMode&&mk.getDraggable()===true){
      mk.setDraggable(false);
      mk.setIcon(_iconFor(mk._isMine, mk._fc, showLabels, mk._ch.grp));
    }
  }
}

// ========== DELETE CHANGE ==========
async function deleteChange(ci) {
  if(ci<0||ci>=positions.length) return;
  var okD=false;
  try{ okD=await customConfirm('¿Borrar el cambio #'+(ci+1)+'?\n\nSe corre el grupo de todos los cambios que siguen, en todos los teléfonos.'); }catch(eD){_logErr('confirmBorrar',eD);}
  if(!okD) return;
  _logAdmin('Mapa: borró el cambio #'+(ci+1));
  pushMapHistory();
  const removed = positions[ci];
  positions.splice(ci, 1);
  infoWin.close();
  drawRouteLine();
  calc();
  if(typeof syncPositions==='function') syncPositions();
}

// ========== TABLE ==========
// Serialize a route point, carrying the per-point name lock (lk) when set so it
// survives Firebase/localStorage/history round-trips.
function _serPt(p){ var o={lat:p.lat,lng:p.lng,n:p.n||''}; if(p.lk) o.lk=true; return o; }

function autoCarryName(mc){
  // Cambio de la ruta propia de la Virgen: el «Regreso» es su último cambio y sus cortesías
  // son las del «Cambio (M)» del panel, no las del Nazareno.
  var esW=!!(mc&&mc.w&&positionsW.length>=2);
  var total=esW?positionsW.length:positions.length;
  if(!total) return '';
  var idx=(mc.num||1)-1;
  // Semantic labels — first/last carry of the day + Viernes cortesías
  if(idx===0) return 'Salida';
  if(idx===total-1) return 'Regreso';
  // Con la lista de la Virgen en pantalla, un cambio de Jesús (su tarjeta «Va por») usa el suyo.
  var cortN=esW?VIER_CORTESIAS_CHANGE_M:(_listaEsMuj?VIER_CORTESIAS_CHANGE:getCortesiasChange());
  if(currentDay===3 && (mc.num||idx+1)===cortN) return 'Cortesías';
  // Look at the two nearest waypoints
  var wps=getActiveRefs();
  if(!wps.length) return '';
  // Las que solo describen una casa (REF_DESCRIPTIVAS) no orientan de lejos; y el mismo lugar no va dos veces.
  var vistos={}, ranked=wps.map(function(w){return {n:w.n,d:hd(mc,w)};}).sort(function(a,b){return a.d-b.d;}).filter(function(w){
    var k=String(w.n||'').toLowerCase().replace(/ (de|del|la|el) /g,' ');
    if(!k||vistos[k]||_nombreSuelto(w.n)||(typeof REF_DESCRIPTIVAS!=='undefined'&&REF_DESCRIPTIVAS.indexOf(w.n)>=0)) return false;
    return (vistos[k]=true);
  });
  var a=ranked[0], b=ranked[1];
  if(!a) return '';
  if(a.d<25) return a.n;                                 // basically on top of it
  if(b && b.d<100 && b.d < a.d*2.5) return 'Entre '+a.n+(/^h?[ií](?![aeou])/i.test(b.n)?' e ':' y ')+b.n;  // sandwich
  if(a.d<80) return a.n;                                  // close enough to assume
  if(a.d<200) return 'Cerca de '+a.n;                     // far but identifiable
  return '';                                              // nothing useful nearby
}

function getCarryRef(mc){
  var cc=cfg();
  return _displayRef(mc.n||'', mc);
}

// Referencia por calles del cambio (tabla CALLES_REF de routes-data.js): «Av. Rafael
// Campo y 4.ª Calle». Se busca por el número del cambio y se comprueba con la
// coordenada; si el punto se movió, se toma el más cercano a menos de 12 m.
function _streetRef(mc){
  try{
    var L=(typeof CALLES_REF!=='undefined'&&CALLES_REF)?CALLES_REF[currentDay]:null;
    if(!L||!mc||typeof mc.lat!=='number') return '';
    var i=(mc.num||0)-1;
    if(L[i]&&hd(mc,{lat:L[i][0],lng:L[i][1]})<8) return L[i][2]||'';
    var best='',bd=12;
    for(var k=0;k<L.length;k++){ if(!L[k][2]) continue; var d=hd(mc,{lat:L[k][0],lng:L[k][1]}); if(d<bd){bd=d;best=L[k][2];} }
    // Tramo propio de la Virgen: si la tabla de ese día no tiene esa calle, se toma de la de
    // otro día que sí pasa por ese punto.
    if(!best&&mc.w){
      for(var dd in CALLES_REF){
        var L2=CALLES_REF[dd]; if(!L2||L2===L||!L2.length) continue;
        for(var k2=0;k2<L2.length;k2++){ if(!L2[k2]||!L2[k2][2]) continue; var d2=hd(mc,{lat:L2[k2][0],lng:L2[k2][1]}); if(d2<bd){bd=d2;best=L2[k2][2];} }
      }
    }
    return best;
  }catch(e){ return ''; }
}

// Junta la calle con la referencia: el lugar va arriba y la calle entre paréntesis, también en
// «Entre A y B» y «Cerca de A». Sin principal: «calle (referencia)». Salida, Regreso y Cortesías no cambian.
// principal: el nombre va arriba y la calle entre paréntesis («Banco Agrícola (Av. Morazán…)»).
function _withStreet(name, mc, principal){
  name = name ? String(name).trim() : '';
  if(/^(Salida|Regreso|Cortesías)$/.test(name)) return name;
  var st=_streetRef(mc);
  if(!st) return name;
  if(!name) return st;
  if(principal){
    if(st.toLowerCase().indexOf(name.toLowerCase())===0) return st; // el nombre ya es la calle
    return name.replace(/\s*\(([^)]*)\)/g, ', $1')+' ('+st+')';
  }
  return st+' ('+name.replace(/\s*\(([^)]*)\)/g, ', $1')+')';
}

// Lo mismo, en dos renglones para las tarjetas: la calle arriba y lo que va
// entre paréntesis (referencia, hora oficial) abajo, más pequeño.
function _refHtml(s){
  s = s ? String(s).trim() : '';
  var m=s.match(/^([^(]+?)\s*\((.*)\)$/);
  if(!s) return '';
  var main=m?m[1]:s;
  var h='<span class="ref-st'+(main.length>22?' ref-long':'')+'">'+_escapeHtml(main)+'</span>';
  if(m) h+='<span class="ref-lm">'+_escapeHtml(m[2].replace(/\)\s*\(/g,' · '))+'</span>';
  return h;
}

// ¿El nombre no dice qué lugar es? («Poste», «Esquina», «Cruz calle», «Mitad poste»,
// «Punto 5»…). En esos la calle orienta mejor y sigue yendo arriba.
var _PAL_SUELTAS=/^(ultim[ao]|y|a|la|el|en|de|del|entre|calles?|mitad|postes?|esquina|giro|cruza?|salidas?|sale|salen|primera?|segund[ao]|entrada|entra|interseccion|ida|regreso|levanta|saca|cargada|punto|grupo|referencia|[0-9]+)$/;
function _nombreSuelto(s){
  var t=String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(Boolean);
  return t.every(function(p){ return _PAL_SUELTAS.test(p); });
}
// Nombre de la referencia que está en el punto (a 25 m o menos). Las que solo describen
// una casa («Casa celeste con gradas», REF_DESCRIPTIVAS) no cuentan como nombre.
function _refEnElPunto(mc){
  var mejor='', bd=25, R=getActiveRefs();
  for(var i=0;i<R.length;i++){
    var w=R[i]; if(!w||!w.n||_nombreSuelto(w.n)) continue;
    if(typeof REF_DESCRIPTIVAS!=='undefined'&&REF_DESCRIPTIVAS.indexOf(w.n)>=0) continue;
    var d=hd(mc,w); if(d<bd){ bd=d; mejor=w.n; }
  }
  return mejor;
}

// Decide what to show as a point's reference. El NOMBRE manda: primero el que puso un
// editor (mc.lk), luego el que trae el punto y luego el de la referencia que está ahí
// mismo; la calle va debajo. Sin nombre de verdad, la calle va arriba y se usa el
// automático (autoCarryName). The Santo Entierro "(5:00 p.m.)" official
// time is always preserved.
function _displayRef(raw, mc){
  raw = raw ? String(raw).trim() : '';
  // Find the parenthetical that looks like an official time. Scan ALL parens,
  // not just the first, so "Catedral (norte) (5:00 p.m.)" still keeps the time.
  var timePart='';
  var timeMatch = raw.match(/\(\s*\d{1,2}:\d{2}[^)]*\)/);
  // Con el horario de la hermandad la hora ya sale aparte: aquí se repetiría.
  if(timeMatch&&!_horario()) timePart = '('+timeMatch[0].slice(1,-1).trim().replace(/\s+/g,' ')+')';
  // Drop the time paren first, then any remaining parens for the base lookup,
  // then strip the "Grupo N - " placeholder prefix.
  var withoutTime = timeMatch ? raw.replace(timeMatch[0],'').trim() : raw;
  var base = withoutTime.replace(/\([^)]*\)/g,'').replace(/^\s*(grupo|punto)\s*#?\s*\d+\s*[-–—:]?\s*/i,'').trim();
  if(!base){
    // Fall back to the first non-time parenthetical content if the bare text was empty.
    var pmFallback = withoutTime.match(/\(([^)]*)\)/);
    if(pmFallback) base = pmFallback[1].trim();
  }
  var isPlaceholder = !base || /^(grupo|punto)\s*#?\s*\d+$/i.test(base);
  var withTime=function(s,principal){ return (_withStreet(s, mc, principal) + (timePart?(' '+timePart):'')).trim(); };
  // Locked: keep the manually-chosen name.
  if(mc && mc.lk && !isPlaceholder) return withTime(base,true);
  // Automatic name wins when we have a confident one.
  var auto = autoCarryName(mc);
  if(/^(Salida|Regreso|Cortesías)$/.test(auto)) return withTime(auto);
  if(!isPlaceholder && !_nombreSuelto(base)) return withTime(base,true);
  var ahi=_refEnElPunto(mc);
  if(ahi) return withTime(ahi,true);
  if(auto) return withTime(auto,true);
  // No confident automatic name: placeholders fall back to nearest ref, real
  // (unlocked) embedded names are kept.
  if(isPlaceholder) return withTime(_streetRef(mc) ? '' : (nearWP(mc) || ''));
  return withTime(base);
}

function renderTable() {
  let h='<div class="th"><span>#</span><span>Ubicación / Referencia</span><span style="text-align:right">Hora</span></div>';
  myCarries.forEach((mc,i)=>{
    const ref=_refHtml(getCarryRef(mc))||('Grupo '+mc.grp);
    const label=_escapeHtml(mc.carryLabel||'');
    h+='<div class="tr" onclick="zoomTo('+i+')"><span class="rn">'+mc.ci+'</span><div><div style="font-weight:600">'+ref+'</div><div class="rs">Cambio #'+mc.num+(label?' · '+label:'')+'</div></div><div class="rt">'+_escapeHtml(mc.time)+'</div></div>';
  });
  $('tbl').innerHTML=h;
}

// ========== EN VIVO ==========
// Store: {dayNum: {ci: timestamp_ms, ...}}
let carryTimes = {};
const COMP_KEY = 'ssLive_v2';

function loadCompleted(){
  try{
    const raw=localStorage.getItem(COMP_KEY);
    if(raw) carryTimes=JSON.parse(raw);
  }catch(e){_logErr("swallow",e);}
}
function saveCompleted(){
  try{localStorage.setItem(COMP_KEY,JSON.stringify(carryTimes));}catch(e){_logErr("swallow",e);}
}
loadCompleted();

// Solo cuentan las horas anotadas en la fecha de esa procesión (desde un día
// antes hasta dos días después, por si termina de madrugada). Lo anotado en otra
// fecha —pruebas, el año pasado— se borra solo. No corre hasta que initMap deja
// puestas las fechas de este año, para no borrar con fechas viejas.
function _dropOldCarryTimes(){
  if(!window._datesReady) return;
  var cambio=false;
  try{
    Object.keys(carryTimes).forEach(function(day){
      var dt=carryTimes[day];
      if(!dt||typeof dt!=='object'){ delete carryTimes[day]; cambio=true; return; }
      var ds=dayDates[+day], d0=ds?new Date(ds+'T00:00:00').getTime():NaN;
      if(isNaN(d0)) return;
      Object.keys(dt).forEach(function(ci){
        var v=dt[ci], t=(v&&typeof v==='object')?v.t:v;
        if(!(t>=d0-86400000&&t<=d0+2*86400000)){ delete dt[ci]; cambio=true; }
      });
    });
  }catch(e){_logErr('dropOldCarryTimes',e);}
  if(cambio) saveCompleted();
}

function getDayTimes(){
  if(!carryTimes[currentDay]) carryTimes[currentDay]={};
  return carryTimes[currentDay];
}
function getEntry(ci){
  const v=getDayTimes()[String(ci)];
  if(!v) return null;
  // Support old format (just number) and new {t,manual}
  if(typeof v==='number') return {t:v,manual:false};
  return v;
}
function isDone(ci){return getDayTimes().hasOwnProperty(String(ci));}
function doneCount(){return Object.keys(getDayTimes()).length;}

function markDone(ci){
  getDayTimes()[String(ci)]={t:Date.now(),manual:false};
  saveCompleted();
  renderLive();
  calc();
}

function markDoneWithTime(ci){
  const panel=$('livePanel');
  const existing=document.getElementById('timePicker');
  if(existing) existing.remove();

  let hOpts='';
  for(let h=1;h<=12;h++) hOpts+='<option value="'+h+'">'+h+'</option>';
  let mOpts='';
  for(let m=0;m<60;m+=5) mOpts+='<option value="'+m+'">'+String(m).padStart(2,'0')+'</option>';

  // Ventana aparte (no dentro de la lista): la lista se vuelve a dibujar cada
  // rato y se llevaba el selector a medio escoger.
  const div=document.createElement('div');
  div.id='timePicker';
  div.className='dlg-overlay';
  div.onclick=function(e){ if(e.target===div) div.remove(); };
  div.innerHTML='<div class="dlg"><div class="tp-title">¿A qué hora cargó la #'+ci+'?</div>'
    +'<div class="tp-row">'
    +'<select id="tpH" class="input" aria-label="Hora">'+hOpts+'</select>'
    +'<span>:</span>'
    +'<select id="tpM" class="input" aria-label="Minutos">'+mOpts+'</select>'
    +'<select id="tpAP" class="input" aria-label="AM o PM"><option>AM</option><option>PM</option></select>'
    +'</div>'
    +'<div class="dlg-actions">'
    +'<button class="btn-ghost" onclick="document.getElementById(\'timePicker\').remove()">Cancelar</button>'
    +'<button class="btn-primary" onclick="confirmTimePick('+ci+')">'+seCheck()+'Confirmar</button>'
    +'</div></div>';

  // Pre-select the PROJECTED time of this carry
  const mc=myCarries.find(x=>x.ci===ci);
  if(mc){
    const est=getEstimate(mc);
    const tp=est.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if(tp){
      let eh=parseInt(tp[1]), em=parseInt(tp[2]);
      const epm=tp[3].toUpperCase()==='PM';
      div.querySelector('#tpAP').selectedIndex=epm?1:0;
      div.querySelector('#tpH').value=eh;
      div.querySelector('#tpM').value=Math.floor(em/5)*5;
    }
  }

  document.body.appendChild(div);
}

function confirmTimePick(ci){
  let h=parseInt($('tpH').value);
  const m=parseInt($('tpM').value);
  const ap=$('tpAP').value;
  if(ap==='PM'&&h<12) h+=12;
  if(ap==='AM'&&h===12) h=0;
  // Resolve to a real Date that handles past-midnight procession days
  const recordedAt = _resolveTimeOfDay(h, m, 'past');
  getDayTimes()[String(ci)]={t:recordedAt.getTime(),manual:true};
  saveCompleted();
  const tp=document.getElementById('timePicker'); if(tp) tp.remove();
  renderLive();
  calc();
}

function undoLast(){
  const dt=getDayTimes();
  const keys=Object.keys(dt);
  if(keys.length===0) return;
  // Sort by timestamp descending, remove most recent
  keys.sort((a,b)=>{
    const ta=typeof dt[a]==='object'?dt[a].t:dt[a];
    const tb=typeof dt[b]==='object'?dt[b].t:dt[b];
    return tb-ta;
  });
  delete dt[keys[0]];
  saveCompleted();
  renderLive();
  calc();
}

async function resetLive(){
  if(!await customConfirm('¿Borrar las horas anotadas de '+dayNames[currentDay]+'?')) return;
  carryTimes[currentDay]={};
  saveCompleted();
  renderLive();
  calc();
}

// Calculate real average min/change, ignoring outliers
function getRealAvg(){
  const entries=[];
  myCarries.forEach(mc=>{
    const e=getEntry(mc.ci);
    if(e) entries.push({ci:mc.ci, num:mc.num, t:e.t});
  });
  if(entries.length<2) return null;
  entries.sort((a,b)=>a.num-b.num);
  
  // Calculate per-segment rates
  const rates=[];
  for(let i=1;i<entries.length;i++){
    const diffMin=(entries[i].t-entries[i-1].t)/60000;
    const diffChanges=entries[i].num-entries[i-1].num;
    if(diffMin>0&&diffChanges>0) rates.push(diffMin/diffChanges);
  }
  if(rates.length===0) return null;
  
  // Find median
  const sorted=[...rates].sort((a,b)=>a-b);
  const median=sorted[Math.floor(sorted.length/2)];
  
  // Keep only rates within 2x of median (ignore extreme outliers)
  const filtered=rates.filter(r=>r>=median*0.3&&r<=median*2.5);
  if(filtered.length===0) return median;
  
  return filtered.reduce((a,b)=>a+b,0)/filtered.length;
}

// Get last recorded time and project forward
function getEstimate(mc){
  var avg=getRealAvg()||(+$('cMn').value||6);
  // Live anchor — when the procession's live cambio is fresh (updated in the
  // last 30 min), project the estimate from "right now we are at cambio X"
  // instead of from a possibly stale registered carry or the original
  // schedule. This keeps the next-cargada time realistic when the procession
  // is running ahead of or behind the original schedule.
  var liveFresh=window.liveGrupoData&&liveGrupoData.cambio>0&&liveGrupoData.t
                &&(_tiempoProc()-liveGrupoData.t<30*60*1000); // en pausa el dato sigue valiendo
  var recorded=myCarries.filter(x=>isDone(x.ci)).map(x=>({num:x.num,t:getEntry(x.ci).t})).sort((a,b)=>b.num-a.num);
  if(liveFresh && (!recorded.length || liveGrupoData.cambio>=recorded[0].num)){
    // Las cargadas de las mujeres se cuentan por donde va la Virgen; el Viernes cuenta la pausa.
    var esM=cfg().t===27, dM=esM?_virgenDesf():0;
    if((esM?_jDeV(mc.num,dM):mc.num)<=liveGrupoData.cambio) return fmtClock(Date.now());
    if(esM&&_vProp()) avg=+$('cMn').value||6; // el ritmo de ella en el tramo aparte no es el de Jesús
    var faltaE=(esM?_minDeV(mc.num,avg,dM):_minDeCambio(mc.num,avg))-_minDeCambio(liveGrupoData.cambio,avg);
    return fmtClock(Date.now()+Math.max(0,faltaE)*60000);
  }
  // Last registered carry projection
  if(recorded.length>0&&avg){
    var last=recorded[0];
    if(mc.num<=last.num) return fmtClock(last.t);
    return fmtClock(last.t+(_horario()?_minDeCambio(mc.num,avg)-_minDeCambio(last.num,avg):(mc.num-last.num)*avg)*60000);
  }
  // GPS rhythm derived from departure
  if(window._lastRealGPS&&(Date.now()-window._lastRealGPS<GPS_TIMEOUT)&&window._realRhythm>0){
    var cc=cfg();
    var dateStr=dayDates[currentDay]||localDateStr(new Date());
    var departMs=new Date(dateStr+'T'+String(cc.h).padStart(2,'0')+':'+String(cc.hm||0).padStart(2,'0')+':00').getTime();
    if(Date.now()>departMs){
      return fmtClock(departMs+(_horario()?_minDeCambio(mc.num,6):(mc.num-1)*window._realRhythm)*60000);
    }
  }
  // Default: scheduled time (departure + num × mn)
  return mc.time;
}

function parseTimeToMs(timeStr){
  const tp=timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if(!tp) return null;
  let h=parseInt(tp[1]),m=parseInt(tp[2]);
  if(tp[3].toUpperCase()==='PM'&&h<12)h+=12;
  if(tp[3].toUpperCase()==='AM'&&h===12)h=0;
  // Treat parsed times as "past" by default (recorded events). Callers
  // that need future-tense parsing should resolve manually.
  return _resolveTimeOfDay(h, m, 'past').getTime();
}

function fmtClock(ts){
  const d=new Date(ts);
  let h=d.getHours(),m=d.getMinutes();
  let h12=((h-1)%12)+1;if(h12<=0)h12+=12;
  return h12+':'+String(m).padStart(2,'0')+' '+(h>=12&&h<24?'PM':'AM');
}

// Debounce + skip-if-unchanged wrapper around the heavy renderLiveImpl.
// renderLive is called from many sources (Firebase listeners, polls, intervals);
// coalescing close calls and skipping equal HTML cuts CPU/repaint cost on mobile.
let _renderLiveTimer = null;
let _renderLiveLastHTML = '';
function renderLive(){
  if(_renderLiveTimer) return;
  _renderLiveTimer = setTimeout(function(){
    _renderLiveTimer = null;
    renderLiveImpl();
  }, 80);
}
function renderLiveImmediate(){
  if(_renderLiveTimer){ clearTimeout(_renderLiveTimer); _renderLiveTimer = null; }
  renderLiveImpl();
}
// Center the map on a change point (used by the spectator list rows).
function zoomChange(i){
  if(!changes||!changes[i]) return;
  if(_mapPend(function(){ zoomChange(i); })) return;
  if(_vg) vgPon(null); // desde la lista se va a cualquier cambio, no solo a los del grupo que miraba
  showView(0); _fitPend=false;
  var c=changes[i];
  if(typeof gmap!=='undefined'&&gmap){ gmap.setCenter({lat:c.lat,lng:c.lng}); gmap.setZoom(19); setTimeout(function(){ openPointInfo(i); },300); }
}

// Spectator view: read-only, procession-centric. No personal group, no
// register/undo buttons — just "what's happening now" plus the full list.
function renderSpectatorView(){
  // Spectator has no personal stats — clear any sticky info left over from a
  // previous carrier-mode render (otherwise "Mi grupo" + a duplicate
  // "Procesión completada" linger above the spectator list).
  var siEl=document.getElementById('stickyInfo');
  if(siEl) siEl.innerHTML='';
  if(!changes||changes.length===0){
    _renderLiveLastHTML='<<spec-loading>>';
    $('livePanel').innerHTML='<div class="live-card"><p>Esperando datos de la procesión...</p></div>';
    return;
  }
  var total=changes.length;
  var isPast=isDayPast(currentDay);
  var eff=getEffCambio();
  if(isPast) eff=total;
  var done=Math.max(0,Math.min(eff,total));
  var pct=total>0?Math.round(done/total*100):0;
  // The top live banner already shows the current group, location, "Cambio X/Y"
  // and state pill (EN VIVO / POR SALIR / ASENTÓ). Don't duplicate it here.
  var h='';
  h+='<div class="live-progress-wrap"><div class="live-progress-meta"><span>Avance de la procesión</span><strong>'+done+' de '+total+' · '+pct+'%</strong></div><div class="live-progress"><div class="live-progress-bar" style="width:'+pct+'%">'+done+'/'+total+'</div></div><div class="live-route-labels"><span>Salida</span><span>Llegada</span></div></div>';
  // «Ver un grupo»: la lista deja solo las cargadas de ese grupo.
  if(_vgL) _vgMarca();
  var lista=_vgL||changes, vez=0;
  if(isShared) h+='<div class="vg-fila"><button type="button" class="vg-btn'+(_vg?' on':'')+'" aria-pressed="'+!!_vg+'" onclick="toggleAll()"><span>'+_vgTexto()+'</span></button><button type="button" class="vg-btn" onclick="reopenGroupSelector()"><span>Soy cargador/a</span></button></div>';
  h+='<div class="live-list">';
  for(var i=0;i<lista.length;i++){
    var ch=lista[i];
    if(_vgL&&!ch.mine) continue;
    var cls=_vgL?(ch.ya?'done':(ch.ahora||ch.prox)?'current':'pending'):ch.num<eff?'done':(ch.num===eff?'current':'pending');
    var ref=_refHtml(getCarryRef(ch));
    if(_vgL){ vez++;
      h+='<div class="live-carry '+cls+'" onclick="vgIr('+i+')"><div class="lc-num">'+vez+'</div><div class="lc-info"><div class="lc-ref">'+(ref||('Cambio '+ch.num))+'</div><div class="lc-sub">'+(ch.ahora?'Va cargando ahora':ch.prox?'La próxima':ch.ya?'Ya cargó':'Cambio '+ch.num)+'</div></div><div class="lc-time">'+_escapeHtml(ch.time||'')+'</div></div>';
      continue;
    }
    h+='<div class="live-carry '+cls+'" onclick="zoomChange('+i+')">';
    // En el círculo el número del cambio; arriba el lugar (lo que la gente
    // busca en la calle) y abajo el grupo.
    h+='<div class="lc-num">'+ch.num+'</div>';
    h+='<div class="lc-info"><div class="lc-ref">'+(ref||('Grupo '+ch.grp))+'</div><div class="lc-sub">Grupo '+ch.grp+(ch.cortesia?' · sigue a las ~'+_escapeHtml(ch.time||''):'')+'</div></div>';
    h+='<div class="lc-time">'+_escapeHtml(_horaVer(ch))+'</div>';
    h+='</div>';
  }
  h+='</div>';
  if(h===_renderLiveLastHTML) return;
  _renderLiveLastHTML=h;
  $('livePanel').innerHTML=h;
}

function renderLiveImpl(){
  // Always update banners first
  updateBanners();
  // Spectator mode has its own simplified read-only view.
  if(_spectatorMode){ renderSpectatorView(); return; }
  // Wait for changes to be calculated
  if(!changes||changes.length===0){
    _renderLiveLastHTML='<<loading>>';
    $('livePanel').innerHTML=
      '<div class="skel-card">'
      +'<span class="skel skel-line" style="width:40%;margin:6px auto;height:11px"></span>'
      +'<span class="skel skel-line" style="width:60px;height:36px;margin:8px auto"></span>'
      +'<span class="skel skel-line" style="width:55%;margin:6px auto"></span>'
      +'<span class="skel skel-line" style="width:35%;margin:6px auto"></span>'
      +'</div>'
      +'<div class="skel-row"><span class="skel skel-circle"></span><div class="skel-info"><span class="skel skel-line" style="width:80%;height:13px"></span><span class="skel skel-line" style="width:50%;height:10px;margin-top:4px"></span></div><span class="skel skel-time"></span></div>'
      +'<div class="skel-row"><span class="skel skel-circle"></span><div class="skel-info"><span class="skel skel-line" style="width:75%;height:13px"></span><span class="skel skel-line" style="width:45%;height:10px;margin-top:4px"></span></div><span class="skel skel-time"></span></div>'
      +'<div class="skel-row"><span class="skel skel-circle"></span><div class="skel-info"><span class="skel skel-line" style="width:70%;height:13px"></span><span class="skel skel-line" style="width:55%;height:10px;margin-top:4px"></span></div><span class="skel skel-time"></span></div>';
    return;
  }
  // Check if this day is in the past
  var isPastDay=isDayPast(currentDay);

  // Past day + procession data exists + the user's group config doesn't land
  // on any cargada (e.g. they're viewing a day for a different group). Instead
  // of blanking the panel, render the full procession as a read-only list so
  // the historical record is always visible after Semana Santa.
  if(isPastDay&&changes.length>0&&!myCarries.length){
    var ccPD=cfg();
    var isMujPD=ccPD.t===27;
    var sigPD=(isMujPD?(daySacaMuj[currentDay]||22):(daySaca[currentDay]||17));
    var totPD2=changes.length;
    var grpCntPD=isMujPD?getMujCount():getHomCount();
    var lastGrpPD2=((sigPD-1+totPD2-1)%grpCntPD)+1;
    currentGrupoActual=totPD2;
    liveGrupoData={cambio:totPD2,grp:lastGrpPD2,nombre:(totPD2<=changes.length&&changes[totPD2-1])?changes[totPD2-1].n||'':'',tot:totPD2,desfase:0,movidos:0,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
    var ph='';
    var cfgNow=cfg();
    var tipoNow=cfgNow.t===27?'Mujeres (27)':'Hombres (21)';
    ph+='<div class="live-note left">';
    ph+='<b>Su grupo no aparece en esta procesión</b>';
    ph+='Está viendo la lista completa de cargadas. Su configuración actual: Grupo #'+cfgNow.g+' · '+tipoNow+'. Para ver sus cargadas, abra Configuración y corrija el grupo o el tipo de cargador.';
    ph+='<div class="hint">Resultado histórico · '+totPD2+' '+(totPD2===1?'cargada':'cargadas')+'</div>';
    ph+='</div>';
    ph+='<div class="live-list">';
    for(var pi=0;pi<changes.length;pi++){
      var pch=changes[pi];
      var prefSafe=_refHtml(getCarryRef(pch));
      ph+='<div class="live-carry done"><div class="lc-num">'+pch.num+'</div><div class="lc-info"><div class="lc-ref">'+(prefSafe||('Grupo '+pch.grp))+'</div><div class="lc-sub">Grupo '+pch.grp+'</div></div><div class="lc-time">'+_escapeHtml(pch.time||'')+'</div></div>';
    }
    ph+='</div>';
    if(ph!==_renderLiveLastHTML){ _renderLiveLastHTML=ph; $('livePanel').innerHTML=ph; }
    return;
  }

  if(!myCarries.length&&!isPastDay){
    _renderLiveLastHTML='<<no-carries>>';
    var cNo=cfg(), nNo=(cNo.t===27)?getMujCount():getHomCount();
    if(cNo.g>nNo){ var slNo=document.querySelector('#stickyInfo .si-line'); if(slNo) slNo.remove(); $('livePanel').innerHTML='<div class="live-card"><p>Elija su grupo para ver sus cargadas.</p><button type="button" class="btn-ghost" onclick="openCfg()">Cambiar grupo</button></div>'; }
    else $('livePanel').innerHTML='<div class="live-card"><p>No hay cargadas. Verifique la configuración.</p></div>';
    return;
  }

  var isPastDay=isDayPast(currentDay);
  
  // For past days, auto-set grupo actual to last cambio. Pick the right saca
  // (men's vs women's) so cargadoras don't see the men's group number.
  if(isPastDay&&changes.length>0){
    var ccPD0=cfg();
    var isMujPD0=ccPD0.t===27;
    var sacaPD=isMujPD0?(daySacaMuj[currentDay]||22):(daySaca[currentDay]||17);
    var totPD=changes.length;
    var grpCntPD0=isMujPD0?getMujCount():getHomCount();
    var lastGrpPD=((sacaPD-1+totPD-1)%grpCntPD0)+1;
    currentGrupoActual=totPD;
    liveGrupoData={cambio:totPD,grp:lastGrpPD,nombre:(totPD<=changes.length&&changes[totPD-1])?changes[totPD-1].n||'':'',tot:totPD,desfase:0,movidos:0,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
  }

  const total=myCarries.length;
  const manualDone=doneCount();
  var effCambio=getEffCambio();
  // Past days: all carries are done
  if(isPastDay) effCambio=changes.length;
  const grupoDone=effCambio>0?myCarries.filter(mc=>mc.num<=effCambio).length:0;
  const done=Math.max(manualDone,grupoDone);
  const pending=myCarries.filter(mc=>!isDone(mc.ci)&&!(effCambio>0&&mc.num<=effCambio));
  const nextCarry=pending[0];
  const pct=total>0?Math.round(done/total*100):0;

  let h='';

  const lastGrpLive=changes.length>0?changes[changes.length-1].grp:'?';
  const cc=cfg();const isMuj=cc.t===27;

  // Procession is over when YOUR carries are all done, the day is in the past,
  // or the procession-wide cambio reached the total. Note: liveGrupoData.cambio
  // is procession-scope (0..positions.length), not your own carry count, so it
  // must be compared against the procession total, never against `total` (which
  // here is myCarries.length).
  var procTotal=(positions&&positions.length)||(changes&&changes.length)||0;
  var procComplete=(done>=total&&total>0)||isPastDay||(liveGrupoData&&procTotal>0&&liveGrupoData.cambio>=procTotal);

  // Banners always updated (updateBanners handles isPastDay styling)
  updateBanners();

  // Admin grupo +/- moved to stickyInfo
  // Chronometer (everyone sees, not past days)
  if(!isPastDay){
    // Antes de la salida no hay nada que contar: el reloj va oculto (decía «0:00»).
    var cronoOff=!liveGrupoData||!liveGrupoData.t||liveGrupoData.cambio===0;
    h+='<div class="live-crono"'+(cronoOff?' hidden':'')+'><span>Este grupo lleva</span><span id="grupoCrono">0:00</span><span id="grupoLastUpdate"></span></div>';
  }

  // Progress
  // Antes de empezar no hay avance que medir, y la primera ya está completa en la
  // tarjeta de arriba: la lista muestra solo las que siguen.
  if(done===0){ if(total>1) h+='<div class="live-progress-wrap"><div class="live-progress-meta"><span>Después</span></div></div>'; }
  else h+='<div class="live-progress-wrap"><div class="live-progress-meta"><span>Cargadas</span><strong>'+done+' de '+total+' · '+pct+'%</strong></div><div class="live-progress"><div class="live-progress-bar" style="width:'+pct+'%">'+done+'/'+total+'</div></div><div class="live-route-labels"><span>Primera</span><span>Última</span></div></div>';

  // Cortesías banner for Viernes (only when NOT complete)
  if(currentDay===3&&!procComplete){
    var cortChangeNum=getCortesiasChange();
    var cortChangeObj=changes.find(function(ch){return ch.num===cortChangeNum;});
    if(cortChangeObj){
      var sacaCort=daySaca[currentDay]||17;
      // El grupo es el de los hombres en el cambio de las cortesías del Nazareno.
      var cortGrp=((sacaCort-1+VIER_CORTESIAS_CHANGE-1)%getHomCount())+1;
      var cortDone=cortChangeNum<=Math.max.apply(null,myCarries.filter(function(mc2){return isDone(mc2.ci);}).map(function(mc2){return mc2.num;}).concat([0]));
      var cortTime=cortChangeObj.time;
      var cortStatus=cortDone?(seCheck()+'Cortesías completadas'):'Cortesías · ~'+_cortLlega(cortChangeObj);
      h+='<div class="live-note"><b>'+cortStatus+'</b>Encuentro de las imágenes · ~'+VIER_CORTESIAS_MIN+' min'+(cortDone?'':'<br>Sigue el grupo #'+cortGrp+' a las ~'+cortTime);
      if(isMuj) h+='<div class="hint">Cargadoras: las cortesías aplican al Nazareno</div>';
      h+='</div>';
    }
  }

  if(procComplete&&!isPastDay){
    // Your carries are done
    if(!(liveGrupoData&&liveGrupoData.cambio>0&&liveGrupoData.cambio>=(positions.length||changes.length))){
      h+='<div class="live-note ok"><b>'+seCheck()+'¡Completó todas sus cargadas!</b></div>';
    }
    const times=[];
    myCarries.forEach(mc=>{const e=getEntry(mc.ci);if(e)times.push({ci:mc.ci,num:mc.num,t:e.t,colorIcon:mc.colorIcon||''});});
    times.sort((a,b)=>a.num-b.num);
    if(times.length>=2){
      const firstT=times[0].t,lastT=times[times.length-1].t;
      const totalMin=Math.round((lastT-firstT)/60000);
      const totalHrs=Math.floor(totalMin/60),totalMins=totalMin%60;
      const avg=getRealAvg();
      let durs='';
      for(let i=1;i<times.length;i++){
        const dur=((times[i].t-times[i-1].t)/60000).toFixed(1);
        durs+='<div class="ls-row"><span>'+times[i-1].colorIcon+' #'+times[i-1].ci+' → #'+times[i].ci+'</span><b>'+dur+' min</b></div>';
      }
      h+='<div class="live-summary">';
      h+='<h3>Resumen final</h3>';
      h+='<div class="ls-figs">';
      h+='<div><b>'+totalHrs+'h '+totalMins+'m</b><span>Tiempo total</span></div>';
      if(avg) h+='<div><b>'+avg.toFixed(1)+'</b><span>Min/cambio</span></div>';
      h+='<div><b>'+total+'</b><span>Cargadas</span></div>';
      h+='</div>';
      h+=durs;
      h+='<div class="ls-foot">Primera: '+fmtClock(firstT)+' · Última: '+fmtClock(lastT)+'</div>';
      h+='</div>';
    }
  } else if(nextCarry) {
    const ref=getCarryRef(nextCarry)||('Grupo '+nextCarry.grp);
    const estTime=getEstimate(nextCarry);
    const realAvg=getRealAvg();
    const changesAway=Math.max(0,nextCarry.num-effCambio);
    // Mientras falten días para la procesión no se avisa «muy pronto» ni se
    // cuentan cambios: eso solo tiene sentido el propio día.
    const daysLeft=_daysToProcession();
    const turnStatus=daysLeft>0?(daysLeft===1?'Falta 1 día':'Faltan '+daysLeft+' días'):(changesAway===0?'Es su turno':(changesAway===1?'Falta 1 cambio':'Faltan '+changesAway+' cambios'));

    // Tarjeta principal: dónde y a qué hora le toca, con el botón de registrar
    // adentro. El color en línea es solo para las cargadoras, que se guían por
    // su color (amarillo, rojo, azul): pinta el borde y un punto.
    const nextColor=/^#[0-9a-fA-F]{3,8}$/.test(nextCarry.colorHex||'')?nextCarry.colorHex:'';
    h+='<div class="live-next-card'+(nextColor?' has-color" style="border-color:'+nextColor:'')+'">';
    h+='<div class="live-next" onclick="zoomTo('+(nextCarry.ci-1)+')">';
    h+='<div class="ln-top"><div class="ln-label">'+(nextColor?'<i class="cdot" style="background:'+nextColor+'"></i>':'')+'Próxima cargada · '+nextCarry.ci+' de '+total+'</div>'+(turnStatus?'<div class="ln-status'+(daysLeft<=0&&changesAway<=3?' urgent':'')+'">'+turnStatus+'</div>':'')+'</div>';
    h+='<div class="ln-ref">'+_refHtml(ref.replace(/\s*\(\s*\d{1,2}:\d{2}[^)]*\)\s*$/,''))+'</div>';
    h+='<div class="ln-fila"><div class="ln-time">~'+estTime+'</div><div class="ln-map-hint"><svg class="ui-icon"><use href="#ui-location"/></svg>Mapa</div></div>';
    h+='<div class="ln-turn-detail">Cambio #'+nextCarry.num+(nextCarry.carryLabel?' · <span class="ln-carga">'+nextCarry.carryLabel+'</span>':'')+'</div>';
    h+='<div id="countdownText" class="ln-countdown"></div>';
    if(realAvg) h+='<div class="ln-rhythm">Ritmo actual: '+realAvg.toFixed(1)+' min por cambio</div>';
    h+='</div>';
    // Ya no lleva el botón grande «Registrar cargada»: las cargadas se marcan
    // solas cuando la procesión pasa por ahí. Quien quiera anotar su hora real
    // lo hace en la lista, en la cargada que ya pasó («Anotar hora»).
    h+='</div>';
  }

  // Quitar la última hora anotada (solo si la persona anotó alguna)
  if(manualDone>0){
    h+='<button class="live-btn live-btn-undo" onclick="undoLast()"><svg class="ui-icon ui-icon-inline"><use href="#ui-undo"/></svg>Quitar la última hora anotada</button>';
  }
  // «Anotar hora» solo se ofrece el día de la procesión (hasta la madrugada).
  const esHoy=_daysToProcession()===0;

  // Carry list: solo lugar y hora. La dirección y el cambio salen al tocar (mapa) y en la tarjeta.
  h+='<div class="live-list mias">';
  myCarries.forEach((mc,idx)=>{
    // Insert cortesías separator between carries that span the cortesías change
    if(currentDay===3 && idx>0){
      const prevNum=myCarries[idx-1].num;
      if(prevNum<=getCortesiasChange() && mc.num>getCortesiasChange()){
        h+='<div class="live-sep">Cortesías</div>';
      }
    }
    const mcDone=isDone(mc.ci);
    const passedByGrupo=!mcDone&&effCambio>0&&mc.num<=effCambio;
    const isCurrent=nextCarry&&mc.ci===nextCarry.ci;
    const cls=mcDone?'done':(passedByGrupo?'done':(isCurrent?'current':'pending'));
    const ref=_refHtml(getCarryRef(mc));
    const label=_escapeHtml(mc.carryLabel||'');
    const entry=getEntry(mc.ci);
    const realT=entry?_escapeHtml(fmtClock(entry.t)):'';
    const estT=_escapeHtml(mcDone?realT:getEstimate(mc));
    const colorHexSafe=/^#[0-9a-fA-F]{3,8}$/.test(mc.colorHex||'')?mc.colorHex:'#c084fc';
    const borderColor=mc.colorHex&&isCurrent?' style="border-color:'+colorHexSafe+'"':'';
    // El color en línea de la hora es solo para cargadoras (su color de turno).
    const timeColor=(mc.colorHex&&!mcDone)?' style="color:'+colorHexSafe+'"':'';
    h+='<div class="live-carry '+cls+(isCurrent&&!procComplete?' en-tarjeta':'')+'"'+borderColor+' onclick="zoomTo('+(mc.ci-1)+')">';
    // En el círculo el número de cargada (o el visto bueno si ya pasó); arriba
    // el lugar y abajo el cambio. La hora, real si ya la registró, va a la derecha.
    h+='<div class="lc-num">'+(cls==='done'?'<svg class="ui-icon"><use href="#ui-check"/></svg>':mc.ci)+'</div>';
    h+='<div class="lc-info"><div class="lc-ref">'+(ref||('Cargada #'+mc.ci))+'</div></div>';
    if(mc.santoColorIcon) h+='<span class="lc-col" role="img" title="'+label+'" aria-label="'+label+'">👑'+mc.santoColorIcon+'</span>';
    // La cargada que ya pasó y no tiene hora anotada ofrece anotarla (opción chica).
    if(passedByGrupo&&esHoy) h+='<button type="button" class="lc-note" onclick="event.stopPropagation();markDoneWithTime('+mc.ci+')">Anotar hora</button>';
    else h+='<div class="lc-time"'+timeColor+'>'+estT+'</div>';
    h+='</div>';
  });
  h+='</div>';

  if(manualDone>0) h+='<button class="live-reset" onclick="resetLive()">Borrar las horas anotadas</button>';

  // Skip the DOM write if nothing changed since the last render
  if(h === _renderLiveLastHTML) return;
  _renderLiveLastHTML = h;
  $('livePanel').innerHTML=h;
  // Populate sticky info panel
  var si='';
  // Stats row
  // Mi grupo (y su color) ya va en la cabecera; cargadas y avance, en «Mis cargadas».
  // Aquí queda lo que no está en otro lado: quién asienta. Va debajo de la lista.
  si+='<div class="si-line">Asienta el grupo <b>#'+lastGrpLive+'</b></div>';
  // El − y + del administrador ya no va aquí (repetía el de «Administrador»): está en openAdmin().
  // Compact próxima cargada
  if(nextCarry&&!procComplete){
    var ref2=getCarryRef(nextCarry)||('Grupo '+nextCarry.grp);
    var est2=getEstimate(nextCarry);
    // Resumen corto de la próxima cargada. Hoy va oculto (.si-next en app.css)
    // porque la tarjeta grande de abajo ya dice lo mismo; se deja en la página
    // por si vuelve a hacer falta una fila fija al bajar por la lista.
    si+='<div class="si-next" onclick="zoomTo('+(nextCarry.ci-1)+')">';
    si+='<span>#'+nextCarry.ci+'</span>';
    si+='<span>'+_escapeHtml(ref2)+'</span>';
    si+='<span>~'+est2+'</span>';
    si+='<span id="stickyCountdown"></span>';
    si+='</div>';
  } else if(procComplete){
    si+='<div class="si-done">'+seCheck()+'Procesión completada</div>';
  }
  var stickyEl=$('stickyInfo');
  if(stickyEl) stickyEl.innerHTML=si;
  updateCountdown();
  if(typeof updateGrupoUI==='function') updateGrupoUI();
  if(typeof startCrono==='function') startCrono();
}
function nearWP(p){
  const wps = getActiveRefs();
  let b='Punto',bd=1e9;
  wps.forEach(w=>{const d=hd(p,w);if(d<bd){bd=d;b=w.n;}});
  return b;
}
function zoomTo(i){
  if(!myCarries[i])return;
  if(_mapPend(function(){ zoomTo(i); })) return;
  showView(0); _fitPend=false;
  _sigueAndaPon(null); // se va a una cargada: el mapa deja de seguir al anda
  const mc=myCarries[i];
  gmap.setCenter({lat:mc.lat,lng:mc.lng});
  gmap.setZoom(20);
  setTimeout(function(){
    _soloDesdeLista(); openPointInfo(changes.indexOf(mc)); // el cambio exacto: por la misma esquina se pasa dos veces
  },300);
}

// ========== UI ==========
let editMode=false;
// Editor-only layer filter cycling: 0 = both, 1 = only references, 2 = only groups.
var showRefsLayer=true, showGroupsLayer=true, layerMode=0;
function _applyLayer(){
  showRefsLayer=(layerMode===0||layerMode===1);
  showGroupsLayer=(layerMode===0||layerMode===2);
  var b=$('bLayer');
  if(b){
    b.textContent=layerMode===0?'👁️ Ver: todo':(layerMode===1?'🏷️ Solo refs':'👥 Solo grupos');
    b.style.background=layerMode===0?'':seAccentBg('.8');
    b.style.borderColor=layerMode===0?'#666':seAccent();
  }
  renderWPmarkers();
  if(editingWomen){renderMarkersW();}else{renderMarkers();}
}
function cycleLayer(){ layerMode=(layerMode+1)%3; _applyLayer(); }
// Editor: las herramientas van plegadas para que no tapen el mapa. Plegadas se ven
// «Terminar», «Herramientas» y las que estén encendidas (app.css: #mapEditTools.plegado).
// abrir: true las despliega, false las pliega; sin dato, cambia de una a otra.
function toggleEditTools(abrir){
  var t=$('mapEditTools'); if(!t) return;
  var plegar=(typeof abrir==='boolean')?!abrir:!t.classList.contains('plegado');
  t.classList.toggle('plegado',plegar);
  var b=$('bEditMore'); if(b){ b.setAttribute('aria-expanded',plegar?'false':'true'); b.textContent=plegar?'🧰 Herramientas':'🔼 Ocultar'; }
}
function toggleEdit(){
  if(isShared) return;
  editMode=!editMode;
  $('mapEditBar').style.display=editMode?'none':'flex';
  $('mapEditTools').style.display=editMode?'flex':'none';
  if(editMode) toggleEditTools(false);
  if(!editMode&&dragMode) toggleDrag();
  if(editMode){ var _c0=(liveGrupoData&&liveGrupoData.cambio)||1; window._edCi=Math.max(0,_c0-1); }
  else { try{ allMarkers.forEach(function(m){ if(m._uno){ m._uno=false; m.setDraggable(false); } }); infoWin.close(); _edMover(null); edMas(false); }catch(e){ _logErr('edSale',e); } }
  _edNavPon();
  if(editMode){
    _updateUndoButton();
    _applyLayer();
  } else {
    // Leaving the editor restores the normal view (both layers on).
    layerMode=0; showRefsLayer=true; showGroupsLayer=true;
    if(editingWomen){renderMarkersW();}else{renderMarkers();}
  }
  // Reference markers are editor-only — refresh so they appear/disappear.
  // Cargadoras con ruta propia de la Virgen: dentro del editor la lista vuelve a ser la del
  // Nazareno (ahí se mueven esos puntos); al salir, otra vez la de la Virgen.
  if(positionsW.length>=2&&cfg().t===27) calc();
  renderWPmarkers();
  // Al entrar se abre de una vez el cambio en que va la procesión (o el primero), ya centrado.
  if(editMode&&!editingWomen&&positions.length) openPointInfo(Math.min(window._edCi||0,positions.length-1));
}
function toggleDrag(){
  dragMode=!dragMode;
  $('bDrag').style.background=dragMode?seAccentBg('.8'):'';
  $('bDrag').style.borderColor=dragMode?seAccent():'#666';
  if(editingWomen){renderMarkersW();}else{renderMarkers();}
  renderWPmarkers();
}
// El botón dice siempre lo mismo; azul = encendido (solo se ven las cargadas del grupo).
function _soloPon(solo){showAll=!solo;$('bAll').classList.toggle('on',solo);$('bAll').setAttribute('aria-pressed',String(solo));renderMarkers();if(window._verCi!==null) _verPon();}
function toggleAll(){if(isShared&&_spectatorMode){ if(_vg) vgPon(null); else vgAbrir(); return; } window._soloLista=false;_soloPon(showAll);}
function showView(n){document.querySelectorAll('.vtab').forEach((t,i)=>t.classList.toggle('a',i===n));document.querySelectorAll('.pnl').forEach((p,i)=>p.classList.toggle('a',i===n));if(n===0){try{localStorage.setItem('mapUsed','1');}catch(e){}_needMap();_fitLater();}}

// ========== GPS TRACKING ==========
let gpsMarker=null, gpsCircle=null, gpsWatchId=null, gpsOn=false;

function toggleGps(){
  if(gpsOn){
    if(gpsWatchId!==null){navigator.geolocation.clearWatch(gpsWatchId);gpsWatchId=null;}
    if(gpsMarker){gpsMarker.setMap(null);gpsMarker=null;}
    if(gpsCircle){gpsCircle.setMap(null);gpsCircle=null;}
    gpsOn=false;
    $('bGps').classList.remove('on');
    $('noti').classList.remove('show');
    calc(); // restore footer
    return;
  }
  if(!navigator.geolocation){
    $('noti').textContent='Este navegador no soporta GPS';
    $('noti').classList.add('show');
    return;
  }
  gpsOn=true;
  $('bGps').classList.add('on');
  $('noti').textContent='Buscando ubicación...';
  $('noti').classList.add('show');

  gpsWatchId=navigator.geolocation.watchPosition(
    function(pos){
      const lat=pos.coords.latitude, lng=pos.coords.longitude, acc=pos.coords.accuracy;
      const ll={lat,lng};
      $('noti').classList.remove('show');
      if(!gpsMarker){
        if(window._mapsGap) return;
        gpsMarker=new google.maps.Marker({
          position:ll, map:gmap, zIndex:9000,
          icon:{path:google.maps.SymbolPath.CIRCLE,scale:10,fillColor:'#4285F4',fillOpacity:1,strokeColor:'#fff',strokeWeight:3}
        });
        gpsCircle=new google.maps.Circle({
          center:ll,radius:acc,map:gmap,fillColor:'#4285F4',fillOpacity:.12,strokeColor:'#4285F4',strokeOpacity:.3,strokeWeight:1
        });
        gmap.setCenter(ll);
        gmap.setZoom(17);
      } else {
        gpsMarker.setPosition(ll);
        gpsCircle.setCenter(ll);
        gpsCircle.setRadius(acc);
      }
      // Info about nearest change
      let nearIdx=0,nearD=Infinity;
      changes.forEach((ch,i)=>{const d=hd(ll,ch);if(d<nearD){nearD=d;nearIdx=i;}});
      const near=changes[nearIdx];
      if(near){
        const nextMine=myCarries.find(mc=>mc.num>near.num);
        let info='Cerca del cambio #'+(+near.num||0)+' (Grp #'+(+near.grp||0)+')';
        if(near.n) info+=' · '+_escapeHtml(near.n);
        if(nextMine) info+='<br>Próxima cargada: #'+(+nextMine.ci||0)+' (~'+_escapeHtml(nextMine.time||'')+')';
        $('noti').innerHTML='<b>'+info+'</b>';
        $('noti').classList.add('show');
      }
    },
    function(err){
      gpsOn=false;
      $('bGps').style.background='rgba(0,0,0,.75)';
      if(err.code===1){
        $('noti').innerHTML='Permiso denegado.<br>Si abrió el archivo descargado, el GPS no funciona por seguridad del navegador.<br><b>Solución:</b> Abra la app desde Claude (sin descargar) o súbala a un hosting HTTPS.';
      } else if(err.code===2){
        $('noti').textContent='GPS no disponible. Active la ubicación en Ajustes del cel.';
      } else {
        $('noti').textContent='Tiempo agotado. Asegúrese de tener GPS activado.';
      }
      $('noti').classList.add('show');
    },
    {enableHighAccuracy:true, maximumAge:5000, timeout:10000}
  );
}
// ========== COUNTDOWN TIMER ==========
let countdownInterval=null;
function startCountdown(){
  if(countdownInterval) clearInterval(countdownInterval);
  countdownInterval=setInterval(updateCountdown,30000); // every 30s
  // Also refresh projected times every 60s
  setInterval(function(){if(myCarries.length>0)renderLive();},60000);
  updateCountdown();
}
// Días que faltan para la procesión del día elegido (0 = es hoy). La madrugada
// hasta las 5 a. m. cuenta como el día anterior, igual que en el resto de la app.
function _daysToProcession(){
  if(_ensayoAqui()||_esSuDia(currentDay)) return 0;
  var p=(dayDates[currentDay]||'').split('-');
  if(p.length!==3) return 0;
  var now=new Date();
  if(now.getHours()<5) now.setDate(now.getDate()-1);
  var dia=new Date(+p[0],p[1]-1,+p[2]), hoy=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  return Math.round((dia-hoy)/86400000);
}
function updateCountdown(){
  const el=document.getElementById('countdownText');
  if(!el||!myCarries.length) return;
  var effCambio=getEffCambio();
  const pending=myCarries.filter(mc=>!isDone(mc.ci)&&!(effCambio>0&&mc.num<=effCambio));
  if(pending.length===0){el.textContent='';hideAlert();return;}
  const next=pending[0];
  // Si la procesión no es hoy, la hora no se compara con el reloj de hoy (decía
  // «Cargada en curso» cualquier tarde del año): se dice cuántos días faltan.
  var daysLeft=_daysToProcession();
  if(daysLeft>0){
    el.textContent=''; // los días que faltan van arriba, en la misma tarjeta
    return;
  }
  const est=getEstimate(next);
  const tp=est.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if(!tp){el.textContent='';return;}
  let h=parseInt(tp[1]),m=parseInt(tp[2]);
  if(tp[3].toUpperCase()==='PM'&&h<12)h+=12;
  if(tp[3].toUpperCase()==='AM'&&h===12)h=0;
  const now=new Date();
  // Forward-looking estimate: handle midnight crossings via the shared helper
  const estDate = _resolveTimeOfDay(h, m, 'future');
  const diffMin=Math.round((estDate-now)/60000);
  if(diffMin<=0){
    el.innerHTML='<span class="cd-now">Cargada en curso</span>';
    if(navigator.vibrate&&lastAlertCi!==next.ci){navigator.vibrate([300,100,300,100,500]);lastAlertCi=next.ci;}
  } else if(diffMin<=5){
    el.innerHTML='<span class="cd-soon">¡Faltan ~'+diffMin+' min! Prepárese</span>';
    if(navigator.vibrate&&lastAlertCi!==next.ci){navigator.vibrate([200,100,200]);lastAlertCi=next.ci;}
  } else if(diffMin<=60){
    el.innerHTML='<span>Faltan <b>~'+diffMin+' min</b></span>';

  } else {
    const hrs=Math.floor(diffMin/60),mins=diffMin%60;
    el.innerHTML='<span class="cd-far">Faltan ~'+hrs+' h '+mins+' min</span>';

  }
}

// ========== CARRY ALERT (vibration + flash) ==========
let lastAlertCi=0, lastAlertType='';
function triggerAlert(ci,type){
  const key=ci+'-'+type;
  if(lastAlertCi===ci&&lastAlertType===type) return; // already alerted
  lastAlertCi=ci;lastAlertType=type;
  // Vibrate
  if(navigator.vibrate){
    if(type==='now') navigator.vibrate([300,100,300,100,500]); // strong
    else navigator.vibrate([200,100,200]); // medium
  }
  // Show flash banner
  const banner=document.getElementById('alertBanner');
  if(banner){
    if(type==='now'){
      banner.innerHTML='⏰ <b>¡CARGADA #'+ci+' EN CURSO!</b>';
      banner.style.background='rgba(192,132,252,.2)';
      banner.style.borderColor='#c084fc';
    } else {
      banner.innerHTML='⚠️ <b>¡Preparáte! Cargada #'+ci+' en menos de 5 min</b>';
      banner.style.background='rgba(255,152,0,.2)';
      banner.style.borderColor='#ff9800';
    }
    banner.style.display='block';
    banner.classList.add('flash');
    setTimeout(function(){banner.classList.remove('flash');},5000);
  }
}
function hideAlert(){
  const banner=document.getElementById('alertBanner');
  if(banner){banner.style.display='none';banner.classList.remove('flash');}
}
startCountdown();

// ========== INSTALL BANNER ==========
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();
  deferredPrompt=e;
  showInstallBanner();
});
function showInstallBanner(){
  const isStandalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone;
  const dismissed=localStorage.getItem('installDismissed');
  if(!isStandalone&&!dismissed){
    $('installBanner').style.display='block';
  }
}
function installApp(){
  if(deferredPrompt){
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(result){
      if(result.outcome==='accepted') $('installBanner').style.display='none';
      deferredPrompt=null;
    });
  } else {
    // Fallback: show manual instructions
    alert('Toque los 3 puntos (⋮) arriba a la derecha → "Agregar a pantalla de inicio"');
  }
}
function dismissInstall(){
  $('installBanner').style.display='none';
  localStorage.setItem('installDismissed','1');
}
// Also show if no prompt captured after 3s (for browsers that don't fire beforeinstallprompt)
setTimeout(function(){
  if(!deferredPrompt) showInstallBanner();
},3000);

// ========== SERVICE WORKER + UPDATE FLOW ==========
// On every load we register the SW and then aggressively check for a newer
// version. When one is found we surface a top banner; applying it hands control
// to the new SW (which pre-caches fresh files on install and drops old caches
// on activate) and reloads. We deliberately avoid wiping caches client-side
// before reload, since that can leave the app unstyled if the network blips.
(function(){
  if(!('serviceWorker' in navigator)) return;
  var reg=null;
  var bannerShown=false;
  var countdownTimer=null;
  function showUpdateBanner(){
    if(bannerShown) return; bannerShown=true;
    var bar=document.createElement('div');
    bar.id='swUpdateBanner';
    bar.setAttribute('role','alert');
    bar.className='sw-update';
    // Inject the slide-in keyframe once
    if(!document.getElementById('swUpdateStyle')){
      var st=document.createElement('style'); st.id='swUpdateStyle';
      st.textContent='@keyframes swSlideIn{from{transform:translateY(-100%)}to{transform:translateY(0)}}';
      document.head.appendChild(st);
    }
    var secs=10;
    function paint(){
      bar.innerHTML=
        'Hay una versión nueva de la app'
        +'<div class="sw-sub">Se actualiza sola en '+secs+' s</div>'
        +'<div class="sw-actions">'
        +'<button id="swNow" class="sw-now">Actualizar ya</button>'
        +'<button id="swLater" class="sw-later">Ahora no</button>'
        +'</div>';
      var nowBtn=bar.querySelector('#swNow');
      var laterBtn=bar.querySelector('#swLater');
      if(nowBtn) nowBtn.onclick=function(e){ e.stopPropagation(); if(countdownTimer)clearInterval(countdownTimer); applyUpdate(bar); };
      if(laterBtn) laterBtn.onclick=function(e){ e.stopPropagation(); if(countdownTimer)clearInterval(countdownTimer); bar.remove(); bannerShown=false; };
    }
    paint();
    document.body.appendChild(bar);
    countdownTimer=setInterval(function(){
      // Don't yank the app out from under an admin who is editing the map.
      // Tampoco saca a nadie de un menú abierto: espera a que lo cierre.
      if((typeof editMode!=='undefined' && editMode)||_menuAbierto()) return;
      secs--;
      if(secs<=0){ clearInterval(countdownTimer); applyUpdate(bar); return; }
      paint();
    },1000);
  }
  function applyUpdate(bar){
    if(bar){
      bar.style.pointerEvents='none';
      bar.innerHTML='<span>Actualizando la app…</span>';
    }
    // IMPORTANT: do NOT wipe all caches client-side before reloading. Doing so
    // leaves a window with an empty cache; if the network blips during the
    // reload, app.css/app.js fail to fetch and the page renders unstyled.
    // The new SW (bumped CACHE_NAME) already pre-caches the fresh files on
    // install and deletes old caches on activate — that is enough to refresh.
    var reloaded=false;
    var doReload=function(){ if(reloaded) return; reloaded=true; window.location.reload(); };
    if(reg && reg.waiting){
      // Hand control to the freshly-installed SW, then reload once it takes over.
      try{ navigator.serviceWorker.addEventListener('controllerchange', doReload); }catch(e){}
      try{ reg.waiting.postMessage({type:'SKIP_WAITING'}); }catch(e){}
      setTimeout(doReload, 2000); // safety net if controllerchange never fires
    } else {
      // No pending SW (manual force): network-first will pull fresh HTML/JS/CSS.
      setTimeout(doReload, 300);
    }
  }
  // Expose so the ⚙️ panel can offer a manual "force update" button. Useful
  // when the automatic banner missed an update (e.g. first deploy after we
  // shipped the banner itself, or a slow network where the SW install raced
  // ahead of the listener).
  window.forceUpdateApp = function(){
    var btn = document.getElementById('forceUpdateBtn');
    if(btn){ btn.disabled=true; btn.textContent='Actualizando…'; }
    applyUpdate(null);
  };
  function watchForUpdate(r){
    if(!r) return;
    r.addEventListener('updatefound', function(){
      var n=r.installing;
      if(!n) return;
      n.addEventListener('statechange', function(){
        if(n.state==='installed' && navigator.serviceWorker.controller){
          // A new SW is waiting to take over — surface the banner
          showUpdateBanner();
        }
      });
    });
  }
  navigator.serviceWorker.register(_asset('firebase-messaging-sw.js')).then(function(r){
    reg=r;
    watchForUpdate(r);
    // Trigger an update check at load and then every 15 min while open
    try{ r.update(); }catch(e){}
    setInterval(function(){ try{ r.update(); }catch(e){} }, 15*60*1000);
    // Also check when the tab comes back to the foreground
    document.addEventListener('visibilitychange', function(){
      if(document.visibilityState==='visible'){ try{ r.update(); }catch(e){} }
    });
    // If a SW is already waiting (e.g. installed during a previous load), prompt now
    if(r.waiting && navigator.serviceWorker.controller) showUpdateBanner();
  }).catch(function(err){ console.log('SW register error', err); });
  // Reload once the active SW changes (e.g. after SKIP_WAITING)
  var reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange', function(){
    if(reloaded) return; reloaded=true;
    // Only auto-reload if the user clicked the banner; otherwise we already
    // call reload() in applyUpdate() which is enough.
  });
})();

// ========== Block 2: Firebase init, auth, push, GPS ==========
// ========== URNA GPS TRACKING ==========
const firebaseConfig = {
  apiKey: "AIzaSyCxQxXH4qihmmjiGTVdWC7QnBfdbklfcU8",
  authDomain: "procesion-sonsonate.firebaseapp.com",
  databaseURL: "https://procesion-sonsonate-default-rtdb.firebaseio.com",
  projectId: "procesion-sonsonate",
  storageBucket: "procesion-sonsonate.firebasestorage.app",
  messagingSenderId: "972231146098",
  appId: "1:972231146098:web:fedd850a29d974484520eb"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
// Solo para pruebas en la PC: http://127.0.0.1:PUERTO/...?emu=1 habla con los
// emuladores de Firebase y no con la base real. En el sitio publicado nunca se
// activa porque exige que la página se sirva desde 127.0.0.1 o localhost.
var _EMU=false;
try{
  if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){
    if(new URLSearchParams(location.search).has('emu')) sessionStorage.setItem('emu','1');
    _EMU=sessionStorage.getItem('emu')==='1';
  }
}catch(e){}
if(_EMU) db.useEmulator('127.0.0.1',9000);

// ========== ADMIN AUTH (Google Identity Services + Firebase) ==========
// We use GIS instead of Firebase signInWithRedirect because the firebaseapp.com
// auth handler fails on mobile due to third-party cookie restrictions when the
// app is hosted cross-origin (GitHub Pages).
// Super-admins are hardcoded. They can manage the editors list via UI.
// Other editors live at /admins/{email-with-dots-as-commas} in Firebase.
const ADMIN_SUPER_EMAILS = [
  'njrmancia@gmail.com'
];
const ADMIN_OAUTH_CLIENT_ID = '972231146098-2q1titms75k7mfdvsu2l5upmrb73ltcm.apps.googleusercontent.com';
const auth = firebase.auth();
if(_EMU){
  auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});
  // En el emulador no hay Google: se entra con un usuario de prueba.
  window._emuLogin=function(email,pass){ return auth.signInWithEmailAndPassword(email,pass); };
}
let isAdmin = false;
let isSuperAdmin = false;
let authResolved = false;
let _gisInitialized = false;
let _adminListFromDB = [];
let _adminListLoaded = false;

function _emailToKey(email){
  return (email||'').toLowerCase().trim().replace(/\./g,',');
}
function _keyToEmail(key){
  return (key||'').replace(/,/g,'.');
}
function _isSuperAdmin(email){
  if(!email) return false;
  return ADMIN_SUPER_EMAILS.indexOf(email.toLowerCase().trim()) !== -1;
}
function _isAdminEmail(email){
  if(!email) return false;
  email = email.toLowerCase().trim();
  if(_isSuperAdmin(email)) return true;
  return _adminListFromDB.indexOf(email) !== -1;
}

// La lista de editores es privada: las reglas no dejan que el público la lea
// (antes cualquiera podía bajar los correos). Cada persona que inicia sesión
// lee solo su propia entrada; el super-admin lee la lista completa.
var _adminsRef=null;
function _loadAdminAccess(user){
  if(_adminsRef){ try{ _adminsRef.off(); }catch(e){} _adminsRef=null; }
  _adminListFromDB = [];
  if(!user){ _adminListLoaded = true; return; }
  var email=(user.email||'').toLowerCase().trim();
  _adminListLoaded = false;
  if(_isSuperAdmin(email)){
    _adminsRef=_dbref('admins');
    _adminsRef.on('value', function(snap){
      var d = snap.val() || {};
      _adminListFromDB = Object.keys(d).filter(function(k){return d[k]===true;}).map(_keyToEmail);
      _adminListLoaded = true;
      renderAdminList();
    }, function(err){
      console.warn('Cannot read /admins:', err && err.code);
      _adminListLoaded = true;
    });
    return;
  }
  _adminsRef=_dbref('admins/'+_emailToKey(email));
  _adminsRef.on('value', function(snap){
    var ok = snap.val()===true;
    var was = isAdmin;
    _adminListFromDB = ok ? [email] : [];
    _adminListLoaded = true;
    _recheckCurrentUser();   // concede el acceso, o lo retira si fue revocado
    if(!ok && !was && auth.currentUser){
      auth.signOut();
      try{ alert('Esta cuenta de Google no está autorizada para editar.'); }catch(e){_logErr("swallow",e);}
    }
  }, function(err){
    console.warn('Cannot read own /admins entry:', err && err.code);
    _adminListLoaded = true;
  });
}

function _recheckCurrentUser(){
  var user = auth.currentUser;
  if(!user) return;
  var nowAdmin = _isAdminEmail(user.email);
  if(nowAdmin === isAdmin) return;
  if(!nowAdmin && isAdmin){
    // Was admin, now revoked
    isAdmin = false; isShared = true;
    try{ alert('Su acceso de editor fue revocado.'); }catch(e){_logErr("swallow",e);}
    auth.signOut().then(function(){ window.location.href = window.location.pathname; });
    return;
  }
  // Newly admin (e.g., list loaded after auth)
  isAdmin = true; isShared = false;
  _cleanEditParam();
  applyAuthMode();
}

auth.onAuthStateChanged(function(user){
  authResolved = true;
  _loadAdminAccess(user);
  if(user && _isSuperAdmin(user.email)){
    isAdmin = true; isShared = false;
    _cleanEditParam();
  } else if(user){
    if(!_adminListLoaded){
      // List not loaded yet — public UI for now; _recheckCurrentUser will flip it
      isAdmin = false; isShared = true;
    } else if(_isAdminEmail(user.email)){
      isAdmin = true; isShared = false;
      _cleanEditParam();
    } else {
      isAdmin = false; isShared = true;
      auth.signOut();
      try{ alert('Esta cuenta de Google no está autorizada para editar.'); }catch(e){_logErr("swallow",e);}
    }
  } else {
    isAdmin = false; isShared = true;
  }
  applyAuthMode();
});

function _cleanEditParam(){
  try{
    var u=new URL(window.location.href);
    if(u.searchParams.has('edit')){
      u.searchParams.delete('edit');
      window.history.replaceState({}, '', u.pathname + (u.search?u.search:'') + u.hash);
    }
  }catch(e){_logErr("swallow",e);}
}

function _waitForGIS(timeoutMs){
  return new Promise(function(resolve, reject){
    var start = Date.now();
    (function check(){
      if(typeof google!=='undefined' && google.accounts && google.accounts.id){
        return resolve();
      }
      if(Date.now()-start > timeoutMs) return reject(new Error('GIS load timeout'));
      setTimeout(check, 100);
    })();
  });
}

function _initGIS(){
  if(_gisInitialized) return;
  google.accounts.id.initialize({
    client_id: ADMIN_OAUTH_CLIENT_ID,
    callback: handleGoogleCredential,
    auto_select: false,
    cancel_on_tap_outside: true,
    use_fedcm_for_prompt: true
  });
  _gisInitialized = true;
}

function handleGoogleCredential(response){
  if(!response||!response.credential){
    try{ alert('No se recibió credencial de Google.'); }catch(e){_logErr("swallow",e);}
    return;
  }
  // Exchange the Google id_token for a Firebase credential
  var credential = firebase.auth.GoogleAuthProvider.credential(response.credential);
  auth.signInWithCredential(credential).then(function(result){
    if(result && result.user && _isAdminEmail(result.user.email)){
      // Reload to clean URL so admin-only init runs from a fresh state
      window.location.href = window.location.pathname;
    }
    // Wrong account is handled by onAuthStateChanged (signs out + alert)
  }).catch(function(err){
    console.error('signInWithCredential error:', err);
    try{ alert('Error al iniciar sesión: '+(err.message||err.code||'desconocido')); }catch(e){_logErr("swallow",e);}
  });
}

function loginAsAdmin(){
  _waitForGIS(8000).then(function(){
    _initGIS();
    _showGoogleLoginModal();
  }).catch(function(err){
    console.error('GIS not loaded:', err);
    try{ alert('La librería de Google no se cargó. Refresque la página y pruebe de nuevo.'); }catch(e){_logErr("swallow",e);}
  });
}

function _showGoogleLoginModal(){
  var modal = document.getElementById('googleLoginModal');
  if(!modal){
    modal = document.createElement('div');
    modal.id = 'googleLoginModal';
    modal.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
    modal.innerHTML='<div class="login-box"><h3>Acceso administrador</h3><p>Inicie sesión con la cuenta autorizada</p><div id="googleSignInButton" style="display:flex;justify-content:center;margin-bottom:16px"></div><button class="adm-btn" onclick="document.getElementById(\'googleLoginModal\').remove()">Cancelar</button></div>';
    document.body.appendChild(modal);
  } else {
    modal.style.display='flex';
  }
  google.accounts.id.renderButton(
    document.getElementById('googleSignInButton'),
    {type:'standard', theme:'filled_blue', size:'large', text:'signin_with', shape:'rectangular', logo_alignment:'left', width:280}
  );
}

function logoutAdmin(){
  // Sign out of Firebase + revoke GIS auto-select to force account picker next time
  if(typeof google!=='undefined' && google.accounts && google.accounts.id){
    try{ google.accounts.id.disableAutoSelect(); }catch(e){_logErr("swallow",e);}
  }
  auth.signOut().then(function(){
    // Redirect to clean public URL
    window.location.href = window.location.pathname;
  });
}

function applyAuthMode(){
  // Toggle UI between admin (editor) and public (shared) mode
  var eb = document.getElementById('mapEditBar');
  var cfgBtn = document.getElementById('btnConfig');
  var modal = document.getElementById('sharedModal');
  var glModal = document.getElementById('googleLoginModal');
  var loginBtn = document.getElementById('btnAdminLogin');
  var logoutBtn = document.getElementById('btnAdminLogout');
  isSuperAdmin = isAdmin && !!auth.currentUser && _isSuperAdmin(auth.currentUser.email);
  if(isAdmin){
    // El administrador que entra en un teléfono nuevo no se queda de espectador.
    if(window._espAuto){ window._espAuto=false; if(_spectatorMode){ _spectatorMode=false; _vg=null; _vgL=null; if(window._mapReady) try{ calc(); }catch(e){ _logErr('espAuto',e); } } }
    if(eb) eb.style.display='flex';
    document.querySelectorAll('.adminOnly').forEach(function(el){el.style.display='';});
    document.querySelectorAll('.superAdminOnly').forEach(function(el){el.style.display=isSuperAdmin?'':'none';});
    if(cfgBtn) cfgBtn.onclick = function(){openCfg();};
    if(modal) modal.style.display='none';
    if(glModal) glModal.remove();
    if(loginBtn) loginBtn.style.display='none';
    if(logoutBtn) logoutBtn.style.display='';
    if(isSuperAdmin) renderAdminList();
    _ensayoVigilar(); // por si otro administrador tiene un ensayo con otros teléfonos en marcha
    // Quien inicia sesión después de que la app arrancó también ve sus herramientas.
    if(window._mapReady&&typeof showAdminTools==='function') showAdminTools();
  } else {
    if(eb) eb.style.display='none';
    document.querySelectorAll('.adminOnly').forEach(function(el){el.style.display='none';});
    document.querySelectorAll('.superAdminOnly').forEach(function(el){el.style.display='none';});
    if(cfgBtn) cfgBtn.onclick = function(){reopenGroupSelector();};
    if(loginBtn) loginBtn.style.display='';
    if(logoutBtn) logoutBtn.style.display='none';
  }
  applyDayFilter();
  syncHeaderPad();
}

// A fixed header needs a body offset; a sticky header already occupies space.
// Keep this conditional so editor-only rows cannot create a duplicate gap.
function syncHeaderPad(){
  var hdr=document.querySelector('.hdr');
  if(!hdr) return;
  document.body.style.paddingTop=getComputedStyle(hdr).position==='fixed'?hdr.offsetHeight+'px':'0px';
}
window.addEventListener('resize', syncHeaderPad);
window.addEventListener('load', syncHeaderPad);

// ========== ADMIN LIST MANAGEMENT (super-admin only) ==========
function renderAdminList(){
  var container = document.getElementById('adminListContainer');
  if(!container) return;
  var html = '';
  ADMIN_SUPER_EMAILS.forEach(function(email){
    html += '<div class="adm-item"><span>'+_escapeHtml(email)+'</span><small>Administrador principal</small></div>';
  });
  _adminListFromDB.forEach(function(email){
    if(_isSuperAdmin(email)) return;
    html += '<div class="adm-item"><span>'+_escapeHtml(email)+'</span><button onclick="removeAdminEmail(\''+email.replace(/'/g,"\\'")+'\')" aria-label="Quitar editor" title="Quitar editor">🗑️</button></div>';
  });
  if(_adminListFromDB.filter(function(e){return !_isSuperAdmin(e);}).length === 0){
    html += '<div class="adm-empty">Sin editores adicionales</div>';
  }
  container.innerHTML = html;
}

function addAdminEmail(){
  var input = document.getElementById('newAdminEmail');
  if(!input) return;
  var email = (input.value||'').toLowerCase().trim();
  if(!email.match(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)){
    alert('Correo inválido. Tiene que ser un correo de Google (gmail.com o Workspace).');
    return;
  }
  if(_isSuperAdmin(email)){ alert('Ese correo ya es el administrador principal.'); input.value=''; return; }
  if(_adminListFromDB.indexOf(email) !== -1){ alert('Ese correo ya está en la lista.'); input.value=''; return; }
  _dbref('admins/' + _emailToKey(email)).set(true).then(function(){
    input.value='';
  }).catch(function(err){
    alert('Error al agregar: '+(err.message||err.code||'desconocido'));
  });
}

async function removeAdminEmail(email){
  if(!await customConfirm('¿Quitar a '+email+' como editor?\n\nVa a perder acceso de edición la próxima vez que use la app.')) return;
  _dbref('admins/' + _emailToKey(email)).remove().catch(function(err){
    alert('Error al quitar: '+(err.message||err.code||'desconocido'));
  });
}

// If URL has ?edit=1 and user isn't already authenticated, auto-open the login modal
(function(){
  var p = new URLSearchParams(window.location.search);
  if(!p.has('edit')) return;
  setTimeout(function(){
    if(!auth.currentUser) loginAsAdmin();
  }, 1500);
})();

// ========== PUSH NOTIFICATIONS (FCM) ==========
var fcmMessaging=null;
var pushSubscribed=false;
var VAPID_KEY='BCTlwjihU000PcnYjnMlRlbZFgG5bo88aTbk-P9gaYflY_xncobn9b85FiWV1RaEKgUxTUTgtF_vTzbjoP_gAMc';

function initPush(){
  if(fcmMessaging) return;
  try{
    fcmMessaging=firebase.messaging();
    // Foreground message handler
    fcmMessaging.onMessage(function(payload){
      var data=payload.data||{};
      var title=data.title||(isSEMode?'Santo Entierro · Sonsonate':'Jesús Nazareno · Sonsonate');
      var body=data.body||'Grupo actualizado';
      // Show in-app notification
      var notDiv=document.getElementById('pushNotiBanner');
      if(notDiv){
        notDiv.innerHTML='<b>'+_escapeHtml(title)+'</b><br>'+_escapeHtml(body);
        notDiv.style.display='block';
        setTimeout(function(){notDiv.style.display='none';},5000);
      }
      // Also vibrate
      if(navigator.vibrate) navigator.vibrate([200,100,200]);
    });
  }catch(e){console.log('FCM init error',e);}
}

// ---- Una sola alerta ----
// Un botón la enciende y la apaga. Llega con la app cerrada; si el teléfono no lo permite, queda
// con la app abierta (vibrateBeforeN). Las dos usan lo mismo: cuántos cambios antes y qué grupo.
function _conPush(){ try{ return !!localStorage.getItem('pushToken'); }catch(e){ return false; } }
function _alertaAntes(){
  var n=0; try{ n=+localStorage.getItem('pushAlertBefore')||0; }catch(e){}
  n=n||(+vibrateBeforeN||0)||3;
  return n>=5?5:(n===4?3:n);
}
// La alerta va con el grupo elegido al entrar. Solo el espectador, que no tiene grupo, escoge uno aquí.
function _alertaGrupo(){ if(!_spectatorMode) return 0; try{ return +localStorage.getItem('pushWatchGrp')||0; }catch(e){ return 0; } }
function alertasGuarda(){
  var a=document.getElementById('pushAlertBefore'), g=document.getElementById('pushWatchGrp');
  try{ if(a) localStorage.setItem('pushAlertBefore',+a.value||3); if(g&&_spectatorMode) localStorage.setItem('pushWatchGrp',+g.value||0); }catch(e){_logErr('alertasGuarda',e);}
  if(_conPush()) updatePushToken(); else if(vibrateBeforeN) setVibrateN(_alertaAntes());
  updatePushUI();
}
function _alertaSoloAbierta(){
  try{localStorage.removeItem('pushOff');}catch(e){_logErr('swallow',e);}
  setVibrateN(_alertaAntes()); updatePushUI();
}
function _alertaEspera(si){
  var b=document.getElementById('pushSubBtn'); if(!b) return;
  b.disabled=!!si;
  if(si){ b.setAttribute('aria-checked','true'); var e=document.getElementById('alertEstado'); if(e) e.textContent='Activando…'; }
}

function subscribePush(){
  if(!('Notification' in window)||!('serviceWorker' in navigator)){ _alertaSoloAbierta(); return; }
  // Already denied by browser - show instructions
  if(Notification.permission==='denied'){
    showPermissionHelp();
    return;
  }
  // Already granted - just get token
  if(Notification.permission==='granted'){
    getPushToken();
    return;
  }
  // La ventana de alertas ya explica para qué son: se pasa directo al permiso del navegador.
  requestBrowserPush();
}

function showPushPreDialog(){
  var d=document.createElement('div');
  d.id='pushPreDialog';
  d.className='dlg-overlay';
  d.innerHTML='<div class="dlg dlg-center">'
    +'<div class="dlg-icon"><svg class="ui-icon"><use href="#ui-bell"/></svg></div>'
    +'<div class="dlg-title">¿Quiere recibir alertas?</div>'
    +'<div class="dlg-msg">La app le avisa cuando su grupo esté por cargar, aunque esté cerrada.</div>'
    +'<button class="btn-primary" onclick="closePushPreDialog();requestBrowserPush()">Sí, activar alertas</button>'
    +'<button class="btn-ghost" onclick="closePushPreDialog()">Ahora no</button>'
    +'</div>';
  document.body.appendChild(d);
}
function closePushPreDialog(){
  var d=document.getElementById('pushPreDialog');if(d)d.remove();
}
function requestBrowserPush(){
  Notification.requestPermission().then(function(perm){
    if(perm==='granted'){
      getPushToken();
    } else {
      showPermissionHelp();
    }
  });
}
// modo: sin valor = la persona tocó «Activar» (se le confirma con una ventana);
// 'aviso' = acaba de aceptar el permiso del navegador (se le confirma con el
// aviso de arriba); 'callado' = ya tenía el permiso dado de antes (solo queda
// marcado el menú, sin ventanas).
function getPushToken(modo){
  var fallo=function(err){
    console.log('Push token error',err);
    _alertaEspera(false); updatePushUI();
    if(!modo) alert('No se pudieron activar las alertas. Revise su señal y pruebe de nuevo.');
  };
  if(!fcmMessaging) initPush();
  if(!fcmMessaging||!('serviceWorker' in navigator)){
    if(!modo) _alertaSoloAbierta();
    return;
  }
  if(!modo) _alertaEspera(true);
  var pide=navigator.serviceWorker.ready.then(function(reg){
    return fcmMessaging.getToken({vapidKey:VAPID_KEY,serviceWorkerRegistration:reg});
  });
  // Con mala señal puede no contestar nunca: a los 25 s se avisa y el interruptor vuelve a apagado.
  if(!modo) pide=Promise.race([pide,new Promise(function(_,no){setTimeout(function(){no(new Error('sin respuesta'));},window._alertaTope||25000);})]);
  pide.then(function(token){
    if(!token){ if(!modo) fallo('sin registro'); return; }
    pushSubscribed=true;
    _alertaEspera(false);
    _quitaRegistroViejo(token);
    try{localStorage.setItem('pushToken',token);localStorage.removeItem('pushOff');}catch(e){_logErr("swallow",e);}
    updatePushToken();
    updatePushUI();
    if(modo==='aviso'){ closePushPreDialog(); _pushNote('Alertas activadas','La app le avisará cuando su grupo esté por cargar.'); }
  }).catch(fallo);
}
// El teléfono puede renovar su registro: el anterior se borra para que no quede dos veces.
function _quitaRegistroViejo(nuevo){
  try{
    var v=localStorage.getItem('pushToken');
    if(v&&v!==nuevo) _dbref('pushTokens/'+_tokenToKey(v)).remove().catch(function(e){_logErr('registro viejo',e);});
  }catch(e){_logErr('registro viejo',e);}
}
// Al abrir con las alertas puestas: si el registro cambió, se guarda el nuevo (con el viejo no llegaría nada).
function _renuevaRegistro(){
  try{
    if(!_conPush()||!('Notification' in window)||Notification.permission!=='granted'||!('serviceWorker' in navigator)) return;
    if(!fcmMessaging) initPush();
    if(!fcmMessaging) return;
    navigator.serviceWorker.ready.then(function(reg){
      return fcmMessaging.getToken({vapidKey:VAPID_KEY,serviceWorkerRegistration:reg});
    }).then(function(token){
      if(!token||!_conPush()||token===localStorage.getItem('pushToken')) return;
      _quitaRegistroViejo(token);
      localStorage.setItem('pushToken',token);
      if(_pushRegKey) updatePushToken(); else _pushResync();
    }).catch(function(e){console.log('registro',e);});
  }catch(e){_logErr('renuevaRegistro',e);}
}
// Aviso corto arriba de la pantalla (el mismo recuadro de los avisos que llegan
// con la app abierta); se quita solo.
function _pushNote(titulo,texto){
  var n=document.getElementById('pushNotiBanner');
  if(!n) return;
  n.innerHTML='<b>'+_escapeHtml(titulo)+'</b><br>'+_escapeHtml(texto);
  n.style.display='block';
  setTimeout(function(){n.style.display='none';},5000);
}
// El navegador ya tiene el permiso dado pero la app no quedó registrada (pasa al
// aceptar la ventanita del navegador): termina de activar sola para que el menú
// quede marcado. No vuelve a activar si la persona tocó «Desactivar».
function _pushAuto(modo,n){
  try{
    if(!('Notification' in window)||Notification.permission!=='granted') return;
    if(localStorage.getItem('pushToken')||localStorage.getItem('pushOff')==='1') return;
    if(_spectatorMode&&!_alertaGrupo()) return; // sin grupo escogido no hay de qué avisar
    // Esperar el recorrido (de ahí salen las cargadas del grupo) y a que la
    // persona termine de elegir su grupo la primera vez.
    var sm=document.getElementById('sharedModal');
    var eligiendo=!!(sm&&sm.style.display&&sm.style.display!=='none');
    if(!(positions&&positions.length>1)||eligiendo){
      if((n||0)<40) setTimeout(function(){_pushAuto(modo,(n||0)+1);},2500);
      return;
    }
    getPushToken(modo);
  }catch(e){_logErr('pushAuto',e);}
}
// ¿Hay alguna alerta encendida? (avisos con la app cerrada o la alerta de
// «mi cargada» con la app abierta)
function _alertsOn(){
  var tk=false;
  try{ tk=!!localStorage.getItem('pushToken'); }catch(e){}
  return tk||pushSubscribed||(typeof vibrateBeforeN==='number'&&vibrateBeforeN>0);
}
// Marca el botón «Alertas» que hubiera en pantalla. En vivo ya no tiene: el menú ☰ dice «Activadas».
function _alertsMark(){
  try{
    var on=_alertsOn();
    document.querySelectorAll('.lqa-btn[onclick*="openAlerts"]').forEach(function(b){
      b.classList.toggle('on',on);
      b.setAttribute('aria-pressed',on?'true':'false');
      b.setAttribute('aria-label',on?'Alertas activadas':'Alertas');
    });
  }catch(e){_logErr('alertsMark',e);}
}
// Mantiene al día el registro del aviso: al abrir la app (queda para la
// procesión de hoy) y cuando la persona cambia de grupo.
var _pushRegKey='', _pushRegBase='', _pushRegDay=-1;
function _pushResync(){
  try{
    if(!localStorage.getItem('pushToken')) return;
    if(!(positions&&positions.length>1)) return;
    var tp=+document.getElementById('cType').value||21;
    // Cargadoras: si los encargados cambian la distancia de la Virgen, el registro se rehace.
    var base=tp+'|'+(+document.getElementById('cG').value||5)+'|'+_alertaGrupo();
    var k=base+(tp===27?'|'+_virgenDesf()+'|'+_virgenMov():'');
    if(k===_pushRegKey) return;
    // Si solo cambió la distancia o el orden de las mujeres, se rehace estando en el día
    // del registro: mirar otro día no debe pasar el aviso a ese día.
    if(base===_pushRegBase&&_pushRegDay!==currentDay) return;
    _pushRegKey=k;
    updatePushToken();
  }catch(e){_logErr('pushResync',e);}
}
// Cuántos cambios va la Virgen detrás de Jesús (lo ajustan los encargados).
// Mismo dato que usa getEffCambio para la lista de cargadas.
function _virgenDesf(){
  var d=(window.liveGrupoData&&window.liveGrupoData.desfase!==undefined)?+window.liveGrupoData.desfase:+virgenDesfase;
  return d>0?d:0;
}
// Turnos corridos de las cargadoras. La Virgen no siempre cambia donde cambia Jesús: con una
// cuadra larga (un grupo carga dos cambios) los turnos se atrasan uno (+1); con una corta
// (dos grupos en un cambio) se adelantan uno (−1). Lo marcan los administradores.
function _virgenMov(){
  var m=(window.liveGrupoData&&window.liveGrupoData.movidos!==undefined)?+window.liveGrupoData.movidos:+virgenMovidos;
  return m||0;
}
// Grupo de mujeres que carga en el cambio c (1, 2, …): el orden de la lista, corrido.
function _grupoMujEn(c,saca){
  var n=getMujCount();
  return ((((saca-1+c-1-_virgenMov())%n)+n)%n)+1;
}
function showPermissionHelp(){
  var msg='Las notificaciones están bloqueadas.\n\n';
  msg+='Para activarlas:\n';
  msg+='1. Toque el candado 🔒 junto a la URL\n';
  msg+='2. Toque "Permisos" o "Configuración del sitio"\n';
  msg+='3. Cambie Notificaciones a "Permitir"\n';
  msg+='4. Recargue la página y vuelva a intentar';
  alert(msg);
}

function updatePushToken(){
  var token;try{token=localStorage.getItem('pushToken');}catch(e){_logErr("swallow",e);}
  if(!token) return;
  var grupo=+document.getElementById('cG').value||5;
  var tipo=+document.getElementById('cType').value||21;
  // Cargadoras: el orden es el de las mujeres, no el de los hombres.
  var esMuj=(tipo===27);
  var saca=esMuj?(daySacaMuj[currentDay]||19):(daySaca[currentDay]||19);
  var watchGrp=_alertaGrupo();
  var actualWatch=watchGrp||grupo;
  var grpCount=(tipo===27)?getMujCount():getHomCount();
  var alertBefore=_alertaAntes();
  var tot=positions.length||44;
  
  // El servidor avisa contando los cambios de Jesús. La Virgen va «desf» cambios
  // atrás, así que las cargadas de las mujeres se anotan con esa distancia sumada.
  // Tope: las que caen cuando Jesús ya asentó se anotan de modo que el aviso
  // «Preparate» salga a más tardar cuando Jesús asienta (el servidor no cuenta más allá).
  var desf=esMuj?_virgenDesf():0;
  var topeV=tot+(alertBefore>0?alertBefore:3);
  // Find ALL cambios where this grupo carries
  var misCambios=[];
  var propia=esMuj&&!!_vProp(), totC=propia?positionsW.length:tot;
  for(var c=1;c<=totC;c++){
    var grpAtC=esMuj?_grupoMujEn(c,saca):((saca-1+c-1)%grpCount)+1;
    if(grpAtC===actualWatch) misCambios.push(esMuj?Math.min(_jDeV(c,desf),topeV):c);
  }
  
  // Find the NEXT cambio that hasn't passed yet
  var currentCambio=currentGrupoActual||0;
  var nextCambio=0;
  for(var j=0;j<misCambios.length;j++){
    if(misCambios[j]>currentCambio){
      nextCambio=misCambios[j];
      break;
    }
  }
  // If all passed, no alert needed
  var alertAtCambio=nextCambio>0?Math.max(1,nextCambio-alertBefore):0;
  
  _dbref('pushTokens/'+_tokenToKey(token)).set({
    token:token,
    grupo:grupo,
    tipo:tipo,
    watchGrp:actualWatch,
    alertAtCambio:alertAtCambio,
    alertCambio:nextCambio,
    alertBefore:alertBefore,
    allCambios:misCambios,
    desf:desf,
    // Para que el servidor rehaga las cargadas si corren los turnos o la distancia con la app cerrada.
    mov:esMuj?_virgenMov():0,
    saca:saca,
    nGrp:propia?0:grpCount, // con ruta propia (Viernes) el servidor usa allCambios tal cual
    tot:tot,
    day:currentDay,
    t:Date.now()
  });
  _pushRegBase=tipo+'|'+grupo+'|'+watchGrp;
  _pushRegKey=_pushRegBase+(esMuj?'|'+desf+'|'+_virgenMov():'');
  _pushRegDay=currentDay;
}

function updatePushUI(){
  _alertsMark();
  var btn=document.getElementById('pushSubBtn');
  if(!btn) return;
  var con=_conPush(), on=con||vibrateBeforeN>0;
  if(con) pushSubscribed=true;
  // Un interruptor; encendido, abre abajo cuántos cambios antes.
  var mio=+document.getElementById('cG').value||5, ps=document.getElementById('pushSettings'), est=document.getElementById('alertEstado');
  if(ps) ps.style.display=on?'block':'none';
  btn.disabled=false;
  btn.setAttribute('aria-checked',on?'true':'false');
  btn.onclick=on?unsubscribePush:subscribePush;
  if(est) est.textContent=(!on&&_spectatorMode)?'Apagado':'Grupo #'+(_alertaGrupo()||mio);
  if(!on) return;
  var sel=document.getElementById('pushWatchGrp'), ab=document.getElementById('pushAlertBefore');
  if(sel){
    var n=(+document.getElementById('cType').value===27)?getMujCount():getHomCount(), h='<option value="0">Grupo #'+mio+'</option>';
    for(var g=1;g<=n;g++) if(g!==mio) h+='<option value="'+g+'">Grupo #'+g+'</option>';
    sel.innerHTML=h;
    var w=_alertaGrupo(); sel.value=(w>0&&w!==mio&&w<=n)?w:0;
  }
  var cg=document.getElementById('alertGrupo'); if(cg) cg.style.display=_spectatorMode?'block':'none';
  if(ab) ab.value=_alertaAntes();
  var solo=document.getElementById('alertSolo');
  if(solo) solo.style.display=con?'none':'block';
}

function unsubscribePush(){
  var token;try{token=localStorage.getItem('pushToken');}catch(e){_logErr("swallow",e);}
  if(token){
    // Remove both the new safe key and the old truncated key (legacy
    // entries from devices that subscribed before _tokenToKey existed)
    _dbref('pushTokens/'+_tokenToKey(token)).remove();
    try{ _dbref('pushTokens/'+token.substring(0,20)).remove(); }catch(e){_logErr('legacy push key', e);}
  }
  try{
    localStorage.removeItem('pushToken');
    localStorage.removeItem('pushWatchGrp');
    localStorage.removeItem('pushAlertBefore');
    // La persona las apagó: no volver a activarlas solas aunque el permiso siga dado.
    localStorage.setItem('pushOff','1');
  }catch(e){_logErr("swallow",e);}
  _pushRegKey='';
  pushSubscribed=false;
  setVibrateN(0);
  updatePushUI();
}

function syncPushPrefs(){updatePushToken();}

// Auto-init push
setTimeout(function(){
  initPush();
  // Check if already subscribed
  if(localStorage.getItem('pushToken')) pushSubscribed=true;
  _alertsMark();
  // Con la app ya cargada: si están activadas, refrescar el registro (queda para
  // la procesión de hoy); si solo está dado el permiso, terminar de activar.
  setTimeout(function(){
    try{ if(localStorage.getItem('pushToken')){ _pushResync(); _renuevaRegistro(); } else _pushAuto('callado'); }catch(e){_logErr('push al abrir',e);}
  },4000);
},2000);
// El botón «Alertas» sale marcado desde que abre la app.
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',_alertsMark); else _alertsMark();

// ========== LIVE BROADCAST (runs first for everyone) ==========
_dbref('broadcast').on('value',function(snap){
  var d=snap.val();
  // El panel del administrador enseña si hay un mensaje puesto.
  window._msgTodos=(d&&d.text)?String(d.text):'';
  try{ _admMsgPon(); if($('admP')&&$('admP').style.display==='block'&&!window._admVista) updateAdminLiveControls(); }catch(eM){ _logErr('swallow',eM); }
  var banner=document.getElementById('broadcastBanner');
  if(!banner) return;
  if(!d||!d.text){
    banner.style.display='none';
    return;
  }
  document.getElementById('broadcastText').textContent=d.text;
  var ago=Math.round((Date.now()-d.t)/60000);
  document.getElementById('broadcastTime').textContent=ago<1?'Ahora mismo':ago<60?'Hace '+ago+' min':'Hace '+Math.floor(ago/60)+'h '+ago%60+'m';
  banner.style.display='block';
});

let urnaMarkers={jesus:null,virgen:null};
let urnaActive={jesus:false,virgen:false};
let urnaWatchIds={jesus:null,virgen:null};
let wakeLock=null;

// Los botones «Anda Jesús / Anda Virgen» salieron del mapa: el GPS del anda lo manda la aplicación aparte.
function showUrnaButton(){
  if(!isShared&&document.getElementById('bUrna')){
    document.getElementById('bUrna').style.display='block';
    document.getElementById('bUrnaV').style.display='block';
  }
}

async function requestWakeLock(){
  try{if('wakeLock' in navigator){wakeLock=await navigator.wakeLock.request('screen');}}catch(e){_logErr("swallow",e);}
}
function releaseWakeLock(){
  if(wakeLock){wakeLock.release();wakeLock=null;}
}

function toggleUrna(tipo){
  const btnId=tipo==='jesus'?'bUrna':'bUrnaV';
  if(!document.getElementById(btnId)) return;
  const label=tipo==='jesus'?'Anda Jesús':'Anda Virgen';
  const activeLabel=tipo==='jesus'?'Jesús ACTIVA':'Virgen ACTIVA';
  const bgOff=tipo==='jesus'?'rgba(220,38,38,.8)':'rgba(59,130,246,.8)';
  const bgOn=tipo==='jesus'?'rgba(220,38,38,1)':'rgba(59,130,246,1)';

  if(urnaActive[tipo]){
    if(urnaWatchIds[tipo]!==null){navigator.geolocation.clearWatch(urnaWatchIds[tipo]);urnaWatchIds[tipo]=null;}
    _dbref(tipo).remove();
    urnaActive[tipo]=false;
    saveUrnaState();
    if(!urnaActive.jesus&&!urnaActive.virgen){releaseWakeLock();stopKeepAlive();}
    document.getElementById(btnId).style.background=bgOff;
    document.getElementById(btnId).textContent=label;
    return;
  }
  if(!navigator.geolocation){alert('GPS no disponible');return;}
  
  _dbref(tipo).once('value',async function(snap){
    const d=snap.val();
    if(d&&d.t&&Date.now()-d.t<120000){
      if(!await customConfirm(label+' ya está siendo rastreada. ¿Tomar control?')) return;
    }
    urnaActive[tipo]=true;
    saveUrnaState();
    requestWakeLock();
    startKeepAlive();
    document.getElementById(btnId).style.background=bgOn;
    document.getElementById(btnId).textContent=activeLabel;
    startGPSWatch(tipo);
  });
}

function startGPSWatch(tipo){
  if(urnaWatchIds[tipo]!==null){navigator.geolocation.clearWatch(urnaWatchIds[tipo]);}
  var lastWrite={};
  urnaWatchIds[tipo]=navigator.geolocation.watchPosition(function(pos){
    var now=Date.now();
    if(lastWrite[tipo]&&now-lastWrite[tipo]<8000) return;
    lastWrite[tipo]=now;
    if(tipo==='jesus') window._lastRealGPS=now;
    _ponerAnda(tipo,{lat:pos.coords.latitude,lng:pos.coords.longitude,t:now});
  },function(err){
    console.log(tipo+' GPS error',err);
    // Auto-retry on error
    setTimeout(function(){
      if(urnaActive[tipo]) startGPSWatch(tipo);
    },5000);
  },{enableHighAccuracy:true, maximumAge:10000, timeout:15000});
}

// Save/restore GPS tracking state
function saveUrnaState(){
  try{localStorage.setItem('urnaActive',JSON.stringify(urnaActive));}catch(e){_logErr("swallow",e);}
}

function restoreUrnaState(){
  try{
    // Sin botón no habría cómo apagarlo: un teléfono que quedó mandando su GPS de antes no se reanuda.
    if(!document.getElementById('bUrna')){ localStorage.removeItem('urnaActive'); return; }
    var saved=localStorage.getItem('urnaActive');
    if(!saved) return;
    var state=JSON.parse(saved);
    if(state.jesus){
      urnaActive.jesus=true;
      requestWakeLock();
      startKeepAlive();
      startGPSWatch('jesus');
      var btn=document.getElementById('bUrna');
      if(btn){btn.style.background='rgba(220,38,38,1)';btn.textContent='Jesús ACTIVA';}
    }
    if(state.virgen){
      urnaActive.virgen=true;
      requestWakeLock();
      startKeepAlive();
      startGPSWatch('virgen');
      var btn2=document.getElementById('bUrnaV');
      if(btn2){btn2.style.background='rgba(59,130,246,1)';btn2.textContent='👑 Virgen ACTIVA';}
    }
  }catch(e){_logErr("swallow",e);}
}

// Keep-alive: prevent browser from killing the tab when screen is off
var _keepAliveTimer=null;
function startKeepAlive(){
  if(_keepAliveTimer) return;
  // Ping Firebase every 30s to keep connection alive
  _keepAliveTimer=setInterval(function(){
    if(!urnaActive.jesus&&!urnaActive.virgen){stopKeepAlive();return;}
    _dbref('online/'+_GPS_SESSION_ID).set(Date.now());
  },30000);
  // Show persistent notification to keep service worker alive
  if('Notification' in window&&Notification.permission==='granted'){
    navigator.serviceWorker.ready.then(function(reg){
      reg.showNotification('📡 Rastreando procesión',{
        body:'GPS activo — no cierre la app',
        icon:_asset('icon-192.png'),
        tag:'gps-active',
        requireInteraction:true,
        silent:true
      });
    }).catch(function(){});
  }
  showBlackScreenBtn();
}
function showBlackScreenBtn(){
  if(document.getElementById('blackScreenBtn')) return;
  var btn=document.createElement('div');
  btn.id='blackScreenBtn';
  btn.innerHTML='🌑 Pantalla negra';
  btn.style.cssText='position:fixed;bottom:70px;left:50%;transform:translateX(-50%);z-index:3002;background:rgba(0,0,0,.9);color:'+seAccent()+';font-size:13px;font-weight:700;padding:10px 20px;border-radius:22px;border:2px solid '+seAccent()+';cursor:pointer';
  btn.onclick=toggleBlackScreen;
  document.body.appendChild(btn);
}
function removeBlackScreenBtn(){
  var btn=document.getElementById('blackScreenBtn');if(btn)btn.remove();
  var ov=document.getElementById('blackScreenOverlay');if(ov)ov.remove();
}
function toggleBlackScreen(){
  var ov=document.getElementById('blackScreenOverlay');
  if(ov){ov.remove();return;}
  ov=document.createElement('div');
  ov.id='blackScreenOverlay';
  ov.style.cssText='position:fixed;top:0;left:0;right:0;bottom:0;background:#000;z-index:99999;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent';
  ov.innerHTML='<div style="text-align:center;color:#222;font-size:11px"><div style="font-size:20px;margin-bottom:6px">📡</div>GPS activo<br><span style="font-size:9px">Toque para volver</span></div>';
  ov.onclick=function(){ov.remove();};
  document.body.appendChild(ov);
}
function stopKeepAlive(){
  if(_keepAliveTimer){clearInterval(_keepAliveTimer);_keepAliveTimer=null;}
  // Remove persistent notification
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(function(reg){
      reg.getNotifications({tag:'gps-active'}).then(function(notifs){
        notifs.forEach(function(n){n.close();});
      });
    }).catch(function(){});
  removeBlackScreenBtn();
  }
}

document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='visible'){
    if(urnaActive.jesus||urnaActive.virgen){
      requestWakeLock();
      // Re-check GPS watches are alive
      if(urnaActive.jesus&&urnaWatchIds.jesus===null) startGPSWatch('jesus');
      if(urnaActive.virgen&&urnaWatchIds.virgen===null) startGPSWatch('virgen');
    }
    // Installed PWAs get aggressively suspended by the OS; the Firebase
    // WebSocket can die silently and never recover, so the live cargadas stop
    // arriving. Forcing offline→online wakes the channel and replays
    // subscriptions. Browser tabs don't hit this because their suspension
    // is lighter.
    try{ db.goOffline(); db.goOnline(); }catch(e){}
  }
});

// Same fix path when the device regains network after being offline.
window.addEventListener('online',function(){ try{ db.goOffline(); db.goOnline(); }catch(e){} });

// Después de un corte de señal la conexión puede volver «conectada» sin que llegue ningún dato.
// Al conectar se hace una lectura mínima; si nadie contesta, se reconecta. Cada intento espera
// más, para no cortar a quien solo tiene la señal lenta.
var _pulsoT=null, _pulsoN=0, _pulsoId=0, _PULSO_ESPERA=[8000,12000,18000,25000,40000];
function _pulsoPara(){ _pulsoId++; clearTimeout(_pulsoT); _pulsoT=null; }
function _pulso(){
  _pulsoPara();
  var id=_pulsoId, bien=function(){ if(id===_pulsoId){ _pulsoPara(); _pulsoN=0; } };
  _pulsoT=setTimeout(function(){
    if(id!==_pulsoId) return;
    _pulsoPara(); _pulsoN++;
    try{ db.goOffline(); db.goOnline(); }catch(e){ _logErr('pulso',e); }
  },_PULSO_ESPERA[Math.min(_pulsoN,_PULSO_ESPERA.length-1)]);
  db.ref('config/pulso').once('value',bien,bien); // no existe: solo importa que contesten
}
db.ref('.info/connected').on('value',function(s){ if(s.val()===true) _pulso(); else _pulsoPara(); });

// Auto-restore GPS on page load
setTimeout(function(){if(typeof restoreUrnaState==='function')restoreUrnaState();},3000);

// Por dónde va el anda en el cambio n (calle y referencia). R = ruta propia de la Virgen.
function _andaLugar(n,R){
  try{
    var p=(R||positions)[n-1]; if(!p) return '';
    var mc={lat:p.lat,lng:p.lng,num:n,lk:p.lk,w:!!R};
    if(!_streetRef(mc)&&!R) return '';
    var w=_displayRef(p.n||'',mc).replace(/\s*\(\s*\d{1,2}:\d{2}[^)]*\)\s*$/,'');
    if(/^(Salida|Regreso|Cortesías)$/.test(w)&&_streetRef(mc)) w=_streetRef(mc)+' ('+w+')';
    return w;
  }catch(e){ return ''; }
}
// Al tocar la imagen del anda en el mapa: quién la carga, por dónde va y de dónde sale ese dato.
function andaInfo(tipo){
  try{
    var mk=urnaMarkers[tipo]; if(!mk||!infoWin||!gmap) return;
    verCerrar();
    if(typeof updateBanners==='function') updateBanners();
    var esV=(tipo==='virgen');
    var nom=esV?(isSEMode?'Virgen Dolorosa':'María Santísima'):(isSEMode?'Santo Entierro':'Jesús Nazareno');
    var T=function(i){ var e=document.getElementById(i); return e?(e.textContent||'').trim():''; };
    var grp=T('grupo'+(esV?'Virgen':'Actual')+'Text');
    var cam=(liveGrupoData&&liveGrupoData.cambio)||0, tot=positions.length, lugar='', cuenta='';
    if(cam>0){
      if(esV){
        var RW=(positionsW.length>=2)?positionsW:null, vt=RW?RW.length:tot;
        var vc=Math.min(Math.max(1,_vDeJ(cam,liveGrupoData.desfase||0)),vt);
        lugar=_andaLugar(vc,RW); cuenta='Cambio '+vc+' de '+vt;
      } else {
        var cj=Math.min(cam,tot); lugar=_andaLugar(cj); cuenta='Cambio '+cj+' de '+tot;
      }
    }
    var d=(_andaLast[tipo]&&_andaLast[tipo].val)?_andaLast[tipo].val():null;
    var fuente=_enPausa()?'Procesión en pausa':((d&&!d.sim)?'Posición por GPS':'Posición estimada por la hora');
    var p=mk.getPosition(), la=p.lat(), ln=p.lng();
    infoWin.setContent('<div class="iw">'
      +'<div class="iw-title">'+nom+'</div>'
      +((grp||cuenta)?'<div class="iw-sub">'+_escapeHtml([grp,cuenta].filter(Boolean).join(' · '))+'</div>':'')
      +(lugar?'<div class="iw-ref">Va por: '+_escapeHtml(lugar)+'</div>':'')
      +'<div class="iw-kind">'+fuente+'</div>'
      +'<button class="iw-btn" onclick="comoLlegar('+la+','+ln+')">Cómo llegar</button>'
      +'<button class="iw-btn" onclick="openStreetView('+la+','+ln+')">Ver la calle</button>'
      +'</div>');
    infoWin.setPosition({lat:la,lng:ln});
    infoWin.open(gmap);
  }catch(e){ _logErr('andaInfo',e); }
}
function buscarAnda(tipo){
  const m=urnaMarkers[tipo];
  const nombre=tipo==='jesus'?'Jesús':'Virgen';
  const icon=tipo==='jesus'?'🔴':'🔵';
  if(!m){
    alert('La anda de '+nombre+' no está conectada en este momento');
    return;
  }
  if(_mapPend(function(){ _whenAnda(tipo,0); })) return;
  showView(0); _fitPend=false;
  if(_sigueAnda&&_sigueAnda!==tipo) _sigueAndaPon(null); // se va a ver la otra anda: deja de seguir la primera
  gmap.setCenter(m.getPosition());gmap.setZoom(18);
  const noti=document.getElementById('noti');
  noti.textContent=icon+' '+nombre+' localizada';
  noti.classList.add('show');
  setTimeout(()=>noti.classList.remove('show'),2000);
}

// ========== GPS AUTO-ADVANCE ==========
// El GPS manda siempre que llega su señal: ya no hay que encenderlo. toggleAutoGPS() se
// conserva (no tiene botón): apaga o enciende el seguir al GPS solo en este teléfono.
var autoAdvanceGPS=(function(){ try{ return localStorage.getItem('gpsNoSeguir')!=='1'; }catch(e){ return true; } })();
function toggleAutoGPS(){
  autoAdvanceGPS=!autoAdvanceGPS;
  window._manualAbierto=false; window._virgenAbierto=false;
  try{ if(autoAdvanceGPS) localStorage.removeItem('gpsNoSeguir'); else localStorage.setItem('gpsNoSeguir','1'); }catch(e){}
  updateAdminLiveControls();
  if(typeof renderLive==='function') renderLive();
}

// Track progress along the route as a "rail"
var railProgress=0;
var lastAutoAdvance=0;
var aheadCount=0;
var gpsReadings=[];
var virgenCambioGPS=0;
var virgenAheadCount=0;
var virgenLastAdvance=0;
var virgenGpsReadings=[];
var virgenGPSLastUpdate=0;
var jesusCambioGPS=0;
var jesusAheadCount=0;
var jesusGpsReadings=[]; // Independent Virgen tracking from GPS // collect readings during cooldown for averaging

function getRouteDistances(){
  var dists=[0];
  for(var i=1;i<positions.length;i++){
    var dlat=(positions[i].lat-positions[i-1].lat)*111320;
    var dlng=(positions[i].lng-positions[i-1].lng)*111320*Math.cos(positions[i].lat*Math.PI/180);
    dists.push(dists[i-1]+Math.sqrt(dlat*dlat+dlng*dlng));
  }
  return dists;
}

function projectOnRail(lat,lng){
  if(positions.length<2) return {dist:0,cambio:0};
  var cosLat=Math.cos(lat*Math.PI/180);
  var startSeg=Math.max(0,currentGrupoActual);
  var endSeg=Math.min(positions.length,currentGrupoActual+3);
  var bestDist=Infinity,bestCambio=startSeg;
  for(var i=startSeg;i<endSeg;i++){
    var distM=Math.sqrt(Math.pow((lat-positions[i].lat)*111320,2)+Math.pow((lng-positions[i].lng)*111320*cosLat,2));
    if(distM<bestDist){bestDist=distM;bestCambio=i+1;}
  }
  if(bestDist>80) return {dist:-1,cambio:-1};
  return {dist:bestCambio,cambio:bestCambio,distFromRoute:bestDist};
}

// ---- La Virgen por GPS ----
// Su cambio sale de su propio GPS, igual que el de Jesús: el punto de cambio más cercano de
// su ruta (a 50 m o menos), solo hacia adelante y con 3 lecturas seguidas. La app guarda
// «cuántos cambios va atrás de Jesús», así que lo que se mueve es ese número.
window._lastRealGPSV=0;
var gpsReadingsV=[], aheadCountV=0;
function _gpsVViva(){ return autoAdvanceGPS&&window._lastRealGPSV>0&&Date.now()-window._lastRealGPSV<GPS_TIMEOUT; }
function _cambioVirgenAhora(){ return _vDeJ(+currentGrupoActual||0,+virgenDesfase||0); }
function findNearestCambioV(lat,lng){
  var ruta=(positionsW.length>=2)?positionsW:positions;
  if(ruta.length<2) return -1;
  gpsReadingsV.push({lat:lat,lng:lng});
  if(gpsReadingsV.length>20) gpsReadingsV.shift();
  var rec=gpsReadingsV.slice(-3), aLat=0, aLng=0;
  for(var r=0;r<rec.length;r++){ aLat+=rec[r].lat; aLng+=rec[r].lng; }
  aLat/=rec.length; aLng/=rec.length;
  var cosV=Math.cos(aLat*Math.PI/180), vAct=_cambioVirgenAhora();
  var k0=Math.max(0,vAct-2), k1=Math.min(ruta.length,vAct+5), bestD=Infinity, bestP=-1;
  for(var k=k0;k<k1;k++){
    var dk=Math.sqrt(Math.pow((aLat-ruta[k].lat)*111320,2)+Math.pow((aLng-ruta[k].lng)*111320*cosV,2));
    if(dk<bestD){ bestD=dk; bestP=k; }
  }
  if(bestD>50) return -1;
  if(bestP+1<=vAct){ aheadCountV=0; return -1; }
  aheadCountV++;
  if(aheadCountV<3) return -1; // 3 lecturas seguidas, como Jesús
  aheadCountV=0; gpsReadingsV=[];
  return bestP+1;
}
// La Virgen llegó al cambio nv: se guarda como cambios atrás de Jesús. No pasa delante de él.
function _virgenPorGps(nv){
  var j=+currentGrupoActual||0;
  if(j<=0) return false;
  var d=Math.max(0,Math.min(30,j-Math.min(nv,j)));
  // En el tramo aparte del Viernes: la distancia con que la cuenta queda más cerca de su GPS.
  var P=_vProp();
  if(P&&j>P.S){ if(j>=P.H-1) return false; d=0; for(var k=1;k<=30;k++) if(Math.abs(_vDeJ(j,k)-nv)<Math.abs(_vDeJ(j,d)-nv)) d=k; }
  if(d===(+virgenDesfase||0)) return false;
  _ponerDesfase(d,true);
  return true;
}
// ---- Filtro del GPS ----
// Toda lectura de un GPS de verdad pasa por aquí antes de dibujarse o de mover el cambio:
//  · se pega al recorrido (cerca del cambio en que van); a más de 60 m del recorrido no se usa;
//  · si para llegar ahí el anda tendría que haber corrido (más de 40 m + 3 m por segundo), no se usa;
//  · no retrocede: un paso corto hacia atrás deja el anda donde estaba; uno largo no se usa.
// Una lectura que no se usa deja el anda donde estaba y no cuenta como señal. Si pasan 2 minutos
// sin una buena, se empieza de nuevo (y mientras tanto la app avanza por la hora, como siempre).
var GPS_F_LEJOS=60, GPS_F_HOLGURA=40, GPS_F_VEL=3, GPS_F_ATRAS=25, GPS_F_OLVIDO=120000;
var _gpsF={jesus:null,virgen:null};
function _gpsRuta(tipo){ return (tipo==='virgen'&&positionsW.length>=2)?positionsW:positions; }
function _gpsProyecta(tipo,p){
  var pts=_gpsRuta(tipo);
  if(!pts||pts.length<2) return null;
  var c=(tipo==='virgen')?_cambioVirgenAhora():(+currentGrupoActual||0);
  var i0=0, i1=pts.length-1;
  if(c>0){ i0=Math.max(0,c-5); i1=Math.min(pts.length-1,c+8); }
  var best=null;
  for(var i=i0;i<i1;i++){
    var a=pts[i], b=pts[i+1], dx=b.lng-a.lng, dy=b.lat-a.lat, l2=dx*dx+dy*dy;
    if(l2===0) continue;
    var t=((p.lng-a.lng)*dx+(p.lat-a.lat)*dy)/l2; t=Math.max(0,Math.min(1,t));
    var q={lat:a.lat+t*dy,lng:a.lng+t*dx}, dq=hd(p,q);
    if(!best||dq<best.d) best={lat:q.lat,lng:q.lng,d:dq,prog:i+t};
  }
  return best;
}
function _gpsFiltra(tipo,raw){
  var pr=_gpsProyecta(tipo,raw);
  if(!pr) return {ok:true,ll:raw}; // sin recorrido cargado no hay con qué comparar
  var ahora=Date.now(), u=_gpsF[tipo];
  if(u&&(u.dia!==currentDay||ahora-u.t>GPS_F_OLVIDO)) u=_gpsF[tipo]=null;
  var por='';
  if(pr.d>GPS_F_LEJOS) por='lejos';
  else if(u){
    var salto=hd(u,pr);
    if(salto>GPS_F_HOLGURA+GPS_F_VEL*(ahora-u.t)/1000) por='salto';
    else if(pr.prog<u.prog&&salto>GPS_F_ATRAS) por='atras';
  }
  if(por) return {ok:false,por:por,ll:u?{lat:u.lat,lng:u.lng}:null};
  if(u&&pr.prog<u.prog){ u.t=ahora; return {ok:true,ll:{lat:u.lat,lng:u.lng}}; }
  _gpsF[tipo]={lat:pr.lat,lng:pr.lng,prog:pr.prog,t:ahora,dia:currentDay};
  return {ok:true,ll:{lat:pr.lat,lng:pr.lng}};
}
function findNearestCambio(lat,lng){
  if(positions.length<2) return -1;
  gpsReadings.push({lat:lat,lng:lng,t:Date.now()});
  if(gpsReadings.length>20) gpsReadings.shift();
  var recent=gpsReadings.slice(-3);
  var avgLat=0,avgLng=0;
  for(var r=0;r<recent.length;r++){avgLat+=recent[r].lat;avgLng+=recent[r].lng;}
  avgLat/=recent.length;avgLng/=recent.length;
  var cosLat2=Math.cos(avgLat*Math.PI/180);
  var startK=Math.max(0,currentGrupoActual-2);
  var endK=Math.min(positions.length,currentGrupoActual+5);
  var bestD=Infinity,bestP=-1;
  for(var k=startK;k<endK;k++){
    var dk=Math.sqrt(Math.pow((avgLat-positions[k].lat)*111320,2)+Math.pow((avgLng-positions[k].lng)*111320*cosLat2,2));
    if(dk<bestD){bestD=dk;bestP=k;}
  }
  if(bestD>50) return -1;
  if(bestP+1<=currentGrupoActual){aheadCount=0;return -1;}
  aheadCount++;
  if(aheadCount<3) return -1; // 3 confirmations (~30 sec)
  aheadCount=0;
  gpsReadings=[];
  return bestP+1;
}

var rawGpsDots={};
var _smoothTimers={};
function smoothMove(tipo,target){
  var marker=urnaMarkers[tipo];
  if(!marker) return;
  _sigueAndaMueve(tipo,target);
  if(_smoothTimers[tipo]) cancelAnimationFrame(_smoothTimers[tipo]);
  var start=marker.getPosition();
  if(!start) return;
  var sLat=start.lat(),sLng=start.lng();
  var tLat=target.lat,tLng=target.lng;
  var dist=Math.abs(tLat-sLat)+Math.abs(tLng-sLng);
  if(dist<0.000001) return;
  // If jump is too big (>500m), skip animation
  if(dist>0.005){marker.setPosition(target);if(marker._ring)marker._ring.setCenter(target);return;}
  var duration=800;
  var startTime=performance.now();
  function step(now){
    if(!urnaMarkers[tipo]){_smoothTimers[tipo]=null;return;}
    var t=Math.min((now-startTime)/duration,1);
    t=1-Math.pow(1-t,2);
    var lat=sLat+(tLat-sLat)*t;
    var lng=sLng+(tLng-sLng)*t;
    urnaMarkers[tipo].setPosition({lat:lat,lng:lng});
    if(urnaMarkers[tipo]._ring) urnaMarkers[tipo]._ring.setCenter({lat:lat,lng:lng});
    if(t<1) _smoothTimers[tipo]=requestAnimationFrame(step);
    else _smoothTimers[tipo]=null;
  }
  _smoothTimers[tipo]=requestAnimationFrame(step);
}
function getAndaIcon(tipo){
  if(tipo==='jesus') return isSEMode?_asset('se-entierro-marker.png'):_asset('jesus-marker.png');
  return isSEMode?_asset('se-virgen-marker.png'):_asset('maria-marker.png');
}
function getAndaColor(tipo){
  if(isSEMode) return '#e8e8e8';
  return tipo==='jesus'?'#dc2626':'#3b82f6';
}
function listenAnda(tipo,imgUrl,color,zIdx){
  var cb=function(snap){
    _andaLast[tipo]=snap;
    if(!snap._local){ var _dB=snap.val(); if(_dB&&_dB.lat&&_dB.t&&Date.now()-_dB.t<=120000) _andaBaseT[tipo]=Date.now(); }
    // During Ensayo the rehearsal doesn't manipulate anda GPS positions, so
    // showing real production positions is harmless — and importantly the
    // stale-data cleanup still runs, so markers don't freeze on screen.
    const d=snap.val();
    if(!d||!d.lat||!d.lng||Date.now()-d.t>120000){
      if(urnaMarkers[tipo]){
        if(urnaMarkers[tipo]._ring){urnaMarkers[tipo]._ring.setMap(null);}
        urnaMarkers[tipo].setMap(null);urnaMarkers[tipo]=null;
      }
      if(rawGpsDots[tipo]){rawGpsDots[tipo].setMap(null);rawGpsDots[tipo]=null;}
      return;
    }
    if(d.sim&&isSEMode&&_ahsecViva(tipo)) return; // el GPS oficial manda sobre la posición por la hora
    const raw={lat:d.lat,lng:d.lng};
    var isRealGPS=(Date.now()-window._lastRealGPS<GPS_TIMEOUT);
    // GPS de verdad: pasa por el filtro (pegado al recorrido, sin brincos ni retrocesos). El reloj simulado, no.
    var fil=d.sim?null:_gpsFiltra(tipo,raw);
    var rech=!!fil&&!fil.ok;
    const ll=fil?fil.ll:(isRealGPS?snapToRoute(raw):raw);
    var curIcon=getAndaIcon(tipo);
    var curColor=getAndaColor(tipo);

    if(ll&&!urnaMarkers[tipo]&&gmap&&!window._mapsGap){
      urnaMarkers[tipo]=new google.maps.Marker({
        position:ll, map:gmap, zIndex:zIdx,
        icon:{
          url:curIcon,
          scaledSize:new google.maps.Size(54,66),
          anchor:new google.maps.Point(27,66)
        }
      });
      urnaMarkers[tipo]._iconUrl=curIcon;
      urnaMarkers[tipo].addListener('click',function(){ andaInfo(tipo); });
      urnaMarkers[tipo]._ring=new google.maps.Circle({
        center:ll,map:gmap,radius:15,
        fillColor:curColor,fillOpacity:0.25,
        strokeColor:curColor,strokeWeight:5,strokeOpacity:0.9,
        zIndex:zIdx-1
      });
    } else if(ll&&urnaMarkers[tipo]){
      smoothMove(tipo,ll);
      // Update icon if SE mode changed
      if(urnaMarkers[tipo]._iconUrl!==curIcon&&!window._mapsGap){
        urnaMarkers[tipo].setIcon({url:curIcon,scaledSize:new google.maps.Size(54,66),anchor:new google.maps.Point(27,66)});
        urnaMarkers[tipo]._iconUrl=curIcon;
        if(urnaMarkers[tipo]._ring){urnaMarkers[tipo]._ring.setOptions({fillColor:curColor,strokeColor:curColor});}
      }
    }
    // Show small raw GPS dot when real GPS is active (to see if drifting)
    if((isRealGPS||rech)&&tipo==='jesus'&&!isShared){
      if(!rawGpsDots[tipo]&&gmap&&!window._mapsGap){
        rawGpsDots[tipo]=new google.maps.Circle({
          center:raw,map:gmap,radius:4,
          fillColor:'#ff0',fillOpacity:0.8,
          strokeColor:'#ff0',strokeWeight:1,strokeOpacity:0.6,
          zIndex:zIdx+1
        });
      } else if(rawGpsDots[tipo]){
        rawGpsDots[tipo].setCenter(raw);
        rawGpsDots[tipo].setMap(gmap);
      }
    } else if(rawGpsDots[tipo]){
      rawGpsDots[tipo].setMap(null);
    }
    // GPS Auto-advance: if this is the main anda (jesus) and auto is on
    if(tipo==='jesus'&&autoAdvanceGPS&&!isShared&&!window._andaReplay&&!d.sim&&!rech){
      window._lastRealGPS=Date.now();
      // Sin interruptor: el GPS solo mueve el cambio el día de la procesión (o en ensayo).
      var nearCambio=_esHoyLaProcesion()?findNearestCambio(ll.lat,ll.lng):-1;
      if(nearCambio>0&&nearCambio>currentGrupoActual){
        // Track real rhythm (for display only, doesn't overwrite cMn)
        if(!window._grupoTimestamps) window._grupoTimestamps=[];
        window._grupoTimestamps.push({cambio:nearCambio,t:Date.now()});
        if(window._grupoTimestamps.length>=3){
          var ts=window._grupoTimestamps;
          var totalTime=ts[ts.length-1].t-ts[0].t;
          var totalCambios=ts[ts.length-1].cambio-ts[0].cambio;
          if(totalCambios>0){
            window._realRhythm=Math.round((totalTime/(totalCambios*60000))*10)/10;
          }
          if(window._grupoTimestamps.length>10) window._grupoTimestamps=window._grupoTimestamps.slice(-5);
        }
        var antesJ=currentGrupoActual;
        currentGrupoActual=nearCambio;
        // Con el GPS de la Virgen llegando, el avance de Jesús no la arrastra: ella avanza con el suyo.
        if(_gpsVViva()) virgenDesfase=Math.max(0,Math.min(30,(+virgenDesfase||0)+(nearCambio-antesJ)));
        var sacaH=daySaca[currentDay]||16;
        var tot=positions.length;
        var grp=((sacaH-1+nearCambio-1)%getHomCount())+1;
        var nombre=_nomCambioJ(nearCambio);
        liveGrupoData={cambio:nearCambio,grp:grp,nombre:nombre,tot:tot,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
        try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
        saveAll();
        updateGrupoUI();
        _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
        if(typeof renderLive==='function') renderLive();
        // Sync auto-time offset so it continues from here if GPS drops
        if(window._autoTimeRunning){
          var _stG=getStartTime();
          var mnG=+$('cMn').value||6;
          var dateStrG=dayDates[currentDay]||localDateStr(new Date());
          var startTimeG=new Date(dateStrG+'T'+String(_stG.h).padStart(2,'0')+':'+String(_stG.m).padStart(2,'0')+':00').getTime();
          var shouldBeG=startTimeG+_minDeCambio(nearCambio,mnG)*60000;
          window._autoTimeOffset=Math.round((shouldBeG-Date.now())/60000);
          if(typeof syncAutoState==='function') syncAutoState();
        }
      }
    }
    // La Virgen por GPS: su cambio lo da su propio GPS (se guarda como «cambios atrás de Jesús»).
    if(tipo==='virgen'&&autoAdvanceGPS&&!isShared&&!window._andaReplay&&!d.sim&&!rech){
      window._lastRealGPSV=Date.now();
      var nearV=_esHoyLaProcesion()?findNearestCambioV(ll.lat,ll.lng):-1;
      if(nearV>0) _virgenPorGps(nearV);
    }
  };
  _andaCb[tipo]=cb;
  _dbref(tipo).on('value',cb);
}
listenAnda('jesus',isSEMode?_asset('se-entierro-marker.png'):_asset('jesus-marker.png'),isSEMode?'#e8e8e8':'#dc2626',10000);
listenAnda('virgen',isSEMode?_asset('se-virgen-marker.png'):_asset('maria-marker.png'),isSEMode?'#e8e8e8':'#3b82f6',9998);

// AHSEC GPS tracking for SE mode
// ========== VIBRATION ALERTS ==========
var vibrateBeforeN=+(localStorage.getItem('vibrateBeforeN')||0);
function setVibrateN(n){
  vibrateBeforeN=n;
  localStorage.setItem('vibrateBeforeN',n);
  _alertsMark();
}
function populateAlertSelects(){
  // Populate vibrate select
  var vSel=document.getElementById('vibrateCfg');
  if(vSel&&vSel.options.length<=1){
    for(var vn=1;vn<=10;vn++){
      var opt=document.createElement('option');opt.value=vn;opt.textContent=vn+' cambio'+(vn>1?'s':'')+' antes';
      vSel.appendChild(opt);
    }
  }
  if(vSel) vSel.value=vibrateBeforeN;
  // Populate watch group select
  var wSel=document.getElementById('watchGrpCfg');
  var maxGrp=(+$('cType').value===27)?getMujCount():getHomCount();
  if(wSel){
    var curVal=+(localStorage.getItem('watchGroup')||0);
    while(wSel.options.length>1) wSel.remove(1);
    for(var wg=1;wg<=maxGrp;wg++){
      var opt2=document.createElement('option');opt2.value=wg;opt2.textContent='Grupo #'+wg;
      wSel.appendChild(opt2);
    }
    wSel.value=curVal;
  }
}
function checkVibrate(cambio){
  if(!window.myCarries||!myCarries.length) return;
  // 1. Carry alert. Con las alertas de app cerrada puestas, avisa el servidor: aquí no se repite.
  if(vibrateBeforeN&&!_conPush()){
    var wA=_alertaGrupo(), misA=wA?changes.filter(function(x){return x.grp===wA;}).map(function(x,i){return {num:x.num,ci:i+1,grp:x.grp};}):myCarries;
    var effC=cambio;
    // Cargadoras: sus cargadas se cuentan con los cambios de la Virgen, que va atrás de Jesús.
    if(cfg().t===27) effC=_vDeJ(cambio,_virgenDesf());
    for(var i=0;i<misA.length;i++){
      if(misA[i].num>effC){
        var diff=misA[i].num-effC;
        var claveA=currentDay+'|'+cfg().t+'|'+misA[i].num;
        if(diff<=vibrateBeforeN&&window._avisada!==claveA){
          window._avisada=claveA; // una vez por cargada
          _pushNote('¡Prepárese!','Grupo #'+misA[i].grp+' carga en '+diff+' cambio'+(diff>1?'s':''));
          if(navigator.vibrate) navigator.vibrate([300,100,300,100,500]);
          if('Notification' in window){
            if(Notification.permission==='granted'){
              try{new Notification('¡Prepárese!',{body:'Su cargada #'+misA[i].ci+' está a '+diff+' cambio'+(diff>1?'s':'')+' · Grupo #'+misA[i].grp,icon:_asset(isSEMode?'se-icon-192.png':'icon-192.png'),tag:'cargada-'+misA[i].ci,renotify:true});}catch(e){_logErr("swallow",e);}
            } else if(Notification.permission!=='denied'){
              Notification.requestPermission();
            }
          }
        }
        break;
      }
    }
  }
  // 2. Watch group alert
  var watchGrp=+(localStorage.getItem('watchGroup')||0);
  if(watchGrp>0&&changes.length>0){
    var saca=daySaca[currentDay]||defaultSacaH[currentDay];
    var grupoCnt=isSEMode?getHomCount():getHomCount();
    var currentGrp=((saca-1+cambio-1)%grupoCnt)+1;
    // How many cambios until watchGrp appears
    var found=false;
    for(var w=cambio;w<Math.min(cambio+10,changes.length+1);w++){
      var wGrp=((saca-1+w-1)%grupoCnt)+1;
      if(wGrp===watchGrp){
        var wDiff=w-cambio;
        if(wDiff<=10&&wDiff>=0){
          if(navigator.vibrate) navigator.vibrate([200,100,200,100,200,100,400]);
          if('Notification' in window&&Notification.permission==='granted'){
            try{new Notification('Grupo #'+watchGrp+(wDiff===0?' ¡AHORA!':' en '+wDiff+' cambio'+(wDiff>1?'s':'')),{body:wDiff===0?'El grupo que vigila está cargando ahora':'Faltan '+wDiff+' cambio'+(wDiff>1?'s':'')+' para el Grupo #'+watchGrp,icon:_asset(isSEMode?'se-icon-192.png':'icon-192.png'),tag:'watch-'+watchGrp,renotify:true});}catch(e){_logErr("swallow",e);}
          }
          found=true;
          break;
        }
      }
    }
  }
}
// Request notification permission on first interaction
document.addEventListener('click',function _reqNot(){
  if(_spectatorMode&&!_alertaGrupo()) return; // el que solo mira no tiene grupo: se le pide cuando escoja uno
  if('Notification' in window&&Notification.permission==='default'){
    // Si la persona acepta, las alertas quedan activadas y el menú marcado.
    try{
      var p=Notification.requestPermission();
      if(p&&p.then) p.then(function(perm){ if(perm==='granted') _pushAuto('aviso'); }).catch(function(){});
    }catch(e){_logErr('permiso de avisos',e);}
  }
  document.removeEventListener('click',_reqNot);
});

var _isSE=(typeof window!=='undefined'&&window._forceSE===true)||new URLSearchParams(window.location.search).has('se');
if(_isSE){
  // Fetch a single number from the AHSEC realtime DB. Returns null on
  // any failure (HTTP error, timeout, parse error, missing/zero value).
  // Relevo: una función en el servidor copia la posición de AHSEC a nuestra
  // propia base (/ahsec) cada pocos segundos. Así mil teléfonos la reciben por
  // la conexión que ya tienen abierta y a la base de AHSEC le llega una sola
  // consulta, no miles. Si el relevo no está fresco (función apagada o caída)
  // cada teléfono vuelve a preguntarle directo a AHSEC, como antes.
  var AHSEC_RELAY_FRESH_MS = 60000;
  var _ahsecRelay = null;
  var _AHSEC_RELAY_KEYS = {'latitud.json':'lat','longitud.json':'lng','latitud_V.json':'latV','longitud_V.json':'lngV'};
  _dbref('ahsec').on('value', function(s){ _ahsecRelay = s.val(); }, function(){ _ahsecRelay = null; });
  // undefined = el relevo no sirve ahora (ir directo); null = sin señal; número = valor
  function _ahsecFromRelay(path){
    var r = _ahsecRelay, k = _AHSEC_RELAY_KEYS[path];
    if(!r || !k || !r.t) return undefined;
    if(Math.abs(Date.now() - r.t) > AHSEC_RELAY_FRESH_MS) return undefined;
    var v = r[k];
    return (v===null||v===undefined||v===0) ? null : v;
  }
  async function _fetchAHSECValue(path){
    var _rv = _ahsecFromRelay(path);
    if(_rv !== undefined) return _rv;
    var ctrl = new AbortController();
    var timer = setTimeout(function(){ ctrl.abort(); }, 5000);
    try{
      var resp = await fetch('https://bd-recorrido-ahsec-default-rtdb.firebaseio.com/'+path+'?_='+Date.now(), {signal: ctrl.signal});
      if(!resp.ok) return null;
      var v = await resp.json();
      return (v===null||v===undefined||v===0) ? null : v;
    } catch(err){
      _logErr('AHSEC '+path, err);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // The AHSEC feed exposes only lat/lng with no timestamp, and the official app
  // leaves the last coordinates in place after the procession ends — a frozen,
  // non-zero coordinate would otherwise read as "en vivo" forever. We infer
  // freshness from movement: if the position hasn't changed in a few minutes the
  // feed is treated as inactive. Persisted so a frozen position is detected as
  // stale on the next app open instead of after a fresh grace window each time.
  var AHSEC_STALE_MS = 5*60*1000;
  var _ahsecMove;
  try{ _ahsecMove = JSON.parse(localStorage.getItem('ahsecMove')) || {}; }catch(e){ _ahsecMove = {}; }
  function _ahsecLive(key, lat, lng){
    var now = Date.now();
    var p = _ahsecMove[key];
    var moved = !p || Math.abs(p.lat-lat)>0.00004 || Math.abs(p.lng-lng)>0.00004; // ~4-5 m
    if(moved){ _ahsecMove[key] = {lat:lat, lng:lng, t:now}; try{ localStorage.setItem('ahsecMove', JSON.stringify(_ahsecMove)); }catch(e){} }
    return (now - _ahsecMove[key].t) < AHSEC_STALE_MS;
  }

  async function fetchAHSECGPS(){
    var statusParts = [];

    // ----- Jesus / Santo Entierro side -----
    try {
      var lat = await _fetchAHSECValue('latitud.json');
      if(lat == null){
        statusParts.push('Jesús ⚠️ sin señal');
      } else {
        var lng = await _fetchAHSECValue('longitud.json');
        if(lng != null){
          var ll = {lat:+lat, lng:+lng};
          var jLive = _ahsecLive('j', +lat, +lng);
          // Para el panel: cuenta como señal solo si se movió entre dos lecturas (recién abierta la app,
          // «en vivo» sale 5 minutos aunque el aparato lleve meses quieto).
          var _pj=window._ahsecJ;
          if(_pj&&(_pj.lat!==+lat||_pj.lng!==+lng)) window._ahsecJMov=Date.now();
          window._ahsecJ={lat:+lat,lng:+lng};
          statusParts.push('Jesús '+(jLive?'🟢 en vivo':'⚪ inactivo'));
          if(gmap&&!window._mapsGap&&_ahsecViva('jesus')){
            if(!urnaMarkers.jesus){
              urnaMarkers.jesus=new google.maps.Marker({position:ll,map:gmap,zIndex:10000,icon:{url:_asset('se-entierro-marker.png'),scaledSize:new google.maps.Size(54,66),anchor:new google.maps.Point(27,66)}}); urnaMarkers.jesus.addListener('click',function(){ andaInfo('jesus'); });
              urnaMarkers.jesus._ring=new google.maps.Circle({center:ll,map:gmap,radius:15,fillColor:'#e8e8e8',fillOpacity:0.25,strokeColor:'#e8e8e8',strokeWeight:5,strokeOpacity:0.9,zIndex:9999});
            } else {
              urnaMarkers.jesus.setPosition(ll); _sigueAndaMueve('jesus',ll);
              if(urnaMarkers.jesus._ring) urnaMarkers.jesus._ring.setCenter(ll);
            }
            // GPS tracking for banner (only when GPS Auto is ON)
            // Sin interruptor: solo el día de la procesión y si el aparato se movió hace poco (un punto
            // viejo guardado no cuenta como señal).
            if(autoAdvanceGPS&&positions.length>2&&_esHoyLaProcesion()&&window._ahsecJMov>0&&Date.now()-window._ahsecJMov<GPS_TIMEOUT){
              jesusGpsReadings.push({lat:ll.lat,lng:ll.lng});
              if(jesusGpsReadings.length>20) jesusGpsReadings.shift();
              var jRecent=jesusGpsReadings.slice(-3);
              var jAvgLat=0,jAvgLng=0;
              for(var jr=0;jr<jRecent.length;jr++){jAvgLat+=jRecent[jr].lat;jAvgLng+=jRecent[jr].lng;}
              jAvgLat/=jRecent.length;jAvgLng/=jRecent.length;
              if(jesusCambioGPS===0){
                var cosLatJI=Math.cos(jAvgLat*Math.PI/180);
                var bestJI=Infinity,bestJCI=0;
                for(var jii=0;jii<positions.length;jii++){
                  var dji=Math.sqrt(Math.pow((jAvgLat-positions[jii].lat)*111320,2)+Math.pow((jAvgLng-positions[jii].lng)*111320*cosLatJI,2));
                  if(dji<bestJI){bestJI=dji;bestJCI=jii+1;}
                }
                if(bestJI<80){
                  jesusCambioGPS=bestJCI;
                  if(!isShared){
                    currentGrupoActual=bestJCI;
                    var sacaH=5;var tot=positions.length;
                    var grp=((sacaH-1+bestJCI-1)%getHomCount())+1;
                    var nombre=_nomCambioJ(bestJCI);
                    liveGrupoData={cambio:bestJCI,grp:grp,nombre:nombre,tot:tot,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[4]||6,t:Date.now()};
                    currentDay=4;
                    _dbref('grupoActual/day4').set(liveGrupoData);
                  }
                  if(typeof renderLive==='function') renderLive();
                }
              } else {
                var nextJIdx=jesusCambioGPS;
                if(nextJIdx<positions.length){
                  var cosLatJ2=Math.cos(jAvgLat*Math.PI/180);
                  var bestJD=Infinity,bestJP=nextJIdx;
                  for(var jk=nextJIdx;jk<Math.min(positions.length,nextJIdx+3);jk++){
                    var djk=Math.sqrt(Math.pow((jAvgLat-positions[jk].lat)*111320,2)+Math.pow((jAvgLng-positions[jk].lng)*111320*cosLatJ2,2));
                    if(djk<bestJD){bestJD=djk;bestJP=jk;}
                  }
                  if(bestJD<=50&&bestJP>=nextJIdx){
                    jesusAheadCount++;
                    if(jesusAheadCount>=2){
                      jesusCambioGPS=bestJP+1;
                      jesusAheadCount=0;
                      jesusGpsReadings=[];
                      if(!isShared){
                        currentGrupoActual=bestJP+1;
                        var sacaH2=5;var tot2=positions.length;
                        var grp2=((sacaH2-1+jesusCambioGPS-1)%getHomCount())+1;
                        var nombre2=_nomCambioJ(jesusCambioGPS);
                        liveGrupoData={cambio:jesusCambioGPS,grp:grp2,nombre:nombre2,tot:tot2,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[4]||6,t:Date.now()};
                        currentDay=4;
                        _dbref('grupoActual/day4').set(liveGrupoData);
                        updateGrupoUI();
                      }
                      if(typeof renderLive==='function') renderLive();
                    }
                  } else { jesusAheadCount=0; }
                }
              }
            }
          }
        }
      }
    } catch(err){ _logErr('jesus AHSEC', err); }

    // ----- Virgen side -----
    try {
      var latV = await _fetchAHSECValue('latitud_V.json');
      if(latV != null){
        var lngV = await _fetchAHSECValue('longitud_V.json');
        if(lngV != null){
          var llV = {lat:+latV, lng:+lngV};
          var vLive = _ahsecLive('v', +latV, +lngV);
          var _pv=window._ahsecV;
          if(_pv&&(_pv.lat!==+latV||_pv.lng!==+lngV)) window._ahsecVMov=Date.now();
          window._ahsecV={lat:+latV,lng:+lngV};
          statusParts.push('Virgen '+(vLive?'🟢 en vivo':'⚪ inactivo'));
          if(gmap&&!window._mapsGap&&_ahsecViva('virgen')){
            if(!urnaMarkers.virgen){
              urnaMarkers.virgen=new google.maps.Marker({position:llV,map:gmap,zIndex:9998,icon:{url:_asset('se-virgen-marker.png'),scaledSize:new google.maps.Size(54,66),anchor:new google.maps.Point(27,66)}}); urnaMarkers.virgen.addListener('click',function(){ andaInfo('virgen'); });
              urnaMarkers.virgen._ring=new google.maps.Circle({center:llV,map:gmap,radius:15,fillColor:'#3b82f6',fillOpacity:0.25,strokeColor:'#3b82f6',strokeWeight:5,strokeOpacity:0.9,zIndex:9997});
            } else {
              urnaMarkers.virgen.setPosition(llV); _sigueAndaMueve('virgen',llV);
              if(urnaMarkers.virgen._ring) urnaMarkers.virgen._ring.setCenter(llV);
            }
          }
          if(positions.length>2&&_ahsecViva('virgen')){
            virgenGpsReadings.push({lat:llV.lat,lng:llV.lng});
            if(virgenGpsReadings.length>20) virgenGpsReadings.shift();
            var vRecent2=virgenGpsReadings.slice(-3);
            var vAvgLat2=0,vAvgLng2=0;
            for(var vr2=0;vr2<vRecent2.length;vr2++){vAvgLat2+=vRecent2[vr2].lat;vAvgLng2+=vRecent2[vr2].lng;}
            vAvgLat2/=vRecent2.length;vAvgLng2/=vRecent2.length;
            if(virgenCambioGPS===0){
              var cosLatVI2=Math.cos(vAvgLat2*Math.PI/180);
              var bestVI2=Infinity,bestVCI2=0;
              for(var vii2=0;vii2<positions.length;vii2++){
                var dvi2=Math.sqrt(Math.pow((vAvgLat2-positions[vii2].lat)*111320,2)+Math.pow((vAvgLng2-positions[vii2].lng)*111320*cosLatVI2,2));
                if(dvi2<bestVI2){bestVI2=dvi2;bestVCI2=vii2+1;}
              }
              if(bestVI2<80){
                virgenCambioGPS=bestVCI2;
                if(typeof renderLive==='function') renderLive();
              }
            } else {
              var nextVI2=virgenCambioGPS;
              if(nextVI2<positions.length){
                var cosLatV3=Math.cos(vAvgLat2*Math.PI/180);
                var bestVD3=Infinity,bestVP3=nextVI2;
                for(var vk3=nextVI2;vk3<Math.min(positions.length,nextVI2+3);vk3++){
                  var dvk3=Math.sqrt(Math.pow((vAvgLat2-positions[vk3].lat)*111320,2)+Math.pow((vAvgLng2-positions[vk3].lng)*111320*cosLatV3,2));
                  if(dvk3<bestVD3){bestVD3=dvk3;bestVP3=vk3;}
                }
                if(bestVD3<=50&&bestVP3>=nextVI2){
                  virgenAheadCount++;
                  if(virgenAheadCount>=2){
                    virgenCambioGPS=bestVP3+1;
                    virgenAheadCount=0;
                    virgenGpsReadings=[];
                    if(typeof renderLive==='function') renderLive();
                  }
                } else { virgenAheadCount=0; }
              }
            }
          }
        }
      }
    } catch(err){ _logErr('virgen AHSEC', err); }

    var el = document.getElementById('ahsecStatus');
    if(el){
      var live = statusParts.some(function(s){return s.indexOf('🟢')>-1;});
      el.textContent = '📡 GPS oficial — ' + (statusParts.length?statusParts.join(' · '):'sin señal');
      el.classList.toggle('ahsec-live', live);
      if(typeof syncHeaderPad==='function') syncHeaderPad();
    }
  }
  fetchAHSECGPS();
  setInterval(fetchAHSECGPS,10000);
  window._ahsecNow=fetchAHSECGPS; // para pedirla de una vez cuando el mapa llega tarde
}

// ========== GLOBAL REFERENCES (shared across all maps/days) ==========
// Cached in localStorage ('gr') and synced via positions/refsGlobal (a path the
// rules already permit). The listener ignores empty/null server values so a
// just-added "general" reference is never wiped by an optimistic revert.
_dbref('positions/refsGlobal').on('value',function(snap){
  if(typeof GLOBAL_WP_REF==='undefined') return;
  var d=snap.val();
  if(!d || !d.length) return; // keep local refs if the server has nothing
  GLOBAL_WP_REF.length=0;
  d.forEach(function(w){ if(w&&w.lat&&w.lng) GLOBAL_WP_REF.push({n:w.n||'',lat:w.lat,lng:w.lng,g:1}); });
  if(typeof _refVer!=='undefined') _refVer++;
  try{ if(typeof gmap!=='undefined'&&gmap&&typeof renderWPmarkers==='function') renderWPmarkers(); }catch(e){_logErr('refsGlobal render',e);}
  try{ if(typeof renderLiveImmediate==='function') renderLiveImmediate(); }catch(e){}
  try{ if(typeof renderTable==='function') renderTable(); }catch(e){}
});

// ========== ONLINE COUNTER ==========
// Una sola escritura al conectar; el servidor la borra al desconectarse.
// Antes cada teléfono reescribía su marca cada 30 s y además bajaba la lista
// completa cada 30 s para limpiarla: con ~1000 teléfonos eran miles de
// escrituras y varios GB por hora. Ahora solo los editores leen la lista
// (reglas) y solo ellos limpian lo que haya quedado colgado.
const ONLINE_MAX_AGE_MS=12*60*60*1000;
const myPresRef=_dbref('online/'+Math.random().toString(36).substr(2,9));
_dbref('.info/connected').on('value',function(snap){
  if(snap.val()===true){
    myPresRef.onDisconnect().remove();
    myPresRef.set(firebase.database.ServerValue.TIMESTAMP);
  }
});
// Al salir, el navegador puede dejar la página congelada con la conexión
// abierta y el servidor no se entera: se borra la marca a mano al irse y se
// vuelve a poner si la página regresa desde esa memoria.
window.addEventListener('pagehide',function(){ try{ myPresRef.remove(); }catch(e){} });
window.addEventListener('pageshow',function(ev){
  if(!ev.persisted) return;
  try{ myPresRef.onDisconnect().remove(); myPresRef.set(firebase.database.ServerValue.TIMESTAMP); }catch(e){}
});
// Se conserva el nombre: solo corre para editores, una vez al abrir.
function cleanStaleOnline(){
  if(isShared) return;
  _dbref('online').once('value',function(snap){
    var d=snap.val();
    if(!d) return;
    var now=Date.now();
    Object.keys(d).forEach(function(k){
      if(now-d[k]>ONLINE_MAX_AGE_MS){
        try{_dbref('online/'+k).remove();}catch(e){_logErr("swallow",e);}
      }
    });
  },function(){});
}
// Listen for count
function showAdminTools(){
  if(!isShared){
    document.getElementById('broadcastInput').style.display='block';
    document.getElementById('onlineCounter').style.display='block';
    if(window._adminToolsOn) return; // el contador se engancha una sola vez
    window._adminToolsOn=true;
    cleanStaleOnline();
    _dbref('online').on('value',function(snap){
      var d=snap.val();
      if(!d){document.getElementById('onlineCounter').textContent='👥 0';return;}
      var now=Date.now();
      var count=Object.keys(d).filter(function(k){return now-d[k]<ONLINE_MAX_AGE_MS;}).length;
      var oc=document.getElementById('onlineCounter'); oc.textContent='👥 '+count;
      oc.title=count+' conectado'+(count!==1?'s':'')+' ahora'; oc.setAttribute('aria-label',oc.title);
    });
  }
}

// ========== LIVE BROADCAST ==========
async function sendBroadcast(){
  const inp=document.getElementById('broadcastMsg');
  const msg=inp.value.trim();
  if(!msg) return;
  var okB=false;
  try{ okB=await customConfirm('¿Mandar este mensaje a todos los que tienen la app abierta?\n\n«'+msg+'»'); }catch(eB){_logErr('confirmMensaje',eB);}
  if(!okB) return;
  _dbref('broadcast').set({text:msg,t:Date.now()});
  inp.value='';
  _logAdmin('Mensaje a todos: «'+msg+'»');
}
function clearBroadcast(){
  _dbref('broadcast').remove();
  _logAdmin('Quitó el mensaje a todos');
}
// ========== GRUPO ACTUAL (admin marks current group) ==========
let currentGrupoActual=0;
var liveGrupoData=null;
var virgenDesfase=5;
var virgenMovidos=0;
var virgenMn=0; // 0 = same as Jesus, >0 = independent rhythm

function changeVirgenMn(delta){
  var current=virgenMn||+$('cMn').value||6;
  virgenMn=Math.max(1,Math.min(20,current+delta));
  if(liveGrupoData){liveGrupoData.virgenMn=virgenMn;}
  if(liveGrupoData&&liveGrupoData.cambio>0){
    try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
    saveAll();
    _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  }
  if(typeof renderLive==='function') renderLive();
}
var daySacaMuj=[19,27,13,22,14]; // saca de mujeres por día

function loadGrupoFromStorage(){
  try{
    var savedGrupo=localStorage.getItem('grupoActual_day'+currentDay);
    if(savedGrupo){
      var sg=JSON.parse(savedGrupo);
      if(sg&&sg.cambio){currentGrupoActual=sg.cambio;liveGrupoData=sg;}
      if(sg&&sg.desfase!==undefined) virgenDesfase=sg.desfase;
      if(sg&&sg.movidos!==undefined) virgenMovidos=sg.movidos;
      if(sg&&sg.virgenMn) virgenMn=sg.virgenMn;
      _dropStaleAnchor();
    }
  }catch(e){_logErr("swallow",e);}
}

var cronoInterval=null;

function updateCrono(){
  var el=document.getElementById('grupoCrono');
  var upEl=document.getElementById('grupoLastUpdate');
  if(!el) return;
  var cronoOff=!liveGrupoData||!liveGrupoData.t||liveGrupoData.cambio===0;
  if(el.parentNode&&el.parentNode.classList.contains('live-crono')) el.parentNode.hidden=cronoOff;
  if(cronoOff){
    el.textContent='0:00';
    if(upEl) upEl.textContent='';
    return;
  }
  // En pausa el contador se queda quieto.
  var elapsed=Math.max(0,Math.floor((_tiempoProc()-liveGrupoData.t)/1000));
  var min=Math.floor(elapsed/60);
  var sec=elapsed%60;
  el.textContent=min+':'+(sec<10?'0':'')+sec;
  if(upEl) upEl.textContent=''; // la hora de la última actualización repetía el contador
}

function startCrono(){
  if(cronoInterval) clearInterval(cronoInterval);
  cronoInterval=setInterval(updateCrono,1000);
}
startCrono();

function advanceGrupo(delta){
  if(changes.length===0&&positions.length>0) calc();
  // Cambios de Jesús (la lista en pantalla puede ser la de la Virgen).
  var tot=positions.length||changes.length;
  if(tot===0) return;
  // Se parte del cambio que se ve en pantalla, no de un número guardado que pudo quedarse atrás.
  _syncCambioShown();
  var antesC=currentGrupoActual;
  var maxCambio=tot+virgenDesfase;
  currentGrupoActual=Math.max(0,Math.min(maxCambio,currentGrupoActual+delta));
  var sacaH=daySaca[currentDay]||17;
  var grp=0,nombre='';
  if(currentGrupoActual>0&&currentGrupoActual<=tot){
    grp=((sacaH-1+currentGrupoActual-1)%getHomCount())+1;
    nombre=_nomCambioJ(currentGrupoActual);
  } else if(currentGrupoActual>0){
    grp=((sacaH-1+Math.min(currentGrupoActual,tot)-1)%getHomCount())+1;
  }
  liveGrupoData={cambio:currentGrupoActual,grp:grp,nombre:nombre,tot:tot,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:_tiempoProc()};
  try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
  saveAll();
  updateGrupoUI();
  _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  if(typeof renderLive==='function') renderLive();
  // Con el reloj automático encendido, el reloj sigue desde este cambio.
  if(window._autoTimeRunning&&currentGrupoActual>0){
    var _stA=getStartTime();
    var mn2=+$('cMn').value||6;
    var dateStr2=dayDates[currentDay]||localDateStr(new Date());
    var startTime2=new Date(dateStr2+'T'+String(_stA.h).padStart(2,'0')+':'+String(_stA.m).padStart(2,'0')+':00').getTime();
    // Hora en que este cambio empieza según el horario. Se redondea hacia arriba para
    // que el reloj no caiga unos segundos antes y regrese al cambio anterior.
    var shouldBeTime=startTime2+_minDeCambio(Math.min(currentGrupoActual,tot),mn2)*60000;
    window._autoTimeOffset=Math.ceil((shouldBeTime-_tiempoProc())/60000);
    if(typeof syncAutoState==='function') syncAutoState();
  }
  // Va después del ajuste del reloj, para que quede igual en los dos lugares de la base.
  if(typeof syncConfig==='function') syncConfig();
  if(antesC!==currentGrupoActual) _logAdmin('Cambio '+antesC+' → '+currentGrupoActual);
}
async function setGrupoManual(){
  var tot=positions.length||changes.length;
  var input=await customPrompt('¿En qué cambio van? (del 1 al '+tot+'; 0 = por salir)');
  if(input===null||String(input).trim()==='') return;
  var num=parseInt(input,10);
  if(isNaN(num)||num<0||num>tot){customAlert('Número inválido. Tiene que ser del 0 al '+tot+'.');return;}
  currentGrupoActual=num;
  var sacaH=daySaca[currentDay]||17;
  var grp=0,nombre='';
  if(num>0&&num<=tot){grp=((sacaH-1+num-1)%getHomCount())+1;nombre=_nomCambioJ(num);}
  liveGrupoData={cambio:num,grp:grp,nombre:nombre,tot:tot,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:_tiempoProc()};
  try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
  saveAll();
  updateGrupoUI();
  _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  if(typeof renderLive==='function') renderLive();
  if(window._autoTimeRunning&&num>0){
    var _stB=getStartTime();
    var mn3=+$('cMn').value||6;
    var dateStr3=dayDates[currentDay]||localDateStr(new Date());
    var startTime3=new Date(dateStr3+'T'+String(_stB.h).padStart(2,'0')+':'+String(_stB.m).padStart(2,'0')+':00').getTime();
    var shouldBeTime3=startTime3+_minDeCambio(num,mn3)*60000;
    window._autoTimeOffset=Math.ceil((shouldBeTime3-_tiempoProc())/60000);
    if(typeof syncAutoState==='function') syncAutoState();
  }
  if(typeof syncConfig==='function') syncConfig();
  _logAdmin('Cambio puesto a mano: '+num);
  if(typeof updateAdminLiveControls==='function') updateAdminLiveControls();
}
function changeDesfase(delta){
  _ponerDesfase(Math.max(0,Math.min(30,(+virgenDesfase||0)+delta)));
}
// Pone cuántos cambios va la Virgen atrás de Jesús. porGps: lo puso su GPS; ahí se escribe solo
// ese dato, para no pisar el cambio de Jesús que otro teléfono pudo mover en el mismo instante.
function _ponerDesfase(d,porGps){
  virgenDesfase=d;
  if(!liveGrupoData){
    // Antes de la salida todavía no hay avance: se guarda igual, en «por salir».
    liveGrupoData={cambio:0,grp:0,nombre:'',tot:positions.length||changes.length||0,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
  }
  liveGrupoData.desfase=virgenDesfase;
  var el=document.getElementById('desfaseNum');
  if(el) el.textContent=virgenDesfase;
  try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
  saveAll();
  if(porGps) _dbref('grupoActual/day'+currentDay+'/desfase').set(virgenDesfase);
  else _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  updateGrupoUI();
  if(typeof renderLive==='function') renderLive();
  // Lo que mueve el GPS no se anota en el registro (igual que el avance de Jesús por GPS).
  if(!porGps) _logAdmin('La Virgen va '+virgenDesfase+(virgenDesfase===1?' cambio':' cambios')+' atrás');
  if(porGps){ try{ updateAdminLiveControls(); }catch(e){ _logErr('swallow',e); } }
}
function changeMovidos(delta){
  virgenMovidos=Math.max(-10,Math.min(10,(+virgenMovidos||0)+delta));
  if(!liveGrupoData){
    liveGrupoData={cambio:0,grp:0,nombre:'',tot:positions.length||changes.length||0,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
  }
  liveGrupoData.movidos=virgenMovidos;
  try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
  saveAll();
  _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  // La lista de las cargadoras y su aviso siguen el turno corrido.
  if(+$('cType').value===27){ try{calc();}catch(e2){_logErr('calc movidos',e2);} }
  if(typeof _pushRegKey==='string'&&_pushRegKey) _pushResync();
  updateGrupoUI();
  setTimeout(function(){if(typeof renderLive==='function') renderLive();},100);
  _logAdmin('Virgen: cuadra '+(delta>0?'larga':'corta')+' (turnos corridos: '+virgenMovidos+')');
}

function updateGrupoUI(){
  if(!changes||changes.length===0) return;
  var tot=changes.length;
  // Update popup controls if open (ahora van en la ventana «Administrador»)
  if($('admP')&&$('admP').style.display==='block'){
    updateAdminLiveControls();
  }
  updateCrono();
  updateBanners();
  if(_vgL) renderMarkers(); // «Ver un grupo»: que la próxima se mueva con la procesión
}
// ========== SINGLE BANNER WRITER ==========
function updateBanners(){
  var container=document.getElementById('bannersContainer');
  if(!container) return;
  _dropStaleAnchor(); // por si las fechas llegaron después que el dato viejo
  var cambio=(liveGrupoData&&liveGrupoData.cambio)?liveGrupoData.cambio:0;
  var tot=positions.length||changes.length||147;
  var isMuj=(+$('cType').value===27);
  var isPast=isDayPast(currentDay);
  var hero=document.querySelector('.procession-hero');
  var heroTitle=document.getElementById('processionHeroTitle');
  if(hero){
    var heroImage=isSEMode?(isMuj?'se-virgen-v2.webp':'se-entierro-v2.webp'):(isMuj?'maria.jpg':'jesus.jpg');
    hero.style.setProperty('--hero-image','url("'+_asset(heroImage)+'")');
    // La foto de la portada sigue a la imagen que carga la persona (Jesús o la Virgen).
    var heroPhoto=hero.querySelector('.ph-photo');
    if(heroPhoto&&heroPhoto.getAttribute('data-img')!==heroImage){ heroPhoto.setAttribute('data-img',heroImage); heroPhoto.src=_asset(heroImage); }
  }
  if(heroTitle){
    heroTitle.textContent=isSEMode?(isMuj?'Virgen Dolorosa':'Santo Entierro de Cristo'):(isMuj?'María Santísima':'Jesús Nazareno');
  }
  // A past day is complete by definition. Pin the banner to the final cambio
  // so it doesn't flicker between the stale remote value (Firebase listener)
  // and the computed total (past-day render fallback).
  if(isPast && tot>0) cambio=tot;
  var procDone=(cambio>=tot&&tot>0)||isPast;
  document.body.classList.toggle('procession-complete',procDone);
  // Antes de salir las dos andas van en una sola fila, solo con el grupo que saca.
  document.body.classList.toggle('antes-salida',!procDone&&!(cambio>0));
  var heroState=document.getElementById('processionHeroStatus');
  if(heroState){
    heroState.textContent=procDone?'Temporada finalizada':(cambio>0?'Procesión en vivo':'Próxima salida');
    heroState.className='ph-status '+(procDone?'done':(cambio>0?'live':'soon'));
  }
  
  // Create banner HTML if not exists or mode changed
  var existingBanner=document.getElementById('grupoActualBanner');
  if(existingBanner&&window._bannerSEMode!==isSEMode){
    container.innerHTML='';existingBanner=null;
  }
  if(!existingBanner){
    window._bannerSEMode=isSEMode;
    var jLabel1=isSEMode?'Santo Entierro':'Jesús Nazareno';
    var vLabel=isSEMode?'Virgen Dolorosa':'María Santísima';
    var jImg=isSEMode?_asset('se-entierro-v2.webp'):_asset('jesus.jpg');
    var vImg=isSEMode?_asset('se-virgen-v2.webp'):_asset('maria.jpg');
    // Main banner = user's type (full with image)
    // Secondary = other type (slim line)
    var mainLabel=isMuj?vLabel:jLabel1;
    var mainImg=isMuj?vImg:jImg;
    var mainColor=isMuj?'59,130,246':'192,132,252';
    var mainTextColor=isMuj?'#93c5fd':'#c084fc';
    var mainId=isMuj?'Virgen':'Actual';
    var secId=isMuj?'Actual':'Virgen';
    var secLabel=isMuj?jLabel1:vLabel;
    var secIcon=isMuj?'\u271d\ufe0f':'\ud83d\udc51';
    var secColor=isMuj?'#c084fc':'#93c5fd';
    // Tarjeta grande = la imagen que carga la persona; fila chica = la otra.
    // .gb-v pinta la de la Virgen con el segundo color del tema (ver app.css).
    var secImg=isMuj?jImg:vImg;
    var chev='<svg class="ui-icon gb-chev" aria-hidden="true"><use href="#ui-chevron"/></svg>';
    var mainHtml='<div id="grupo'+mainId+'Banner" class="gb gb-main'+(isMuj?' gb-v':'')+'" title="Ver en el mapa" onclick="buscarAnda(\''+(isMuj?'virgen':'jesus')+'\')">'
      +'<img class="gb-photo" src="'+mainImg+'" alt="">'
      +'<div class="gb-body">'
      +'<div class="gb-top"><span class="gb-label">'+mainLabel+'</span><span id="grupo'+mainId+'State" class="gb-pill"></span></div>'
      +'<div id="grupo'+mainId+'Text" class="gb-num"></div>'
      +'<div id="grupo'+mainId+'Progress" class="gb-prog"></div>'
      +'</div>'+chev+'</div>';
    var secHtml='<div id="grupo'+secId+'Banner" class="gb gb-sec'+(isMuj?'':' gb-v')+'" title="Ver en el mapa" onclick="buscarAnda(\''+(isMuj?'jesus':'virgen')+'\')">'
      +'<img class="gb-photo" src="'+secImg+'" alt="">'
      +'<div class="gb-body">'
      +'<div class="gb-top"><span class="gb-label">'+secLabel+'</span><span id="grupo'+secId+'State" class="gb-pill"></span></div>'
      +'<div class="gb-bottom"><span id="grupo'+secId+'Text" class="gb-num"></span><span id="grupo'+secId+'Progress" class="gb-prog"></span></div>'
      +'</div>'+chev+'</div>';
    container.innerHTML=mainHtml+secHtml;
  }
  
  // Pill + next-change helpers
  function _setPill(el,txt,kind){ if(!el)return; el.textContent=txt||''; el.className='gb-pill '+(kind||''); }
  // Por dónde va la imagen: calle (y referencia) del cambio n. Vacío si ese punto no tiene calle.
  function _whereNow(n,R){
    try{
      var p=(R||positions)[n-1]; if(!p) return '';
      var mc={lat:p.lat,lng:p.lng,num:n,lk:p.lk,w:!!R};
      // En el tramo propio de la Virgen puede no haber calle en la tabla: vale su referencia.
      if(!_streetRef(mc)&&!R) return '';
      var w=_displayRef(p.n||'',mc).replace(/\s*\(\s*\d{1,2}:\d{2}[^)]*\)\s*$/,'');
      // En la salida, el regreso y las cortesías la tarjeta solo dice eso: acá se le antepone la calle.
      if(/^(Salida|Regreso|Cortesías)$/.test(w)&&_streetRef(mc)) w=_streetRef(mc)+' ('+w+')';
      return w;
    }catch(e){ return ''; }
  }
  // Renglón de avance: «Va por: …» en letra fuerte y lo demás debajo. La fila
  // chica no lo repite (no le cabe). Sin calle, queda el texto de siempre.
  function _setProg(el,where,viejo,parts){
    var rest=(where?parts:[viejo].concat(parts)).filter(Boolean).join(' · ');
    if(!where){ el.textContent=rest||'En recorrido'; return; }
    if(el.closest&&el.closest('.gb-sec')){ el.textContent=parts[0]||'En recorrido'; el.title=rest; return; }
    el.innerHTML='<span class="gb-where">Va por: '+_escapeHtml(where.replace(/\s*\(.*\)$/,''))+'</span>'+(rest?'<span class="gb-rest">'+_escapeHtml(rest)+'</span>':'');
  }
  // Es la hora del próximo cambio de Jesús. Con la lista de la Virgen en pantalla sale del
  // horario de él (el de ella puede llevar la pausa de las cortesías en otro cambio).
  function _nextChange(n){
    if(_listaEsMuj){ var cJ=cfg(); return (n>=0&&n<positions.length)?('Próximo cambio ~'+fmt(cJ.h*60+(cJ.hm||0)+_minDeCambio(n+1,cJ.mn))):''; }
    var nx=(changes&&changes[n])?changes[n]:null; return nx?('Próximo cambio ~'+nx.time):'';
  }
  function _animNum(el,val){
  if(el&&el.classList) el.classList.toggle('gb-levanta',/^Levanta/.test(val)); // palabra más larga: letra según el ancho
    if(!el||el.textContent===val)return; el.textContent=val; el.classList.remove('gb-num-flip'); void el.offsetWidth; el.classList.add('gb-num-flip'); }
  // "Asentó" tint: green for Jesús, muted gold for the Santo Entierro mourning theme
  var _doneBg=isSEMode?'rgba(180,153,99,.14)':'rgba(124,58,237,.2)';
  var _doneBorder=isSEMode?'rgba(180,153,99,.45)':'rgba(124,58,237,.5)';

  // Jesus/SE banner
  var jEl=document.getElementById('grupoActualText');
  var jProg=document.getElementById('grupoActualProgress');
  var jState=document.getElementById('grupoActualState');
  var jBanner=document.getElementById('grupoActualBanner');
  if(jEl){
    var sacaJ=daySaca[currentDay]||16;
    if(procDone){
      var lastJ=((sacaJ-1+Math.min(cambio,tot)-1)%getHomCount()+1);
      _animNum(jEl,'Grupo #'+lastJ);
      if(jProg) jProg.textContent=(currentDay>=3)?((isSEMode)?'Hasta el próximo año, Santo Entierro de Cristo':'Hasta el próximo año, Jesús Nazareno'):'Procesión completada';
      _setPill(jState,'ASENTÓ','done');
      if(jBanner) jBanner.classList.add('is-done');
    } else if(cambio>0){
      _animNum(jEl,'Grupo #'+((sacaJ-1+cambio-1)%getHomCount()+1));
      var streetJ=(liveGrupoData&&liveGrupoData.nombre||'').replace(/^Grupo\s*\d+\s*/i,'');
      var nxJ=_enPausa()?'Procesión en pausa':_nextChange(cambio);
      var camJ=(tot>0)?('Cambio '+Math.min(cambio,tot)+'/'+tot):'';
      if(jProg) _setProg(jProg,_whereNow(Math.min(cambio,tot)),streetJ,[camJ,nxJ]);
      _setPill(jState,_enPausa()?'EN PAUSA':'EN VIVO',_enPausa()?'soon':'live');
      if(jBanner) jBanner.classList.remove('is-done');
    } else {
      _animNum(jEl,'Levanta #'+sacaJ);
      if(jProg) jProg.textContent='';
      _setPill(jState,'POR SALIR','soon');
      if(jBanner) jBanner.classList.remove('is-done');
    }
  }
  // Virgen banner
  var vEl=document.getElementById('grupoVirgenText');
  var vProg2=document.getElementById('grupoVirgenProgress');
  var vState=document.getElementById('grupoVirgenState');
  var vBanner=document.getElementById('grupoVirgenBanner');
  if(vEl){
    if(procDone){
      var sacaM2=liveGrupoData?liveGrupoData.sacaMuj||daySacaMuj[currentDay]:daySacaMuj[currentDay]||22;
      var mov2=liveGrupoData?liveGrupoData.movidos||0:0;
      var totM2=_vProp()?positionsW.length:Math.min(cambio,tot);
      var lastM2=(((sacaM2-1+totM2-1-mov2)%getMujCount())+getMujCount())%getMujCount()+1;
      _animNum(vEl,'Grupo #'+lastM2);
      if(vProg2) vProg2.textContent=(currentDay>=3)?'Hasta el próximo año':'Procesión completada';
      _setPill(vState,'ASENTÓ','done');
      if(vBanner) vBanner.classList.add('is-done');
    } else if(cambio>0&&liveGrupoData){
      var desf=liveGrupoData.desfase||0;
      var sacaM=liveGrupoData.sacaMuj||daySacaMuj[currentDay]||6;
      var mov=liveGrupoData.movidos||0;
      var vCambio=Math.max(1,_vDeJ(cambio,desf));
      var vCambioGrp=vCambio-mov;
      // Con ruta propia, la Virgen tiene sus propios cambios (pueden ser más que los de Jesús).
      var vRt=(positionsW.length>=2)?positionsW:null;
      var vTot=vRt?vRt.length:tot;
      if(vCambio>=vTot){
        var lastM=(((sacaM-1+vTot-1-mov)%getMujCount())+getMujCount())%getMujCount()+1;
        _animNum(vEl,'Grupo #'+lastM);
        if(vProg2) vProg2.textContent=(currentDay>=3)?'Hasta el próximo año':'Procesión completada';
        _setPill(vState,'ASENTÓ','done');
        if(vBanner) vBanner.classList.add('is-done');
      } else {
        var grpM=(((sacaM-1+vCambioGrp-1)%getMujCount())+getMujCount())%getMujCount()+1;
        _animNum(vEl,'Grupo #'+grpM);
        if(vProg2) _setProg(vProg2,_whereNow(Math.min(vCambio,vTot),vRt),'',[]);
        _setPill(vState,_enPausa()?'EN PAUSA':'ESTIMADO',_enPausa()?'soon':'est');
        if(vBanner) vBanner.classList.remove('is-done');
      }
    } else {
      _animNum(vEl,'Levanta #'+(daySacaMuj[currentDay]||22));
      if(vProg2) vProg2.textContent='';
      _setPill(vState,'POR SALIR','soon');
      if(vBanner) vBanner.classList.remove('is-done');
    }
  }
  var jLabel1El=document.getElementById('grupoActualLabel1');
  if(jLabel1El) jLabel1El.textContent=isSEMode?'Santo Entierro de Cristo':'Venerada Imagen de Jesús Nazareno';
  var vLabel1El=document.getElementById('grupoVirgenLabel1');
  if(vLabel1El) vLabel1El.textContent=isSEMode?'Virgen Dolorosa':'María Santísima';
}
// ========== STREET VIEW ==========
var streetViewPano=null;
var _svService=null;
var _svMarca=null, _svPedido=0;
function _svAbierta(){ var sv=document.getElementById('streetView'); return !!sv&&sv.style.display==='block'; }
function _svRumbo(a,b){
  var k=Math.PI/180, y=(b.lng-a.lng)*Math.cos(a.lat*k), x=b.lat-a.lat;
  return (Math.atan2(y,x)/k+360)%360;
}
// Hacia dónde mira la cámara: al punto; si la foto se tomó casi encima, hacia donde sigue la ruta.
function _svMira(foto,p){
  if(hd(foto,p)>=3) return _svRumbo(foto,p);
  var l=_verRuta(), i=l.findIndex(function(q){ return q.lat===p.lat&&q.lng===p.lng; });
  if(i<0) return hd(foto,p)>1?_svRumbo(foto,p):0;
  for(var j=i+1;j<l.length;j++) if(hd(l[j],p)>8) return _svRumbo(p,l[j]);
  for(j=i-1;j>=0;j--) if(hd(l[j],p)>8) return _svRumbo(l[j],p);
  return 0;
}
// Dentro de la app, cada foto de la calle cuenta en la cuenta de Google (5,000 al mes gratis): queda
// solo para los editores. A la gente, y con el mapa gratis, se le abre en Google Maps, que no se cobra.
function _calleAfuera(){ return window._mapaLibre==='puesto'||!isAdmin||isShared; }
function openStreetView(lat,lng){
  var sv=document.getElementById('streetView');
  var mapEl=document.getElementById('map');
  var btn=document.getElementById('bStreet');
  if(!sv||!mapEl) return;
  if(_calleAfuera()){ try{ window.open('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat+'%2C'+lng,'_blank','noopener'); }catch(e){ _logErr('calle afuera',e); } return; }
  if(window._gmapsStubbed||!(window.google&&google.maps&&google.maps.StreetViewService)){
    alert('El mapa todavía se está cargando. Pruebe de nuevo en un momento.');
    return;
  }
  if(typeof infoWin!=='undefined'&&infoWin) infoWin.close();
  if(!_svService) _svService=new google.maps.StreetViewService();
  // Look up the nearest real panorama instead of forcing the exact (often
  // off-road) coordinate, which is what made Street View show a broken/blank
  // screen. Widen the search, and fall back to a clear message if there is no
  // coverage near this point.
  var pedido=++_svPedido, p={lat:lat,lng:lng}; // tocando ▶ rápido, solo vale la última
  _svService.getPanorama({location:p,radius:200,preference:'nearest'},function(data,status){
    if(pedido!==_svPedido) return;
    if(status==='OK'&&data&&data.location){
      mapEl.style.display='none';
      sv.style.display='block';
      if(btn) btn.style.display='block';
      if(window._verCi!==null) _verPon();
      if(!streetViewPano){
        streetViewPano=new google.maps.StreetViewPanorama(sv,{
          addressControl:false,fullscreenControl:true,
          motionTracking:false,motionTrackingControl:false
        });
      }
      streetViewPano.setPano(data.location.pano);
      var foto={lat:data.location.latLng.lat(),lng:data.location.latLng.lng()};
      streetViewPano.setPov({heading:_svMira(foto,p),pitch:-12});
      streetViewPano.setZoom(1);
      streetViewPano.setVisible(true);
      // Marca amarilla en el lugar del punto.
      if(!_svMarca) _svMarca=new google.maps.Marker({clickable:false,
        icon:{path:google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,scale:9,fillColor:'#fbbf24',fillOpacity:1,strokeColor:'#1d1522',strokeWeight:3}});
      _svMarca.setPosition(p); _svMarca.setMap(streetViewPano);
      var lejos=Math.round(hd(foto,p)), num=document.getElementById('edNavNum');
      if(editMode&&num&&(lejos>20||hd(foto,p)<3)) num.textContent+=lejos>20?' · Foto a '+lejos+' m del punto':' · Foto en el mismo punto';
    } else {
      if(_svAbierta()) closeStreetView();
      alert('No hay foto de la calle cerca de este punto.');
    }
  });
}
function closeStreetView(){
  _svPedido++;
  var sv=document.getElementById('streetView');
  var mapEl=document.getElementById('map');
  var btn=document.getElementById('bStreet');
  if(sv) sv.style.display='none';
  if(mapEl) mapEl.style.display='block';
  if(btn) btn.style.display='none';
  // El mapa vuelve en el cambio que se estaba viendo.
  if(window._verCi!==null&&gmap&&!window._gmapsStubbed){ _verPon(); var pv=_verRuta()[window._verCi]; if(pv) gmap.panTo(_edCentro(pv)); return; }
  if(editMode&&!editingWomen&&gmap&&!window._gmapsStubbed){ _edNavPon(); var p=positions[+window._edCi||0]; if(p) gmap.panTo(_edCentro(p)); }
}

// ========== CONFIG SYNC ==========
function syncConfig(){
  if(isShared) return;
  var st=getStartTime();
  var cfgData={
    // «s» es la saca de los HOMBRES: viendo a las mujeres no se pisa con la de ellas.
    s:(+document.getElementById('cType').value===27)?(daySaca[currentDay]||defaultSacaH[currentDay]):+document.getElementById('cS').value,
    h:st.h,
    hm:st.m,
    mn:+document.getElementById('cMn').value,
    date:dayDates[currentDay]||'',
    autoOffset:window._autoTimeOffset||0,
    mapLock:mapLocked[currentDay]?mapSavedView[currentDay]:null,
    t:Date.now()
  };
  if(currentDay===3){
    cfgData.cortH=VIER_CORTESIAS_CHANGE;
    cfgData.cortM=VIER_CORTESIAS_CHANGE_M;
    cfgData.cortMin=VIER_CORTESIAS_MIN;
  }
  _dbref('config/day'+currentDay).set(cfgData);
  _dbref('config/dates').set(dayDates);
}

// ========== MAP POSITIONS SYNC ==========
var syncTimer=null;
function syncPositions(){
  if(isShared) return;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(function(){
    var pts=positions.map(_serPt), eran=window._puntosBase&&window._puntosBase[currentDay];
    _dbref('positions/day'+currentDay).set(pts);
    // Un cambio más o uno menos en el recorrido: asienta otro grupo y los días que siguen se acomodan.
    if(!isSEMode&&pts.length>1&&eran!==pts.length) _ordenaGrupos(currentDay);
  },500);
}

// ========== START ALL DAY-DEPENDENT LISTENERS (called after initMap) ==========
var activeDayRefs=[];
function stopDayListeners(){
  activeDayRefs.forEach(function(r){r.off();});
  activeDayRefs=[];
}

// Ajustes de la Virgen que viajan dentro del avance: distancia detrás de Jesús, «movidos»,
// su ritmo y el grupo que saca de las mujeres. La base es la única que los manda, así que
// se toman aunque el avance del mismo dato se descarte por viejo. Devuelve si cambió algo.
function _takeVirgenSettings(d){
  if(!d||!liveGrupoData) return false;
  var cambio=false, ordenMuj=false, movC=false;
  try{
    if(d.desfase!==undefined&&d.desfase!==liveGrupoData.desfase){ liveGrupoData.desfase=d.desfase; virgenDesfase=d.desfase; cambio=true; }
    if(d.movidos!==undefined&&d.movidos!==liveGrupoData.movidos){ liveGrupoData.movidos=d.movidos; virgenMovidos=d.movidos; cambio=true; movC=true; }
    if(d.virgenMn&&d.virgenMn!==liveGrupoData.virgenMn){ liveGrupoData.virgenMn=d.virgenMn; virgenMn=d.virgenMn; cambio=true; }
    if(d.sacaMuj&&d.sacaMuj!==liveGrupoData.sacaMuj){ liveGrupoData.sacaMuj=d.sacaMuj; daySacaMuj[currentDay]=d.sacaMuj; cambio=true; ordenMuj=true; }
    if(d.sacaMuj&&+$('cType').value===27&&+$('cS').value!==d.sacaMuj&&document.activeElement!==$('cS')){
      $('cS').value=d.sacaMuj; cambio=true; ordenMuj=true;
      try{calc();}catch(e1){_logErr('calc sacaMuj',e1);}
    }
    if(!cambio) return false;
    if(movC&&+$('cType').value===27){ try{calc();}catch(e5){_logErr('calc movidos',e5);} }
    if(typeof _pushRegKey==='string'&&_pushRegKey){ if(ordenMuj) _pushRegKey='-'; _pushResync(); }
    try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e2){_logErr("swallow",e2);}
    try{updateGrupoUI();}catch(e3){_logErr('updateGrupoUI',e3);}
    try{if(typeof renderLive==='function') renderLive();}catch(e4){_logErr('renderLive',e4);}
  }catch(e){_logErr('takeVirgenSettings',e);}
  return cambio;
}

function startDayListeners(){
  stopDayListeners();
  if(typeof loadGrupoFromStorage==='function') loadGrupoFromStorage();
  if(typeof loadAutoState==='function') loadAutoState();
  // Grupo actual
  var gaRef=_dbref('grupoActual/day'+currentDay);
  activeDayRefs.push(gaRef);
  gaRef.on('value',function(snap){
    // Isolated rehearsal: don't let production data overwrite the local
    // state the editor is playing with.
    if(_ensayoSolo()) return;
    var d=snap.val();
    if(!d) return;
    // Reject snapshots older than what we already have (race-condition guard)
    if(liveGrupoData && d.t && liveGrupoData.t && d.t < liveGrupoData.t && !(d.rea&&d.rea>(window._reaVisto||0))){
      // El avance que trae es más viejo que el del teléfono y no se usa, pero los
      // ajustes de la Virgen sí: los encargados los escriben sin renovar esa hora.
      _takeVirgenSettings(d);
      return;
    }
    // Check for stale auto-completed data: if today and cambio>=tot, reset
    var nowDateGA=localDateStr(new Date());
    if(dayDates[currentDay]===nowDateGA&&d.cambio>0){
      var totGA=positions.length||changes.length||44;
      // Solo se limpia un «terminó» que quedó de antes de la salida de hoy (un ensayo); el final
      // de la procesión de hoy se respeta.
      if(d.cambio>=totGA&&!isShared&&(!d.t||d.t<_deriveDepartMs())){
        var resetD={cambio:0,grp:0,nombre:'',tot:totGA,desfase:d.desfase||0,movidos:d.movidos||0,sacaMuj:d.sacaMuj||daySacaMuj[currentDay],t:Date.now()};
        _dbref('grupoActual/day'+currentDay).set(resetD);
        currentGrupoActual=0;
        liveGrupoData=resetD;
        if(typeof renderLive==='function') renderLive();
        updateBanners();
        return;
      }
    }
    currentGrupoActual=d.cambio||0;
    liveGrupoData=d;
    if(d.rea) window._reaVisto=d.rea;
    // Dato viejo (otro año o ensayo): no pintarlo como si fuera en vivo.
    _dropStaleAnchor();
    if(d.desfase!==undefined) virgenDesfase=d.desfase;
    var movAntes=virgenMovidos;
    if(d.movidos!==undefined) virgenMovidos=d.movidos;
    // Cargadoras: si se corrieron los turnos de la Virgen, su lista se rehace.
    if(virgenMovidos!==movAntes&&+$('cType').value===27){ try{calc();}catch(e6){_logErr('calc movidos',e6);} }
    if(d.virgenMn) virgenMn=d.virgenMn;
    var sacaMujAntes=daySacaMuj[currentDay];
    if(d.sacaMuj) daySacaMuj[currentDay]=d.sacaMuj;
    // Cargadoras: su lista sigue el orden de las mujeres que está en la base
    // (igual que la de los hombres sigue «config»).
    var cambioOrdenMuj=false;
    if(d.sacaMuj&&+$('cType').value===27&&+$('cS').value!==d.sacaMuj&&document.activeElement!==$('cS')){
      $('cS').value=d.sacaMuj; cambioOrdenMuj=true;
      try{calc();}catch(e7){_logErr('calc sacaMuj',e7);}
    }
    // Alertas activadas: si cambió el orden de las mujeres o la distancia de la Virgen,
    // el aviso de las cargadoras los sigue.
    if(typeof _pushRegKey==='string'&&_pushRegKey){
      if(cambioOrdenMuj||daySacaMuj[currentDay]!==sacaMujAntes) _pushRegKey='-';
      _pushResync();
    }
    try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(d));}catch(e){_logErr("swallow",e);}
    try{updateGrupoUI();}catch(e8){_logErr('updateGrupoUI',e8);}
    try{if(typeof renderLive==='function') renderLive();}catch(e9){_logErr('renderLive',e9);}
    if(d.cambio!==window._lastSyncCambio){
      window._lastSyncCambio=d.cambio;
      try{checkVibrate(d.cambio);}catch(e10){_logErr('checkVibrate',e10);}
    }
  });
  // The Firebase websocket listener registered above is the single source
  // of truth for grupoActual updates. The previous backup XHR poll was
  // redundant — it duplicated the same data fetch over HTTP every 10s and
  // surfaced false-alarm Timeout banners on flaky mobile networks even
  // when realtime sync was working fine. Dropped on purpose; if the
  // websocket really did silently drop in production we'd add a smarter
  // health check instead.
  // Config sync
  if(!isShared){
    ['cS','cHour','cMin','cMn'].forEach(function(id){
      var el=document.getElementById(id);
      if(el) el.addEventListener('change',function(){setTimeout(function(){ if(!window._horaEnDuda) syncConfig(); },100);});
    });
    if($('cS')&&!window._sacaOye){ window._sacaOye=true; $('cS').addEventListener('change',function(){ var v=+this.value; setTimeout(function(){ _sacaAMano(v); },150); }); }
  }
  // Config sync - ALL users listen (not just shared)
  var cfgRef=_dbref('config/day'+currentDay);
  activeDayRefs.push(cfgRef);
  cfgRef.on('value',function(snap){
    var d=snap.val();
    if(!d) return;
    var changed=false, sacaAntes=daySaca[currentDay];
    // «s» es el grupo que saca de los HOMBRES. A quien está viendo a las mujeres no se le
    // cambia su orden: el de ellas llega con el avance («sacaMuj»).
    if(d.s&&+document.getElementById('cType').value===27){ if(daySaca[currentDay]!==d.s){daySaca[currentDay]=d.s;changed=true;} }
    else if(d.s&&+document.getElementById('cS').value!==d.s){document.getElementById('cS').value=d.s;daySaca[currentDay]=d.s;changed=true;}
    if(d.h!==undefined&&!_ensayoAqui()){var curSt=getStartTime();if(curSt.h!==d.h||curSt.m!==(d.hm||0)){setStartTimeUI(d.h,d.hm||0);changed=true;}}
    if(d.mn&&+document.getElementById('cMn').value!==d.mn){document.getElementById('cMn').value=d.mn;changed=true;}
    if(d.date&&!_ensayoAqui()&&dayDates[currentDay]!==d.date){dayDates[currentDay]=d.date;if($('cDate'))$('cDate').value=d.date;detectToday();changed=true;}
    if(d.autoOffset!==undefined) window._autoTimeOffset=_offsetVigente(d.autoOffset,d.t);
    if(d.mapLock){
      mapLocked[currentDay]=true;
      mapSavedView[currentDay]=d.mapLock;
      restoreMapView();
    } else if(d.mapLock===null&&mapLocked[currentDay]){
      mapLocked[currentDay]=false;
      mapSavedView[currentDay]=null;
      restoreMapView();
    }
    if(d.cortH) VIER_CORTESIAS_CHANGE=d.cortH;
    if(d.cortM) VIER_CORTESIAS_CHANGE_M=d.cortM;
    if(d.cortMin) VIER_CORTESIAS_MIN=d.cortMin;
    if(changed) calc();
    // El aviso con la app cerrada lleva las cargadas ya contadas: con otro orden se vuelve a registrar.
    if(daySaca[currentDay]!==sacaAntes&&typeof _pushRegKey==='string'&&_pushRegKey&&_pushRegDay===currentDay){ _pushRegKey='-'; _pushResync(); }
  });
  _sacaBaseOir();
  // Pausa de la procesión: les llega a todos.
  window._pausaDesde=0; window._pausaSabida=false; window._pausaIniT=Date.now();
  var pauRef=_dbref('config/pausa/day'+currentDay);
  activeDayRefs.push(pauRef);
  pauRef.on('value',function(snap){
    window._pausaSabida=true;
    if(_ensayoSolo()) return;
    var dp=snap.val();
    var p=_pausaVigente(dp&&dp.desde);
    if(p===window._pausaDesde) return;
    window._pausaDesde=p;
    if(p) _deriveLiveTick();
    _trasPausa();
  });
  // Listen for dates sync
  var datesRef=_dbref('config/dates');
  activeDayRefs.push(datesRef);
  datesRef.on('value',function(snap){
    var d=snap.val();
    if(!d||!Array.isArray(d)) return;
    var changed2=false;
    for(var di=0;di<d.length;di++){
      if(d[di]&&dayDates[di]!==d[di]&&!(window._ensayoReal&&window._ensayoReal.dia===di)){dayDates[di]=d[di];changed2=true;}
    }
    if(changed2){
      var newToday=detectToday();
      if($('cDate'))$('cDate').value=dayDates[currentDay];
      // Shared users: auto-switch to today's day — but never switch out of
      // the locked PWA scope (SE PWA stays on day 4, Nazareno PWA stays on 0-3).
      if(isShared&&newToday>=0&&newToday!==currentDay){
        var lockedScope=(window._forceSE===true)?(newToday===4):(newToday<=3);
        if(lockedScope) switchDay(newToday);
      }
    }
  });
  // Positions sync - ALL users listen
  var posRef=_dbref('positions/day'+currentDay);
  activeDayRefs.push(posRef);
  posRef.on('value',function(snap){
    if(_ensayoSolo()) return;
    var d=snap.val();
    if(!d||!d.length) return;
    var newPos=d.filter(function(p){return p&&p.lat&&p.lng;}).map(_serPt);
    (window._puntosBase=window._puntosBase||{})[currentDay]=newPos.length;
    // Only update if different
    if(JSON.stringify(newPos)!==JSON.stringify(positions)){
      var wasEmpty=positions.length<2;
      positions=newPos;
      drawRouteLine();
      calc();
      if(wasEmpty&&positions.length>=2) fitBounds();
    }
  });
  // Women's positions sync
  var posRefW=_dbref('positions_w/day'+currentDay);
  activeDayRefs.push(posRefW);
  posRefW.on('value',function(snap){
    if(_ensayoSolo()) return;
    var d=snap.val();
    if(!d||!d.length){
      positionsW=[];
      // Sin ruta propia, la lista de las cargadoras vuelve a ser la del Nazareno.
      if(_listaEsMuj||(_vg&&_vg.t===27)) calc();
      return;
    }
    var newPosW=d.filter(function(p){return p&&p.lat&&p.lng;}).map(function(p){return{lat:p.lat,lng:p.lng,n:p.n||''};});
    if(JSON.stringify(newPosW)!==JSON.stringify(positionsW)){
      positionsW=newPosW;
      drawRouteLine();
      // La lista y los puntos del mapa de las cargadoras siguen la ruta de la Virgen.
      if(cfg().t===27||(_vg&&_vg.t===27)){ window._marcRehacer=true; calc(); }
    }
  });
}


// ========== Block 3: auto-advance time ==========
// Sync: fetch Firebase and UPDATE UI every 10 seconds
// ========== AUTO-AVANCE POR TIEMPO ==========
window._autoTimeRunning=false;
window._autoTimeTimer=null;
window._autoTimeOffset=0;
window._lastRealGPS=0;
// GPS oficial de la hermandad (Santo Entierro): no trae la hora, así que solo cuenta si este teléfono
// lo vio moverse hace menos de 2 minutos. Un punto quieto puede llevar meses guardado.
function _ahsecViva(tipo){ if(_ensayoSolo()) return false; var m=tipo==='virgen'?window._ahsecVMov:window._ahsecJMov; return m>0&&Date.now()-m<GPS_TIMEOUT; }
var GPS_TIMEOUT=120000; // 2 min — GPS can drop briefly between buildings

// ========== CLIENT-SIDE LIVE CAMBIO DERIVATION ==========
// Every client (spectator, cargador, admin) advances liveGrupoData locally
// from the last-known anchor + elapsed real time. That way the procession
// keeps moving in the UI even when no admin device is connected to push
// updates to Firebase. The last admin override that was written to Firebase
// is treated as the anchor; on tick we walk forward from it at the
// configured rhythm.
var _ANCHOR_STALE_MS=18*3600000;
// Minuto, contado desde la salida, en que empieza el cambio C según el horario de la lista
// (el cambio 1 empieza al salir; el Viernes cuenta la pausa de cortesías de los hombres).
// Santo Entierro: la hermandad da la hora de cada cambio (va en el nombre del punto) y no es pareja.
// Devuelve los minutos desde la salida en que empieza cada cambio, o null si no hay horario.
// El punto sin hora, o con una que no cuadra, toma la que le toca entre sus vecinos.
// (Lo mismo hace el servidor de alertas: horarioDe() en functions/avisos.js.)
var _horarioK=null,_horarioV=null;
function _horario(){
  if(currentDay!==4||!positions||positions.length<3) return null;
  var k=''; for(var j=0;j<positions.length;j++) k+=(positions[j].n||'')+'|';
  if(k!==_horarioK){ _horarioK=k; _horarioV=_horarioDe(positions.map(function(p){return p.n;})); }
  return _horarioV;
}
function _horarioDe(nombres){
  var n=nombres.length, T=new Array(n), base=null, ult=-1, con=0, i, j;
  for(i=0;i<n;i++){
    var m=String(nombres[i]||'').match(/\(\s*(\d{1,2}):(\d{2})\s*([ap])[^)]*\)/i); if(!m) continue;
    var t=(+m[1]%12+(m[3].toLowerCase()==='p'?12:0))*60+(+m[2]);
    if(base===null){ if(i) return null; base=t; T[0]=0; ult=0; con=1; continue; }
    t=(t-base+1440)%1440;
    if(t<=T[ult]||t-T[ult]>60*(i-ult)) continue;
    for(j=ult+1;j<i;j++) T[j]=T[ult]+(t-T[ult])*(j-ult)/(i-ult);
    T[i]=t; ult=i; con++;
  }
  if(con<2||con<n*0.6) return null;
  for(j=ult+1;j<n;j++) T[j]=T[j-1]+T[ult]/ult;
  return T;
}
// Cuánto dura un cambio (sin la pausa de cortesías: en ella el anda no se mueve).
function _durCambio(C,mn){ return _horario()?Math.max(0.1,_minDeCambio(C+1,mn)-_minDeCambio(C,mn)):mn; }
function _minDeCambio(C,mn){
  if(C<1) return -mn;
  var H=_horario();
  if(H){ var u=H.length; return C>=u?H[u-1]+(C-u)*mn:H[Math.floor(C)-1]+(H[Math.floor(C)]-H[Math.floor(C)-1])*(C%1); }
  var m=(C-1)*mn;
  if(currentDay===3&&C>=VIER_CORTESIAS_CHANGE) m+=VIER_CORTESIAS_MIN;
  return m;
}
// Al revés: en qué cambio va la procesión a los «e» minutos de la salida.
function _cambioEnMin(e,mn){
  if(!(e>=0)) return 0;
  var H=_horario();
  if(H){
    var u=H.length; if(e>=H[u-1]) return u+Math.floor((e-H[u-1])/mn);
    for(var i=1;i<u;i++) if(e<H[i]-1e-6) return i;
    return u;
  }
  if(currentDay===3){
    var iniC=(VIER_CORTESIAS_CHANGE-1)*mn;
    if(e>=iniC+VIER_CORTESIAS_MIN) e-=VIER_CORTESIAS_MIN;
    else if(e>=iniC) return Math.max(1,VIER_CORTESIAS_CHANGE-1); // en la pausa
  }
  return Math.floor(e/mn)+1;
}
// Pausa de la procesión. Mientras dura, la hora de la procesión se queda quieta en el
// momento en que se pausó (la misma para todos los teléfonos): nadie avanza. Al continuar,
// sigue donde quedó y el tiempo detenido queda contado como atraso.
window._pausaDesde=0;
function _pausaVigente(p){
  p=+p||0;
  if(!p) return 0;
  try{
    if(p<_deriveDepartMs()) return 0;            // de un ensayo o de otro año
    if(Date.now()-p>12*3600000) return 0;        // se quedó olvidada
    if(p>Date.now()+120000) return 0;
  }catch(e){_logErr('pausaVigente',e);}
  return p;
}
function _enPausa(){ return !!window._pausaDesde; }
// Hora de la procesión: la real, o la de la pausa si está detenida.
function _tiempoProc(){ return window._pausaDesde||Date.now(); }
function _trasPausa(){
  try{updateGrupoUI();}catch(e){_logErr('updateGrupoUI',e);}
  try{if(typeof renderLive==='function') renderLive();}catch(e2){_logErr('renderLive',e2);}
  try{if(typeof updateAdminLiveControls==='function') updateAdminLiveControls();}catch(e3){_logErr('adminLive',e3);}
}
async function pausarProcesion(){
  if(isShared||_enPausa()) return;
  if(!_procesionEnCurso()){ customAlert('La pausa es para cuando la procesión ya va caminando.'); return; }
  var ok=await _customDialog({message:'¿Pausar la procesión?\n\nTodos los teléfonos se quedan en el cambio '+liveGrupoData.cambio+' hasta que toque «Continuar».',okLabel:'Pausar',cancelLabel:'No'});
  if(!ok) return;
  _syncCambioShown();
  window._pausaDesde=Date.now();
  _dbref('config/pausa/day'+currentDay).set({desde:window._pausaDesde,t:window._pausaDesde});
  _logAdmin('Procesión en pausa (cambio '+currentGrupoActual+')');
  _trasPausa();
}
function continuarProcesion(){
  if(isShared||!_enPausa()) return;
  var desde=window._pausaDesde, ahora=Date.now();
  var dur=Math.max(0,ahora-desde);
  // Con el tiempo todavía detenido: en qué cambio quedó y a qué hora había empezado.
  var cam=_deriveCambioFromAnchor();
  var ini=window._derivT;
  if(cam===null||cam===undefined){ cam=(liveGrupoData&&liveGrupoData.cambio)||currentGrupoActual||0; ini=(liveGrupoData&&liveGrupoData.t)||desde; }
  if(!ini) ini=desde;
  var tot=positions.length||changes.length;
  var sacaH=daySaca[currentDay]||17;
  var grp=cam>0?((sacaH-1+Math.min(cam,tot)-1)%getHomCount())+1:0;
  var nombre=_nomCambioJ(cam);
  // 1.º el avance: el mismo cambio, con su hora corrida lo que duró la pausa.
  currentGrupoActual=cam;
  liveGrupoData=Object.assign({},liveGrupoData||{},{cambio:cam,grp:grp,nombre:nombre,tot:tot,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:Math.min(ini+dur,ahora),rea:ahora,der:null});
  window._reaVisto=ahora;
  try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
  saveAll();
  _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
  // 2.º el reloj: la procesión queda atrasada lo que duró la pausa.
  // Se calcula de cero: el reloj queda justo en ese cambio, con lo que ya llevaba al pausar.
  var mnC=+($('cMn')&&$('cMn').value)||6;
  var durC=Math.max(0.1,_minDeCambio(cam+1,mnC)-_minDeCambio(cam,mnC));
  var llevaC=Math.max(0,Math.min(durC-0.05,(desde-ini)/60000));
  window._autoTimeOffset=Math.round((_minDeCambio(cam,mnC)+llevaC-(ahora-_deriveDepartMs())/60000)*100)/100;
  if(typeof syncAutoState==='function') syncAutoState();
  if(typeof syncConfig==='function') syncConfig();
  // 3.º se quita la pausa.
  window._pausaDesde=0;
  _dbref('config/pausa/day'+currentDay).set({desde:0,t:ahora});
  _logAdmin('Procesión continúa (pausa de '+Math.max(1,Math.round(dur/60000))+' min, cambio '+cam+')');
  _trasPausa();
  if(window._autoTimeRunning) autoTimeStep();
}
// Los botones del administrador trabajan con el cambio que se ve en pantalla.
function _syncCambioShown(){
  if(liveGrupoData&&typeof liveGrupoData.cambio==='number'&&liveGrupoData.cambio>=0) currentGrupoActual=liveGrupoData.cambio;
}
function _esHoyLaProcesion(){
  if(_ensayoAqui()) return true;
  return _esSuDia(currentDay);
}
function _procesionEnCurso(){
  return _esHoyLaProcesion()&&!!liveGrupoData&&liveGrupoData.cambio>0;
}
// Un ajuste del reloj guardado más de 18 h antes de la salida es de un ensayo o de otro año.
function _offsetVigente(off,t){
  off=+off||0;
  if(!off) return 0;
  try{ if(t&&t<_deriveDepartMs()-_ANCHOR_STALE_MS) return 0; }catch(e){_logErr('offsetVigente',e);}
  return off;
}
function toggleAntesSalir(abrir){
  window._antesAbierto=!!abrir;
  updateAdminLiveControls();
}
// Registro corto de lo que mueven los administradores. Se guarda con las iniciales, no con
// el nombre ni el correo (esa parte de la base se puede leer sin entrar).
function _adminIni(){
  try{
    var u=auth.currentUser;
    if(!u) return '';
    var n=(u.displayName||'').trim();
    if(n){ var p=n.split(/\s+/); return ((p[0].charAt(0)||'')+(p.length>1?(p[p.length-1].charAt(0)||''):'')).toUpperCase(); }
    return (u.email||'').slice(0,2).toUpperCase();
  }catch(e){ return ''; }
}
function _logAdmin(txt){
  try{
    if(isShared||!txt) return;
    var ruta='config/registro/day'+currentDay;
    var nuevo={t:Date.now(),q:String(txt).slice(0,140),p:_adminIni()};
    // Se guardan solo los últimos 20 de cada día, uno tras otro para que no se pisen.
    window._logCola=(window._logCola||Promise.resolve()).then(function(){
      return _dbref(ruta).once('value').then(function(s){
        var a=s.val();
        a=Array.isArray(a)?a.filter(Boolean):(a?Object.keys(a).map(function(k){return a[k];}):[]);
        a.push(nuevo);
        if(a.length>20) a=a.slice(a.length-20);
        return _dbref(ruta).set(a);
      });
    }).catch(function(e){_logErr('logAdmin',e);});
  }catch(e){_logErr('logAdmin',e);}
}
function verRegistroAdmin(){
  var caja=$('admRegistro');
  if(!caja) return;
  caja.innerHTML='<div class="hint">Cargando…</div>';
  try{
    _dbref('config/registro/day'+currentDay).once('value').then(function(s){
      var d=s.val()||[];
      var a=(Array.isArray(d)?d:Object.keys(d).map(function(k){return d[k];})).filter(Boolean);
      a.sort(function(x,y){return (y.t||0)-(x.t||0);});
      if(!a.length){ caja.innerHTML='<div class="hint">Todavía no hay cambios anotados en este día.</div>'; return; }
      caja.innerHTML=a.slice(0,12).map(function(r){
        var f=new Date(r.t||0).toLocaleString('es-SV',{day:'2-digit',month:'2-digit',hour:'numeric',minute:'2-digit'});
        return '<div class="adm-reg"><span>'+_escapeHtml(f)+'</span><b>'+_escapeHtml(r.p||'—')+'</b><span>'+_escapeHtml(r.q||'')+'</span></div>';
      }).join('');
    }).catch(function(){ caja.innerHTML='<div class="hint">No se pudo leer el registro.</div>'; });
  }catch(e){ caja.innerHTML='<div class="hint">No se pudo leer el registro.</div>'; }
}
function _anchorStale(departMs){
  // En ensayo solo vale lo que se marcó desde que se encendió.
  if(_ensayoAqui()&&liveGrupoData&&liveGrupoData.t&&liveGrupoData.t<_ensayoSalida().getTime()) return true;
  return !!(liveGrupoData && liveGrupoData.t && liveGrupoData.t<departMs-_ANCHOR_STALE_MS);
}
function _deriveDepartMs(){
  var st=getStartTime();
  var dateStr=dayDates[currentDay]||localDateStr(new Date());
  return new Date(dateStr+'T'+String(st.h).padStart(2,'0')+':'+String(st.m).padStart(2,'0')+':00').getTime();
}
// Si lo guardado es de otro año o de un ensayo y el día aún no pasó, se
// muestra «por salir» (cambio 0) en vez de pintarlo como si fuera en vivo.
// Se conserva la marca de tiempo vieja para que un dato nuevo de un editor
// siga entrando.
function _dropStaleAnchor(){
  try{
    if(!liveGrupoData||!liveGrupoData.cambio) return;
    if(typeof isDayPast==='function' && isDayPast(currentDay)) return;
    if(!_anchorStale(_deriveDepartMs())) return;
    liveGrupoData=Object.assign({},liveGrupoData,{cambio:0,grp:0,nombre:''});
    currentGrupoActual=0;
  }catch(e){_logErr('dropStaleAnchor',e);}
}
function _deriveCambioFromAnchor(){
  if(!positions||!positions.length) return null;
  var total=positions.length;
  // Past days are pinned to the final cambio in switchDay; don't override.
  if(typeof isDayPast==='function' && isDayPast(currentDay)) return null;
  var mn=+($('cMn')&&$('cMn').value)||6;
  if(!(mn>0)) mn=6;
  var mnMs=mn*60000;
  var st=getStartTime();
  var dateStr=dayDates[currentDay]||localDateStr(new Date());
  var departMs=new Date(dateStr+'T'+String(st.h).padStart(2,'0')+':'+String(st.m).padStart(2,'0')+':00').getTime();
  // Admin's personal time-shift (offset) applies only on the admin device.
  var now=_tiempoProc()+(window._autoTimeOffset||0)*60000;
  // Ancla vieja: el último cambio guardado es de otro año o de un ensayo
  // (más de 18 h antes de la salida). No se arrastra a la procesión de hoy.
  var stale=_anchorStale(departMs);
  if(now<departMs){
    // El día de la procesión, antes de salir, un ancla vieja se muestra en 0.
    if(stale && departMs-now<_ANCHOR_STALE_MS) return 0;
    return null; // procession hasn't started
  }
  var derived, iniT;
  var vivo=(!stale && liveGrupoData && typeof liveGrupoData.cambio==='number' && liveGrupoData.t);
  if(vivo && (liveGrupoData.cambio>0 || liveGrupoData.t>departMs)){
    // Hay un cambio marcado (por un administrador, por el reloj automático o por este
    // mismo teléfono): desde su hora corre el horario. El ajuste del reloj no se suma otra vez.
    var cA=liveGrupoData.cambio, tA=liveGrupoData.t;
    derived=_cambioEnMin(_minDeCambio(cA,mn)+(_tiempoProc()-tA)/60000,mn);
    // En pausa: si este teléfono ya había pasado solo a un cambio que empezó después de la hora
    // de la pausa (reloj unos segundos adelantado), vuelve al cambio en que se pausó.
    var _vuelve=_enPausa()&&liveGrupoData.der&&tA>window._pausaDesde;
    if(derived<cA&&!_vuelve) derived=cA;
    if(_vuelve&&derived<1) derived=1;
    if(derived>total) derived=total;
    iniT=tA+(_minDeCambio(derived,mn)-_minDeCambio(cA,mn))*60000;
  } else {
    // Nadie ha marcado nada: manda el horario desde la hora de salida (el cambio 1 empieza al salir).
    derived=_cambioEnMin((now-departMs)/60000,mn);
    if(derived>total) derived=total;
    iniT=departMs-(window._autoTimeOffset||0)*60000+_minDeCambio(derived,mn)*60000;
  }
  if(derived<0) derived=0;
  // Hora exacta en que empezó ese cambio: con ella se sigue contando, sin acumular atraso.
  window._derivT=iniT;
  return derived;
}
function _deriveLiveTick(){
  try{
    var derived=_deriveCambioFromAnchor();
    if(derived===null) return;
    // Don't fight the admin who is actively pushing (autoTimeStep writes
    // every 3s); if the anchor was updated in the last 6 seconds it's fresher
    // than anything we'd compute. Otherwise advance if we're ahead.
    var _atrasP=!!(liveGrupoData&&liveGrupoData.der&&_enPausa()&&liveGrupoData.t>window._pausaDesde);
    if(!_atrasP && liveGrupoData && Date.now()-(liveGrupoData.t||0) < 6000) return;
    var cur=liveGrupoData?liveGrupoData.cambio:-1;
    // Con ancla vieja se reemplaza aunque el número baje (p. ej. de 34 a 0).
    if(_anchorStale(_deriveDepartMs())){ if(derived===cur) return; }
    else if(derived<=cur && !(_atrasP&&derived<cur)) return;
    var sacaH=daySaca[currentDay]||16;
    var newGrp=derived>0?((sacaH-1+derived-1)%getHomCount())+1:0;
    var nombre=_nomCambioJ(derived);
    liveGrupoData={
      cambio:derived, grp:newGrp, nombre:nombre,
      tot:positions.length,
      desfase:(liveGrupoData?liveGrupoData.desfase:virgenDesfase)||virgenDesfase||0,
      movidos:(liveGrupoData?liveGrupoData.movidos:virgenMovidos)||virgenMovidos||0,
      sacaMuj:(liveGrupoData?liveGrupoData.sacaMuj:daySacaMuj[currentDay])||daySacaMuj[currentDay]||6,
      t:Math.min(Date.now(), window._derivT||Date.now()),
      der:1 // calculado por este teléfono (no lo marcó nadie)
    };
    if(typeof updateBanners==='function') updateBanners();
    if(typeof renderLive==='function') renderLive();
    // La alerta con la app abierta también sigue el avance que calcula este teléfono.
    if(cur>=0&&derived>cur) checkVibrate(derived);
  }catch(e){_logErr('deriveLiveTick',e);}
}
// Run every 10s on every client — light, battery-friendly.
setInterval(_deriveLiveTick, 10000);
// Ya no hay interruptor del reloj: se enciende solo desde media hora antes de la salida,
// aunque la app del administrador lleve horas abierta (antes solo se miraba al abrirla).
setInterval(function(){
  try{
    if(isShared||window._autoTimeRunning||!positions.length) return;
    if(liveGrupoData&&liveGrupoData.cambio>=positions.length) return; // ya terminó: no se vuelve a encender
    startAutoIfNeeded();
  }catch(e){ _logErr('relojSolo',e); }
},60000);

function startAutoIfNeeded(){
  if(isShared) return;
  if(window._autoTimeRunning) return;
  var now=new Date();
  if(!_esSuDia(currentDay)&&!_ensayoAqui()) return;
  // Don't start if procession already finished
  if(isDayPast(currentDay)) return;
  var _stA=getStartTime();
  var startMs=new Date(dayDates[currentDay]+'T'+String(_stA.h).padStart(2,'0')+':'+String(_stA.m).padStart(2,'0')+':00').getTime();
  var diff=now.getTime()-startMs;
  if(diff>-1800000){
    toggleAutoTime();
  }
}

function toggleAutoTime(){
  window._autoTimeRunning=!window._autoTimeRunning;
  window._autoRemote=false;
  if(window._autoTimeRunning){
    var _stI=getStartTime();
    var mnI=+$('cMn').value||6;
    var dateStrI=dayDates[currentDay]||localDateStr(new Date());
    var startTimeI=new Date(dateStrI+'T'+String(_stI.h).padStart(2,'0')+':'+String(_stI.m).padStart(2,'0')+':00').getTime();
    if(Date.now()<startTimeI){
      window._autoTimeOffset=0;
      if(currentGrupoActual!==0){
        currentGrupoActual=0;
        liveGrupoData={cambio:0,grp:0,nombre:'',tot:positions.length||44,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay]||6,t:Date.now()};
        try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr('swallow',e);}
        if(typeof db!=='undefined'&&db&&db.ref) _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
      }
    } else {
      // Se sigue desde el cambio que se ve en pantalla.
      _syncCambioShown();
      if(currentGrupoActual>0){
        var offI=+window._autoTimeOffset||0;
        var relojI=_cambioEnMin((_tiempoProc()+offI*60000-startTimeI)/60000,mnI);
        if(relojI!==currentGrupoActual){
          // El reloj no coincide con el cambio en que van: se ajusta para seguir desde ahí,
          // contando lo que ese cambio ya lleva.
          var durI=Math.max(1,_minDeCambio(currentGrupoActual+1,mnI)-_minDeCambio(currentGrupoActual,mnI));
          var llevaI=(liveGrupoData&&liveGrupoData.t)?(_tiempoProc()-liveGrupoData.t)/60000:0;
          llevaI=Math.max(0,Math.min(durI-0.5,llevaI));
          window._autoTimeOffset=Math.ceil((startTimeI+(_minDeCambio(currentGrupoActual,mnI)+llevaI)*60000-_tiempoProc())/60000);
        }
      } else {
        window._autoTimeOffset=0;
      }
    }
    autoTimeStep();
    window._autoTimeTimer=setInterval(autoTimeStep,3000);
    startHeartbeat();
  } else {
    if(window._autoTimeTimer) clearInterval(window._autoTimeTimer);
    window._autoTimeTimer=null;
    stopHeartbeat();
  }
  syncAutoState();
  // El ajuste del reloj queda igual en los dos lugares de la base.
  if(typeof syncConfig==='function') syncConfig();
  if(typeof renderLive==='function') renderLive();
  _logAdmin('Reloj automático: '+(window._autoTimeRunning?'encendido':'apagado'));
}
function syncAutoState(){
  if(isShared) return;
  _dbref('config/auto/day'+currentDay).set({
    running:window._autoTimeRunning,
    offset:window._autoTimeOffset,
    owner:window._autoTimeRunning?window._deviceId:'',
    heartbeat:Date.now(),
    t:Date.now()
  });
}

// Unique device ID
window._deviceId=localStorage.getItem('deviceId');
if(!window._deviceId){window._deviceId='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);localStorage.setItem('deviceId',window._deviceId);}

// Heartbeat: owner pings every 30s
var _heartbeatTimer=null;
function startHeartbeat(){
  if(_heartbeatTimer) return;
  _heartbeatTimer=setInterval(function(){
    if(window._autoTimeRunning&&!window._autoRemote&&!isShared){
      _dbref('config/auto/day'+currentDay+'/heartbeat').set(Date.now());
    }
  },15000);
}
function stopHeartbeat(){
  if(_heartbeatTimer){clearInterval(_heartbeatTimer);_heartbeatTimer=null;}
}

function loadAutoState(){
  _dbref('config/auto/day'+currentDay).on('value',function(snap){
    var d=snap.val();
    if(!d) return;
    if(_ensayoAqui()&&!window._ensComp) return; // en el ensayo de un teléfono el reloj es solo de ese teléfono
    if(d.offset!==undefined) window._autoTimeOffset=_offsetVigente(d.offset,d.t);
    window._autoCfg={dia:currentDay,offset:d.offset,t:d.t};
    
    if(d.running){
      var isMyOwn=(!d.owner||d.owner===window._deviceId);
      var ownerDead=(d.heartbeat&&(Date.now()-d.heartbeat>30000));
      
      if(isMyOwn||ownerDead){
        // This device runs Auto (owns it or owner died)
        if(ownerDead&&!isMyOwn){
          console.log('Auto owner died, taking over');
          window._deviceId=window._deviceId; // keep own ID
          if(!isShared) _dbref('config/auto/day'+currentDay+'/owner').set(window._deviceId);
        }
        window._autoRemote=false;
        if(!window._autoTimeRunning||!window._autoTimeTimer){
          window._autoTimeRunning=true;
          autoTimeStep();
          window._autoTimeTimer=setInterval(autoTimeStep,3000);
          startHeartbeat();
        }
      } else {
        // Another device owns it and is alive
        window._autoTimeRunning=true;
        window._autoRemote=true;
        if(window._autoTimeTimer){clearInterval(window._autoTimeTimer);window._autoTimeTimer=null;}
        stopHeartbeat();
      }
      if(typeof renderLive==='function') renderLive();
    } else if(!d.running&&window._autoTimeRunning){
      window._autoTimeRunning=false;
      window._autoRemote=false;
      if(window._autoTimeTimer){clearInterval(window._autoTimeTimer);window._autoTimeTimer=null;}
      stopHeartbeat();
      if(typeof renderLive==='function') renderLive();
    }
  });
}

// El ajuste del reloj lo pone un administrador. El teléfono de la gente lo toma siempre del dato
// guardado: al arrancar se le borraba y, si el teléfono del administrador se dormía, saltaba a otra cuenta.
function _offsetDeBase(){
  try{
    var c=window._autoCfg;
    if(isShared&&c&&c.dia===currentDay&&c.offset!==undefined) window._autoTimeOffset=_offsetVigente(c.offset,c.t);
  }catch(e){ _logErr('offsetDeBase',e); }
}
function autoTimeStep(){
  if(!positions.length) return;
  _offsetDeBase();
  // En pausa el reloj no camina ni escribe: todos se quedan donde están. Recién abierta la app,
  // espera (hasta 8 s) a saber si hay pausa, para no adelantar a todos.
  if(_enPausa()) return;
  if(!window._pausaSabida&&Date.now()-(window._pausaIniT||0)<8000) return;
  var tot=positions.length;
  var gpsActive=(Date.now()-window._lastRealGPS<GPS_TIMEOUT);

  var _stC=getStartTime();
  var mn=window._realRhythm||(+$('cMn').value)||6; // prefer real GPS rhythm
  var dateStr=dayDates[currentDay]||localDateStr(new Date());
  var startTime=new Date(dateStr+'T'+String(_stC.h).padStart(2,'0')+':'+String(_stC.m).padStart(2,'0')+':00').getTime();
  var now=Date.now()+(window._autoTimeOffset*60000);
  var elapsed=now-startTime;

  if(elapsed<0){
    if(!gpsActive){
      _ponerAnda('jesus',{lat:positions[0].lat,lng:positions[0].lng,t:Date.now(),sim:1});
      var vRoute0=(positionsW.length>=2)?positionsW:positions;
      _ponerAnda('virgen',{lat:vRoute0[0].lat,lng:vRoute0[0].lng,t:Date.now(),sim:1});
    }
    updateBanners();
    return;
  }

  var mnMs=mn*60000;
  // Mismo horario que la lista: en la pausa de cortesías del Viernes el cambio no avanza.
  var _eMinA=elapsed/60000;
  var _camA=_cambioEnMin(_eMinA,mn);
  var exactPos=(_camA-1)+Math.max(0,Math.min(0.999,(_eMinA-_minDeCambio(_camA,mn))/_durCambio(_camA,mn)));
  var currentCambio=Math.floor(exactPos)+1;
  var fraction=exactPos-Math.floor(exactPos);
  currentCambio=Math.min(currentCambio,tot);
  currentCambio=Math.max(1,currentCambio);
  var procFinished=(currentCambio>=tot);
  if(procFinished) fraction=1;

  // Auto-stop when procession is done
  if(procFinished&&window._autoTimeRunning){
    // Ensure final cambio is written
    if(currentGrupoActual<tot){
      currentGrupoActual=tot;
      var sacaF=daySaca[currentDay]||16;
      var grpF=((sacaF-1+tot-1)%getHomCount())+1;
      var nombreF=_nomCambioJ(tot);
      liveGrupoData={cambio:tot,grp:grpF,nombre:nombreF,tot:tot,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
      try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
      saveAll();
      _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
    }
    // Wait for virgen to finish too
    var vRoute2=(positionsW.length>=2)?positionsW:positions;
    var vExact2=_vProp()?vRoute2.length:Math.max(0,exactPos-virgenDesfase);
    if(vExact2>=vRoute2.length){
      window._autoTimeRunning=false;
      if(window._autoTimeTimer){clearInterval(window._autoTimeTimer);window._autoTimeTimer=null;}
      syncAutoState();
      if(typeof renderLive==='function') renderLive();
      updateBanners();
      return;
    }
  }

  // Update grupo when cambio changes (only if GPS not active)
  if(!gpsActive&&currentCambio!==currentGrupoActual&&currentCambio>0){
    currentGrupoActual=currentCambio;
    var sacaH=daySaca[currentDay]||16;
    var grp=((sacaH-1+currentCambio-1)%getHomCount())+1;
    var nombre=_nomCambioJ(currentCambio);
    liveGrupoData={cambio:currentCambio,grp:grp,nombre:nombre,tot:tot,desfase:virgenDesfase,movidos:virgenMovidos,sacaMuj:daySacaMuj[currentDay],t:Date.now()};
    try{localStorage.setItem('grupoActual_day'+currentDay,JSON.stringify(liveGrupoData));}catch(e){_logErr("swallow",e);}
    saveAll();
    _dbref('grupoActual/day'+currentDay).set(liveGrupoData);
    if(typeof renderLive==='function') renderLive();
  }

  // Animate Jesus marker (only if real GPS not active)
  if(!gpsActive){
    var idxA=Math.min(currentCambio-1,tot-1);
    var idxB=Math.min(currentCambio,tot-1);
    if(procFinished){idxA=tot-1;idxB=tot-1;fraction=0;}
    var ptA=positions[idxA],ptB=positions[idxB];
    var jLat=ptA.lat+(ptB.lat-ptA.lat)*fraction;
    var jLng=ptA.lng+(ptB.lng-ptA.lng)*fraction;
    _ponerAnda('jesus',{lat:jLat,lng:jLng,t:Date.now(),sim:1});
  }
  // Always animate Virgen (she doesn't have her own GPS usually)
  var virgenHasGPS=(urnaActive&&urnaActive.virgen);
  if(!virgenHasGPS){
    var vRoute=(positionsW.length>=2)?positionsW:positions;
    var vTot=vRoute.length;
    var vDesfaseMin=Math.max(virgenDesfase,1);
    // Virgen's own rhythm when she has her own route
    var vMn=(positionsW.length>=2&&virgenMn>0)?virgenMn:mn;
    var vMnMs=vMn*60000;
    var vStartDelay=vDesfaseMin*mnMs; // she starts desfase*jesus_mn later
    var vElapsed=exactPos*mnMs-vStartDelay;
    var vExactPos=vElapsed>0?(vElapsed/vMnMs):0;
    if(_vProp()){ vExactPos=Math.max(0,_vDeJx(exactPos+1,virgenDesfase)-1); vElapsed=Math.max(0,vElapsed); }
    var vCambio=Math.floor(vExactPos);
    var vFrac=vExactPos-vCambio;
    var vFinished=(vCambio>=vTot-1);
    if(vFinished){vCambio=vTot-1;vFrac=0;}
    if(vElapsed<0){vCambio=0;vFrac=0;}
    var vIdxA=Math.min(Math.max(vCambio,0),vTot-1);
    var vIdxB=Math.min(vCambio+1,vTot-1);
    var vPtA=vRoute[vIdxA],vPtB=vRoute[vIdxB];
    var vLat=vPtA.lat+(vPtB.lat-vPtA.lat)*vFrac;
    var vLng=vPtA.lng+(vPtB.lng-vPtA.lng)*vFrac;
    _ponerAnda('virgen',{lat:vLat,lng:vLng,t:Date.now(),sim:1});
  }

  updateBanners();
}

function adjustAutoTime(delta){
  window._autoTimeOffset=(+window._autoTimeOffset||0)+delta;
  _logAdmin('Reloj: '+(delta<0?'atrasó ':'adelantó ')+Math.abs(delta)+' min');
  autoTimeStep();
  syncAutoState();
  if(typeof syncConfig==='function') syncConfig();
  if(typeof renderLive==='function') renderLive();
}
// Snap the Auto clock back to the real wall clock. Useful after testing or
// after a stale offset left the procession out of sync.
function syncAutoToRealTime(){
  window._autoTimeOffset=0;
  _logAdmin('Reloj: vuelto a la hora exacta');
  if(window._autoTimeRunning && typeof autoTimeStep==='function') autoTimeStep();
  if(typeof syncAutoState==='function') syncAutoState();
  if(typeof syncConfig==='function') syncConfig();
  if(typeof updateAdminLiveControls==='function') updateAdminLiveControls();
  if(typeof renderLive==='function') renderLive();
}

// ============================================================
// Menú espiritual — Vía Crucis y significado del día
// Textos del Vía Crucis: San Alfonso María de Ligorio (dominio público)
// Significado de cada día: Catecismo de la Iglesia Católica + Misal Romano
// ============================================================
// Las catorce estaciones del Vía Crucis. Imágenes opcionales — si `img` está
// definido, se muestra arriba de la meditación; si la carga falla en el
// browser, onerror la oculta y el bloque sigue funcionando sin ella.
var _SPIRITUAL_STATIONS = [
  { n:1, title:"Jesús es condenado a muerte",
    img:"../images/stations/station-01.jpg",
    med:"Considera, alma mía, cómo Jesús, después de haber sido azotado y coronado de espinas, fue injustamente condenado por Pilato a morir en la cruz. ¡Cuántas veces yo, con mis pecados, he confirmado esa sentencia!",
    or:"Jesús mío, abrazo tu sentencia y por amor tuyo acepto la muerte que tu Padre haya dispuesto para mí." },
  { n:2, title:"Jesús con la cruz a cuestas",
    img:"../images/stations/station-02.jpg",
    med:"Considera cómo Jesús, llevando sobre sus hombros la cruz, pensaba en mí, ofreciendo a su Padre, en favor mío, la muerte que iba a sufrir.",
    or:"Amantísimo Jesús, abrazo todas las tribulaciones que me has destinado hasta la muerte. Quiero llevarlas todas en unión con tu cruz." },
  { n:3, title:"Jesús cae por primera vez",
    img:"../images/stations/station-03.jpg",
    med:"Considera esta primera caída de Jesús bajo el peso de la cruz: tan delicado era su cuerpo y tan grande el peso. La debilidad de su carne y el peso de mis pecados le hicieron caer.",
    or:"Jesús mío, dame fortaleza para vencer las tentaciones, pues sin tu auxilio caeré también yo." },
  { n:4, title:"Jesús encuentra a su Madre Santísima",
    img:"../images/stations/station-04.jpg",
    med:"Considera el encuentro de Jesús con María, su Madre, en el camino del Calvario. ¡Qué espada de dolor traspasó el corazón de María al ver a su Hijo en tal estado!",
    or:"Madre Dolorosísima, por los méritos de tu dolor, alcánzame la gracia de amar de verdad a Jesús." },
  { n:5, title:"El Cireneo ayuda a Jesús a llevar la cruz",
    img:"../images/stations/station-05.jpg",
    med:"Considera cómo los verdugos, viendo a Jesús desfallecer, obligaron a Simón Cireneo a ayudarle a llevar la cruz.",
    or:"Dulcísimo Jesús, no rehuso la cruz como el Cireneo: la abrazo, la acepto. Acepto, en particular, la muerte que me esté destinada, con las penas que la acompañen; la uno a la tuya y te la ofrezco." },
  { n:6, title:"La Verónica enjuga el rostro de Jesús",
    img:"../images/stations/station-06.jpg",
    med:"Considera cómo la santa mujer Verónica, viendo el rostro de Jesús cubierto de sudor y de sangre, le presentó un lienzo en el que quedó impresa la imagen de su santa Faz.",
    or:"Amado Jesús, tu rostro era hermoso antes, pero esta jornada lo ha desfigurado. Imprime tu imagen en mi alma, y haz que mi corazón te ame siempre." },
  { n:7, title:"Jesús cae por segunda vez",
    img:"../images/stations/station-07.jpg",
    med:"Considera esta segunda caída de Jesús bajo la cruz: caída que renueva el dolor de María, en lo profundo que sentía al ver a su Hijo de tal manera maltratado.",
    or:"Bondadosísimo Jesús, ¡cuántas veces me has perdonado y cuántas he vuelto a caer y a ofenderte! Por los méritos de esta nueva caída, dame la fuerza necesaria para perseverar en tu gracia hasta la muerte." },
  { n:8, title:"Jesús consuela a las mujeres de Jerusalén",
    img:"../images/stations/station-08.jpg",
    med:"Considera cómo las mujeres, viendo a Jesús en tal estado, lloraban llenas de compasión. Y Jesús les dijo: «No lloréis por mí, sino por vosotras y por vuestros hijos».",
    or:"Jesús mío, lloro por las ofensas que te he hecho, por las penas que te he causado. Es tu amor, mi Jesús, el que me hace llorar más que el temor del infierno." },
  { n:9, title:"Jesús cae por tercera vez",
    img:"../images/stations/station-09.jpg",
    med:"Considera la tercera caída de Jesús: era extraordinaria su debilidad, y enorme la crueldad de los verdugos, que pretendían hacerle apresurar el paso cuando apenas le quedaba aliento.",
    or:"Oh Jesús, sufrimiento de los sufrimientos, por los méritos de tu debilidad, dame fuerzas para vencer todo respeto humano y todas mis pasiones desordenadas, que me han llevado a despreciar tu amistad." },
  { n:10, title:"Jesús es despojado de sus vestiduras",
    img:"../images/stations/station-10.jpg",
    med:"Considera la violencia con que los verdugos despojaron a Jesús. Las vestiduras estaban pegadas a su carne lacerada, y al arrancárselas las despegaban, llevándose consigo parte de la piel.",
    or:"Inocentísimo Jesús, por los méritos del dolor que sentiste, ayúdame a despojarme de todo apego a las cosas de la tierra, para poner solamente en ti mi amor y mi deseo." },
  { n:11, title:"Jesús es clavado en la cruz",
    img:"../images/stations/station-11.jpg",
    med:"Considera cómo Jesús, después de ser arrojado sobre la cruz, extendió por sí mismo sus manos, y ofreció a su Padre eterno el sacrificio de su vida por nuestra salvación. Aquellos verdugos le clavaron, y luego, enarbolando la cruz, le dejaron morir de dolor sobre ella.",
    or:"Crucificado Jesús mío, clavo en tu cruz mi corazón; allí lo dejo amando, y allí muero contigo." },
  { n:12, title:"Jesús muere en la cruz",
    img:"../images/stations/station-12.jpg",
    med:"Considera cómo tu Jesús, después de tres horas de agonía sobre la cruz, consumido por el dolor, exhausto, inclina la cabeza y muere.",
    or:"Oh Jesús, dulce amor mío, beso esa cruz en que has muerto por mí. Yo, por mis pecados, he merecido la muerte; pero tu muerte es mi esperanza." },
  { n:13, title:"Jesús es bajado de la cruz y entregado a María",
    img:"../images/stations/station-13.jpg",
    med:"Considera cómo, después de muerto el Señor, dos discípulos, José y Nicodemo, lo bajaron de la cruz y lo entregaron a su Madre Santísima, que con dolor lo recibió en su regazo.",
    or:"Madre Dolorosísima, recibe mi corazón en esos brazos en que recibiste a tu Hijo difunto; te lo doy entero, y te pido que me lo conserves siempre tuyo." },
  { n:14, title:"Jesús es sepultado",
    img:"../images/stations/station-14.jpg",
    med:"Considera cómo los discípulos llevaron al sepulcro el cuerpo de Jesús; allí lo depositaron, y se cerró la piedra. ¡Cuánto dolor sintió María al separarse de su Hijo!",
    or:"Sepultado Jesús, beso esa piedra que te cierra. Pero al tercer día has resucitado: dame la gracia de resucitar gloriosamente contigo en el día final." }
];

var _SPIRITUAL_DAYS = {
  0: {
    title:"Lunes Santo",
    short:"Lunes",
    head:"La unción en Betania",
    body:"En el Evangelio de san Juan (Jn 12, 1–11), seis días antes de la Pascua, en casa de Lázaro, María unge los pies de Jesús con un perfume costosísimo y los enjuga con sus cabellos. Jesús defiende ese gesto como un anticipo de su sepultura: «Déjala, lo tenía guardado para el día de mi sepultura». La Iglesia, al iniciar la Semana Santa, nos invita a contemplar el amor desinteresado de quien todo lo da por amor a Cristo, frente a la avaricia de Judas, que ya empieza a tramar la traición.<br><br>La primera lectura de hoy (Is 42, 1–7) presenta a Cristo como el Siervo elegido del Padre: «No gritará, no levantará la voz, la caña cascada no la quebrará». Es el comienzo de un camino que se hace silencioso, humilde, redentor.",
    cite:"Misal Romano · Lunes de la Semana Santa · Jn 12, 1–11; Is 42, 1–7" },
  1: {
    title:"Martes Santo",
    short:"Martes",
    head:"El anuncio de la traición y de la negación",
    body:"En la liturgia de hoy, durante la Última Cena (Jn 13, 21–33.36–38), Jesús anuncia con turbación: «Uno de vosotros me va a entregar». Predice también la negación de Pedro: «No cantará el gallo antes de que me hayas negado tres veces». La Iglesia nos invita a mirar con honestidad nuestro propio corazón: somos capaces, como Pedro, de amar al Señor y a la vez negarle por miedo; somos capaces, como Judas, de seguirle de cerca y traicionarle por interés.<br><br>Pero vemos también la paciencia del Señor, que no rechaza a ninguno de los dos: a Judas le ofrece un bocado en signo de amistad, y a Pedro, después de la negación, le mirará con misericordia (cf. Lc 22, 61). En este día, dejémonos mirar también nosotros con esa mirada que perdona.",
    cite:"Misal Romano · Martes de la Semana Santa · Jn 13, 21–33.36–38" },
  2: {
    title:"Miércoles Santo",
    short:"Miércoles",
    head:"El pacto de Judas",
    body:"Llamado también «Miércoles de espía», la liturgia (Mt 26, 14–25) presenta a Judas Iscariote ajustando con los sumos sacerdotes el precio de la traición: «¿Cuánto me dais y yo os lo entrego?». Le pesaron treinta monedas de plata. Desde ese momento, Judas buscaba una ocasión para entregarlo.<br><br>Frente a esa figura sombría, la primera lectura del día (Is 50, 4–9) pone en boca del Siervo del Señor una respuesta totalmente distinta: «Ofrecí la espalda a los que me golpeaban, las mejillas a los que me arrancaban la barba; no escondí el rostro ante los insultos y los salivazos». Cristo va libremente a la entrega. Hoy es día de pedir el don de la lealtad: no vender al Señor por ningún precio, por pequeño que parezca.",
    cite:"Misal Romano · Miércoles Santo · Mt 26, 14–25; Is 50, 4–9" },
  3: {
    title:"Viernes Santo",
    short:"Viernes",
    head:"La Pasión y muerte del Señor",
    body:"En este día único en el año, la Iglesia no celebra la Eucaristía: contempla la Cruz desnuda y proclama la Pasión según san Juan. El Catecismo enseña que «Cristo murió por nuestros pecados, según las Escrituras» (1 Co 15, 3): su entrega libre en la Cruz es la entrega del Hijo amado al Padre, en el Espíritu, para la salvación del mundo (CIC 599–605). Jesús no fue víctima del azar: «Nadie me quita la vida; yo la doy libremente» (Jn 10, 18).<br><br>En la Pasión se cumple la voluntad amorosa del Padre, que «tanto amó al mundo, que entregó a su Hijo único» (Jn 3, 16). La Cruz no es derrota sino victoria: «Por tu santa cruz redimiste al mundo». Hoy adoramos la cruz, ayunamos y guardamos silencio, porque hoy ha muerto el Autor de la vida.",
    cite:"Catecismo de la Iglesia Católica 599–630 · Misal Romano · Viernes Santo · Jn 18–19" },
  4: {
    title:"Santo Entierro de Cristo",
    short:"S. Entierro",
    head:"Descansa en el sepulcro · El descenso a los infiernos",
    body:"La Iglesia contempla a Cristo en el sepulcro y confiesa en el Credo: «descendió a los infiernos, al tercer día resucitó de entre los muertos». El Catecismo lo explica: «Jesús, como todos los hombres, conoció la muerte y se reunió con ellos en la morada de los muertos. Pero descendió allí como Salvador, proclamando la Buena Nueva a los espíritus que allí se encontraban» (CIC 632). «Estos justos esperaban a su Libertador en el seno de Abraham» (CIC 633).<br><br>Es la noche del silencio: María, junto al sepulcro cerrado, sostiene en su corazón la fe de toda la Iglesia, esperando la mañana de la Resurrección. El Santo Entierro es procesión de luto y de esperanza: no lloramos como los que no tienen esperanza, porque sabemos que ese cuerpo bendito, descansando, ya está venciendo a la muerte.",
    cite:"Catecismo de la Iglesia Católica 624–637 · Símbolo Apostólico · Sábado Santo (Sabbatum Sanctum)" }
};

// Las Siete Palabras de Cristo en la cruz. Las frases son texto bíblico literal;
// las meditaciones siguen la tradición devocional clásica del Tridentino al P.
// Alonso Messía SJ (1684), de uso libre.
var _SPIRITUAL_PALABRAS = [
  { n:1,
    title:"«Padre, perdónalos, porque no saben lo que hacen.»",
    ref:"Lucas 23, 34",
    med:"La primera palabra es perdón. Crucificado, despojado, escarnecido, el Señor no pide justicia para sí: pide perdón para los que lo ejecutan. Pide al Padre que no les tenga en cuenta esta sangre, porque no saben de Quién la derraman. Es el corazón mismo del Evangelio hecho súplica.",
    or:"Jesús crucificado, dame un corazón capaz de perdonar como vos perdonaste, sin que nadie me lo pida y sin esperar nada a cambio." },
  { n:2,
    title:"«Hoy estarás conmigo en el Paraíso.»",
    ref:"Lucas 23, 43",
    med:"Al ladrón que en el último momento le pide ser recordado, Jesús le promete más de lo que pidió: no «te recordaré algún día», sino «hoy estarás conmigo». La salvación es don gratuito del Crucificado, no premio del que se cree justo. Nunca es tarde para volverse a Cristo en la cruz.",
    or:"Señor, acordate de mí; aunque sea tarde, abrime las puertas de tu Reino." },
  { n:3,
    title:"«Mujer, ahí tienes a tu hijo... Ahí tienes a tu madre.»",
    ref:"Juan 19, 26-27",
    med:"Desde la cruz, Jesús entrega su Madre a Juan, y en Juan a toda la Iglesia. María se convierte en Madre de los discípulos, y los discípulos en hijos suyos. La maternidad espiritual de María nace al pie de la cruz, donde la fe parecía vencida.",
    or:"María, Madre del Crucificado, recibime también a mí como hijo tuyo y enseñame a estar al pie de la cruz." },
  { n:4,
    title:"«Dios mío, Dios mío, ¿por qué me has abandonado?»",
    ref:"Mateo 27, 46 · Marcos 15, 34 · Salmo 22, 2",
    med:"Jesús hace suyo el grito del Salmo 22, el lamento de toda la humanidad herida. No es desesperación: es la entrega más honda a un Padre que parece silencioso, pero que está presente. Cristo asume el abandono que es consecuencia del pecado para que ningún abandonado del mundo esté ya solo.",
    or:"Cuando me sienta solo y sin respuesta, dame, Señor, confiarte mi abandono como vos confiaste el tuyo." },
  { n:5,
    title:"«Tengo sed.»",
    ref:"Juan 19, 28",
    med:"La sed física del agonizante revela una sed más honda: la de Dios por la salvación de cada alma. «Quien tenga sed, venga a mí y beba» había dicho (Jn 7, 37). En la cruz, Cristo tiene sed de nosotros, y se cumplen las palabras del Salmo: «En mi sed me dieron a beber vinagre» (Sal 69, 22).",
    or:"Jesús sediento, dame sed de vos; que no me sacien las aguas del mundo, sino la fuente de tu costado abierto." },
  { n:6,
    title:"«Todo está cumplido.»",
    ref:"Juan 19, 30",
    med:"No dice «todo terminó», sino «todo está consumado», cumplido. La obra que el Padre le encomendó —la redención del mundo— queda completa en la cruz. Por eso san Pablo dirá: «Cuando llegó la plenitud de los tiempos, envió Dios a su Hijo» (Gal 4, 4). La cruz no es derrota: es victoria.",
    or:"Jesús, ayudame a cumplir hasta el final lo que mi Padre me ha encomendado, sin desviarme ni quedar a la mitad." },
  { n:7,
    title:"«Padre, en tus manos encomiendo mi espíritu.»",
    ref:"Lucas 23, 46 · Salmo 31, 6",
    med:"Última palabra y entrega total. Como hijo que vuelve a los brazos del Padre, Jesús deposita su vida con confianza filial. Es la oración de la noche, la oración del último suspiro de los justos. La Iglesia hace suya esta palabra cada noche en el Oficio de Completas.",
    or:"Padre, en tus manos pongo lo que tengo y lo que soy; en tus manos quiero morir y resucitar con tu Hijo." }
];

// ========== MAIN MENU (replaces the cryptic header icon row) ==========
function openAlerts(){
  var ap=document.getElementById('alertPanel');
  var ao=document.getElementById('alertOverlay');
  if(!ap||!ao) return;
  ap.style.display='block'; ao.style.display='block';
  if(typeof populateAlertSelects==='function') populateAlertSelects();
  if(typeof updatePushUI==='function') updatePushUI();
}
// «Acceso administrador» no le sale a nadie. Aparece tocando 5 veces seguidas las tres rayitas ☰ o el
// título del menú, y se esconde otra vez al cerrar el menú o la sesión: hay que activarlo cada vez.
// Solo lo enseña: para entrar sigue haciendo falta la cuenta autorizada.
try{ localStorage.removeItem('accesoAdmin'); }catch(e){} // antes se quedaba guardado en el teléfono
function _accesoVisto(pon){
  if(pon!==undefined) window._accesoAqui=!!pon;
  return !!window._accesoAqui;
}
var _menuToques=0, _menuToqueT=0, _menuQuieto=0;
function _menuTitulo(){
  var ya=Date.now();
  _menuToques=(ya-_menuToqueT<1500)?_menuToques+1:1; _menuToqueT=ya;
  if(_menuToques<5||isAdmin||_accesoVisto()) return;
  _menuToques=0; _accesoVisto(true);
  openMainMenu();
  _menuQuieto=Date.now()+700; // el menú creció: un toque de más no abre otra cosa
}
// Los toques en ☰ se cuentan por el lugar: el primero abre el menú, el segundo cae en lo blanco de
// encima y lo cierra, y así. Todos valen, aunque el menú suba y baje.
document.addEventListener('click',function(e){
  try{
    if(!e.isTrusted||Date.now()<_menuQuieto) return;
    var b=document.querySelector('[onclick*="openMainMenu("]'); if(!b) return;
    var z=b.getBoundingClientRect(), m=10;
    if(!z.width||e.clientX<z.left-m||e.clientX>z.right+m||e.clientY<z.top-m||e.clientY>z.bottom+m) return;
    if(!b.contains(e.target)&&e.target.id!=='mainMenuOverlay') return; // otra ventana encima: no cuenta
    setTimeout(_menuTitulo,0); // después de que el menú abra o cierre con ese toque
  }catch(err){ _logErr('menuToques',err); }
},true);
function openMainMenu(){
  var ov=document.getElementById('mainMenuOverlay');
  if(!ov){
    ov=document.createElement('div');
    ov.id='mainMenuOverlay';
    ov.className='mm-overlay';
    ov.onclick=function(e){ if(e.target===ov) closeMainMenu(); };
    ov.addEventListener('click',function(e){ if(Date.now()<_menuQuieto){ e.stopPropagation(); e.preventDefault(); } },true);
    document.body.appendChild(ov);
  }
  // on = la fila queda marcada (algo está activado)
  var row=function(ic,title,desc,fn,on){
    var iconMarkup=ic.indexOf('ui-')===0?'<svg class="ui-icon"><use href="#'+ic+'"/></svg>':ic;
    return '<button class="mm-row'+(on?' mm-on':'')+'" onclick="closeMainMenu();'+fn+'"><span class="mm-ic">'+iconMarkup+'</span>'
      +'<span class="mm-tx"><b>'+title+'</b><small>'+desc+'</small></span>'
      +(on?'<span class="mm-mark"><svg class="ui-icon"><use href="#ui-check"/></svg></span>':'<span class="mm-arrow">›</span>')+'</button>';
  };
  var alOn=_alertsOn();
  var adminRow = isAdmin
    ? row('ui-logout','Cerrar sesión de editor','Salir del modo administrador','logoutAdmin()')
    : (_accesoVisto()?row('ui-key','Acceso administrador','Solo para editores autorizados','loginAsAdmin()'):'');
  ov.innerHTML='<div class="mm-sheet">'
    +'<div class="mm-handle"></div>'
    +'<div class="mm-title" onclick="_menuTitulo()">MENÚ</div>'
    +((isAdmin&&!isShared)?row('ui-key','Administrador','Cambio en que van, pausa, mensaje','openAdmin()'):'')
    +row('ui-book','Vía Crucis y oraciones','Estaciones, significado del día, 7 Palabras','openSpiritual()')
    +row('ui-settings','Configuración','Grupo, apariencia, tamaño de letra','openCfg()')
    +row('ui-bell','Alertas',alOn?'Activadas':'Aviso cuando se acerca su grupo','openAlerts()',alOn)
    +row('ui-share','Compartir','Enviar la app por WhatsApp','shareWhatsApp()')
    +adminRow
    +'</div>';
  ov.style.display='flex';
}
function closeMainMenu(){ _accesoVisto(false); var ov=document.getElementById('mainMenuOverlay'); if(ov) ov.style.display='none'; }

// ===== Botón «Procesión» del mapa: centrar el mapa en el anda y seguirla =====
// Un solo botón sobre el mapa, sin lista. Al tocarlo el mapa se va a donde va la procesión y
// camina con ella (el botón dice «Siguiendo») hasta que se toca otra vez, se mueve el mapa con
// el dedo o se va a una cargada. Las cargadas del grupo no van aquí: ya salen en «En vivo»,
// y al tocar una allá el mapa se va a ese cambio (zoomTo). La otra anda se toca en «En vivo».
var _sigueAnda=null; // 'jesus' | 'virgen' | null
function _sigueAndaPon(tipo){
  if(tipo) verCerrar(); // buscar el anda cierra la hoja del punto
  _sigueAnda=tipo||null;
  try{
    var lab=document.querySelector('.map-ir'), sp=lab&&lab.querySelector('span');
    if(lab) lab.classList.toggle('on',!!_sigueAnda);
    if(sp) sp.textContent=_sigueAnda?'Siguiendo':'Procesión';
    // Mover el mapa con el dedo deja de seguirla (se engancha una sola vez).
    if(_sigueAnda&&!window._sigueDrag&&typeof gmap!=='undefined'&&gmap&&gmap.addListener){
      window._sigueDrag=true;
      gmap.addListener('dragstart',function(){ if(_sigueAnda) _sigueAndaPon(null); });
    }
  }catch(e){ _logErr('sigueAnda',e); }
}
function _sigueAndaMueve(tipo,ll){
  if(!_sigueAnda||window._mapsGap||window._gmapsStubbed) return;
  try{
    if(!gmap||!ll) return;
    // La otra anda solo mueve el mapa cuando las dos van juntas en pantalla.
    var v=(tipo===_sigueAnda)?_vistaAndas(tipo,ll):_vistaAndas(_sigueAnda);
    if(!v||(tipo!==_sigueAnda&&!v.zoom)) return;
    gmap.panTo(_centroLibre(v.ll,gmap.getZoom()));
  }catch(e){ _logErr('sigueAndaMueve',e); }
}
// ---- Centrar la procesión ----
// Los botones del mapa tapan la parte de arriba: el anda se centra en lo que queda libre.
var _MAP_BAJA=60;
function _andaLL(tipo){
  var m=urnaMarkers[tipo];
  if(!(m&&m.getPosition&&m.getMap&&m.getMap())) return null;
  var p=m.getPosition(); return {lat:p.lat(),lng:p.lng()};
}
// Qué mostrar al centrar: si las dos andas van cerca, las dos (a media distancia y con el
// acercamiento en que caben); si no, solo la principal. zoom 0 = no hace falta cambiarlo.
function _vistaAndas(pri,llPri){
  var a=llPri||_andaLL(pri); if(!a) return null;
  var b=_andaLL(pri==='jesus'?'virgen':'jesus');
  var d=b?hd(a,b):0;
  if(!b||d<8||d>400) return {ll:a,zoom:0};
  return {ll:{lat:(a.lat+b.lat)/2,lng:(a.lng+b.lng)/2},zoom:d<=180?17:16};
}
function _centroLibre(ll,zoom){
  var mpp=156543.03392*Math.cos(ll.lat*Math.PI/180)/Math.pow(2,zoom||17);
  return {lat:ll.lat+(_MAP_BAJA*mpp)/111320,lng:ll.lng};
}
// Abre Google Maps con la ruta A PIE hasta ese punto (la mayoría llega caminando; Waze solo sirve para manejar).
function comoLlegar(lat,lng){
  try{ window.open('https://www.google.com/maps/dir/?api=1&destination='+lat+'%2C'+lng+'&travelmode=walking','_blank','noopener'); }catch(e){ _logErr('comoLlegar',e); }
}
// Va primero al anda de uno (la Virgen para las cargadoras; si no, la principal) y, si esa no va
// en camino, a la otra. Si ninguna va en camino, lo avisa.
function centrarProcesion(){
  if(_sigueAnda){ _sigueAndaPon(null); return; }
  if(window._gmapsStubbed){ _needMap(); return; }
  try{
    var orden=(cfg().t===27)?['virgen','jesus']:['jesus','virgen'];
    for(var i=0;i<orden.length;i++){
      var v=_vistaAndas(orden[i]);
      if(v){
        var z=gmap.getZoom();
        if(v.zoom) z=v.zoom; else if(z<17) z=17;
        if(z!==gmap.getZoom()) gmap.setZoom(z);
        gmap.panTo(_centroLibre(v.ll,z)); _sigueAndaPon(orden[i]); return;
      }
    }
    var noti=document.getElementById('noti');
    if(noti){ noti.textContent='La procesión aún no va en camino'; noti.classList.add('show'); setTimeout(function(){ noti.classList.remove('show'); },2500); }
  }catch(e){ _logErr('centrarProcesion',e); }
}
// _irLlenar e irEnMapa eran de la lista «Buscar». Se quedan solo por los teléfonos que todavía
// tengan guardada la página anterior, que las llama.
function _irLlenar(){
  try{
    var s=document.getElementById('mapIr'); if(!s) return;
    var o='<option value="">Buscar</option>';
    if(_sigueAnda) o+='<option value="x">Dejar de seguir</option>';
    var andas=[['jesus',isSEMode?'Santo Entierro':'Jesús Nazareno'],['virgen',isSEMode?'Virgen Dolorosa':'María Santísima']];
    o+='<optgroup label="¿Dónde va el anda?">';
    andas.forEach(function(a){
      var mk=urnaMarkers[a[0]], hay=!!(mk&&mk.getMap&&mk.getMap());
      o+='<option value="a:'+a[0]+'"'+(hay?'':' disabled')+'>'+a[1]+(hay?'':' · aún no va en camino')+'</option>';
    });
    o+='</optgroup>';
    if(o!==s._html){ s.innerHTML=o; s._html=o; s.value=''; }
  }catch(e){ _logErr('irLlenar',e); }
}
function irEnMapa(sel){
  var v=sel?sel.value:''; if(sel) sel.value='';
  if(!v) return;
  if(v==='x'){ _sigueAndaPon(null); return; }
  if(window._gmapsStubbed){ _needMap(); return; }
  try{
    if(v.indexOf('a:')===0){
      var mk=urnaMarkers[v.slice(2)];
      if(mk&&mk.getPosition&&mk.getMap&&mk.getMap()){ if(gmap.getZoom()<17) gmap.setZoom(17); gmap.panTo(mk.getPosition()); _sigueAndaPon(v.slice(2)); }
      return;
    }
  }catch(e){ _logErr('irEnMapa',e); }
}
// Que los botones del mapa no tapen la ventanita de un cambio: se baja el mapa lo que haga falta.
// (Dos veces: la primera puede caer mientras el mapa todavía se acomoda.)
function _ventanaSinTapar(){
  var baja=function(){
    try{
      var iw=document.querySelector('#map .gm-style-iw-c')||document.querySelector('#map .gm-style-iw'), tl=document.querySelector('.map-public-tools');
      if(!iw||!tl) return;
      var a=iw.getBoundingClientRect(), b=tl.getBoundingClientRect(), falta=Math.round(b.bottom+10-a.top);
      if(falta>0&&a.left<b.right) gmap.panBy(0,-falta);
    }catch(e){ _logErr('ventanaSinTapar',e); }
  };
  setTimeout(baja,700); setTimeout(baja,1700);
}

function openSpiritual(){
  var modal=document.getElementById('spiritualModal');
  if(!modal){
    var overlay=document.createElement('div');
    overlay.id='spiritualOverlay';
    overlay.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:5999';
    overlay.onclick=closeSpiritual;
    document.body.appendChild(overlay);
    modal=document.createElement('div');
    modal.id='spiritualModal';
    modal.className='spiritual-modal';
    document.body.appendChild(modal);
  }
  renderSpiritual('day');
  document.getElementById('spiritualOverlay').style.display='block';
  modal.style.display='flex';
}

function closeSpiritual(){
  var m=document.getElementById('spiritualModal');
  var o=document.getElementById('spiritualOverlay');
  if(m) m.style.display='none';
  if(o) o.style.display='none';
}

function renderSpiritual(section){
  var m=document.getElementById('spiritualModal');
  if(!m) return;
  var cd=(typeof currentDay==='number')?currentDay:0;
  var d=_SPIRITUAL_DAYS[cd]||_SPIRITUAL_DAYS[0];
  var bodyHTML='';
  if(section==='day'){
    bodyHTML='<div class="sp-block">'
      +'<div class="sp-head">'+d.head+'</div>'
      +'<div class="sp-body">'+d.body+'</div>'
      +'<div class="sp-cite">'+d.cite+'</div>'
      +'</div>';
  } else if(section==='sp'){
    bodyHTML='<div class="sp-intro">Las Siete Palabras son las últimas frases que los Evangelios recogen de los labios de Jesús en la cruz. Se meditan tradicionalmente el Viernes Santo entre las 12 y las 3 de la tarde, pero pueden rezarse cualquier día de la Semana Santa.</div>';
    for(var pi=0;pi<_SPIRITUAL_PALABRAS.length;pi++){
      var p=_SPIRITUAL_PALABRAS[pi];
      bodyHTML+='<div class="sp-station">'
        +'<div class="sp-st-title"><span class="sp-st-n">'+p.n+'</span> '+p.title+'</div>'
        +'<div class="sp-st-vr">'+p.ref+'</div>'
        +'<div class="sp-st-med">'+p.med+'</div>'
        +'<div class="sp-st-or"><i>'+p.or+'</i></div>'
        +'</div>';
    }
    bodyHTML+='<div class="sp-cite">Evangelios sinópticos y de san Juan · Misal Romano (liturgia del Viernes Santo) · tradición devocional de las Siete Palabras (s. XVII, popularizada por el P. Alonso Messía SJ).</div>';
  } else {
    bodyHTML='<div class="sp-intro">«Te adoramos, oh Cristo, y te bendecimos: que por tu santa cruz redimiste al mundo.»<br><br>Las catorce estaciones se rezan completas cada día de la Semana Santa. Texto: san Alfonso María de Ligorio.</div>';
    for(var i=0;i<_SPIRITUAL_STATIONS.length;i++){
      var s=_SPIRITUAL_STATIONS[i];
      bodyHTML+='<div class="sp-station">'
        +'<div class="sp-st-title"><span class="sp-st-n">'+s.n+'</span> '+s.title+'</div>'
        +(s.img?'<img loading="lazy" decoding="async" class="sp-st-img" src="'+s.img+'" alt="Estación '+s.n+'" onerror="this.remove()">':'')
        +'<div class="sp-st-vr"><b>V.</b> Te adoramos, oh Cristo, y te bendecimos.<br><b>R.</b> Que por tu santa cruz redimiste al mundo.</div>'
        +'<div class="sp-st-med">'+s.med+'</div>'
        +'<div class="sp-st-or"><i>'+s.or+'</i></div>'
        +'<div class="sp-st-pad">Padre Nuestro · Ave María · Gloria al Padre.</div>'
        +'</div>';
    }
    // Epílogo: la Resurrección. El Vía Crucis no termina en el sepulcro; el
    // sentido de toda la cruz se ve al tercer día. Imagen de la serie devocional.
    bodyHTML+='<div class="sp-station sp-epilogo">'
      +'<div class="sp-st-title"><span class="sp-st-n">✟</span> Epílogo · La Resurrección</div>'
      +'<img loading="lazy" decoding="async" class="sp-st-img" src="../images/stations/station-15-resurrection.jpg" alt="Resurrección de Cristo" onerror="this.remove()">'
      +'<div class="sp-st-med">«¿Por qué buscáis entre los muertos al que vive? No está aquí, ha resucitado» (Lc 24, 5-6). El Vía Crucis no termina en el sepulcro: la cruz se entiende sólo a la luz de la Pascua. Por eso meditar la Pasión no es quedarnos en el dolor, sino acompañar al Señor sabiendo que el sufrimiento, ofrecido con Él, tiene la victoria asegurada.</div>'
      +'<div class="sp-st-or"><i>Cristo resucitado, hacé que mi vida, atravesada por muchas pequeñas cruces, conozca ya el comienzo de tu Pascua.</i></div>'
      +'</div>';
    bodyHTML+='<div class="sp-cite">Texto base: san Alfonso María de Ligorio, <i>Vía Crucis</i> (s. XVIII). De uso devocional libre.</div>';
  }
  m.innerHTML=
    '<div class="sp-hdr">'
    +'<div class="sp-tabs">'
    +'<button class="sp-tab '+(section==='day'?'a':'')+'" onclick="renderSpiritual(\'day\')">'+(d.short||d.title)+'</button>'
    +'<button class="sp-tab '+(section==='vc'?'a':'')+'" onclick="renderSpiritual(\'vc\')">Vía Crucis</button>'
    +'<button class="sp-tab '+(section==='sp'?'a':'')+'" onclick="renderSpiritual(\'sp\')">✟ 7 Palabras</button>'
    +'</div>'
    +'<button class="sp-close" onclick="closeSpiritual()" aria-label="Cerrar">✕</button>'
    +'</div>'
    +'<div class="sp-content">'+bodyHTML+'</div>';
}


// Apply the saved reading-size preference as soon as the body is available.
try{ if(document.body){ applyBigText(); } else { document.addEventListener('DOMContentLoaded', applyBigText); } }catch(e){}

// Tema (claro / oscuro): aplicarlo ya y seguir al teléfono si cambia de modo.
try{
  applyTheme();
  var _mqDark=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
  if(_mqDark){ if(_mqDark.addEventListener) _mqDark.addEventListener('change',applyTheme); else if(_mqDark.addListener) _mqDark.addListener(applyTheme); }
}catch(e){}

// Show the app-mode chip (only when the manual mode differs from the
// calendar) as soon as the body exists.
try{
  function _initModeChip(){ try{ _renderAppModeChip(); }catch(e){} }
  if(document.body){ _initModeChip(); } else { document.addEventListener('DOMContentLoaded', _initModeChip); }
}catch(e){}
