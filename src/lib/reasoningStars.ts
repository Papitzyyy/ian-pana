// The starry Reasoning slider of the AI chat, shared by the website (WebGL) and the app (expo-gl):
// where Low, Mid and High sit, how the logo moves between them, and what the graphics chip draws.
// This file has no imports so Node tests, Vite and Metro can all load it as is.

/** The slider's row, and the room around it for the glow and the sparks. */
export const SLIDER_HEIGHT = 60
export const SLIDER_MARGIN = 14
export const SLIDER_LOGO = 48
/** Half of the logo's bubble. On Low its side is the start of the track, on High the end of it. */
export const SLIDER_EDGE = 20

/** How far the logo travels from Low to High. */
const wayOf = (width: number) => Math.max(1, width - SLIDER_EDGE * 2)

/** Where the middle of the logo stands on a level (0 Low, 1 Mid, 2 High), from the left. */
export const sliderStop = (level: number, width: number) => SLIDER_EDGE + (wayOf(width) * level) / 2

const clamp = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value))
const mix = (from: number, to: number, part: number) => from + (to - from) * part
/** Past Low and High the logo gives way only a little. */
const soft = (x: number) => (x > 1 ? 1 + 0.014 * (1 - Math.exp((1 - x) * 12)) : x < 0 ? -0.014 * (1 - Math.exp(x * 12)) : x)

/** One moment of the slider: the numbers for the drawing, and how the logo and its eyes stand. */
export type SliderFrame = {
  x: number
  level: number
  speed: number
  pulled: number
  time: number
  drift: number
  sparks: number
  logo: { scaleX: number; scaleY: number; turn: number }
  eyes: { x: number; scaleX: number; scaleY: number }
}

/** The logo's movement: it follows the finger, and springs to Low, Mid or High when let go. */
export class ReasoningSlide {
  /** 0 on Low, 0.5 on Mid and 1 on High; it is pulled towards `to`. */
  x: number
  to: number
  speed = 0
  /** The level under the logo: 0 Low, 1 Mid, 2 High. */
  near: number
  held = false
  /** The age of the sparks that jump out when it lands, from 0 to 1 (over). */
  sparks = 1
  private stiff = 250
  private damp = 18.5
  private landing = false
  // It leans back while it slides, pops when it lands (and when the slider opens) and grows a little while held.
  private lean = 0
  private leanSpeed = 0
  private pop = -0.25
  private popSpeed = 0
  private hold = 0
  // The stars drift by themselves and are pulled along with the logo.
  private time = 0
  private drift = 20
  private pulled = 0
  // The finger: how far from the logo's middle it took hold, how fast it moves, and when it last moved.
  private offset = 0
  private flick = 0
  private last = 0

  constructor(level: number) {
    this.x = this.to = level / 2
    this.near = level
  }

  /** Springs to a level. */
  go(level: number) {
    this.to = clamp(level, 0, 2) / 2
    this.landing = Math.abs(this.to - this.x) > 0.03
    this.stiff = 250
    this.damp = 18.5
  }

  private along(finger: number, width: number) {
    const at = (finger - SLIDER_EDGE) / wayOf(width)
    return at < 0 ? at * 0.15 : at > 1 ? 1 + (at - 1) * 0.15 : at
  }

  /** A finger goes down `finger` points from the left. On the logo it takes hold of it; elsewhere the logo comes to it. */
  grab(finger: number, width: number, time: number) {
    const at = this.along(finger, width)
    this.held = true
    this.landing = false
    this.offset = Math.abs(at - this.x) * wayOf(width) < 30 ? this.x - at : 0
    this.stiff = this.offset ? 1500 : 420
    this.damp = this.offset ? 62 : 30
    this.to = at + this.offset
    this.flick = 0
    this.last = time
  }

  drag(finger: number, width: number, time: number) {
    if (!this.held) return
    this.stiff = Math.min(1500, this.stiff + 90)
    this.damp = mix(30, 62, (this.stiff - 420) / 1080)
    const next = this.along(finger, width) + this.offset
    this.flick = mix(this.flick, ((next - this.to) * wayOf(width)) / Math.max(0.008, (time - this.last) / 1000), 0.5)
    this.last = time
    this.to = next
  }

