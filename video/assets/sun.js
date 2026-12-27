// The light in the video. A setting sun, its reflection and the radar rings, drawn on the graphics chip.
window.makeSun = (canvas) => {
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
  const S = { x1: 0, y1: 0, w1: 1, h1: 1, a1: 0, x2: 0, y2: 0, w2: 1, h2: 1, a2: 0, dx: 0, dy: 0, dr: .3, da: 0, hor: -.45, sea: 0, line: 0, ring: 0, ringA: 0, dim: 1 };
  const frag = `precision highp float; uniform vec2 R; uniform float T; uniform vec4 B1, B2, D, H, Q; uniform vec2 A;
  vec3 ramp(float v){ vec3 c = vec3(.026,.020,.052);
    c = mix(c, vec3(.085,.045,.175), smoothstep(.02,.20,v)); c = mix(c, vec3(.330,.075,.255), smoothstep(.14,.38,v));
    c = mix(c, vec3(.780,.160,.150), smoothstep(.32,.56,v)); c = mix(c, vec3(.965,.380,.120), smoothstep(.50,.72,v));
    c = mix(c, vec3(1.00,.690,.330), smoothstep(.68,.88,v)); return mix(c, vec3(1.00,.945,.810), smoothstep(.84,1.05,v)); }
  float blob(vec2 p, vec4 b, float a){ vec2 q = (p-b.xy)/b.zw; return a*exp(-dot(q,q)); }
  float field(vec2 p){ p += .055*vec2(sin(p.y*2.3+T*.9)+sin(p.y*4.1-T*.6)*.4, sin(p.x*1.9-T*.7)+sin(p.x*3.7+T*.5)*.4);
    return blob(p,B1,A.x)+blob(p,B2,A.y); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec2 p = (gl_FragCoord.xy*2.-R)/R.y; float hor = H.x, sea = H.y; vec2 s = p; float under = 0.;
    if (p.y < hor && sea > 0.) { under = sea; float d = hor-p.y; s.y = hor + d*1.25; s.x += sea*sin(d*70.-T*3.5+sin(p.x*3.+T)*1.5)*(.006+d*.05); }
    float v = field(mix(p,s,sea)); vec3 c = ramp(v);
    vec2 q = s-D.xy; float r = length(q), px = 2./R.y;
    float disc = D.w*smoothstep(px*1.5,-px*1.5,r-D.z);
    vec3 dc = mix(vec3(.955,.330,.130), vec3(1.,.850,.560), smoothstep(-D.z*.9,D.z,q.y));
    dc = mix(dc, vec3(1.35,1.02,.62), under*.8);
    c += D.w*vec3(.95,.36,.13)*.55*exp(-max(r-D.z,0.)*4.2)*(1.-disc);
    c = mix(c, dc, disc);
    if (under > 0.) { float d = hor-p.y; float band = .5+.5*sin(d*95.-T*3.); c *= mix(vec3(1.), vec3(1.05,.66,.50)*(.66-.36*smoothstep(0.,.7,d))*mix(1.,.55+.45*band,smoothstep(0.,.12,d)), under); }
    else if (Q.y > 0.) { float rr = length(p-vec2(0.,hor)); float ringR = Q.x; float near = exp(-pow((rr-ringR)*3.2,2.))*step(rr,ringR+.04);
      float g = abs(fract(rr/.28+.5)-.5)*.28; float ln = smoothstep(px*1.6,0.,g)*step(.2,rr); float front = smoothstep(px*2.6,0.,abs(rr-ringR));
      c += Q.y*(vec3(.95,.42,.22)*ln*(.16*smoothstep(ringR+.02,ringR-.3,rr)+.5*near) + vec3(1.,.72,.42)*front*.7 + vec3(.55,.16,.14)*near*.16*smoothstep(2.1,.2,rr)); }
    c += H.z*vec3(1.,.80,.55)*smoothstep(px*1.6,0.,abs(p.y-hor))*exp(-pow(p.x/1.25,2.));
    c *= Q.z; c += (hash(gl_FragCoord.xy+fract(T)*61.)-.5)*.013; gl_FragColor = vec4(c,1.); }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(pr, n), U = { R: u("R"), T: u("T"), B1: u("B1"), B2: u("B2"), A: u("A"), D: u("D"), H: u("H"), Q: u("Q") };
  S.draw = (t) => { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform1f(U.T, t);
    gl.uniform4f(U.B1, S.x1, S.y1, S.w1, S.h1); gl.uniform4f(U.B2, S.x2, S.y2, S.w2, S.h2); gl.uniform2f(U.A, S.a1, S.a2);
    gl.uniform4f(U.D, S.dx, S.dy, S.dr, S.da); gl.uniform4f(U.H, S.hor, S.sea, S.line, 0); gl.uniform4f(U.Q, S.ring, S.ringA, S.dim, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  return S;
};
