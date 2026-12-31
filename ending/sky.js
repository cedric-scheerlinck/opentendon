// The night sky behind an ending, drawn by the graphics chip: stars, fireworks, and for the disco the light beams and the mirror ball.
// Every spark's path is one formula, so a picture depends only on the time: nothing is stored or stepped from picture to picture.
// Lengths are in points on a screen 393 wide and about 720 high, y down. Bigger screens stretch it. Times are in seconds.
//
//   const sky = skyOf(canvas, SHOWS.five, [width, height, middle])
//   sky.draw(seconds, disco, ball)   draws that moment. disco: 0 to 1. ball: [x, y, radius, turn]
//   sky.lights(seconds)              the bursts that light things up now, brightest first: [x, y, reach, strength, color]
const [skyOf, SHOWS] = (() => {
  const SPARK = `#version 300 es
in vec4 a,b,e;in vec3 c,d;uniform vec2 size;uniform float now,wide,gain;out vec2 q;out vec3 col;out float heat;
// a: start place and speed. b: born, life, drag, fall. e: width, tail, how it fades, twinkle. c, d: first and last color.
vec2 at(float t){t=max(t,0.);float E=(1.-exp(-b.z*t))/b.z;return a.xy+a.zw*E+vec2(0,b.w/b.z*(t-E));}
void main(){
  float age=now-b.x,u=age/b.y;gl_Position=vec4(2,2,2,1);
  bool puff=e.y==0.; // the glow at the heart of a burst: round, with no tail
  if(age<0.||u>=1.||(puff&&wide>1.))return;
  int row=gl_VertexID/2;float s=max(float(row-1)/14.,0.),side=float(gl_VertexID%2)*2.-1.;
  float t=age-s*e.y*(wide>1.?.35:1.);
  vec2 p=at(t),v=at(max(t,.02)+.01)-at(max(t,.02)-.01),n=length(v)>1e-4?normalize(v):vec2(0,1);
  if(puff){s=0.;p=a.xy;n=vec2(0,1);}
  // One that hardly moves has no tail to show, so it is drawn round as well.
  float still=puff?1.:1.-smoothstep(0.,e.x,length(at(age)-at(age-e.y)));
  s*=1.-still;
  float w=e.x*wide*(1.-.65*s),on=mix(row==0?1.:0.,1.-float(row)/7.5,still);p+=n*w*on;
  p+=vec2(-n.y,n.x)*side*w;
  q=vec2(side,on);
  float dim=pow(1.-u,e.z)*pow(1.-s,1.5);
  if(e.w>0.)dim*=mix(1.,.25+.75*max(0.,sin(age*e.w+e.w*7.)),smoothstep(.25,.6,u));
  heat=exp(-age*3.5)*.8+.2;
  col=mix(c,d,smoothstep(.2,.65,u))*dim*gain;
  gl_Position=vec4(p/size*vec2(2,-2)+vec2(-1,1),0,1);}`;
  const LIGHT = `#version 300 es
precision highp float;in vec2 q;in vec3 col;in float heat;uniform float wide;out vec4 O;
void main(){float r=dot(q,q),k=max(0.,exp(-3.5*r)-.03);
  float top=max(col.r,max(col.g,col.b));
  O=vec4(wide>1.?col*k:mix(col,vec3(top),heat*exp(-7.*r))*k*1.35,0);}`;
  const SKY = `#version 300 es
precision highp float;uniform vec2 size;uniform float now,disco,scale;uniform vec4 lamp[5],ball,glow;uniform vec3 tint[5];out vec4 O;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
vec3 hue(float h){return .55+.45*cos(6.2832*(h+vec3(0,.33,.67)));}
// The spots of light from the mirror ball, seen from it in direction d.
float spots(vec3 d,float turn,float fine){
  float lat=asin(clamp(d.y,-1.,1.))/fine,row=floor(lat),n=max(5.,floor(6.2/fine*cos((row+.5)*fine))),lon=(atan(d.z,d.x)+turn)/6.2832*n;
  return smoothstep(.3,.08,length(vec2(fract(lon)-.5,lat-row-.5)))*step(.6,hash(vec2(mod(floor(lon),n),row)));}
void main(){
  vec2 p=vec2(gl_FragCoord.x/scale,size.y-gl_FragCoord.y/scale);float y=p.y/size.y;
  vec3 c=mix(mix(vec3(.031,.047,.125),vec3(.055,.078,.188),min(1.,y/.55)),vec3(.082,.114,.27),max(0.,y-.55)/.45);
  c=mix(c,mix(vec3(.075,.03,.15),vec3(.15,.045,.21),y),disco);
  vec2 g=p/44.,i=floor(g);float h=hash(i);
  if(h>.35){vec2 at=(i+.15+.7*vec2(hash(i+7.),hash(i+3.)))*44.;c+=vec3(.8,.84,1.)*smoothstep(.9,.2,length(p-at)/(.5+.6*h))*(.15+.4*hash(i+11.))*(1.-.8*disco)*smoothstep(1.,.7,y);}
  for(int i=0;i<5;i++)if(lamp[i].w>0.){float k=max(0.,1.-length(p-lamp[i].xy)/lamp[i].z);c+=tint[i]*k*k*lamp[i].w*.17;}
  if(disco>0.){
    for(int i=0;i<5;i++){ // beams from the ceiling, swinging slowly
      float f=float(i),a=.42*sin(now*(.55+.13*f)+f*2.1)+(2.-f)*.16;vec2 o=p-vec2(size.x*(.06+.22*f),-30.),v=vec2(sin(a),cos(a));
      float along=dot(o,v),off=abs(o.x*v.y-o.y*v.x)/(8.+along*.13);
      c+=hue(f*.21+now*.03)*exp(-off*off*1.6)*smoothstep(size.y*1.05,0.,along)*.3*disco;}
    vec2 q=p-ball.xy;float r=length(q)/ball.z;
    c+=vec3(.95,.9,1.)*spots(normalize(vec3(q/340.,.8)),ball.w,.125)*.2*disco*smoothstep(1.02,.7,y);
    c+=vec3(.5,.42,.7)*.35*disco*exp(-max(0.,r-1.)*1.5)*step(1.,r);
    if(p.y<ball.y&&abs(q.x)<.8)c=mix(c,vec3(.45,.45,.6),disco*step(1.,r));
    float edge=smoothstep(1.,1.-1.5/ball.z/scale*2.,r);
    if(edge>0.){
      vec3 n=vec3(q.x,-q.y,sqrt(max(0.,ball.z*ball.z-dot(q,q))))/ball.z;
      float lat=asin(clamp(n.y,-1.,1.))/.21,row=floor(lat),m=max(4.,floor(30.*cos((row+.5)*.21))),lon=(atan(n.x,n.z)+ball.w)/6.2832*m,col=floor(lon);
      vec2 e=abs(vec2(fract(lon),fract(lat))-.5);
      float k=hash(vec2(mod(col,m),row+40.)),shine=pow(.5+.5*sin(k*40.+now*1.7),6.);
      vec3 b=mix(vec3(.2,.2,.33),vec3(.72,.74,.9),.25+.5*n.y+.3*k)*(.45+.55*n.z)+hue(k*3.)*.28*n.z+shine*.55;
      c=mix(c,b*mix(1.,.45,smoothstep(.38,.47,max(e.x,e.y))),edge*disco);}
  }
  if(glow.w>0.){ // rays of light out of him: x, y, how far, how strong
    vec2 q=p-glow.xy;float r=length(q)/glow.z,a=atan(q.y,q.x);
    float ray=pow(.5+.5*sin(a*9.+now*.9),3.)*.75+pow(.5+.5*sin(a*14.-now*.6+1.),4.)*.5;
    c+=(vec3(1.,.8,.42)*ray*exp(-r*1.5)+vec3(1.,.72,.36)*exp(-r*r*5.))*glow.w;}
  O=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1);}`,
    FLAT = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0,1);}`;

  const RED = [1, 0.3, 0.2],
    CORAL = [1, 0.5, 0.36],
    GOLD = [1, 0.68, 0.28],
    AMBER = [1, 0.42, 0.1],
    CREAM = [1, 0.82, 0.52],
    BLUE = [0.33, 0.47, 1],
    SKYBLUE = [0.45, 0.78, 1],
    PINK = [1, 0.36, 0.68],
    VIOLET = [0.68, 0.4, 1],
    MINT = [0.3, 1, 0.66];

  // A shell: [bursts at, x, y, how far it opens, kind, color, second color, seconds on the way up]
  const SHOWS = {
    five: [[4.35, 292, 232, 54, "sad", CORAL, AMBER]],
    ten: [
      [2, 288, 214, 60, "peony", CORAL, PINK, 1],
      [2.55, 334, 316, 46, "ring", SKYBLUE, BLUE, 1],
      [3.6, 302, 176, 60, "dud", CORAL, AMBER, 0.95],
      [5.3, 268, 188, 100, "peony", MINT, SKYBLUE, 0.7],
      [5.55, 330, 262, 88, "peony", VIOLET, PINK, 0.7],
      [7.1, 300, 330, 40, "sad", CORAL, AMBER, 1.1],
    ],
    // On the beat of its tune, which ends on the last three.
    fifteen: [
      [2, 292, 205, 112, "peony", CORAL, PINK],
      [3, 108, 150, 122, "chrys", GOLD, AMBER],
      [4, 312, 318, 82, "ring", SKYBLUE, BLUE],
      [5, 206, 176, 150, "willow", GOLD, AMBER],
      [5.5, 306, 128, 96, "peony", VIOLET, PINK],
      [6.25, 330, 142, 78, "ring", PINK, VIOLET],
      [7, 62, 322, 76, "peony", GOLD, RED],
      [7.5, 300, 330, 74, "peony", SKYBLUE, VIOLET],
      [8, 88, 210, 92, "chrys", PINK, RED],
      [8.25, 330, 170, 84, "peony", MINT, BLUE],
      [8.5, 190, 96, 96, "glitter", CREAM, GOLD],
      [8.75, 54, 116, 78, "ring", SKYBLUE, VIOLET],
      [9, 284, 262, 100, "change", CORAL, SKYBLUE],
      [9.25, 110, 330, 84, "peony", VIOLET, BLUE],
      [9.5, 338, 88, 86, "chrys", GOLD, CORAL],
      [10, 178, 214, 108, "peony", RED, PINK],
      [11, 96, 170, 178, "crown", CREAM, GOLD],
      [11.5, 304, 150, 178, "crown", CREAM, GOLD],
      [12, 200, 236, 232, "crown", CREAM, AMBER],
    ],
    // On the beat too, on both sides of him.
    twenty: [
      [2.5, 324, 190, 96, "peony", CORAL, PINK],
      [3, 70, 170, 100, "chrys", GOLD, AMBER],
      [3.5, 336, 330, 78, "ring", SKYBLUE, BLUE],
      [4, 60, 320, 84, "peony", MINT, SKYBLUE],
      [4.5, 318, 110, 96, "peony", VIOLET, PINK],
      [5, 84, 110, 96, "glitter", CREAM, GOLD],
      [5.5, 338, 230, 90, "change", BLUE, CORAL],
      [6, 56, 220, 90, "ring", PINK, VIOLET],
      [6.5, 310, 140, 104, "chrys", GOLD, CORAL],
      [7, 72, 300, 88, "peony", SKYBLUE, VIOLET],
      [7.5, 334, 290, 88, "peony", MINT, BLUE],
      [8, 80, 130, 100, "change", CORAL, SKYBLUE],
      [8.5, 322, 120, 96, "glitter", CREAM, GOLD],
      [9, 58, 250, 92, "chrys", PINK, RED],
      [9.48, 84, 170, 160, "crown", CREAM, GOLD],
      [9.73, 312, 150, 160, "crown", CREAM, GOLD],
      [9.98, 200, 130, 200, "crown", CREAM, AMBER],
    ],
    // On the beat: the dance starts a second in.
    thirty: [
      [3, 62, 190, 90, "peony", PINK, VIOLET],
      [3.25, 334, 170, 90, "peony", SKYBLUE, BLUE],
      [7, 330, 250, 84, "ring", MINT, SKYBLUE],
      [11, 60, 230, 88, "glitter", CREAM, GOLD],
      [15, 334, 200, 88, "change", BLUE, CORAL],
      [19, 58, 180, 88, "peony", CORAL, PINK],
      [23, 334, 230, 88, "ring", CREAM, GOLD],
      [25, 58, 210, 88, "chrys", MINT, SKYBLUE],
      [27, 336, 180, 80, "ring", PINK, VIOLET],
      [29, 74, 170, 150, "crown", CREAM, GOLD],
      [29.25, 322, 150, 150, "crown", CREAM, GOLD],
      [29.75, 330, 300, 84, "peony", PINK, VIOLET],
      [30, 58, 310, 84, "peony", SKYBLUE, BLUE],
      [30.25, 300, 90, 96, "chrys", GOLD, CORAL],
      [30.5, 92, 96, 96, "chrys", MINT, SKYBLUE],
      [30.75, 340, 220, 90, "ring", CREAM, PINK],
      [31, 196, 150, 190, "crown", CREAM, AMBER],
      [31.3, 52, 230, 92, "peony", CORAL, RED],
      [31.6, 338, 130, 92, "peony", VIOLET, BLUE],
    ],
  };
  // drag, fall, life, tail, width, sparks
  const KINDS = {
    sad: [2.4, 95, 1.5, 0.2, 2.6, 13],
    peony: [2.7, 95, 2.1, 0.24, 2.3, 120],
    chrys: [2.3, 80, 2.4, 0.65, 1.8, 105],
    ring: [2.5, 80, 2, 0.2, 2.5, 44],
    willow: [1.7, 62, 3.7, 1.15, 1.7, 95],
    palm: [2, 95, 2.5, 0.85, 3.6, 15],
    glitter: [2.6, 85, 2.6, 0.13, 2.1, 150],
    change: [2.6, 85, 2.4, 0.28, 2.4, 125],
    crown: [1.55, 58, 4.7, 1.3, 1.6, 125],
  };
  KINDS.dud = KINDS.sad; // the one that never goes off

  // The numbers of every spark: 18 each, as the shader reads them.
  const sparksOf = (shells, middle, spread, floor) => {
    let seed = 7;
    const rnd = (a = 1, b = 0) => {
      seed = (seed + 0x6d2b79f5) | 0;
      let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      return b + ((a - b) * ((z ^ (z >>> 14)) >>> 0)) / 2 ** 32;
    };
    const sparks = [],
      spark = (p, v, [born, life, drag, fall], [w, tail, fade, blink = 0], c, d = c) =>
        sparks.push(...p, ...v, born, life, drag, fall, w, tail, fade, blink, ...c, ...d);
    for (const [t, X, y, R, kind, c, d, rise] of shells) {
      const [drag, fall, life, tail, w, n] = KINDS[kind],
        x = middle + (X - 196.5) * spread,
        sad = kind === "sad";
      // The rocket slows all the way up and bursts as it runs out of speed.
      const T = rise ?? (sad ? 1.75 : rnd(1.35, 1.1)),
        k = 1.1,
        over = sad ? 0.28 : 0, // the small one hangs about for a moment before anything happens
        E = (1 - Math.exp(-k * T)) / k,
        high = floor - y;
      // up(t) = v E(t) - g/k (t - E(t)), with no speed left at T
      const last = Math.exp(-k * T),
        ratio = (k * last) / (1 - last), // g = ratio * v
        up = high / (E - (ratio / k) * (T - E)),
        side = rnd(26, -26) * (sad ? 0.5 : 1),
        from = [x - side, floor],
        vx = side / E,
        go = t - T - over;
      spark(from, [vx, -up], [go, T, k, ratio * up], [sad ? 1.9 : 2, sad ? 0.22 : 0.4, 0.12], CREAM, GOLD);
      for (let i = 0, m = sad ? 26 : 34; i < m; i++) {
        const s = ((i + rnd()) / m) * T * 0.94,
          e = (1 - Math.exp(-k * s)) / k;
        spark(
          [from[0] + vx * e, floor - up * e + ((ratio * up) / k) * (s - e)],
          [rnd(9, -9), rnd(26, 4)],
          [go + s, rnd(0.75, 0.25), 2, 60],
          [0.8, 0.05, 1],
          GOLD,
          AMBER,
        );
      }
      if (kind === "dud") {
        // No bang at all: at the top the same spark tips over, sinks a little and fades out.
        spark([x, y], [9, 0], [t - 0.03, 1.05, 0.3, 100], [2, 0.3, 0.9], CREAM, AMBER);
        continue;
      }
      // The burst
      spark(
        [x, y],
        [0, 0],
        [t, sad ? 0.16 : 0.34, 1, 0],
        [sad ? 9 : Math.min(R * 0.42, 46), 0, 1.6],
        c.map((v) => v * (sad ? 0.8 : 0.55)),
      );
      const speed = R * drag,
        spin = rnd(6.28),
        lean = rnd(0.75, 0.35),
        turn = rnd(3.14);
      for (let i = 0; i < n; i++) {
        // Spread evenly over a ball, then seen flat
        let h = 1 - (2 * (i + 0.5)) / n,
          a = spin + i * 2.39996,
          r = Math.sqrt(1 - h * h),
          v = [r * Math.cos(a), h],
          z = r * Math.sin(a),
          f = rnd(1.05, 0.9);
        if (kind === "ring") {
          const o = (i / n) * 6.2832,
            A = Math.cos(o),
            B = Math.sin(o) * lean;
          v = [A * Math.cos(turn) - B * Math.sin(turn), A * Math.sin(turn) + B * Math.cos(turn)];
          f = 1;
        }
        if (kind === "palm" || sad) {
          a = (i / n) * 6.2832 + rnd(0.3, -0.3);
          v = [Math.cos(a), Math.sin(a) - 0.12];
          f = sad ? rnd(1.1, 0.45) : rnd(1.08, 0.72);
          z = 0;
        }
        const near = 0.78 + 0.22 * z,
          blink = kind === "glitter" ? rnd(34, 20) : kind === "crown" ? rnd(22, 12) : 0;
        spark(
          [x, y],
          v.map((q) => q * speed * f),
          [t, life * rnd(1.1, 0.72), drag, fall],
          [w * near, tail, kind === "crown" || kind === "willow" ? 0.9 : 0.85, blink],
          c.map((q) => q * near),
          d.map((q) => q * near),
        );
      }
      if (sad) spark([x, y], [34, -62], [t, 2.5, 2.2, 74], [2.2, 0.16, 0.4, 17], CREAM, AMBER); // the one that won't give up
      if (kind === "peony" || kind === "chrys" || kind === "ring")
        for (let i = 0; i < 26; i++) {
          const a = rnd(6.2832),
            r = Math.sqrt(rnd()) * R * 0.36 * drag;
          spark([x, y], [Math.cos(a) * r, Math.sin(a) * r], [t, rnd(1.4, 0.9), drag, fall], [1.5, 0.1, 1.1], CREAM, d);
        }
    }
    return new Float32Array(sparks);
  };

  const skyOf = (canvas, shells, [w, h, middle = 196.5]) => {
    const spread = Math.min(1.9, Math.max(1, w / 440)),
      sparks = sparksOf(shells, middle, spread, Math.max(800, h + 12)), // the rockets start below the edge
      count = sparks.length / 18,
      gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) return null;
    const programOf = (...texts) => {
      const pr = gl.createProgram();
      texts.forEach((text, i) => {
        const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        gl.attachShader(pr, s);
      });
      gl.linkProgram(pr);
      const spots = {};
      return { pr, spot: (n) => (spots[n] ??= gl.getUniformLocation(pr, n)) };
    };
    const back = programOf(FLAT, SKY),
      fire = programOf(SPARK, LIGHT),
      empty = gl.createVertexArray(),
      net = gl.createVertexArray(),
      data = gl.createBuffer();
    gl.bindVertexArray(net);
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.bufferData(gl.ARRAY_BUFFER, sparks, gl.STATIC_DRAW);
    let o = 0;
    for (const [name, n] of [
      ["a", 4],
      ["b", 4],
      ["e", 4],
      ["c", 3],
      ["d", 3],
    ]) {
      const i = gl.getAttribLocation(fire.pr, name);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 72, o);
      gl.vertexAttribDivisor(i, 1);
      o += n * 4;
    }
    gl.blendFunc(gl.ONE, gl.ONE);
    // Light swells over a quarter of a second and dies slowly, so nothing large ever flashes.
    const lights = (now) =>
      shells
        .flatMap(([t, x, y, R, kind, c]) => {
          const s = now - t,
            long = KINDS[kind][2] * 0.42;
          if (s <= 0 || s > long * 5 || kind === "dud") return [];
          const up = Math.min(1, s / 0.28);
          return [
            [
              middle + (x - 196.5) * spread,
              y,
              R * 3.2,
              up * up * (3 - 2 * up) * Math.exp(-Math.max(0, s - 0.2) / long) * Math.min(1, R / 120),
              c,
            ],
          ];
        })
        .sort((a, b) => b[3] - a[3])
        .slice(0, 5);
    return {
      lights,
      draw(now, disco = 0, ball = [0, 0, 1, 0], glow = [0, 0, 1, 0]) {
        const lit = lights(now),
          five = Array.from({ length: 5 }, (_, i) => lit[i] || [0, 0, 1, 0, [0, 0, 0]]);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.disable(gl.BLEND);
        gl.useProgram(back.pr);
        gl.bindVertexArray(empty);
        gl.uniform2f(back.spot("size"), w, h);
        gl.uniform1f(back.spot("scale"), canvas.width / w);
        gl.uniform1f(back.spot("now"), now);
        gl.uniform1f(back.spot("disco"), disco);
        gl.uniform4f(back.spot("ball"), ...ball);
        gl.uniform4f(back.spot("glow"), ...glow);
        gl.uniform4fv(
          back.spot("lamp"),
          five.flatMap((l) => l.slice(0, 4)),
        );
        gl.uniform3fv(
          back.spot("tint"),
          five.flatMap((l) => l[4]),
        );
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.BLEND);
        gl.useProgram(fire.pr);
        gl.bindVertexArray(net);
        gl.uniform2f(fire.spot("size"), w, h);
        gl.uniform1f(fire.spot("now"), now);
        for (const [wide, gain] of [
          [6.5, 0.17],
          [1, 1],
        ]) {
          gl.uniform1f(fire.spot("wide"), wide);
          gl.uniform1f(fire.spot("gain"), gain);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 32, count);
        }
      },
      // Give the chip's memory back.
      end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
    };
  };
  return [skyOf, SHOWS];
})();