  /** The finger lifts: the logo goes to the nearest level, and a quick flick carries it further. Returns that level. */
  drop(time: number) {
    if (!this.held) return this.near
    this.held = false
    const carried = time - this.last < 90 ? clamp(this.flick / 2160, -0.5, 0.5) : 0
    const level = Math.round(clamp(this.to + carried, 0, 1) * 2)
    this.go(level)
    return level
  }

  /** Lets a moment pass. `calm` is for people who asked their device for less motion: no bounce, no sparks. */
  step(seconds: number, width: number, calm = false) {
    const before = this.x
    if (calm) {
      this.x = this.to
      this.speed = this.lean = this.leanSpeed = this.pop = this.popSpeed = this.hold = 0
      this.sparks = 1
      this.landing = false
      this.time = 3.1
    } else {
      for (let left = seconds; left > 1e-6; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240)
        this.speed += ((this.to - this.x) * this.stiff - this.speed * this.damp) * h
        this.x += this.speed * h
        // The ends of the track push back.
        const past = this.x > 1 ? this.x - 1 : this.x < 0 ? this.x : 0
        if (past) this.speed -= (past * 2600 + this.speed * 16) * h
        this.leanSpeed += ((this.speed * 0.5 - this.lean) * 300 - this.leanSpeed * 9) * h
        this.lean += this.leanSpeed * h
        this.popSpeed += (-this.pop * 460 - this.popSpeed * 15) * h
        this.pop += this.popSpeed * h
        this.hold += ((this.held ? 1 : 0) - this.hold) * Math.min(1, 16 * h)
      }
      this.time += seconds
      this.drift += seconds * mix(0.55, 1.45, clamp(this.x, 0, 1))
      this.sparks = Math.min(1, this.sparks + seconds / 0.62)
      if (this.landing && Math.abs(this.x - this.to) < 0.02) {
        this.landing = false
        this.sparks = 0
        this.popSpeed += 5.2
      }
    }
    this.pulled += (this.x - before) * wayOf(width)
    const near = Math.round(clamp(this.x * 2, 0, 2))
    if (near !== this.near) {
      this.near = near
      if (this.held && !calm) this.popSpeed += 2.4
    }
  }

  frame(width: number): SliderFrame {
    const level = soft(this.x)
    const speed = clamp((this.speed * wayOf(width)) / 1000, -1, 1)
    const quick = Math.abs(speed)
    const press = clamp((Math.max(0, this.x - 1) + Math.max(0, -this.x)) * 2.4, 0, 0.14)
    const size = 1 + 0.07 * this.hold + this.pop * 0.9
    // The eyes look where it goes, blink now and then, and are a little bigger on High.
    const beat = this.time % 4.6
    const open = beat < 0.16 ? Math.abs(beat / 0.08 - 1) : 1
    const eyes = mix(0.95, 1.1, clamp(this.x, 0, 1))
    return {
      x: SLIDER_EDGE + wayOf(width) * level,
      level,
      speed,
      pulled: this.pulled,
      time: this.time,
      drift: this.drift,
      sparks: this.sparks,
      logo: { scaleX: size * (1 + 0.11 * quick - press), scaleY: size * (1 - 0.08 * quick + press * 0.8), turn: clamp(-this.lean * 11, -17, 17) },
      eyes: { x: clamp(this.lean * 2.6, -3.4, 3.4), scaleX: eyes, scaleY: eyes * mix(0.12, 1, open) },
    }
  }
}

const VERTEX = 'attribute vec2 corner; void main() { gl_Position = vec4(corner, 0., 1.); }'

// uSize: the picture in pixels, pixels per point, the track's width. uMove: the logo's middle, its level,
// its speed (-1 to 1), how far it was pulled. uLife: the time, the stars' drift, the age of the sparks, dark mode.
// No pow() of a negative number and no smoothstep() from high to low: phones may draw those differently.
export const STARS_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec4 uSize, uMove, uLife;
const float M = ${SLIDER_MARGIN.toFixed(1)}, MID = ${(SLIDER_HEIGHT / 2).toFixed(1)}, R = 14.5;
const vec3 NIGHT = vec3(.19,.015,.037), MAROON = vec3(.52,.035,.065), RED = vec3(.80,.11,.14);

