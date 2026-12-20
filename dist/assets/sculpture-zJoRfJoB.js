import{A as e,D as t,E as n,M as r,S as i,_ as a,a as o,b as s,c,f as l,g as u,j as d,m as f,n as p,o as m,p as h,r as g,t as _,u as v,v as y,x as b,y as x}from"./three.module-c2vKGnTP.js";function S(t){class o extends i{constructor(t={}){super({name:`FLUID_CLEAR`,uniforms:{texelSize:{value:new e},uTexture:{value:null},value:{value:t.pressureDissipation}},vertexShader:`
                precision ${t.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                varying vec2 vUv;

                void main () {
                    vUv = uv;
                    gl_Position = vec4(position, 1.0);
                }
            `,fragmentShader:`
                precision ${t.mediumPrecision} float;
                precision ${t.mediumPrecision} sampler2D;

                uniform sampler2D uTexture;
                uniform float value;

                varying highp vec2 vUv;

                void main () {
                    gl_FragColor.rgb = value * texture2D(uTexture, vUv).rgb;
                    gl_FragColor.a = 1.0;
                }
            `,depthTest:!1,depthWrite:!1})}}class s extends i{constructor(t={}){super({name:`FLUID_SPLAT`,uniforms:{texelSize:{value:new e},uTarget:{value:null},aspectRatio:{value:1},color:{value:new d},point:{value:new e},prevPoint:{value:new e},radius:{value:1},isDye:{value:!1}},vertexShader:`
                precision ${t.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                varying vec2 vUv;

                void main () {
                    vUv = uv;
                    gl_Position = vec4(position, 1.0);
                }
            `,fragmentShader:`
                precision ${t.highPrecision} float;
                precision ${t.highPrecision} sampler2D;

                ${t.splatMode===1?`#define SPLAT_DOT`:``}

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
            `,depthTest:!1,depthWrite:!1})}}class c extends i{constructor(t={}){super({name:`FLUID_CURL`,uniforms:{texelSize:{value:new e},uVelocity:{value:null}},vertexShader:`
                precision ${t.highPrecision} float;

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
            `,fragmentShader:`
                precision ${t.mediumPrecision} float;
                precision ${t.mediumPrecision} sampler2D;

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
            `,depthTest:!1,depthWrite:!1})}}class p extends i{constructor(t={}){super({name:`FLUID_VORTICITY`,uniforms:{texelSize:{value:new e},uVelocity:{value:null},uCurl:{value:null},curl:{value:t.curlStrength},dt:{value:1/60}},vertexShader:`
                precision ${t.highPrecision} float;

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
            `,fragmentShader:`
                precision ${t.highPrecision} float;
                precision ${t.highPrecision} sampler2D;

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
            `,depthTest:!1,depthWrite:!1})}}class m extends i{constructor(t={}){super({name:`FLUID_DIVERGENCE`,uniforms:{texelSize:{value:new e},uVelocity:{value:null}},vertexShader:`
                precision ${t.highPrecision} float;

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
            `,fragmentShader:`
                precision ${t.mediumPrecision} float;
                precision ${t.mediumPrecision} sampler2D;
                ${t.borders?`#define LIMIT_BORDERS`:``}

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
            `,depthTest:!1,depthWrite:!1})}}class h extends i{constructor(t={}){super({name:`FLUID_PRESSURE`,uniforms:{texelSize:{value:new e},uPressure:{value:null},uDivergence:{value:null}},vertexShader:`
                precision ${t.highPrecision} float;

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
            `,fragmentShader:`
                precision ${t.mediumPrecision} float;
                precision ${t.mediumPrecision} sampler2D;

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
            `,depthTest:!1,depthWrite:!1})}}class g extends i{constructor(t={}){super({name:`FLUID_GRADIENT_SUBSTRACT`,uniforms:{texelSize:{value:new e},uPressure:{value:null},uVelocity:{value:null}},vertexShader:`
                precision ${t.highPrecision} float;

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
            `,fragmentShader:`
                precision ${t.mediumPrecision} float;
                precision ${t.mediumPrecision} sampler2D;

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
            `,depthTest:!1,depthWrite:!1})}}class _ extends i{constructor(t={}){super({name:`FLUID_ADVECTION`,uniforms:{texelSize:{value:new e},dyeTexelSize:{value:new e().setScalar(1/t.dyeRes)},uVelocity:{value:null},uSource:{value:null},dt:{value:1/60},dissipation:{value:1}},vertexShader:`
                precision ${t.highPrecision} float;

                attribute vec3 position;
                attribute vec2 uv;

                varying vec2 vUv;

                void main () {
                    vUv = uv;
                    gl_Position = vec4(position, 1.0);
                }
            `,fragmentShader:`
                precision ${t.highPrecision} float;
                precision ${t.highPrecision} sampler2D;
                ${t.linearFilteringSupported?``:`#define MANUAL_FILTERING`}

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
            `,depthTest:!1,depthWrite:!1})}}let y={SIMULATION_RESOLUTION:128,DYE_RESOLUTION:512,DENSITY_DISSIPATION:.97,VELOCITY_DISSIPATION:.98,PRESSURE_DISSIPATION:.8,PRESSURE_ITERATIONS:3,CURL_STRENGTH:10,SPLAT_RADIUS:.12,SPLAT_RADIUS_VELOCITY:!0,SPLAT_FORCE:50,BORDERS:!1},S={SCREEN:1,CUSTOM:2},C={DOT:1,LINE:2},w=new e;function T(e,t,n){let i=new r(e,e,{format:t,type:v,magFilter:n,minFilter:n,depthBuffer:!1}),a={read:i,write:i.clone(),swap:()=>{let e=a.read;a.read=a.write,a.write=e}};return a}class E{constructor({simRes:n=y.SIMULATION_RESOLUTION,dyeRes:r=y.DYE_RESOLUTION,pressureIteration:i=y.PRESSURE_ITERATIONS,densityDissipation:a=y.DENSITY_DISSIPATION,velocityDissipation:o=y.VELOCITY_DISSIPATION,pressureDissipation:s=y.PRESSURE_DISSIPATION,curlStrength:c=y.CURL_STRENGTH,splatRadius:l=y.SPLAT_RADIUS,splatRadiusVelocity:u=y.SPLAT_RADIUS_VELOCITY,splatForce:d=y.SPLAT_FORCE,splatMode:f=`line`,borders:p=y.BORDERS,mode:m=`screen`,fingers:h=1}={}){this.isFluid=!0,this._linearFilteringSupported=t.extensions.has(`OES_texture_float_linear`),this._simRes=n,this._dyeRes=r,this._simTexelSize=1/this._simRes,this._dyeTexelSize=1/this._dyeRes,this._pressureIterations=i,this._densityDissipation=a,this._velocityDissipation=o,this._pressureDissipation=s,this._curlStrength=c,this._splatRadius=l,this._splatRadiusVelocity=u,this._splatForce=d,this._splatMode=C[f.toUpperCase()],this._borders=p,this._mode=S[m.toUpperCase()],this._aspect=1,this._fingers=Math.min(h,this._mode===S.SCREEN?1:1/0),this._enabled=!1,this.points=Array.from(Array(this._fingers),()=>({position:new e(.5,.5),prevPosition:new e(.5,.5),lastUpdate:0,lastSplat:0,velocity:0})),this._createRTs(),this._createMaterials(),this._createScene(),this.dyeUniform={value:null},this.velUniform={value:null}}_createRTs(){this._density=T(this._dyeRes,b,this._linearFilteringSupported?l:u),this._velocity=T(this._simRes,b,this._linearFilteringSupported?l:u),this._pressure=T(this._simRes,b,u);let e={type:v,magFilter:u,minFilter:u,depthBuffer:!1};this._divergence=new r(this._simRes,this._simRes,e),this._curl=new r(this._simRes,this._simRes,e)}_createMaterials(){let e=t.capabilities,n=e.getMaxPrecision(`highp`),r=e.getMaxPrecision(`mediump`);this._materialClear=new o({highPrecision:n,mediumPrecision:r,pressureDissipation:this._pressureDissipation}),this._materialSplat=new s({highPrecision:n,mediumPrecision:r,splatMode:this._splatMode}),this._materialCurl=new c({highPrecision:n,mediumPrecision:r}),this._materialVorticity=new p({highPrecision:n,mediumPrecision:r,curlStrength:this._curlStrength}),this._materialDivergence=new m({highPrecision:n,mediumPrecision:r,borders:this._borders}),this._materialPressure=new h({highPrecision:n,mediumPrecision:r}),this._materialGradientSubstract=new g({highPrecision:n,mediumPrecision:r}),this._materialAdvection=new _({highPrecision:n,mediumPrecision:r,dyeRes:this._dyeRes,linearFilteringSupported:this._linearFilteringSupported})}_createScene(){this._scene=new n,this._camera=new a(-1,1,1,-1,0,1),this._mesh=new f(new x(2,2),this._materialClear),this._mesh.frustumCulled=!1,this._scene.add(this._mesh)}_update(e,n,r){this._mode===S.SCREEN&&(this._aspect=r);let i=t.autoClear,a=t.getRenderTarget();t.autoClear=!1,this.points.forEach(n=>{if(e-n.lastUpdate<.016)return;w.subVectors(n.position,n.prevPosition);let r=w.length();if(n.velocity+=r*2,r>0){let r=e-n.lastSplat>.15;this._mesh.material=this._materialSplat,this._materialSplat.uniforms.isDye.value=!1,this._materialSplat.uniforms.uTarget.value=this._velocity.read.texture,this._materialSplat.uniforms.aspectRatio.value=this._aspect,this._materialSplat.uniforms.point.value.copy(n.position),this._materialSplat.uniforms.prevPoint.value.copy(r?n.position:n.prevPosition),this._materialSplat.uniforms.color.value.set(w.x*this._aspect,w.y,0).multiplyScalar(this._splatForce).multiplyScalar(+!r),this._materialSplat.uniforms.radius.value=this._splatRadius*(this._splatRadiusVelocity?n.velocity:1),t.setRenderTarget(this._velocity.write),t.render(this._scene,this._camera),this._velocity.swap(),this._materialSplat.uniforms.isDye.value=!0,this._materialSplat.uniforms.uTarget.value=this._density.read.texture,this._materialSplat.uniforms.color.value.setScalar(1),t.setRenderTarget(this._density.write),t.render(this._scene,this._camera),this._density.swap(),n.lastSplat=e}n.lastUpdate=e,n.prevPosition.copy(n.position),n.velocity*=.9,n.velocity=Math.min(1,n.velocity)});let o=n/(1e3/60),s=e=>e**+o;this._mesh.material=this._materialCurl,this._materialCurl.uniforms.texelSize.value.setScalar(this._simTexelSize),this._materialCurl.uniforms.uVelocity.value=this._velocity.read.texture,t.setRenderTarget(this._curl),t.render(this._scene,this._camera),this._mesh.material=this._materialVorticity,this._materialVorticity.uniforms.texelSize.value.setScalar(this._simTexelSize),this._materialVorticity.uniforms.uVelocity.value=this._velocity.read.texture,this._materialVorticity.uniforms.uCurl.value=this._curl.texture,this._materialVorticity.uniforms.curl.value=this._curlStrength,this._materialVorticity.uniforms.dt.value=o,t.setRenderTarget(this._velocity.write),t.render(this._scene,this._camera),this._velocity.swap(),this._mesh.material=this._materialDivergence,this._materialDivergence.uniforms.texelSize.value.setScalar(this._simTexelSize),this._materialDivergence.uniforms.uVelocity.value=this._velocity.read.texture,t.setRenderTarget(this._divergence),t.render(this._scene,this._camera),this._mesh.material=this._materialClear,this._materialClear.uniforms.uTexture.value=this._pressure.read.texture,this._materialClear.uniforms.value.value=s(this._pressureDissipation),t.setRenderTarget(this._pressure.write),t.render(this._scene,this._camera),this._pressure.swap(),this._mesh.material=this._materialPressure,this._materialPressure.uniforms.texelSize.value.setScalar(this._simTexelSize),this._materialPressure.uniforms.uDivergence.value=this._divergence.texture;for(let e=0;e<this._pressureIterations;e++)this._materialPressure.uniforms.uPressure.value=this._pressure.read.texture,t.setRenderTarget(this._pressure.write),t.render(this._scene,this._camera),this._pressure.swap();this._mesh.material=this._materialGradientSubstract,this._materialGradientSubstract.uniforms.texelSize.value.setScalar(this._simTexelSize),this._materialGradientSubstract.uniforms.uPressure.value=this._pressure.read.texture,this._materialGradientSubstract.uniforms.uVelocity.value=this._velocity.read.texture,t.setRenderTarget(this._velocity.write),t.render(this._scene,this._camera),this._velocity.swap(),this._mesh.material=this._materialAdvection,this._materialAdvection.uniforms.texelSize.value.setScalar(this._simTexelSize),this._materialAdvection.uniforms.dyeTexelSize.value.setScalar(this._simTexelSize),this._materialAdvection.uniforms.uVelocity.value=this._velocity.read.texture,this._materialAdvection.uniforms.uSource.value=this._velocity.read.texture,this._materialAdvection.uniforms.dt.value=o,this._materialAdvection.uniforms.dissipation.value=s(this._velocityDissipation),t.setRenderTarget(this._velocity.write),t.render(this._scene,this._camera),this._velocity.swap(),this._materialAdvection.uniforms.dyeTexelSize.value.setScalar(this._dyeTexelSize),this._materialAdvection.uniforms.uVelocity.value=this._velocity.read.texture,this._materialAdvection.uniforms.uSource.value=this._density.read.texture,this._materialAdvection.uniforms.dissipation.value=s(this._densityDissipation),t.setRenderTarget(this._density.write),t.render(this._scene,this._camera),this._density.swap(),t.autoClear=i,t.setRenderTarget(a),this.dyeUniform.value=this._density.read.texture,this.velUniform.value=this._velocity.read.texture}}return new E({borders:!1,simRes:128,dyeRes:128,curlStrength:0,splatRadius:.22,splatForce:35,pressureIteration:3,densityDissipation:.88,velocityDissipation:.98,pressureDissipation:.86,splatRadiusVelocity:!1,renderEvent:!1})}var C=`uniform float time, dtRatio;
uniform sampler2D randomness;
#define outPos pc_fragColor
uniform sampler2D tTexture1;
layout(location = 1) out highp vec4 outVel;
uniform sampler2D tTexture2;
uniform sampler2D tOrig;
uniform sampler2D tVel;
uniform mat4 uProjMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uModelMatrix;
uniform float uCubeSize;
uniform vec3 uLightPos;
uniform float uRotation;
uniform float uAdditionalNoise;
uniform float uShowNoise;
uniform float uInteractForce;
#ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp sampler3D;
#else
    precision mediump sampler3D;
#endif
uniform sampler3D tVolume;
uniform float uVolumeScale;
float lerpCoefFPS(float t,float dt){return 1.0-exp2(log2(1.0-t)*dt);
}float frictionFPS(float t,float dt){return exp2(log2(t)*dt);
}float lerpFPS(float x,float y,float t,float dt){return mix(x,y,lerpCoefFPS(t,dt));
}
uvec2 _pcg3d16(uvec3 p){uvec3 v=p*1664525u+1013904223u;
v.x+=v.y*v.z;
v.y+=v.z*v.x;
v.z+=v.x*v.y;
v.x+=v.y*v.z;
v.y+=v.z*v.x;
return v.xy;
}uvec2 _pcg4d16(uvec4 p){uvec4 v=p*1664525u+1013904223u;
v.x+=v.y*v.w;
v.y+=v.z*v.x;
v.z+=v.x*v.y;
v.w+=v.y*v.z;
v.x+=v.y*v.w;
v.y+=v.z*v.x;
return v.xy;
}vec3 _gradient3d(uint hash){vec3 g=vec3(uvec3(hash)&uvec3(0x80000,0x40000,0x20000));
return g*(1.0/vec3(0x40000,0x20000,0x10000))-1.0;
}vec4 _gradient4d(uint hash){vec4 g=vec4(uvec4(hash)&uvec4(0x80000,0x40000,0x20000,0x10000));
return g*(1.0/vec4(0x40000,0x20000,0x10000,0x8000))-1.0;
}vec3 BitangentNoise3D(vec3 p){const vec2 C=vec2(1.0/6.0,1.0/3.0);
const vec4 D=vec4(0.0,0.5,1.0,2.0);
vec3 i=floor(p+dot(p,C.yyy));
vec3 x0=p-i+dot(i,C.xxx);
vec3 g=step(x0.yzx,x0.xyz);
vec3 l=1.0-g;
vec3 i1=min(g.xyz,l.zxy);
vec3 i2=max(g.xyz,l.zxy);
vec3 x1=x0-i1+C.xxx;
vec3 x2=x0-i2+C.yyy;
vec3 x3=x0-D.yyy;
i=i+32768.5;
uvec2 hash0=_pcg3d16(uvec3(i));
uvec2 hash1=_pcg3d16(uvec3(i+i1));
uvec2 hash2=_pcg3d16(uvec3(i+i2));
uvec2 hash3=_pcg3d16(uvec3(i+1.0));
vec3 p00=_gradient3d(hash0.x);
vec3 p01=_gradient3d(hash0.y);
vec3 p10=_gradient3d(hash1.x);
vec3 p11=_gradient3d(hash1.y);
vec3 p20=_gradient3d(hash2.x);
vec3 p21=_gradient3d(hash2.y);
vec3 p30=_gradient3d(hash3.x);
vec3 p31=_gradient3d(hash3.y);
vec4 m=clamp(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0,1.0);
vec4 mt=m*m;
vec4 m4=mt*mt;
mt=mt*m;
vec4 pdotx=vec4(dot(p00,x0),dot(p10,x1),dot(p20,x2),dot(p30,x3));
vec4 temp=mt*pdotx;
vec3 gradient0=-8.0*(temp.x*x0+temp.y*x1+temp.z*x2+temp.w*x3);
gradient0+=m4.x*p00+m4.y*p10+m4.z*p20+m4.w*p30;
pdotx=vec4(dot(p01,x0),dot(p11,x1),dot(p21,x2),dot(p31,x3));
temp=mt*pdotx;
vec3 gradient1=-8.0*(temp.x*x0+temp.y*x1+temp.z*x2+temp.w*x3);
gradient1+=m4.x*p01+m4.y*p11+m4.z*p21+m4.w*p31;
return cross(gradient0,gradient1)*3918.76;
}vec3 BitangentNoise4D(vec4 p){const vec4 F4=vec4(0.309016994374947451);
const vec4 C=vec4(0.138196601125011,0.276393202250021,0.414589803375032,-0.447213595499958);
vec4 i=floor(p+dot(p,F4));
vec4 x0=p-i+dot(i,C.xxxx);
vec4 i0;
vec3 isX=step(x0.yzw,x0.xxx);
vec3 isYZ=step(x0.zww,x0.yyz);
i0.x=isX.x+isX.y+isX.z;
i0.yzw=1.0-isX;
i0.y+=isYZ.x+isYZ.y;
i0.zw+=1.0-isYZ.xy;
i0.z+=isYZ.z;
i0.w+=1.0-isYZ.z;
vec4 i3=clamp(i0,0.0,1.0);
vec4 i2=clamp(i0-1.0,0.0,1.0);
vec4 i1=clamp(i0-2.0,0.0,1.0);
vec4 x1=x0-i1+C.xxxx;
vec4 x2=x0-i2+C.yyyy;
vec4 x3=x0-i3+C.zzzz;
vec4 x4=x0+C.wwww;
i=i+32768.5;
uvec2 hash0=_pcg4d16(uvec4(i));
uvec2 hash1=_pcg4d16(uvec4(i+i1));
uvec2 hash2=_pcg4d16(uvec4(i+i2));
uvec2 hash3=_pcg4d16(uvec4(i+i3));
uvec2 hash4=_pcg4d16(uvec4(i+1.0));
vec4 p00=_gradient4d(hash0.x);
vec4 p01=_gradient4d(hash0.y);
vec4 p10=_gradient4d(hash1.x);
vec4 p11=_gradient4d(hash1.y);
vec4 p20=_gradient4d(hash2.x);
vec4 p21=_gradient4d(hash2.y);
vec4 p30=_gradient4d(hash3.x);
vec4 p31=_gradient4d(hash3.y);
vec4 p40=_gradient4d(hash4.x);
vec4 p41=_gradient4d(hash4.y);
vec3 m0=clamp(0.6-vec3(dot(x0,x0),dot(x1,x1),dot(x2,x2)),0.0,1.0);
vec2 m1=clamp(0.6-vec2(dot(x3,x3),dot(x4,x4)),0.0,1.0);
vec3 m02=m0*m0;
vec3 m03=m02*m0;
vec2 m12=m1*m1;
vec2 m13=m12*m1;
vec3 temp0=m02*vec3(dot(p00,x0),dot(p10,x1),dot(p20,x2));
vec2 temp1=m12*vec2(dot(p30,x3),dot(p40,x4));
vec4 grad0=-6.0*(temp0.x*x0+temp0.y*x1+temp0.z*x2+temp1.x*x3+temp1.y*x4);
grad0+=m03.x*p00+m03.y*p10+m03.z*p20+m13.x*p30+m13.y*p40;
temp0=m02*vec3(dot(p01,x0),dot(p11,x1),dot(p21,x2));
temp1=m12*vec2(dot(p31,x3),dot(p41,x4));
vec4 grad1=-6.0*(temp0.x*x0+temp0.y*x1+temp0.z*x2+temp1.x*x3+temp1.y*x4);
grad1+=m03.x*p01+m03.y*p11+m03.z*p21+m13.x*p31+m13.y*p41;
return cross(grad0.xyz,grad1.xyz)*81.0;
}
mat3 rotateX(float angle){float s=sin(angle);
float c=cos(angle);
return mat3(1.0,0.0,0.0,0.0,c,s,0.0,-s,c);
}mat3 rotateY(float angle){float c=cos(angle);
float s=sin(angle);
return mat3(c,0.0,-s,0.0,1.0,0.0,s,0.0,c);
}mat3 rotateZ(float angle){float c=cos(angle);
float s=sin(angle);
return mat3(c,s,0.0,-s,c,0.0,0.0,0.0,1.0);
}mat4 rotation3D(vec3 axis,float angle){axis=normalize(axis);
float s=sin(angle);
float c=cos(angle);
float oc=1.0-c;
return mat4(oc*axis.x*axis.x+c,oc*axis.x*axis.y-axis.z*s,oc*axis.z*axis.x+axis.y*s,0.0,oc*axis.x*axis.y+axis.z*s,oc*axis.y*axis.y+c,oc*axis.y*axis.z-axis.x*s,0.0,oc*axis.z*axis.x-axis.y*s,oc*axis.y*axis.z+axis.x*s,oc*axis.z*axis.z+c,0.0,0.0,0.0,0.0,1.0);
}vec3 rotate3D(vec3 v,vec3 axis,float angle){mat4 m=rotation3D(axis,angle);
return(m*vec4(v,1.0)).xyz;
}vec4 quatNormalize(vec4 q){float len=length(q);
if(len==0.0)return vec4(vec3(0.0),1.0);
return q/len;
}vec4 quatFromAxisAngle(vec3 axis,float angle){float sn=sin(angle*0.5);
float cs=cos(angle*0.5);
return vec4(axis*sn,cs);
}vec4 quatFromUnitVectors(vec3 v1,vec3 v2){float r=dot(v1,v2)+1.0;
if(r<1e-6)return quatNormalize(abs(v1.x)>abs(v1.z)? vec4(-v1.y,v1.x,0.0,0.0): vec4(0.0,-v1.z,v1.y,0.0));
vec4 q=vec4(cross(v1,v2),r);
return q/length(q);
}vec3 applyQuat(vec3 vec,vec4 quat){vec3 t=2.0*cross(quat.xyz,vec);
return vec+quat.w*t+cross(quat.xyz,t);
}
void main() {
    ivec2 uv = ivec2(gl_FragCoord.xy);
vec4 vRand = texelFetch(randomness,uv,0);
    vec4 currentPos = texelFetch(tTexture1, uv, 0);
    vec4 currentVel = texelFetch(tTexture2, uv, 0);
    float positionLimit = uCubeSize * 0.5;
    // constant rotation
    mat3 rotMatrix = rotateY(uRotation);
    // sample volume
    vec3 samplePos = rotMatrix * (currentPos.xyz / uCubeSize) * uVolumeScale + 0.5;
    vec4 volData = texture(tVolume, samplePos);
    vec3 grad = normalize(volData.rgb * 2.0 - 1.0) * rotMatrix;
    float dist = (volData.a * 2.0 - 1.0) * 2.0;
    // velocity
    // fluid sim interaction
    float pushForce = 0.0005;
    vec4 wPos = uModelMatrix * vec4(currentPos.xyz, 1.0);
    vec4 vPos = uViewMatrix * wPos;
    vec4 posProjected = uProjMatrix * vPos;
    vec2 uvScreen = (posProjected.xy / posProjected.w + 1.0) * 0.5;
    vec3 vel = texture2D(tVel, uvScreen).xyz;
    vec3 up = vec3(uViewMatrix[0][1], uViewMatrix[1][1], uViewMatrix[2][1]);
    vec3 right = vec3(uViewMatrix[0][0], uViewMatrix[1][0], uViewMatrix[2][0]);
    vec3 disp = right * vel.x + up * vel.y;
    currentVel.xyz += disp * pushForce * dtRatio * uInteractForce;
    float invFluidStrength = 1.0 - length(vel) * 0.65 * uInteractForce;
    float additionalNoise = max(uAdditionalNoise, uShowNoise);
    // add curl noise
    float force1 = 0.0002 * (0.7 + 0.3 * vRand.z) + 0.0004 * additionalNoise;
    currentVel.xyz += BitangentNoise4D(vec4((currentPos.xyz) * 7.0, time * (1.0 + 0.7 * vRand.y))) * force1 * dtRatio;
    // towards origanl position
    vec4 origPos = texelFetch(tOrig, uv, 0);
    vec3 toOrig = origPos.xyz - currentPos.xyz;
    currentVel.xyz += (origPos.xyz - currentPos.xyz) * 0.001 * dtRatio * invFluidStrength;
    // towards the surface
    float force2 = 0.0015 * (0.7 + 0.3 * vRand.w);
    float signForce = mix(0.0, -0.3, sign(dist) + 1.0);
    currentVel.xyz += grad * force2 * signForce * dtRatio * invFluidStrength;
    // friction
    currentVel.xyz *= frictionFPS(0.9, dtRatio);
    // position
    // add vel to position
    currentPos.xyz += currentVel.xyz * dtRatio;
    // clamp position to a cube -> switch to cylinder
    currentPos.y = clamp(currentPos.y, -0.34, 0.35);
    currentPos.xz = normalize(currentPos.xz) * clamp(length(currentPos.xz), 0.0, 0.275);
    // https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-16-real-time-approximations-subsurface-scattering
    vec3 lightPos = normalize(uLightPos);
    float wrap = 0.25;
    float dp = dot(lightPos, grad);
    float wrapDiffuse = max(0.0, (dp + wrap) / (1.0 + wrap));
    // bounce
    dp = -dp;
    wrapDiffuse += max(0.0, dp) * 0.1;
    // particles inside the volume are dark
    // currentPos.a = lerpFPS(currentPos.a, mix(wrapDiffuse * 0.2, wrapDiffuse, smoothstep(-0.05, -0.001, dist)), 0.2, dtRatio);
    float targetShadow = mix(wrapDiffuse * 0.2, wrapDiffuse, smoothstep(-0.05, -0.001, dist));
    currentPos.a = mix(targetShadow, currentPos.a, additionalNoise);
    // save the length of the velocity interpolated for emissiviness
    currentVel.a = lerpFPS(currentVel.a, length(currentVel.xyz), 0.035, dtRatio);
    outVel = currentVel;
    outPos = currentPos;
}
                `,w=15e4,T=Math.ceil(Math.sqrt(w)),E=.65,D=e=>({value:e});async function O([e]){let t=(await fetch(`/social/`+e.toLowerCase()+`.volume`)).body.pipeThrough(new DecompressionStream(`gzip`)),n=new Uint8Array(await new Response(t).arrayBuffer()),r=new o(n,64,64,64);return r.minFilter=r.magFilter=l,r.needsUpdate=!0,r}function k(e){let t=new Float32Array(T*T*4);for(let n=0;n<t.length;n++)t[n]=e&&n%4!=3?(Math.random()-.5)*E:Math.random();let n=new m(t,T,T,b,c);return n.needsUpdate=!0,n}function A(e,t){let{data:n,width:r}=e.image,i=[];for(let e=0;e<n.length/4;e++)n[e*4+3]<127&&i.push(e);let a=new Float32Array(T*T*4),o=E/(r*t);for(let e=0;e<a.length;e+=4){let t=i[Math.floor(Math.random()*i.length)];a[e]=(t%r+Math.random()-r/2)*o,a[e+1]=(Math.floor(t/r)%r+Math.random()-r/2)*o,a[e+2]=(Math.floor(t/(r*r))+Math.random()-r/2)*o,a[e+3]=.5}let s=new m(a,T,T,b,c);return s.needsUpdate=!0,s}function j(n,i,a,o,l){let v=new _({canvas:n,alpha:!0});if(!v.extensions.has(`EXT_color_buffer_float`))throw Error(`Float render targets unavailable`);let O=S(v),j=new y(38,1,.01,10);j.position.z=1.54,j.updateMatrixWorld();let M=k(!0),N=new m(new Float32Array(T*T*4),T,T,b,c);N.needsUpdate=!0;let P=i[o][0]===`X`?1.3:1.25,F=A(a[o],P),I={randomness:D(k(!1)),tTexture1:D(F),tTexture2:D(N),tOrig:D(M),tVel:O.velUniform,tVolume:D(a[o]),uModelMatrix:D(new h),uViewMatrix:D(j.matrixWorldInverse),uProjMatrix:D(j.projectionMatrix),uCubeSize:D(E),uRotation:D(0),uVolumeScale:D(P),uLightPos:D(new d(-.75,1,-.1)),uAdditionalNoise:D(0),uShowNoise:D(0),uInteractForce:D(1),time:D(0),dtRatio:D(1),dark:D(0),resolution:D(new e)},L=new f(new x(2,2),new t({uniforms:I,depthTest:!1,depthWrite:!1,vertexShader:`void main(){gl_Position=vec4(position,1.);}`,fragmentShader:C}));L.frustumCulled=!1;let R=[0,1].map(()=>new r(T,T,{count:2,type:c,depthBuffer:!1,minFilter:u,magFilter:u})),z=new g;z.setAttribute(`position`,new p(new Float32Array(w*3),3));let B=new s(z,new t({uniforms:I,transparent:!0,vertexShader:`
      uniform sampler2D tTexture1,tTexture2;
      uniform vec2 resolution;
      varying float shadow,speed;
      void main(){
        ivec2 uv = ivec2(gl_VertexID % ${T}, gl_VertexID / ${T});
        vec4 p = texelFetch(tTexture1,uv,0);
        shadow = p.w;
        speed = texelFetch(tTexture2,uv,0).w;
        vec4 v = modelViewMatrix * vec4(p.xyz,1.);
        gl_Position = projectionMatrix*v;
        gl_PointSize = 5.5/length(v.xyz)*(resolution.y/1300.);
      }`,fragmentShader:`
      varying float shadow,speed;
      uniform vec3 uLightPos;
      uniform float dark;
      void main(){
        vec2 uv=2.*gl_PointCoord-1.;
        if(length(uv)>1.) discard;
        vec3 n=vec3(uv,sqrt(1.-dot(uv,uv)));
        n.y=1.-n.y;
        float light=max(0.,dot(normalize(uLightPos*vec3(-1.,1.,-1.)),normalize(n)));
        vec3 color=mix(vec3(.133,.169,.259),vec3(.741,.776,.831),sqrt(light*shadow));
        color+=dark*vec3(.31,.34,.36);
        color=mix(color,vec3(.94,.985,1.),pow(clamp((speed-.003)/.002,0.,1.),2.));
        gl_FragColor=vec4(color,.5+.5*pow(clamp((.007-speed)/.005,0.,1.),2.));
      }`}));B.frustumCulled=!1;let V,H,U=1,W=0,G=!1;function K(e){if(V=requestAnimationFrame(K),e-H<15)return;let t=Math.max(0,Math.min(33.33,e-H));H=e;let r=Math.min(900,Math.round(n.clientWidth*Math.min(1.5,devicePixelRatio)));(r!==n.width||r!==n.height)&&v.setSize(r,r,!1),I.resolution.value.set(r,r),I.dark.value=Number(document.documentElement.dataset.theme===`dark`),I.time.value+=t*.001,I.dtRatio.value=t*.06,I.uRotation.value-=t*75e-5,U=Math.min(1,U+t/500),I.uAdditionalNoise.value=U<.5?1-4*U**3:4*(1-U)**3,O._update(e/1e3,t,1);let i=R[W];v.setRenderTarget(i),v.render(L,j),I.tTexture1.value=i.textures[0],I.tTexture2.value=i.textures[1],W=1-W,v.setRenderTarget(null),v.render(B,j),G||(G=!0,F.dispose(),l())}return{display(e,t){cancelAnimationFrame(V),e&&(I.tVolume.value=a[t],H=performance.now()-17,V=requestAnimationFrame(K))},move(e){let t=n.getBoundingClientRect();O.points[0].position.set((e.clientX-t.left)/t.width,1-(e.clientY-t.top)/t.height)},scatter(e){I.tVolume.value=a[e],I.uVolumeScale.value=i[e][0]===`X`?1.3:1.25,I.uRotation.value=Math.PI*1.5,U=0}}}export{j as create,O as volume};