/* ============================================================
   KoiFlame fire — WebGL noise fire
   One transparent viewport canvas, shared context:
     1) border pass (inward tongues from each edge)
     2) wordmark pass ("Flame" burns with the official round-6 shader)

   - Capped device pixel ratio (1.0 on phones), ~30fps, pauses when the tab is hidden.
   - Lockup layout is cached (resize / font / observer only). Scroll uses scrollX/Y,
     never getBoundingClientRect, so the fire stays locked to the text.
   - While the page is scrolling, the shader time is frozen and draws run only when
     the scroll offset changes; animation resumes shortly after scroll ends.
   - Wordmark draw is skipped when a lockup is offscreen. Border fire is drawn in
     edge strips, not a full-screen fill.
   - prefers-reduced-motion: one still frame (t = 2.4).
   - No WebGL: SVG border + static wordmark PNG stay visible.
   ============================================================ */
(function () {
  "use strict";

  var canvas = document.getElementById("flame-gl");
  if (!canvas) return;

  /* Easy read mode (html[data-easy="1"]): never create a WebGL context at all.
     Switching it back off reloads the page so the fire starts cleanly. */
  if (document.documentElement.getAttribute("data-easy") === "1") return;

  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var gl = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
  } catch (e) { gl = null; }
  if (!gl) return;

  var VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

  var BORDER_FRAG = [
    "precision highp float;",
    "uniform vec2 uSize;",
    "uniform float uScale;",
    "uniform float uTime;",
    "uniform float uReach;",
    "uniform float uPx;",

    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float vnoise(vec2 p){",
    "  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    "  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){",
    "  float v=0.,a=.5;",
    "  for(int i=0;i<4;i++){v+=a*vnoise(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}",
    "  return v;}",

    "vec3 ramp(float h){",
    "  vec3 c=mix(vec3(.30,.02,.02),vec3(.80,.10,.03),smoothstep(.04,.24,h));",
    "  c=mix(c,vec3(1.,.40,.08),smoothstep(.20,.46,h));",
    "  c=mix(c,vec3(1.,.74,.26),smoothstep(.44,.72,h));",
    "  c=mix(c,vec3(1.,.96,.80),smoothstep(.70,.95,h));",
    "  return c;}",

    "vec4 edgeFire(float de,float s,float t,float seed,float rs){",
    "  float R=uReach*rs;",
    "  if(de>R*1.12) return vec4(0.);",
    "  float x=de/R;",
    "  float sh=vnoise(vec2(de*.045/uPx-t*2.6,s*.012+seed))-.5;",
    "  s+=sh*9.*uPx*smoothstep(0.,.9,x);",
    "  float e1=vnoise(vec2(s*.016/uPx+seed,t*.55+seed));",
    "  float e2=vnoise(vec2(s*.040/uPx-seed*2.,t*1.25));",
    "  float e3=vnoise(vec2(s*.095/uPx+seed*3.,t*2.7));",
    "  float env=.46*e1+.34*e2+.20*e3;",
    "  env=smoothstep(.18,.86,env);",
    "  vec2 p=vec2(s*.078/uPx,de*.032/uPx-t*1.55);",
    "  vec2 w=vec2(fbm(p*1.6+vec2(3.1,-t*.7)),fbm(p*1.6+vec2(8.4,-t*.9)))-.5;",
    "  float n=fbm(p+w*vec2(1.5,.7));",
    "  float top=.26+.70*env;",
    "  float prof=1.-x/top;",
    "  float heat=prof*(.40+1.30*n)-.24+(n-.5)*.55;",
    "  heat+=.16*smoothstep(5.*uPx,0.,de)*(.5+n);",
    "  heat=clamp(heat,0.,.84);",
    "  float a=smoothstep(.015,.20,heat);",
    "  vec3 col=ramp(heat);",
    "  float fl=.90+.18*vnoise(vec2(t*7.+seed*13.,s*.02));",
    "  return vec4(col*fl*a,a);}",

    "float embers(float de,float s,float t,float seed){",
    "  float R=uReach*2.1;",
    "  if(de>R) return 0.;",
    "  float cell=40.*uPx;",
    "  float base=floor(s/cell);",
    "  float acc=0.;",
    "  for(int k=-1;k<=1;k++){",
    "    float id=base+float(k);",
    "    float h0=hash(vec2(id,seed)),h1=hash(vec2(id*1.7,seed+4.)),h2=hash(vec2(id*2.3,seed+9.));",
    "    if(h0<.72) continue;",
    "    float spd=.20+.30*h1;",
    "    float ph=fract(t*spd+h2);",
    "    float py=ph*R*.95+3.;",
    "    float px=(id+.15+.7*h1)*cell+sin(t*2.1*(.6+h2)+h0*30.)*7.*uPx*ph;",
    "    float d=length(vec2(de-py,s-px));",
    "    float r=(.7+.7*h2)*uPx;",
    "    float life=(1.-ph)*smoothstep(0.,.08,ph);",
    "    float tw=.65+.35*sin(t*9.+h0*50.);",
    "    acc+=smoothstep(r*1.9,0.,d)*life*tw;",
    "  }",
    "  return acc;}",

    "void main(){",
    "  vec2 p=gl_FragCoord.xy/uScale;",
    "  p.y=uSize.y-p.y;",
    "  float t=uTime;",
    "  vec4 f=vec4(0.);",
    "  float em=0.;",
    "  float dT=p.y,dB=uSize.y-p.y,dL=p.x,dR=uSize.x-p.x;",
    "  float lim=uReach*2.1;",
    "  if(dT<lim){f+=edgeFire(dT,p.x,t,1.3,1.);em+=embers(dT,p.x,t,1.3);}",
    "  if(dB<lim){f+=edgeFire(dB,p.x,t+11.,4.7,1.);em+=embers(dB,p.x,t+11.,4.7);}",
    "  if(dL<lim){f+=edgeFire(dL,p.y,t+23.,8.1,.86);em+=embers(dL,p.y,t+23.,8.1);}",
    "  if(dR<lim){f+=edgeFire(dR,p.y,t+37.,12.9,.86);em+=embers(dR,p.y,t+37.,12.9);}",
    "  vec3 ec=vec3(1.,.72,.30)*em;",
    "  vec4 o=vec4(f.rgb+ec,min(1.,f.a+em*.9));",
    "  gl_FragColor=vec4(min(o.rgb,vec3(1.)),o.a);",
    "}"
  ].join("\n");

  // Official round-6 wordmark fire, drawn in screen space over each lockup.
  // UV is computed from gl_FragCoord (same space as the border) and uRect.
  var WORD_FRAG = [
    "precision highp float;",
    "uniform vec2 uSize,uTexSize;",
    "uniform float uScale;",
    "uniform vec4 uRect;",
    "uniform float uT,uR,uPx,uHalo,uSeed,uHeatMax,uHoff,uReachMul,uHaloMul;",
    "uniform vec4 uFish,uKoi;",
    "uniform sampler2D uFill,uPar,uDist,uTop,uKeep;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vnoise(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return v;}",
    "vec3 ramp(float h){",
    "  vec3 c=mix(vec3(.30,.02,.02),vec3(.80,.10,.03),smoothstep(.04,.24,h));",
    "  c=mix(c,vec3(1.,.40,.08),smoothstep(.20,.46,h));",
    "  c=mix(c,vec3(1.,.74,.26),smoothstep(.44,.72,h));",
    "  c=mix(c,vec3(1.,.96,.80),smoothstep(.70,.95,h));",
    "  return c;}",
    "float envAt(float s,float t,float seed){",
    "  float e1=vnoise(vec2(s*.016/uPx+seed,t*.55+seed));",
    "  float e2=vnoise(vec2(s*.040/uPx-seed*2.,t*1.25));",
    "  float e3=vnoise(vec2(s*.095/uPx+seed*3.,t*2.7));",
    "  return smoothstep(.18,.86,.46*e1+.34*e2+.20*e3);}",
    "vec4 edgeFire(float de,float s,float t,float seed,float R,vec2 P){",
    "  if(de>R*1.12)return vec4(0.);",
    "  float x=de/R;",
    "  float sh=vnoise(vec2(P.y*.045/uPx+t*2.6,s*.012+seed))-.5;",
    "  s+=sh*9.*uPx*smoothstep(0.,.9,x);",
    "  float env=envAt(s,t,seed);",
    "  vec2 p=vec2(s*.078/uPx,P.y*.032/uPx+t*1.55);",
    "  vec2 w=vec2(fbm(p*1.6+vec2(3.1,t*.7)),fbm(p*1.6+vec2(8.4,t*.9)))-.5;",
    "  float n=fbm(p+w*vec2(1.5,.7));",
    "  float top=.26+.70*env;",
    "  float prof=1.-x/top;",
    "  float heat=prof*(.40+1.30*n)-.24+(n-.5)*.55;",
    "  heat+=.16*smoothstep(5.*uPx,0.,de)*(.5+n);",
    "  heat=clamp(heat+uHoff,0.,uHeatMax);",
    "  float a=smoothstep(.015,.20,heat);",
    "  vec3 col=ramp(heat);",
    "  float fl=.90+.18*vnoise(vec2(t*7.+seed*13.,s*.02));",
    "  a*=(.5+.5*smoothstep(1.,26.,de));",
    "  return vec4(col*fl*a,a);}",
    "float topY(float x){vec4 q=texture2D(uTop,vec2((x+.5)/uTexSize.x,.5));return (q.r*255.*256.+q.g*255.);}",
    "float topE(float x){return texture2D(uTop,vec2((x+.5)/uTexSize.x,.5)).b;}",
    "float embers(vec2 P,float t,float seed,float R){",
    "  float cell=40.*uPx;float base=floor(P.x/cell);float acc=0.;",
    "  for(int k=-1;k<=1;k++){",
    "    float id=base+float(k);",
    "    float h0=hash(vec2(id,seed)),h1=hash(vec2(id*1.7,seed+4.)),h2=hash(vec2(id*2.3,seed+9.));",
    "    if(h0<.5)continue;",
    "    float spd=.20+.30*h1;float ph=fract(t*spd+h2);",
    "    float px=(id+.15+.7*h1)*cell;",
    "    float ty=topY(clamp(px,0.,uTexSize.x-1.));if(ty>20000.)continue;",
    "    float em=topE(clamp(px,0.,uTexSize.x-1.));if(em<.05)continue;",
    "    float py=ph*R*em*1.5+3.;",
    "    px+=sin(t*2.1*(.6+h2)+h0*30.)*9.*uPx*ph;",
    "    float d=length(vec2(P.y-(ty-py),P.x-px));",
    "    float r=(1.+1.*h2)*uPx*1.5;",
    "    float life=(1.-ph)*smoothstep(0.,.08,ph);",
    "    float tw=.65+.35*sin(t*9.+h0*50.);",
    "    acc+=smoothstep(r*1.9,0.,d)*life*tw;",
    "  }",
    "  return acc;}",
    "void main(){",
    "  vec2 css=gl_FragCoord.xy/uScale;",
    "  css.y=uSize.y-css.y;",
    "  vec2 uv=(css-uRect.xy)/uRect.zw;",
    "  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) discard;",
    "  vec2 P=uv*uTexSize;float t=uT;",
    "  vec4 fill=texture2D(uFill,uv);",
    "  vec4 par=texture2D(uPar,uv);",
    "  vec4 dd=texture2D(uDist,uv);",
    "  float keep=0.;",
    "  if(uKoi.z>0.){",
    "    vec2 kuv=(css-uKoi.xy)/uKoi.zw;",
    "    if(kuv.x>=0.&&kuv.y>=0.&&kuv.x<=1.&&kuv.y<=1.){",
    "      float kk=texture2D(uKeep,kuv).r;",
    "      keep=max(keep,smoothstep(0.02,0.12,kk));",
    "    }",
    "  }",
    "  if(uFish.z>0.){",
    "    vec2 q=css-uFish.xy;",
    "    float fx=min(q.x,uFish.z-q.x),fy=min(q.y,uFish.w-q.y);",
    "    keep=max(keep,smoothstep(-2.,2.,min(fx,fy)));",
    "  }",
    "  float de=(dd.r*255.*256.+dd.g*255.)/4.;",
    "  float em=dd.b;",
    "  float di=dd.a*255./2.;",
    "  float inside=fill.a;",
    "  float R0=uR*uReachMul;",
    "  vec3 col=vec3(0.); float a=0.;",
    "  float halo=uHalo*uHaloMul*em*exp(-de/(.30*R0));",
    "  halo*=smoothstep(R0*.62,R0*.08,de);",
    "  float fl0=.85+.3*vnoise(vec2(t*3.,P.x*.004));",
    "  float ha=clamp(halo*fl0,0.,1.)*(1.-keep);",
    "  vec3 hc=vec3(1.,.36,.08)*ha;",
    "  col+=hc; a=a+ha*(1.-a);",
    "  if(inside>.001){",
    "    vec3 body=fill.rgb;",
    "    float hb=par.b;",
    "    vec2 q=vec2(P.x*.030/uPx*1.6,P.y*.026/uPx*1.6-t*1.5);",
    "    vec2 w=vec2(fbm(q*1.5+vec2(3.1,-t*.6)),fbm(q*1.5+vec2(8.4,-t*.8)))-.5;",
    "    float n=fbm(q+w*vec2(1.6,.9));",
    "    float edgeDark=1.-smoothstep(0.,7.,di);",
    "    float heatI=hb+(n-.5)*.62+.14*smoothstep(0.,26.,di)-.20*edgeDark*(1.-.4*n);",
    "    heatI=clamp(heatI,.12,.97);",
    "    vec3 fire=ramp(heatI)*(.93+.14*vnoise(vec2(t*6.,P.x*.01)));",
    "    vec3 inner=mix(body,fire,par.r);",
    "    col=inner*inside+col*(1.-inside);",
    "    a=inside+a*(1.-inside);",
    "  }",
    "  float R=R0*em;",
    "  vec4 f=vec4(0.);",
    "  if(em>.02&&de<R*1.12){",
    "    f=edgeFire(de,P.x,t,uSeed,R,P);",
    "    float vis=1.-inside*.92;",
    "    f*=vis*(1.-keep);",
    "  }",
    "  col=col*(1.-f.a)+f.rgb;",
    "  a=a*(1.-f.a)+f.a;",
    "  float e2=embers(P,t,uSeed,R0)*(1.-keep);",
    "  col+=vec3(1.,.72,.30)*e2;",
    "  a=min(1.,a+e2*.9);",
    "  if(a>0.04) col+=(hash(P*1.37+t)-.5)/255.;",
    "  float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));",
    "  float ef=smoothstep(0.,0.10,edge);",
    "  col*=ef; a*=ef;",
    "  if(a<0.035){ gl_FragColor=vec4(0.); return; }",
    "  gl_FragColor=vec4(min(col,vec3(1.)),clamp(a,0.,1.));",
    "}"
  ].join("\n");

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      if (window.console) console.warn("flame shader:", gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  function link(vsSrc, fsSrc) {
    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (window.console) console.warn("flame program:", gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  var borderProg = link(VERT, BORDER_FRAG);
  if (!borderProg) return;
  var wordProg = link(VERT, WORD_FRAG);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  function bindAttrib(prog) {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    var loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  var bU = {
    size: gl.getUniformLocation(borderProg, "uSize"),
    scale: gl.getUniformLocation(borderProg, "uScale"),
    time: gl.getUniformLocation(borderProg, "uTime"),
    reach: gl.getUniformLocation(borderProg, "uReach"),
    px: gl.getUniformLocation(borderProg, "uPx"),
  };

  var wU = null;
  var wordTex = null;
  var atlas = null;

  function makeTex(unit, filter) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    return t;
  }

  function uploadCanvas(unit, tex, src) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }

  function uploadRaw(unit, tex, w, h, data) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  // ---------- official EDT fields (round-6 fire.html) ----------
  var INF = 1e9, ZI = 1e20;
  function edt1d(f, n, w2, out, arg, v, z) {
    var k = 0;
    v[0] = 0; z[0] = -ZI; z[1] = ZI;
    function inter(q, p) {
      return ((f[q] + w2 * q * q) - (f[p] + w2 * p * p)) / (2 * w2 * (q - p));
    }
    var q, s;
    for (q = 1; q < n; q++) {
      s = inter(q, v[k]);
      while (s <= z[k]) { k--; s = inter(q, v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = ZI;
    }
    k = 0;
    for (var x = 0; x < n; x++) {
      while (z[k + 1] < x) k++;
      var d = x - v[k];
      out[x] = w2 * d * d + f[v[k]];
      if (arg) arg[x] = v[k];
    }
  }

  function computeFields(W, H, fuelCvs, emitCvs, P) {
    var id = fuelCvs.getContext("2d").getImageData(0, 0, W, H).data;
    var ie = emitCvs.getContext("2d").getImageData(0, 0, W, H).data;
    var N = W * H;
    var fuel = new Uint8Array(N), em = new Float32Array(N);
    var i;
    for (i = 0; i < N; i++) {
      fuel[i] = id[i * 4 + 3] > 127 ? 1 : 0;
      em[i] = Math.min(1, ie[i * 4] / Math.max(1, id[i * 4 + 3]));
    }
    var g = new Float64Array(N), eV = new Float32Array(N);
    var b2 = P.b * P.b;
    var x, y, last, lastE, d, c;
    for (x = 0; x < W; x++) {
      last = -1; lastE = 0;
      for (y = H - 1; y >= 0; y--) {
        i = y * W + x;
        if (fuel[i]) { last = y; lastE = em[i]; g[i] = 0; eV[i] = em[i]; }
        else if (last >= 0) { d = last - y; g[i] = d * d; eV[i] = lastE; }
        else { g[i] = INF; eV[i] = 0; }
      }
      last = -1; lastE = 0;
      for (y = 0; y < H; y++) {
        i = y * W + x;
        if (fuel[i]) { last = y; lastE = em[i]; }
        else if (last >= 0) {
          d = y - last; c = b2 * d * d;
          if (c < g[i]) { g[i] = c; eV[i] = lastE; }
        }
      }
    }
    var de = new Float64Array(N), E = new Float32Array(N);
    var f = new Float64Array(W), o = new Float64Array(W);
    var ar = new Int32Array(W), v = new Int32Array(W), z = new Float64Array(W + 1);
    var a2 = P.a * P.a;
    for (y = 0; y < H; y++) {
      for (x = 0; x < W; x++) f[x] = g[y * W + x];
      edt1d(f, W, a2, o, ar, v, z);
      for (x = 0; x < W; x++) { de[y * W + x] = Math.sqrt(o[x]); E[y * W + x] = eV[y * W + ar[x]]; }
    }
    var di = new Float64Array(N);
    var fv = new Float64Array(H), ov = new Float64Array(H);
    var vv = new Int32Array(H), zz = new Float64Array(H + 1);
    for (x = 0; x < W; x++) {
      for (y = 0; y < H; y++) fv[y] = fuel[y * W + x] ? INF : 0;
      edt1d(fv, H, 1, ov, null, vv, zz);
      for (y = 0; y < H; y++) di[y * W + x] = ov[y];
    }
    for (y = 0; y < H; y++) {
      for (x = 0; x < W; x++) f[x] = di[y * W + x];
      edt1d(f, W, 1, o, null, v, z);
      for (x = 0; x < W; x++) di[y * W + x] = Math.sqrt(Math.min(o[x], 1e8));
    }
    var Rblur = P.eblur || 70, tmp = new Float32Array(W);
    for (y = 0; y < H; y++) {
      var acc = 0, off = y * W;
      for (x = -Rblur; x <= Rblur; x++) acc += E[off + Math.min(W - 1, Math.max(0, x))];
      for (x = 0; x < W; x++) {
        tmp[x] = acc / (2 * Rblur + 1);
        acc += E[off + Math.min(W - 1, x + Rblur + 1)] - E[off + Math.max(0, x - Rblur)];
      }
      for (x = 0; x < W; x++) E[off + x] = tmp[x];
    }
    var dist = new Uint8Array(N * 4);
    for (i = 0; i < N; i++) {
      var qv = Math.min(65535, Math.round(Math.min(de[i], 1e4) * 4));
      dist[i * 4] = qv >> 8;
      dist[i * 4 + 1] = qv & 255;
      dist[i * 4 + 2] = Math.round(E[i] * 255);
      dist[i * 4 + 3] = Math.min(255, Math.round(di[i] * 2));
    }
    var top = new Uint8Array(W * 4);
    for (x = 0; x < W; x++) {
      var ty = 65535, te = 0;
      for (y = 0; y < H; y++) {
        if (fuel[y * W + x]) { ty = y; te = em[y * W + x]; break; }
      }
      top[x * 4] = ty >> 8;
      top[x * 4 + 1] = ty & 255;
      top[x * 4 + 2] = Math.round(te * 255);
      top[x * 4 + 3] = 255;
    }
    return { dist: dist, top: top };
  }

  function mkCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  function setFont(ctx, font) {
    ctx.font = font;
    ctx.letterSpacing = "0px";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
  }

  function buildWordAtlas() {
    if (!wordProg) return null;
    var flameSz = 240;
    var s = flameSz / 300;
    var koiSz = Math.round(flameSz * 1.42);
    var R = 380 * s;
    var px = 1.7 * s;
    var params = { R: R, px: px, a: 2.6 * s, b: 6 * s, halo: 0.22, hm: 0.64, ho: -0.15, eblur: Math.max(20, Math.round(70 * s)) };

    var koiFont = "700 " + koiSz + "px Tangerine";
    var flameFont = "italic 600 " + flameSz + "px \"Cormorant Garamond\"";

    var measure = mkCanvas(4, 4).getContext("2d");
    setFont(measure, flameFont);
    var mf = measure.measureText("Flame");
    var wF = mf.width;
    var flameAscent = mf.actualBoundingBoxAscent || flameSz * 0.72;
    var flameInkLeft = (mf.actualBoundingBoxLeft != null) ? mf.actualBoundingBoxLeft : 0;

    // Flame-only atlas (Koi keepout is a separate texture locked to the DOM glyph).
    var padL = Math.ceil(R * 0.55) + 32;
    var padR = Math.ceil(R * 0.55) + 32;
    var padT = Math.ceil(R * 1.45) + 24;
    var padB = Math.ceil(flameSz * 0.50) + 28;
    var W = Math.max(64, Math.ceil(padL + wF + padR));
    var H = Math.max(64, Math.ceil(padT + padB));
    var ty = padT;
    var flameX = padL;

    var cF = mkCanvas(W, H), cP = mkCanvas(W, H), cE = mkCanvas(W, H);
    var xF = cF.getContext("2d"), xP = cP.getContext("2d"), xE = cE.getContext("2d");
    xP.fillStyle = "#000"; xP.fillRect(0, 0, W, H);
    xE.fillStyle = "#000"; xE.fillRect(0, 0, W, H);

    setFont(xF, flameFont); setFont(xP, flameFont); setFont(xE, flameFont);
    var y0 = ty - flameSz * 0.75, y1 = ty;
    var body = xF.createLinearGradient(0, y0, 0, y1);
    body.addColorStop(0, "#FFD98A");
    body.addColorStop(0.55, "#FF8A2E");
    body.addColorStop(1, "#E8531E");
    xF.fillStyle = body;
    xF.fillText("Flame", flameX, ty);
    xP.fillStyle = "rgb(255,0,204)";
    xP.fillText("Flame", flameX, ty);
    xE.fillStyle = "#fff";
    xE.fillText("Flame", flameX, ty);

    var fields = computeFields(W, H, cF, cE, params);

    // Glyph-shaped Koi keepout, mapped each frame to the live HTML "Koi".
    setFont(measure, koiFont);
    var mk = measure.measureText("Koi");
    var koiAscent = mk.actualBoundingBoxAscent || koiSz * 0.8;
    var koiDescent = mk.actualBoundingBoxDescent || koiSz * 0.25;
    var koiInkLeft = (mk.actualBoundingBoxLeft != null) ? mk.actualBoundingBoxLeft : 0;
    var koiInkRight = (mk.actualBoundingBoxRight != null) ? mk.actualBoundingBoxRight : mk.width;
    var kPadX = 16, kPadY = 16;
    var kW = Math.max(32, Math.ceil(koiInkRight - koiInkLeft + kPadX * 2));
    var kH = Math.max(32, Math.ceil(koiAscent + koiDescent + kPadY * 2));
    var koiX = kPadX - koiInkLeft;
    var koiY = kPadY + koiAscent;
    var cK = mkCanvas(kW, kH);
    var xK = cK.getContext("2d");
    xK.fillStyle = "#000"; xK.fillRect(0, 0, kW, kH);
    setFont(xK, koiFont);
    xK.fillStyle = "#fff";
    xK.shadowColor = "#fff";
    xK.shadowBlur = 5;
    var dil = 5;
    for (var oy = -dil; oy <= dil; oy++) {
      for (var ox = -dil; ox <= dil; ox++) {
        if (ox * ox + oy * oy <= dil * dil) xK.fillText("Koi", koiX + ox, koiY + oy);
      }
    }
    xK.shadowBlur = 0;
    xK.fillText("Koi", koiX, koiY);

    bindAttrib(wordProg);
    wU = {
      size: gl.getUniformLocation(wordProg, "uSize"),
      scale: gl.getUniformLocation(wordProg, "uScale"),
      rect: gl.getUniformLocation(wordProg, "uRect"),
      tex: gl.getUniformLocation(wordProg, "uTexSize"),
      t: gl.getUniformLocation(wordProg, "uT"),
      R: gl.getUniformLocation(wordProg, "uR"),
      px: gl.getUniformLocation(wordProg, "uPx"),
      halo: gl.getUniformLocation(wordProg, "uHalo"),
      seed: gl.getUniformLocation(wordProg, "uSeed"),
      hm: gl.getUniformLocation(wordProg, "uHeatMax"),
      ho: gl.getUniformLocation(wordProg, "uHoff"),
      reachMul: gl.getUniformLocation(wordProg, "uReachMul"),
      haloMul: gl.getUniformLocation(wordProg, "uHaloMul"),
      fish: gl.getUniformLocation(wordProg, "uFish"),
      koi: gl.getUniformLocation(wordProg, "uKoi"),
    };
    wordTex = {
      fill: makeTex(0, gl.LINEAR),
      par: makeTex(1, gl.LINEAR),
      dist: makeTex(2, gl.NEAREST),
      top: makeTex(3, gl.NEAREST),
      keep: makeTex(4, gl.LINEAR),
    };
    gl.uniform1i(gl.getUniformLocation(wordProg, "uFill"), 0);
    gl.uniform1i(gl.getUniformLocation(wordProg, "uPar"), 1);
    gl.uniform1i(gl.getUniformLocation(wordProg, "uDist"), 2);
    gl.uniform1i(gl.getUniformLocation(wordProg, "uTop"), 3);
    gl.uniform1i(gl.getUniformLocation(wordProg, "uKeep"), 4);
    uploadCanvas(0, wordTex.fill, cF);
    uploadCanvas(1, wordTex.par, cP);
    uploadRaw(2, wordTex.dist, W, H, fields.dist);
    uploadRaw(3, wordTex.top, W, 1, fields.top);
    uploadCanvas(4, wordTex.keep, cK);
    gl.uniform2f(wU.tex, W, H);
    gl.uniform1f(wU.R, params.R);
    gl.uniform1f(wU.px, params.px);
    gl.uniform1f(wU.halo, params.halo);
    gl.uniform1f(wU.seed, 1.3);
    gl.uniform1f(wU.hm, params.hm);
    gl.uniform1f(wU.ho, params.ho);

    return {
      W: W, H: H, flameSz: flameSz, koiSz: koiSz,
      ty: ty, flameX: flameX, wF: wF,
      flameAscent: flameAscent, flameInkLeft: flameInkLeft,
      koiW: kW, koiH: kH, koiX: koiX, koiY: koiY,
      koiAscent: koiAscent, koiInkLeft: koiInkLeft
    };
  }

  function firstTextNode(el) {
    var node = el.firstChild;
    while (node && node.nodeType !== 3) node = node.nextSibling;
    return node;
  }

  var measure2d = mkCanvas(4, 4).getContext("2d");

  // Typographic origin of a text element: x = left bearing origin
  // (the same point fillText uses), base = alphabetic baseline.
  function textOrigin(el) {
    var cs = window.getComputedStyle(el);
    measure2d.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    measure2d.textBaseline = "alphabetic";
    measure2d.textAlign = "left";
    measure2d.letterSpacing = "0px";
    var m = measure2d.measureText(el.textContent || "");
    var node = firstTextNode(el);
    var ink, x;
    if (node && node.length) {
      var range = document.createRange();
      range.setStart(node, 0);
      range.setEnd(node, node.length);
      ink = range.getBoundingClientRect();
      var caret = document.createRange();
      caret.setStart(node, 0);
      caret.setEnd(node, 0);
      x = caret.getBoundingClientRect().left;
      if (!x && ink) x = ink.left - (m.actualBoundingBoxLeft || 0);
    } else {
      ink = el.getBoundingClientRect();
      x = ink.left - (m.actualBoundingBoxLeft || 0);
    }
    var probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "display:inline-block;width:0;height:0;overflow:hidden;vertical-align:baseline;padding:0;margin:0;border:0;";
    el.appendChild(probe);
    var base = probe.getBoundingClientRect().top;
    el.removeChild(probe);
    return { x: x, base: base, ink: ink };
  }

  function eachLockup(fn) {
    var list = document.querySelectorAll(".lockup");
    for (var i = 0; i < list.length; i++) fn(list[i]);
  }

  var lockupCache = [];
  var canvasOffset = { left: 0, top: 0 };
  var cacheQueued = false;
  var scrolling = false;
  var scrollTimer = 0;
  var SCROLL_RESUME_MS = 140;
  var frozenT = 0;
  var lastScrollX = 0;
  var lastScrollY = 0;
  var lastDrawMs = 0;
  var frameTimes = [];
  var layoutReadsInDraw = 0; // diagnostic: must stay 0

  function isPinned(el) {
    var n = el;
    while (n && n !== document.documentElement) {
      var pos = window.getComputedStyle(n).position;
      if (pos === "fixed" || pos === "sticky") return true;
      n = n.parentElement;
    }
    return false;
  }

  function viewPos(cached, sx, sy) {
    if (cached.pinned) {
      return { x: cached.x - canvasOffset.left, y: cached.y - canvasOffset.top };
    }
    return { x: cached.x - sx - canvasOffset.left, y: cached.y - sy - canvasOffset.top };
  }

  function cacheLockups() {
    if (!atlas) return;
    var cRect = canvas.getBoundingClientRect();
    canvasOffset.left = cRect.left;
    canvasOffset.top = cRect.top;
    var sx = window.scrollX || 0;
    var sy = window.scrollY || 0;
    var list = document.querySelectorAll(".lockup");
    var next = [];
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      var flame = el.querySelector(".lockup-flame");
      var koi = el.querySelector(".lockup-koi");
      var fish = el.querySelector(".lockup-fish");
      if (!flame) continue;
      var fs = parseFloat(window.getComputedStyle(flame).fontSize);
      if (!fs) continue;
      var cssScale = fs / atlas.flameSz;
      var origin = textOrigin(flame);
      var base = origin.base;
      var kOrigin = null;
      if (koi) {
        kOrigin = textOrigin(koi);
        if (kOrigin.base) base = kOrigin.base;
      }
      var pinned = isPinned(el);
      var x = origin.x - atlas.flameX * cssScale;
      var y = base - atlas.ty * cssScale;
      var entry = {
        el: el,
        pinned: pinned,
        header: el.classList.contains("lockup-sm"),
        x: pinned ? x : x + sx,
        y: pinned ? y : y + sy,
        w: atlas.W * cssScale,
        h: atlas.H * cssScale,
        baseX: pinned ? origin.x : origin.x + sx,
        baseY: pinned ? base : base + sy,
        koi: null,
        fish: null
      };
      if (koi && kOrigin) {
        var kfs = parseFloat(window.getComputedStyle(koi).fontSize) || (fs * 1.42);
        var kScale = kfs / atlas.koiSz;
        var kx = kOrigin.x - atlas.koiX * kScale;
        var ky = kOrigin.base - atlas.koiY * kScale;
        entry.koi = {
          pinned: pinned,
          x: pinned ? kx : kx + sx,
          y: pinned ? ky : ky + sy,
          w: atlas.koiW * kScale,
          h: atlas.koiH * kScale
        };
      }
      if (fish) {
        var r = fish.getBoundingClientRect();
        entry.fish = {
          pinned: pinned,
          x: pinned ? r.left : r.left + sx,
          y: pinned ? r.top : r.top + sy,
          w: r.width,
          h: r.height
        };
      }
      next.push(entry);
    }
    lockupCache = next;
  }

  function queueCache() {
    if (cacheQueued) return;
    cacheQueued = true;
    window.requestAnimationFrame(function () {
      cacheQueued = false;
      cacheLockups();
      if (!rafId) draw(fixedT !== null ? fixedT : (frozenT || lastT || 2.4));
    });
  }

  function drawWordmarks(t) {
    if (!atlas || !wordProg) return;
    var sx = window.scrollX || 0;
    var sy = window.scrollY || 0;
    bindAttrib(wordProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, wordTex.fill);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wordTex.par);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, wordTex.dist);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, wordTex.top);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, wordTex.keep);
    gl.uniform1f(wU.t, t);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(wU.size, cssW, cssH);
    gl.uniform1f(wU.scale, scale);

    var heroVisible = false;
    for (var i = 0; i < lockupCache.length; i++) {
      var e = lockupCache[i];
      var p = viewPos(e, sx, sy);
      if (p.x + e.w < -40 || p.y + e.h < -40 || p.x > cssW + 40 || p.y > cssH + 40) continue;
      if (!e.header) heroVisible = true;

      gl.uniform1f(wU.reachMul, e.header ? 0.46 : 1.0);
      gl.uniform1f(wU.haloMul, e.header ? 0.42 : 1.0);
      gl.uniform4f(wU.rect, p.x, p.y, e.w, e.h);

      if (e.koi) {
        var kp = viewPos(e.koi, sx, sy);
        gl.uniform4f(wU.koi, kp.x, kp.y, e.koi.w, e.koi.h);
      } else {
        gl.uniform4f(wU.koi, 0, 0, 0, 0);
      }

      if (e.fish) {
        var fp = viewPos(e.fish, sx, sy);
        gl.uniform4f(wU.fish, fp.x, fp.y, e.fish.w, e.fish.h);
      } else {
        gl.uniform4f(wU.fish, 0, 0, 0, 0);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return heroVisible;
  }

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  var cssW = 0, cssH = 0, scale = 1;
  var wordEnabled = true;
  var lastT = 0;
  var startTime = 0;
  var rafId = 0;
  var lastDraw = 0;
  var FRAME_MS = 1000 / 30;

  var fixedT = null;
  var m = /[?&]flame-t=([0-9.]+)/.exec(window.location.search);
  if (m) fixedT = parseFloat(m[1]);

  function resize() {
    var box = canvas.parentNode;
    cssW = box.clientWidth || window.innerWidth;
    cssH = box.clientHeight || window.innerHeight;
    var phone = Math.min(cssW, cssH) < 720;
    // iPhone-class screens: 1x backing store keeps scroll compositing cheap.
    scale = Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5);
    canvas.width = Math.max(1, Math.round(cssW * scale));
    canvas.height = Math.max(1, Math.round(cssH * scale));
  }

  function sizeChanged() {
    var box = canvas.parentNode;
    return box.clientWidth !== cssW || box.clientHeight !== cssH;
  }

  function drawBorder(t) {
    bindAttrib(borderProg);
    gl.uniform2f(bU.size, cssW, cssH);
    gl.uniform1f(bU.scale, scale);
    var phone = Math.min(cssW, cssH) < 720;
    var reachCss = phone ? 36 : 56;
    gl.uniform1f(bU.reach, reachCss);
    gl.uniform1f(bU.px, phone ? 0.66 : 1.0);
    gl.uniform1f(bU.time, t);
    // The border shader only has fire near the edges. Scissor to those
    // bands so a full-viewport fragment pass does not run on every pixel.
    var band = Math.max(1, Math.ceil((reachCss * 2.1 + 8) * scale));
    var W = canvas.width, H = canvas.height;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, H - band, W, band);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.scissor(0, 0, W, band);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.scissor(0, 0, band, H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.scissor(W - band, 0, band, H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  var disabled = false; // set when Easy read is switched on while the page is open
  function draw(t) {
    if (disabled) return;
    var t0 = performance.now();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drawBorder(t);
    lastT = t;
    if (wordEnabled) drawWordmarks(t);
    lastDrawMs = performance.now() - t0;
    frameTimes.push(lastDrawMs);
    if (frameTimes.length > 120) frameTimes.shift();
  }

  function frame(now) {
    if (disabled) { rafId = 0; return; }
    rafId = window.requestAnimationFrame(frame);
    var sx = window.scrollX || 0;
    var sy = window.scrollY || 0;
    var scrolled = sx !== lastScrollX || sy !== lastScrollY;
    lastScrollX = sx;
    lastScrollY = sy;
    var t;
    if (fixedT !== null) t = fixedT;
    else if (scrolling) t = frozenT || lastT || 0;
    else t = (now - startTime) / 1000;

    if (scrolling && !scrolled) return;
    if (!scrolling && now - lastDraw < FRAME_MS) return;
    lastDraw = now;
    if (!scrolling && fixedT === null) frozenT = t;
    draw(t);
  }

  function start() {
    if (rafId || disabled) return;
    startTime = startTime || performance.now();
    rafId = window.requestAnimationFrame(frame);
  }
  function stop() {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function onScroll() {
    scrolling = true;
    if (scrollTimer) window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(function () {
      scrolling = false;
      cacheLockups();
      if (!rafId && !disabled && fixedT === null && !reduceMotion) start();
      else if (!rafId) draw(fixedT !== null ? fixedT : (frozenT || lastT || 2.4));
    }, SCROLL_RESUME_MS);
  }

  resize();
  document.documentElement.classList.add("flame-gl-on");

  function onResize() {
    if (sizeChanged()) resize();
    cacheLockups();
    if (!rafId) draw(fixedT !== null ? fixedT : (frozenT || lastT || 2.4));
  }
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { onResize(); });
    if (canvas.parentNode) ro.observe(canvas.parentNode);
    var lockups = document.querySelectorAll(".lockup");
    for (var li = 0; li < lockups.length; li++) ro.observe(lockups[li]);
  }
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", onResize, { passive: true });
    window.visualViewport.addEventListener("scroll", onScroll, { passive: true });
  }
  window.addEventListener("orientationchange", function () {
    window.setTimeout(onResize, 200);
  }, { passive: true });

  function stillLoop() {
    var stillT = fixedT !== null ? fixedT : 2.4;
    var settle = 0;
    if (fixedT !== null) {
      window.flameSeek = function (sec) {
        stillT = sec;
        cacheLockups();
        draw(sec);
      };
    }
    (function again() {
      cacheLockups();
      draw(stillT);
      if (++settle < 20 || window.flameSeek) window.requestAnimationFrame(again);
    })();
  }

  function enableWordmarks() {
    try {
      atlas = buildWordAtlas();
    } catch (err) {
      if (window.console) console.warn("flame wordmark:", err);
      atlas = null;
    }
    if (atlas) {
      document.documentElement.classList.add("flame-word-on");
      cacheLockups();
    }
    if (fixedT !== null || reduceMotion) {
      draw(fixedT !== null ? fixedT : 2.4);
    }
  }

  function loadFonts() {
    var loads = [];
    if (document.fonts && document.fonts.load) {
      loads.push(document.fonts.load("700 80px Tangerine"));
      loads.push(document.fonts.load('italic 600 80px "Cormorant Garamond"'));
    }
    var ready = loads.length ? Promise.all(loads) : Promise.resolve();
    return ready.then(function () {
      return document.fonts && document.fonts.ready ? document.fonts.ready : null;
    }).catch(function () { return null; });
  }

  function withTimeout(p, ms) {
    return Promise.race([
      p,
      new Promise(function (resolve) { setTimeout(resolve, ms); }),
    ]);
  }

  window.flameWordEnabled = function (on) {
    wordEnabled = !!on;
    cacheLockups();
    draw(lastT || (fixedT !== null ? fixedT : 2.4));
  };
  window.__flameDebug = function () {
    var sx = window.scrollX || 0, sy = window.scrollY || 0;
    var views = [];
    for (var i = 0; i < lockupCache.length; i++) {
      var e = lockupCache[i];
      var p = viewPos(e, sx, sy);
      var bp = viewPos({ pinned: e.pinned, x: e.baseX, y: e.baseY }, sx, sy);
      views.push({
        header: e.header,
        pinned: e.pinned,
        x: p.x, y: p.y, w: e.w, h: e.h,
        baseX: bp.x, baseY: bp.y,
        visible: !(p.x + e.w < -40 || p.y + e.h < -40 || p.x > cssW + 40 || p.y > cssH + 40)
      });
    }
    return {
      scrollX: sx, scrollY: sy,
      canvasOffset: { left: canvasOffset.left, top: canvasOffset.top },
      cssW: cssW, cssH: cssH, scale: scale,
      scrolling: scrolling,
      lastDrawMs: lastDrawMs,
      cacheCount: lockupCache.length,
      views: views
    };
  };
  window.__flameFrameStats = function () {
    if (!frameTimes.length) return { n: 0, avg: 0, max: 0 };
    var sum = 0, max = 0;
    for (var i = 0; i < frameTimes.length; i++) {
      sum += frameTimes[i];
      if (frameTimes[i] > max) max = frameTimes[i];
    }
    return { n: frameTimes.length, avg: sum / frameTimes.length, max: max };
  };
  window.__flameFrameStats.reset = function () { frameTimes.length = 0; lastDrawMs = 0; };
  withTimeout(loadFonts(), 3000).then(function () { if (!disabled) enableWordmarks(); });

  // Easy read switched ON while the page is open: stop everything and free the GL context.
  window.addEventListener("kf-easy-change", function (e) {
    if (!e.detail || !e.detail.on) return;
    disabled = true;
    stop();
    var root = document.documentElement;
    root.classList.remove("flame-gl-on", "flame-word-on");
    try {
      var lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    } catch (err) { /* ignore */ }
  });

  if (fixedT !== null || reduceMotion) {
    stillLoop();
    return;
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); });
  canvas.addEventListener("webglcontextrestored", function () { window.location.reload(); });

  start();
})();
