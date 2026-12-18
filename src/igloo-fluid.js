// IglooOriginal.js: fluid materials and solver, with renderer and frame timing supplied by the portfolio.
import {
  RawShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  HalfFloatType,
  RGBAFormat,
  LinearFilter,
  NearestFilter,
  Scene,
  OrthographicCamera,
  Mesh,
  PlaneGeometry,
} from 'three'
export function createFluid(renderer) {
  class Clear extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_CLEAR',
        uniforms: {
          texelSize: { value: new Vector2() },
          uTexture: { value: null },
          value: { value: e.pressureDissipation },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                varying vec2 vUv;

                void main () {
                    vUv = uv;
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.mediumPrecision} float;
                precision ${e.mediumPrecision} sampler2D;

                uniform sampler2D uTexture;
                uniform float value;

                varying highp vec2 vUv;

                void main () {
                    gl_FragColor.rgb = value * texture2D(uTexture, vUv).rgb;
                    gl_FragColor.a = 1.0;
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  class Splat extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_SPLAT',
        uniforms: {
          texelSize: { value: new Vector2() },
          uTarget: { value: null },
          aspectRatio: { value: 1 },
          color: { value: new Vector3() },
          point: { value: new Vector2() },
          prevPoint: { value: new Vector2() },
          radius: { value: 1 },
          isDye: { value: !1 },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                varying vec2 vUv;

                void main () {
                    vUv = uv;
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.highPrecision} float;
                precision ${e.highPrecision} sampler2D;

                ${e.splatMode === 1 ? '#define SPLAT_DOT' : ''}

                uniform sampler2D uTarget;
                uniform float aspectRatio;
                uniform vec3 color;
                uniform vec2 point;
                uniform vec2 prevPoint;
                uniform float radius;
                uniform bool isDye;

                varying vec2 vUv;

                float line(vec2 uv, vec2 point1, vec2 point2) {
                    vec2 pa = uv - point1, ba = point2 - point1;
                    pa.x *= aspectRatio;
                    ba.x *= aspectRatio;
                    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0);
                    return length(pa - ba * h);
                }

                float cubicIn(float t) {
                    return t * t * t;
                }

                void main () {
                    #ifdef SPLAT_DOT
                        vec2 p = vUv - point.xy;
                        p.x *= aspectRatio;
                        vec3 splat = exp(-dot(p, p) / (radius / 50.0)) * color; // vec3 splat = exp(-dot(p, p) / radius) * color;
                    #else
                        vec3 splat = cubicIn(clamp(1.0 - line(vUv, prevPoint.xy, point.xy) / radius, 0.0, 1.0)) * color;
                    #endif

                    vec3 base = texture2D(uTarget, vUv).xyz;
                    vec3 result = base + splat;
                    if (isDye) result = clamp(result, vec3(0.0), vec3(1.0));

                    gl_FragColor = vec4(result, 1.0);
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  class Curl extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_CURL',
        uniforms: {
          texelSize: { value: new Vector2() },
          uVelocity: { value: null },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                uniform vec2 texelSize;

                varying vec2 vL;
                varying vec2 vR;
                varying vec2 vT;
                varying vec2 vB;

                void main () {
                    vL = uv - vec2(texelSize.x, 0.0);
                    vR = uv + vec2(texelSize.x, 0.0);
                    vT = uv + vec2(0.0, texelSize.y);
                    vB = uv - vec2(0.0, texelSize.y);
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.mediumPrecision} float;
                precision ${e.mediumPrecision} sampler2D;

                uniform sampler2D uVelocity;

                varying highp vec2 vL;
                varying highp vec2 vR;
                varying highp vec2 vT;
                varying highp vec2 vB;

                void main () {
                    float L = texture2D(uVelocity, vL).y;
                    float R = texture2D(uVelocity, vR).y;
                    float T = texture2D(uVelocity, vT).x;
                    float B = texture2D(uVelocity, vB).x;
                    float vorticity = R - L - T + B;
                    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  class Vorticity extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_VORTICITY',
        uniforms: {
          texelSize: { value: new Vector2() },
          uVelocity: { value: null },
          uCurl: { value: null },
          curl: { value: e.curlStrength },
          dt: { value: 1 / 60 },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                uniform vec2 texelSize;

                varying vec2 vUv;
                varying vec2 vL;
                varying vec2 vR;
                varying vec2 vT;
                varying vec2 vB;

                void main () {
                    vUv = uv;
                    vL = vUv - vec2(texelSize.x, 0.0);
                    vR = vUv + vec2(texelSize.x, 0.0);
                    vT = vUv + vec2(0.0, texelSize.y);
                    vB = vUv - vec2(0.0, texelSize.y);
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.highPrecision} float;
                precision ${e.highPrecision} sampler2D;

                uniform sampler2D uVelocity;
                uniform sampler2D uCurl;
                uniform float curl;
                uniform float dt;

                varying vec2 vUv;
                varying vec2 vL;
                varying vec2 vR;
                varying vec2 vT;
                varying vec2 vB;

                void main () {
                    float L = texture2D(uCurl, vL).x;
                    float R = texture2D(uCurl, vR).x;
                    float T = texture2D(uCurl, vT).x;
                    float B = texture2D(uCurl, vB).x;
                    float C = texture2D(uCurl, vUv).x;
                    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
                    force /= length(force) + 0.0001;
                    force *= curl * C;
                    force.y *= -1.0;
                    vec2 vel = texture2D(uVelocity, vUv).xy;
                    gl_FragColor = vec4(vel + force * dt, 0.0, 1.0);
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  class Divergence extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_DIVERGENCE',
        uniforms: {
          texelSize: { value: new Vector2() },
          uVelocity: { value: null },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                uniform vec2 texelSize;

                varying vec2 vUv;
                varying vec2 vL;
                varying vec2 vR;
                varying vec2 vT;
                varying vec2 vB;

                void main () {
                    vUv = uv;
                    vL = vUv - vec2(texelSize.x, 0.0);
                    vR = vUv + vec2(texelSize.x, 0.0);
                    vT = vUv + vec2(0.0, texelSize.y);
                    vB = vUv - vec2(0.0, texelSize.y);
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.mediumPrecision} float;
                precision ${e.mediumPrecision} sampler2D;
                ${e.borders ? '#define LIMIT_BORDERS' : ''}

                uniform sampler2D uVelocity;

                varying highp vec2 vUv;
                varying highp vec2 vL;
                varying highp vec2 vR;
                varying highp vec2 vT;
                varying highp vec2 vB;

                void main () {
                    float L = texture2D(uVelocity, vL).x;
                    float R = texture2D(uVelocity, vR).x;
                    float T = texture2D(uVelocity, vT).y;
                    float B = texture2D(uVelocity, vB).y;
                    vec2 C = texture2D(uVelocity, vUv).xy;

                    #ifdef LIMIT_BORDERS
                        if (vL.x < 0.0) { L = -C.x; }
                        if (vR.x > 1.0) { R = -C.x; }
                        if (vT.y > 1.0) { T = -C.y; }
                        if (vB.y < 0.0) { B = -C.y; }
                    #endif

                    float div = 0.5 * (R - L + T - B);
                    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  class Pressure extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_PRESSURE',
        uniforms: {
          texelSize: { value: new Vector2() },
          uPressure: { value: null },
          uDivergence: { value: null },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                uniform vec2 texelSize;

                varying vec2 vUv;
                varying vec2 vL;
                varying vec2 vR;
                varying vec2 vT;
                varying vec2 vB;

                void main () {
                    vUv = uv;
                    vL = vUv - vec2(texelSize.x, 0.0);
                    vR = vUv + vec2(texelSize.x, 0.0);
                    vT = vUv + vec2(0.0, texelSize.y);
                    vB = vUv - vec2(0.0, texelSize.y);
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.mediumPrecision} float;
                precision ${e.mediumPrecision} sampler2D;

                uniform sampler2D uPressure;
                uniform sampler2D uDivergence;

                varying highp vec2 vUv;
                varying highp vec2 vL;
                varying highp vec2 vR;
                varying highp vec2 vT;
                varying highp vec2 vB;

                void main () {
                    float L = texture2D(uPressure, vL).x;
                    float R = texture2D(uPressure, vR).x;
                    float T = texture2D(uPressure, vT).x;
                    float B = texture2D(uPressure, vB).x;
                    float C = texture2D(uPressure, vUv).x;
                    float divergence = texture2D(uDivergence, vUv).x;
                    float pressure = (L + R + B + T - divergence) * 0.25;
                    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  class SubtractGradient extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_GRADIENT_SUBSTRACT',
        uniforms: {
          texelSize: { value: new Vector2() },
          uPressure: { value: null },
          uVelocity: { value: null },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                uniform vec2 texelSize;

                varying vec2 vUv;
                varying vec2 vL;
                varying vec2 vR;
                varying vec2 vT;
                varying vec2 vB;

                void main () {
                    vUv = uv;
                    vL = vUv - vec2(texelSize.x, 0.0);
                    vR = vUv + vec2(texelSize.x, 0.0);
                    vT = vUv + vec2(0.0, texelSize.y);
                    vB = vUv - vec2(0.0, texelSize.y);
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.mediumPrecision} float;
                precision ${e.mediumPrecision} sampler2D;

                uniform sampler2D uPressure;
                uniform sampler2D uVelocity;

                varying highp vec2 vUv;
                varying highp vec2 vL;
                varying highp vec2 vR;
                varying highp vec2 vT;
                varying highp vec2 vB;

                void main () {
                    float L = texture2D(uPressure, vL).x;
                    float R = texture2D(uPressure, vR).x;
                    float T = texture2D(uPressure, vT).x;
                    float B = texture2D(uPressure, vB).x;
                    vec2 velocity = texture2D(uVelocity, vUv).xy;
                    velocity.xy -= vec2(R - L, T - B);
                    gl_FragColor = vec4(velocity, 0.0, 1.0);
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  class Advection extends RawShaderMaterial {
    constructor(e = {}) {
      super({
        name: 'FLUID_ADVECTION',
        uniforms: {
          texelSize: { value: new Vector2() },
          dyeTexelSize: { value: new Vector2().setScalar(1 / e.dyeRes) },
          uVelocity: { value: null },
          uSource: { value: null },
          dt: { value: 1 / 60 },
          dissipation: { value: 1 },
        },
        vertexShader: `
                precision ${e.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                varying vec2 vUv;

                void main () {
                    vUv = uv;
                    gl_Position = vec4(position, 1.0);
                }
            `,
        fragmentShader: `
                precision ${e.highPrecision} float;
                precision ${e.highPrecision} sampler2D;
                ${e.linearFilteringSupported ? '' : '#define MANUAL_FILTERING'}

                uniform sampler2D uVelocity;
                uniform sampler2D uSource;
                uniform vec2 texelSize;
                uniform vec2 dyeTexelSize;
                uniform float dt;
                uniform float dissipation;

                varying vec2 vUv;

                vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
                    vec2 st = uv / tsize - 0.5;
                    vec2 iuv = floor(st);
                    vec2 fuv = fract(st);
                    vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
                    vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
                    vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
                    vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
                    return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
                }

                void main () {
                    vec4 result;

                    #ifdef MANUAL_FILTERING
                        vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
                        result = bilerp(uSource, coord, dyeTexelSize);
                    #else
                        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
                        result = texture2D(uSource, coord);
                    #endif

                    gl_FragColor.rgb = result.rgb * dissipation;
                    gl_FragColor.a = 1.0;
                }
            `,
        depthTest: !1,
        depthWrite: !1,
      })
    }
  }
  const Defaults = {
      SIMULATION_RESOLUTION: 128,
      DYE_RESOLUTION: 512,
      DENSITY_DISSIPATION: 0.97,
      VELOCITY_DISSIPATION: 0.98,
      PRESSURE_DISSIPATION: 0.8,
      PRESSURE_ITERATIONS: 3,
      CURL_STRENGTH: 10,
      SPLAT_RADIUS: 0.12,
      SPLAT_RADIUS_VELOCITY: !0,
      SPLAT_FORCE: 50,
      BORDERS: !1,
    },
    Al = { SCREEN: 1, CUSTOM: 2 },
    ZU = { DOT: 1, LINE: 2 },
    motion = new Vector2()
  function doubleTarget(i, e, t) {
    const s = new WebGLRenderTarget(i, i, {
        format: e,
        type: HalfFloatType,
        magFilter: t,
        minFilter: t,
        depthBuffer: !1,
      }),
      n = s.clone(),
      r = {
        read: s,
        write: n,
        swap: () => {
          const a = r.read
          ;((r.read = r.write), (r.write = a))
        },
      }
    return r
  }
  class Fluid {
    constructor({
      simRes: e = Defaults.SIMULATION_RESOLUTION,
      dyeRes: t = Defaults.DYE_RESOLUTION,
      pressureIteration: s = Defaults.PRESSURE_ITERATIONS,
      densityDissipation: n = Defaults.DENSITY_DISSIPATION,
      velocityDissipation: r = Defaults.VELOCITY_DISSIPATION,
      pressureDissipation: a = Defaults.PRESSURE_DISSIPATION,
      curlStrength: o = Defaults.CURL_STRENGTH,
      splatRadius: l = Defaults.SPLAT_RADIUS,
      splatRadiusVelocity: c = Defaults.SPLAT_RADIUS_VELOCITY,
      splatForce: h = Defaults.SPLAT_FORCE,
      splatMode: d = 'line',
      borders: u = Defaults.BORDERS,
      mode: f = 'screen',
      fingers: p = 1,
    } = {}) {
      ;((this.isFluid = !0),
        (this._linearFilteringSupported = renderer.extensions.has(
          'OES_texture_float_linear',
        )),
        (this._simRes = e),
        (this._dyeRes = t),
        (this._simTexelSize = 1 / this._simRes),
        (this._dyeTexelSize = 1 / this._dyeRes),
        (this._pressureIterations = s),
        (this._densityDissipation = n),
        (this._velocityDissipation = r),
        (this._pressureDissipation = a),
        (this._curlStrength = o),
        (this._splatRadius = l),
        (this._splatRadiusVelocity = c),
        (this._splatForce = h),
        (this._splatMode = ZU[d.toUpperCase()]),
        (this._borders = u),
        (this._mode = Al[f.toUpperCase()]),
        (this._aspect = 1),
        (this._fingers = Math.min(p, this._mode === Al.SCREEN ? 1 : 1 / 0)),
        (this._enabled = !1),
        (this.points = Array.from(Array(this._fingers), () => ({
          position: new Vector2(0.5, 0.5),
          prevPosition: new Vector2(0.5, 0.5),
          lastUpdate: 0,
          lastSplat: 0,
          velocity: 0,
        }))),
        this._createRTs(),
        this._createMaterials(),
        this._createScene(),
        (this.dyeUniform = { value: null }),
        (this.velUniform = { value: null }))
    }
    _createRTs() {
      ;((this._density = doubleTarget(
        this._dyeRes,
        RGBAFormat,
        this._linearFilteringSupported ? LinearFilter : NearestFilter,
      )),
        (this._velocity = doubleTarget(
          this._simRes,
          RGBAFormat,
          this._linearFilteringSupported ? LinearFilter : NearestFilter,
        )),
        (this._pressure = doubleTarget(
          this._simRes,
          RGBAFormat,
          NearestFilter,
        )))
      const e = {
        type: HalfFloatType,
        magFilter: NearestFilter,
        minFilter: NearestFilter,
        depthBuffer: !1,
      }
      ;((this._divergence = new WebGLRenderTarget(
        this._simRes,
        this._simRes,
        e,
      )),
        (this._curl = new WebGLRenderTarget(this._simRes, this._simRes, e)))
    }
    _createMaterials() {
      const e = renderer.capabilities,
        t = e.getMaxPrecision('highp'),
        s = e.getMaxPrecision('mediump')
      ;((this._materialClear = new Clear({
        highPrecision: t,
        mediumPrecision: s,
        pressureDissipation: this._pressureDissipation,
      })),
        (this._materialSplat = new Splat({
          highPrecision: t,
          mediumPrecision: s,
          splatMode: this._splatMode,
        })),
        (this._materialCurl = new Curl({
          highPrecision: t,
          mediumPrecision: s,
        })),
        (this._materialVorticity = new Vorticity({
          highPrecision: t,
          mediumPrecision: s,
          curlStrength: this._curlStrength,
        })),
        (this._materialDivergence = new Divergence({
          highPrecision: t,
          mediumPrecision: s,
          borders: this._borders,
        })),
        (this._materialPressure = new Pressure({
          highPrecision: t,
          mediumPrecision: s,
        })),
        (this._materialGradientSubstract = new SubtractGradient({
          highPrecision: t,
          mediumPrecision: s,
        })),
        (this._materialAdvection = new Advection({
          highPrecision: t,
          mediumPrecision: s,
          dyeRes: this._dyeRes,
          linearFilteringSupported: this._linearFilteringSupported,
        })))
    }
    _createScene() {
      ;((this._scene = new Scene()),
        (this._camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)),
        (this._mesh = new Mesh(new PlaneGeometry(2, 2), this._materialClear)),
        (this._mesh.frustumCulled = !1),
        this._scene.add(this._mesh))
    }
    _update(e, t, aspect) {
      this._mode === Al.SCREEN && (this._aspect = aspect)
      const s = renderer.autoClear,
        n = renderer.getRenderTarget()
      ;((renderer.autoClear = !1),
        this.points.forEach((a) => {
          if (e - a.lastUpdate < 0.016) return
          motion.subVectors(a.position, a.prevPosition)
          const o = motion.length()
          if (((a.velocity += o * 2), o > 0)) {
            const l = e - a.lastSplat > 0.15
            ;((this._mesh.material = this._materialSplat),
              (this._materialSplat.uniforms.isDye.value = !1),
              (this._materialSplat.uniforms.uTarget.value =
                this._velocity.read.texture),
              (this._materialSplat.uniforms.aspectRatio.value = this._aspect),
              this._materialSplat.uniforms.point.value.copy(a.position),
              this._materialSplat.uniforms.prevPoint.value.copy(
                l ? a.position : a.prevPosition,
              ),
              this._materialSplat.uniforms.color.value
                .set(motion.x * this._aspect, motion.y, 0)
                .multiplyScalar(this._splatForce)
                .multiplyScalar(l ? 0 : 1),
              (this._materialSplat.uniforms.radius.value =
                this._splatRadius *
                (this._splatRadiusVelocity ? a.velocity : 1)),
              renderer.setRenderTarget(this._velocity.write),
              renderer.render(this._scene, this._camera),
              this._velocity.swap(),
              (this._materialSplat.uniforms.isDye.value = !0),
              (this._materialSplat.uniforms.uTarget.value =
                this._density.read.texture),
              this._materialSplat.uniforms.color.value.setScalar(1),
              renderer.setRenderTarget(this._density.write),
              renderer.render(this._scene, this._camera),
              this._density.swap(),
              (a.lastSplat = e))
          }
          ;((a.lastUpdate = e),
            a.prevPosition.copy(a.position),
            (a.velocity *= 0.9),
            (a.velocity = Math.min(1, a.velocity)))
        }))
      const r = t / (1000 / 60),
        frictionFPS = (value) => Math.pow(value, r)
      ;((this._mesh.material = this._materialCurl),
        this._materialCurl.uniforms.texelSize.value.setScalar(
          this._simTexelSize,
        ),
        (this._materialCurl.uniforms.uVelocity.value =
          this._velocity.read.texture),
        renderer.setRenderTarget(this._curl),
        renderer.render(this._scene, this._camera),
        (this._mesh.material = this._materialVorticity),
        this._materialVorticity.uniforms.texelSize.value.setScalar(
          this._simTexelSize,
        ),
        (this._materialVorticity.uniforms.uVelocity.value =
          this._velocity.read.texture),
        (this._materialVorticity.uniforms.uCurl.value = this._curl.texture),
        (this._materialVorticity.uniforms.curl.value = this._curlStrength),
        (this._materialVorticity.uniforms.dt.value = r),
        renderer.setRenderTarget(this._velocity.write),
        renderer.render(this._scene, this._camera),
        this._velocity.swap(),
        (this._mesh.material = this._materialDivergence),
        this._materialDivergence.uniforms.texelSize.value.setScalar(
          this._simTexelSize,
        ),
        (this._materialDivergence.uniforms.uVelocity.value =
          this._velocity.read.texture),
        renderer.setRenderTarget(this._divergence),
        renderer.render(this._scene, this._camera),
        (this._mesh.material = this._materialClear),
        (this._materialClear.uniforms.uTexture.value =
          this._pressure.read.texture),
        (this._materialClear.uniforms.value.value = frictionFPS(
          this._pressureDissipation,
        )),
        renderer.setRenderTarget(this._pressure.write),
        renderer.render(this._scene, this._camera),
        this._pressure.swap(),
        (this._mesh.material = this._materialPressure),
        this._materialPressure.uniforms.texelSize.value.setScalar(
          this._simTexelSize,
        ),
        (this._materialPressure.uniforms.uDivergence.value =
          this._divergence.texture))
      for (let a = 0; a < this._pressureIterations; a++)
        ((this._materialPressure.uniforms.uPressure.value =
          this._pressure.read.texture),
          renderer.setRenderTarget(this._pressure.write),
          renderer.render(this._scene, this._camera),
          this._pressure.swap())
      ;((this._mesh.material = this._materialGradientSubstract),
        this._materialGradientSubstract.uniforms.texelSize.value.setScalar(
          this._simTexelSize,
        ),
        (this._materialGradientSubstract.uniforms.uPressure.value =
          this._pressure.read.texture),
        (this._materialGradientSubstract.uniforms.uVelocity.value =
          this._velocity.read.texture),
        renderer.setRenderTarget(this._velocity.write),
        renderer.render(this._scene, this._camera),
        this._velocity.swap(),
        (this._mesh.material = this._materialAdvection),
        this._materialAdvection.uniforms.texelSize.value.setScalar(
          this._simTexelSize,
        ),
        this._materialAdvection.uniforms.dyeTexelSize.value.setScalar(
          this._simTexelSize,
        ),
        (this._materialAdvection.uniforms.uVelocity.value =
          this._velocity.read.texture),
        (this._materialAdvection.uniforms.uSource.value =
          this._velocity.read.texture),
        (this._materialAdvection.uniforms.dt.value = r),
        (this._materialAdvection.uniforms.dissipation.value = frictionFPS(
          this._velocityDissipation,
        )),
        renderer.setRenderTarget(this._velocity.write),
        renderer.render(this._scene, this._camera),
        this._velocity.swap(),
        this._materialAdvection.uniforms.dyeTexelSize.value.setScalar(
          this._dyeTexelSize,
        ),
        (this._materialAdvection.uniforms.uVelocity.value =
          this._velocity.read.texture),
        (this._materialAdvection.uniforms.uSource.value =
          this._density.read.texture),
        (this._materialAdvection.uniforms.dissipation.value = frictionFPS(
          this._densityDissipation,
        )),
        renderer.setRenderTarget(this._density.write),
        renderer.render(this._scene, this._camera),
        this._density.swap(),
        (renderer.autoClear = s),
        renderer.setRenderTarget(n),
        (this.dyeUniform.value = this._density.read.texture),
        (this.velUniform.value = this._velocity.read.texture))
    }
  }
  return new Fluid({
    borders: !1,
    simRes: 128,
    dyeRes: 128,
    curlStrength: 0,
    splatRadius: 0.22,
    splatForce: 35,
    // The bundled constructor reads singular pressureIteration, so Igloo uses the default 3.
    pressureIteration: 3,
    densityDissipation: 0.88,
    velocityDissipation: 0.98,
    pressureDissipation: 0.86,
    splatRadiusVelocity: !1,
    renderEvent: !1,
  })
}