float h11(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 h22(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float sq(float x){ return x*x; }
// 1 up to a, then softly down to 0 at b.
float down(float a,float b,float x){ float t=clamp((b-x)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float pill(vec2 p,float a,float b){ p.x-=clamp(p.x,a,max(a,b)); p.y-=MID; return length(p)-R; }
float cov(float d){ return clamp(.5-d*uSize.z,0.,1.); }
vec4 acc = vec4(0.);
void put(vec3 c,float a){ acc=vec4(c*a+acc.rgb*(1.-a), a+acc.a*(1.-a)); }

// Small lights that twinkle, drift, and move along with the finger.
vec2 stars(vec2 p,float many){
  vec2 s=vec2(0.);
  for(int i=0;i<4;i++){
    float f=float(i), c=6.5+f*3.6;
    vec2 q=p+vec2(-uLife.y*(5.+4.*f)-uMove.w*(.14+.13*f)+f*31., f*7.7+sin(uLife.x*.35+f*2.)*1.4), id=floor(q/c), g=q-(id+.5)*c, r=h22(id+f*17.3);
    float k=h21(id*1.7+f*5.1), tw=.5+.5*sin(uLife.x*(1.1+3.*k)+k*41.), on=step(h21(id+f*3.7+9.1),many);
    vec2 o=g-(r-.5)*(c-3.5), a=abs(o); float d=length(o), big=mix(.28,1.05,k*k);
    s.x+=on*(.22+.78*tw)*down(big-.35,big+.55,d)*mix(.5,1.,k);
    s.y+=on*step(.84,k)*tw*tw*(down(0.,4.6,a.x)*down(0.,.6,a.y)+down(0.,4.6,a.y)*down(0.,.6,a.x)+.28*down(0.,4.,d));
  }
  return s;
}
// While the logo moves, some lights are pulled into long lines.
float flying(vec2 p){
  float s=0., way=uMove.z<0.?-1.:1.;
  for(int i=0;i<9;i++){
    float n=float(i), y=MID-12.2+24.4*(n+.5)/9.+(h11(n*3.3)-.5)*1.8, len=mix(58.,120.,h11(n+4.)), u=fract(way*(p.x-uMove.w*mix(.45,.95,h11(n*1.7+2.)))/len+h11(n*5.1));
    s+=u*u*u*down(.97,1.,u)*down(.15,1.,abs(p.y-y))*mix(.45,1.,h11(n*2.9+1.));
  }
  return s;
}

void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uSize.z-M;
  float W=uSize.w, X=uMove.x, lv=clamp(uMove.y,0.,1.), go=abs(uMove.z), T=uLife.x, dark=uLife.w;
  float d=pill(p,R,W-R), f=pill(p,R,X), ny=(p.y-MID)/R;
  // Low is the very start, so there is no red yet; it grows out from behind the logo.
  float red=smoothstep(0.,.05,uMove.y);
  // The empty part.
  put(mix(vec3(.48,.05,.08),vec3(1.),dark),mix(.105,.10,dark)*cov(d));
  put(mix(vec3(.40,.02,.05),vec3(1.),dark),mix(.10,.07,dark)*cov(abs(d+.4)-.4)*step(X,p.x));
  // A soft red glow around the filled part, stronger while it moves, gone before the picture ends.
  float rim=clamp(min(p.x+M,W+M-p.x)/8.,0.,1.);
  put(vec3(.76,.05,.09),red*rim*exp(-max(f,0.)/(5.+3.*go))*(1.-cov(f))*mix(.10,.22,dark)*(.5+lv+.9*go));
  if(f<1.&&red>0.){
    // The night: dark at the start, bright in the middle.
    float s=clamp(p.x/(X+R),0.,1.);
    vec3 c=mix(NIGHT,MAROON,smoothstep(0.,.42,s));
    c=mix(c,RED,exp(-sq((s-(.58+.13*sin(T*.5)))/.27))*(.55+.35*lv));
    c=mix(c,MAROON*.8,smoothstep(.72,1.,s)*.55*(1.-go));
    c+=vec3(.42,.05,.07)*sq(noise(vec2(p.x*.032-uLife.y*.35-uMove.w*.012,p.y*.075+T*.12)))*.8;
    // Light that follows the logo, like the tail of a comet.
    c+=vec3(.95,.24,.20)*exp(-max(X-p.x,0.)/(16.+95.*go))*(.12+.62*go);
    c*=mix(1.16,.76,ny*.5+.5);
    float in_=smoothstep(.6,3.2,-f); vec2 st=stars(p,.30+.36*lv)*in_;
    c+=vec3(1.,.90,.87)*st.x*(.80+.25*lv)*(1.-.45*go)+vec3(1.,.74,.68)*st.y*(.42+.5*lv)*(1.-.6*go);
    if(go>.01) c+=vec3(1.,.80,.74)*flying(p)*in_*go*1.15;
    // A slow, slanted shine, the bright top edge and the gloss.
    c+=vec3(1.,.72,.70)*exp(-sq(((p.x+(p.y-MID)*.7)/X-(fract(T*.16)*1.9-.45))/.07))*.20;
    c+=vec3(1.)*.13*down(0.,.34,abs(ny+.60))+vec3(1.,.70,.68)*.42*down(0.,1.3,-f)*down(-1.,.2,ny);
    put(c,cov(f)*red);
  }
  // Behind the logo: a soft shadow in light mode, a red glow in dark mode.
  float edge=length(p-vec2(X,MID-3.+mix(2.4,0.,dark)))-20.;
  put(mix(vec3(.24,.0,.02),vec3(.92,.09,.13),dark),exp(-max(edge+.6,0.)/mix(3.,5.,dark))*mix(.40,.42,dark)*mix(smoothstep(-9.,-2.,edge),1.,dark));
  // Landing on Low, Mid or High: a ring and a few sparks jump out from behind the logo.
  float age=uLife.z;
  if(age<1.){
    float b=1.-age, out_=1.-exp(-4.2*age), l=length(p-vec2(X,MID));
    vec3 hot=mix(vec3(.80,.08,.12),vec3(1.,.62,.58),dark);
    put(hot,down(0.,1.6,abs(l-(20.+10.*out_)))*b*b*.42);
    for(int i=0;i<11;i++){
      float n=float(i), a=6.2832*(n+.6*h11(n*2.1))/11., far_=20.+mix(7.,14.,h11(n*3.7+1.))*out_;
      vec2 o=p-vec2(X,MID)-vec2(cos(a),sin(a)*.86)*far_; float big=mix(.9,2.,h11(n*4.9))*b;
      put(hot,down(big-.4,big+.6,length(o))*min(1.,b*1.7));
    }
  }
  gl_FragColor=vec4(min(acc.rgb,vec3(1.)),clamp(acc.a,0.,1.));
}`

/**
 * Gets the graphics chip ready, with a browser's WebGL or with expo-gl, and returns what draws one moment.
 * The picture is see-through around the track. Throws when this device can't; the plain track stays then.
 */
export function starsPainter(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  if (!program) throw new Error('The graphics chip could not start.')
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, STARS_SHADER]] as const) {
    const shader = gl.createShader(type)
    if (!shader) throw new Error('The graphics chip could not start.')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Shader: ${gl.getShaderInfoLog(shader) ?? 'not compiled'}`)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.bindAttribLocation(program, 0, 'corner')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Shader: ${gl.getProgramInfoLog(program) ?? 'not linked'}`)
  const size = gl.getUniformLocation(program, 'uSize')
  const move = gl.getUniformLocation(program, 'uMove')
  const life = gl.getUniformLocation(program, 'uLife')
  // expo-gl would write a missing one over another.
  if (!size || !move || !life) throw new Error('Shader: a value is missing')
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.disable(gl.BLEND)
  return (frame: SliderFrame, width: number, dark: boolean, pixelsWide: number, pixelsHigh: number) => {
    gl.viewport(0, 0, pixelsWide, pixelsHigh)
    gl.uniform4f(size, pixelsWide, pixelsHigh, pixelsWide / (width + SLIDER_MARGIN * 2), width)
    gl.uniform4f(move, frame.x, frame.level, frame.speed, frame.pulled)
    gl.uniform4f(life, frame.time, frame.drift, frame.sparks, dark ? 1 : 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
