// ========== MAPA GRATIS (RESPALDO) ==========
// Un «google.maps» con lo que la app usa, dibujado con MapLibre sobre OpenFreeMap (datos de
// OpenStreetMap, sin clave ni cobro). El resto de la app no sabe cuál de los dos mapas tiene.
// Lo carga _mapaGratis() en app.js cuando el de Google falla o se le acaba la cuota.
// MapLibre cuenta el acercamiento uno menos que Google: aquí se suma o se resta ese uno.
// Si algún día la app usa otra pieza de google.maps, hay que agregarla también aquí.
(function(){
  var ESTILOS={claro:'https://tiles.openfreemap.org/styles/liberty',oscuro:'https://tiles.openfreemap.org/styles/dark'};
  function err(d,e){ try{ if(typeof _logErr==='function') _logErr('mapaGratis '+d,e); }catch(_){} }
  function num(v){ return typeof v==='function'?v():+v; }
  function LatLng(a,b){ if(a&&typeof a==='object'){ b=num(a.lng); a=num(a.lat); } this._a=+a; this._b=+b; }
  LatLng.prototype={lat:function(){return this._a;},lng:function(){return this._b;},toJSON:function(){return {lat:this._a,lng:this._b};}};
  function ll(p){ return p instanceof LatLng?p:new LatLng(p); }
  function par(p){ p=ll(p); return [p._b,p._a]; }
  function Bounds(sw,ne){ this._=null; if(sw) this.extend(sw); if(ne) this.extend(ne); }
  Bounds.prototype={
    extend:function(p){ p=ll(p); var b=this._; if(!b) this._={n:p._a,s:p._a,e:p._b,w:p._b}; else { b.n=Math.max(b.n,p._a); b.s=Math.min(b.s,p._a); b.e=Math.max(b.e,p._b); b.w=Math.min(b.w,p._b); } return this; },
    contains:function(p){ p=ll(p); var b=this._; return !!b&&p._a<=b.n&&p._a>=b.s&&p._b<=b.e&&p._b>=b.w; },
    getNorthEast:function(){ return new LatLng(this._.n,this._.e); }, getSouthWest:function(){ return new LatLng(this._.s,this._.w); },
    isEmpty:function(){ return !this._; }
  };
  function Size(w,h){ this.width=w; this.height=h; }
  function Point(x,y){ this.x=x; this.y=y; }

  // ---- Escuchas, como en Google ----
  function Base(){}
  Base.prototype={
    addListener:function(ev,fn){ var o=this; (o._ev=o._ev||{}); (o._ev[ev]=o._ev[ev]||[]).push(fn); return {remove:function(){ o._ev[ev]=o._ev[ev].filter(function(f){return f!==fn;}); }}; },
    _da:function(ev,x){ ((this._ev&&this._ev[ev])||[]).slice().forEach(function(f){ try{ f(x); }catch(e){ err(ev,e); } }); }
  };
  function hija(C,m){ C.prototype=Object.create(Base.prototype); for(var k in m) C.prototype[k]=m[k]; }

  // ---- El mapa ----
  function esVieja(f){ return JSON.stringify(f).indexOf('"get"')<0&&JSON.stringify(f).indexOf('geometry-type')<0; } // filtros escritos a la manera antigua no se pueden mezclar
  function oscuro(o){ return !!(o.styles&&o.styles[0]&&o.styles[0].elementType==='geometry'); }
  function vacio(osc){ return {version:8,sources:{},layers:[{id:'fondo',type:'background',paint:{'background-color':osc?'#1c1d21':'#f3f1ea'}}]}; }
  function GMap(el,o){
    var yo=this; yo._o={}; yo._dib=[]; yo._listo=false; yo._osc=oscuro(o); el.classList.add('gm-style');
    var m=yo._m=new maplibregl.Map({container:el,style:vacio(yo._osc),center:par(o.center),zoom:(o.zoom||15)-1,maxZoom:20,
      dragRotate:false,pitchWithRotate:false,touchPitch:false,attributionControl:false,fadeDuration:0,
      locale:{'AttributionControl.ToggleAttribution':'De quién es el mapa'}});
    m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation();
    m.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right');
    if(window.matchMedia&&matchMedia('(pointer:fine)').matches) m.addControl(new maplibregl.NavigationControl({showCompass:false}),'bottom-right');
    m.on('style.load',function(){ yo._listo=true; yo._dib.forEach(function(d){ d._en=false; }); yo._dib.slice().forEach(function(d){ d._pone(); }); });
    m.on('error',function(e){ if(!yo._yaErr){ yo._yaErr=1; err('aviso',e&&e.error); } });
    m.on('zoom',function(){ var z=Math.round(yo.getZoom()); if(z!==yo._z){ yo._z=z; yo._da('zoom_changed'); } });
    m.on('dragstart',function(){ yo._meta=null; yo._da('dragstart'); });
    // «Quieto»: se avisa al terminar de moverse, sin esperar a que bajen las calles.
    var quieto=function(){ clearTimeout(yo._tq); yo._tq=setTimeout(function(){ if(!m.isMoving()) yo._da('idle'); },60); };
    m.on('moveend',function(){ if(!m.isEasing()) yo._meta=null; quieto(); }); m.on('load',quieto); m.on('resize',quieto);
    m.on('click',function(e){
      var p={latLng:new LatLng(e.lngLat.lat,e.lngLat.lng)}, l=null;
      yo._dib.forEach(function(d){ if(d._toca&&d._toca(e.point)&&(!l||(d._o.zIndex||0)>=(l._o.zIndex||0))) l=d; });
      (l||yo)._da('click',p);
    });
    // El crédito de quién hizo el mapa se ve entero unos segundos y después queda en la «i».
    setTimeout(function(){ var a=el.querySelector('.maplibregl-ctrl-attrib'); if(a){ a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); } },6000);
    yo._z=Math.round(yo.getZoom()); yo.setOptions(o); yo._calles();
  }
  hija(GMap,{
    // Las calles se piden aparte: si no llegan, igual queda el recorrido dibujado sobre fondo liso.
    _calles:function(){
      var yo=this, osc=yo._osc, n=yo._pide=(yo._pide||0)+1;
      fetch(osc?ESTILOS.oscuro:ESTILOS.claro).then(function(r){ if(!r.ok) throw new Error('calles '+r.status); return r.json(); }).then(function(s){
        if(n!==yo._pide) return;
        // Sin edificios en 3D (más liviano), sin paradas de bus y sin el nombre de la ciudad, que se encima al recorrido.
        s.layers=s.layers.filter(function(c){ return c.type!=='fill-extrusion'&&!/^(poi_transit|(label|place)_(city|town|village|suburb|state|country|other|continent))/.test(c.id); });
        s.layers.forEach(function(c){ if(/^poi_/.test(c.id)) c.filter=['all',c.filter&&!esVieja(c.filter)?c.filter:true,['!',['in',['get','class'],['literal',['bus','railway']]]]]; });
        yo._listo=false; yo._m.setStyle(s,{diff:false}); window._mapaCalles=true;
      }).catch(function(e){ err('calles',e); if(n===yo._pide&&(yo._int=(yo._int||0)+1)<6) setTimeout(function(){ if(n===yo._pide) yo._calles(); },8000); });
    },
    getZoom:function(){ return Math.round((this._m.getZoom()+1)*100)/100; },
    getProjection:function(){ return {fromLatLngToPoint:function(p){ p=ll(p); var f=Math.sin(p._a*Math.PI/180); return new Point(128+p._b*256/360,128-Math.log((1+f)/(1-f))*128/(2*Math.PI)); }}; },
    getDiv:function(){ return this._m.getContainer(); },
    getCenter:function(){ var c=this._m.getCenter(); return new LatLng(c.lat,c.lng); },
    getBounds:function(){ var b=this._m.getBounds(); return new Bounds({lat:b.getSouth(),lng:b.getWest()},{lat:b.getNorth(),lng:b.getEast()}); },
    // Google deja pedir «centro» y «acercamiento» seguidos: si va en camino a un lugar, no se pierde.
    setZoom:function(z){ var o={zoom:z-1}; if(this._meta) o.center=this._meta; this._meta=null; this._m.jumpTo(o); },
    setCenter:function(p){ this._meta=null; this._m.jumpTo({center:par(p)}); },
    panTo:function(p){ var c=par(p); this._m.easeTo({center:c,duration:350}); this._meta=c; },
    panBy:function(x,y){ this._meta=null; this._m.panBy([x,y],{duration:300}); },
    fitBounds:function(b,pad){ if(!b._) return; b=b._; this._meta=null; try{ this._m.fitBounds([[b.w,b.s],[b.e,b.n]],{padding:pad||0,duration:0,maxZoom:19}); }catch(e){ err('encuadre',e); } },
    setOptions:function(o){
      var m=this._m;
      if('minZoom' in o) m.setMinZoom(o.minZoom==null?null:Math.max(0,o.minZoom-1));
      if(o.maxZoom) m.setMaxZoom(o.maxZoom-1);
      if('restriction' in o){ var r=o.restriction&&o.restriction.latLngBounds; m.setMaxBounds(r?[[r.west,r.south],[r.east,r.north]]:null); }
      if(o.styles){ var osc=oscuro(o); if(osc!==this._osc){ this._osc=osc; this._int=0; this._calles(); } }
    },
    _suma:function(d){ if(this._dib.indexOf(d)<0) this._dib.push(d); if(this._listo) d._pone(); },
    _quita:function(d){ this._dib=this._dib.filter(function(x){return x!==d;}); d._saca(); },
    _antesDe:function(z){ var l=this._dib.filter(function(d){ return d._en&&(d._o.zIndex||0)>z; }).sort(function(a,b){return (a._o.zIndex||0)-(b._o.zIndex||0);})[0]; return l?l._capas[0]:undefined; }
  });

  // ---- Líneas y círculos (van dibujados en el mapa) ----
  var cuenta=0;
  var DIB={
    setMap:function(m){ m=m||null; if(m===this._map) return; if(this._map) this._map._quita(this); this._map=m; if(m) m._suma(this); },
    getMap:function(){ return this._map; },
    setOptions:function(o){ for(var k in o) if(k!=='map') this._o[k]=o[k]; if('map' in o) this.setMap(o.map); if(this._en){ this._saca(); this._pone(); } },
    _pone:function(){
      var M=this._map&&this._map._m, yo=this; if(!M||M.getSource(yo._id)) return;
      try{ M.addSource(yo._id,{type:'geojson',data:yo._geo()}); var antes=yo._map._antesDe(yo._o.zIndex||0); yo._capas=[];
        yo._pinta(M).forEach(function(c,i){ c.id=yo._id+'-'+i; c.source=yo._id; M.addLayer(c,antes); yo._capas.push(c.id); }); yo._en=true;
      }catch(e){ err('dibujo',e); }
    },
    _saca:function(){ var M=this._map&&this._map._m; this._en=false; if(!M) return; try{ (this._capas||[]).forEach(function(c){ if(M.getLayer(c)) M.removeLayer(c); }); if(M.getSource(this._id)) M.removeSource(this._id); }catch(e){ err('quitar dibujo',e); } },
    _cambia:function(){ var s=this._en&&this._map._m.getSource(this._id); if(s) s.setData(this._geo()); }
  };
  function nace(yo,o){ yo._id='d'+(++cuenta); yo._map=null; yo._o={}; for(var k in o) if(k!=='map') yo._o[k]=o[k]; if(o.map) yo.setMap(o.map); }
  function Polyline(o){ nace(this,o); }
  hija(Polyline,DIB);
  Polyline.prototype.setPath=function(p){ this._o.path=p; this._cambia(); };
  Polyline.prototype.getPath=function(){ return this._o.path; };
  Polyline.prototype._geo=function(){ return {type:'Feature',properties:{},geometry:{type:'LineString',coordinates:(this._o.path||[]).map(par)}}; };
  Polyline.prototype._pinta=function(M){
    var o=this._o, r=[{type:'line',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':o.strokeColor,'line-width':o.strokeWeight||3,'line-opacity':o.strokeOpacity==null?1:o.strokeOpacity}}];
    if(o.icons&&o.icons.length){
      if(!M.hasImage('flecha')){ var c=document.createElement('canvas'); c.width=c.height=32; var x=c.getContext('2d'); x.beginPath(); x.moveTo(30,16); x.lineTo(5,7); x.lineTo(11,16); x.lineTo(5,25); x.closePath(); x.fillStyle='#fff'; x.fill(); x.lineWidth=2.5; x.lineJoin='round'; x.strokeStyle='#1a1a2e'; x.stroke(); M.addImage('flecha',x.getImageData(0,0,32,32),{pixelRatio:2}); }
      r.push({type:'symbol',layout:{'symbol-placement':'line','symbol-spacing':parseInt(o.icons[0].repeat,10)||110,'icon-image':'flecha','icon-allow-overlap':true,'icon-ignore-placement':true,'icon-rotation-alignment':'map'}});
    }
    return r;
  };
  Polyline.prototype._toca=function(p){ // solo las que alguien escucha
    if(!this._en||!(this._ev&&this._ev.click&&this._ev.click.length)) return false;
    try{ return this._map._m.queryRenderedFeatures(p,{layers:[this._capas[0]]}).length>0; }catch(e){ return false; }
  };
  function Circle(o){ nace(this,o); }
  hija(Circle,DIB);
  Circle.prototype.setCenter=function(p){ this._o.center=p; this._cambia(); };
  Circle.prototype.setRadius=function(r){ this._o.radius=r; this._cambia(); };
  Circle.prototype._geo=function(){
    var c=ll(this._o.center), r=+this._o.radius||0, a=[], i, t, k=Math.cos(c._a*Math.PI/180);
    for(i=0;i<=48;i++){ t=i/48*2*Math.PI; a.push([c._b+r*Math.cos(t)/(111320*k),c._a+r*Math.sin(t)/111320]); }
    return {type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[a]}};
  };
  Circle.prototype._pinta=function(){ var o=this._o; return [{type:'fill',paint:{'fill-color':o.fillColor||'#000','fill-opacity':o.fillOpacity==null?.3:o.fillOpacity}},{type:'line',paint:{'line-color':o.strokeColor||'#000','line-width':o.strokeWeight||1,'line-opacity':o.strokeOpacity==null?1:o.strokeOpacity}}]; };

  // ---- Puntos ----
  function Marker(o){
    var yo=this; yo._o={}; yo._map=null; yo._p=ll(o.position||{lat:0,lng:0});
    var el=yo._el=document.createElement('div'); el.className='mg-punto';
    yo._k=new maplibregl.Marker({element:el,anchor:'top-left'}).setLngLat([yo._p._b,yo._p._a]);
    // Tocar un punto no cuenta como tocar el mapa.
    el.addEventListener('click',function(e){ if(yo._o.clickable===false) return; e.stopPropagation(); if(Date.now()-(yo._solto||0)<300) return; yo._da('click',{latLng:yo._p}); });
    yo._k.on('dragstart',function(){ yo._da('dragstart'); });
    yo._k.on('drag',function(){ yo._lee(); yo._da('drag'); });
    yo._k.on('dragend',function(){ yo._lee(); yo._solto=Date.now(); yo._da('dragend'); });
    yo.setOptions(o);
  }
  hija(Marker,{
    _lee:function(){ var c=this._k.getLngLat(); this._p=new LatLng(c.lat,c.lng); },
    setOptions:function(o){
      for(var k in o) this._o[k]=o[k];
      if(o.position) this.setPosition(o.position);
      if('icon' in o||'label' in o) this._dibuja();
      if('zIndex' in o) this.setZIndex(o.zIndex);
      if('title' in o) this._el.title=o.title||'';
      if('draggable' in o) this.setDraggable(o.draggable);
      if('clickable' in o) this._el.style.pointerEvents=o.clickable===false?'none':'';
      if('opacity' in o) this._el.style.opacity=o.opacity;
      if('visible' in o) this._el.style.display=o.visible===false?'none':'';
      if('map' in o) this.setMap(o.map);
    },
    getPosition:function(){ return this._p; },
    setPosition:function(p){ this._p=ll(p); this._k.setLngLat([this._p._b,this._p._a]); },
    getMap:function(){ return this._map; },
    setMap:function(m){ m=m||null; if(m===this._map) return; if(this._map) this._k.remove(); this._map=m; if(m&&m._m) this._k.addTo(m._m); },
    setIcon:function(i){ if(this._o.icon===i) return; this._o.icon=i; this._dibuja(); },
    getIcon:function(){ return this._o.icon; },
    setLabel:function(l){ this._o.label=l; this._dibuja(); },
    setZIndex:function(z){ this._o.zIndex=z; this._el.style.zIndex=z||0; },
    setDraggable:function(d){ this._o.draggable=!!d; this._k.setDraggable(!!d); },
    getDraggable:function(){ return !!this._o.draggable; },
    setVisible:function(v){ this._o.visible=v; this._el.style.display=v===false?'none':''; },
    setTitle:function(t){ this._el.title=t||''; },
    setOpacity:function(v){ this._el.style.opacity=v; },
    _dibuja:function(){
      var i=this._o.icon, l=this._o.label, el=this._el, w, h, ax, ay, f='';
      if(typeof i==='string') i={url:i};
      if(i&&i.path!=null){
        var g=i.strokeWeight||0, r=i.scale||6, t=2*r+g+2;
        w=h=t; ax=ay=t/2;
        f='<svg width="'+t+'" height="'+t+'" style="display:block"><circle cx="'+t/2+'" cy="'+t/2+'" r="'+r+'" fill="'+(i.fillColor||'none')+'" fill-opacity="'+(i.fillOpacity==null?0:i.fillOpacity)+'" stroke="'+(i.strokeColor||'#000')+'" stroke-width="'+g+'"/></svg>';
      } else if(i&&i.url){
        w=i.scaledSize?i.scaledSize.width:32; h=i.scaledSize?i.scaledSize.height:32; ax=i.anchor?i.anchor.x:w/2; ay=i.anchor?i.anchor.y:h;
        f='<img alt="" draggable="false" width="'+w+'" height="'+h+'" src="'+i.url+'" style="display:block">';
      } else { w=h=0; ax=ay=0; }
      if(f!==this._f){ this._f=f; el.innerHTML=f; }
      else if(el.children.length>1) el.removeChild(el.lastChild);
      if(l){ var s=document.createElement('span'); s.textContent=typeof l==='string'?l:l.text; s.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;white-space:nowrap'; if(l.color) s.style.color=l.color; s.style.fontWeight=l.fontWeight||''; s.style.fontSize=l.fontSize||'14px'; el.appendChild(s); }
      el.style.width=w+'px'; el.style.height=h+'px'; this._alto=ay; this._k.setOffset([-ax,-ay]);
    }
  });

  // ---- La ventanita ----
  function InfoWindow(o){ this._c=(o&&o.content)||''; this._p=null; }
  hija(InfoWindow,{
    setContent:function(c){ this._c=c; if(this._w) this._llena(); },
    getContent:function(){ return this._c; },
    setPosition:function(p){ this._p=ll(p); if(this._w) this._w.setLngLat(par(this._p)); },
    _llena:function(){ if(typeof this._c==='string') this._w.setHTML(this._c); else this._w.setDOMContent(this._c); },
    open:function(m,mk){
      if(m&&!m._m){ mk=m.anchor; m=m.map; } if(!m&&mk) m=mk.getMap(); if(!m||!m._m) return;
      this.close(); var yo=this, p=mk?mk.getPosition():yo._p; if(!p) return;
      yo._w=new maplibregl.Popup({closeOnClick:false,focusAfterOpen:false,anchor:'bottom',offset:[0,-(mk?mk._alto+2:4)],maxWidth:'min(300px,86vw)',className:'mg-ventana gm-style-iw'});
      yo._llena(); yo._w.setLngLat(par(p)).addTo(m._m); var w=yo._w;
      w.on('close',function(){ if(yo._w===w){ yo._w=null; yo._da('closeclick'); } });
      // Que no quede cortada por la orilla.
      setTimeout(function(){ if(yo._w!==w) return; try{ var a=w.getElement().getBoundingClientRect(), b=m._m.getContainer().getBoundingClientRect(), dx=0, dy=0;
        if(a.left<b.left+8) dx=a.left-b.left-8; else if(a.right>b.right-8) dx=a.right-b.right+8; if(a.top<b.top+8) dy=a.top-b.top-8; if(dx||dy) m.panBy(dx,dy); yo._da('domready'); }catch(e){ err('ventana',e); } },60);
    },
    close:function(){ var w=this._w; this._w=null; if(w) w.remove(); }
  });

  window._mapaGratisPiezas=function(){
    return {version:'gratis',__gjsload__:function(){}, // pedazos de Google que llegan tarde: se ignoran
      Map:GMap,Marker:Marker,Polyline:Polyline,Circle:Circle,InfoWindow:InfoWindow,LatLng:LatLng,LatLngBounds:Bounds,Size:Size,Point:Point,
      SymbolPath:{CIRCLE:0,FORWARD_CLOSED_ARROW:1,BACKWARD_CLOSED_ARROW:3},
      event:{addListener:function(o,e,f){ return o.addListener(e,f); },addListenerOnce:function(o,e,f){ var h=o.addListener(e,function(x){ h.remove(); f(x); }); return h; },removeListener:function(h){ if(h) h.remove(); },trigger:function(o,e,x){ o._da(e,x); }}};
  };
})();
