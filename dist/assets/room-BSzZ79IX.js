import{n as e}from"./scroll-Ft2onToC.js";import{A as t,C as n,D as r,O as i,i as a,k as o,m as s,t as c,v as l}from"./three.module-c2vKGnTP.js";var u=`uniform float time;uniform vec2 resolution;

//- edit


#define sinlayer(frX, frY, frZ) val += sin(dot(p, vec3(frX, frY, frZ)));
float sinenoise1(vec3 p){float val=0.0;sinlayer(1.5,3.4598,1.234);sinlayer(3.12,-3.234,4.221);sinlayer(0.355,2.3,-1.375);sinlayer(-0.156,-3.34,-0.4566);sinlayer(-4.1235,-0.485,-1.45);sinlayer(2.54,-0.879,-2.123);return val/6.0;}

varying vec2 vUv;
varying vec3 vPos;

uniform sampler2D tDotPattern;
uniform float uAlpha;
uniform vec3 uColor1;
uniform vec3 uColor2;

float hash12(vec2 p) {
    vec3 p3  = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

void main() {
    // background color gradient
    vec2 screenUv = gl_FragCoord.xy / resolution;
    float ramp = (screenUv.x + screenUv.y) * 0.5;
    ramp *= sinenoise1(vec3(screenUv, time * 0.614)) * 0.5 + 0.5;
    ramp *= sinenoise1(vec3(screenUv * 2.0, time * 0.17)) * 0.5 + 0.5;
    vec3 color = mix(uColor1, uColor2, ramp);
    color *= 1.1;

    // dot pattern
    vec2 dotUv = vUv * vec2(200.0, 100.0);
    float dots = texture2D(tDotPattern, dotUv).r;
    float dotid = hash12(floor(dotUv));
    float dotfade = 1.0 - abs(fract(dotid + time * 0.1) - 0.5) * 2.0;
    color += dots * dotfade * 2.0;

    // animate on scroll
    // float alpha = falloffsmooth(length(vPos.xz), 0.0, 10.1, 2.0, uAlpha);
    // color *= alpha;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
}
            `;async function d(){let d=document.querySelector(`.light-room`),f=await new o().loadAsync(`/igloo-dots.png`);f.wrapS=f.wrapT=n;let p=new c({canvas:d}),m=new l(30,1,.1,150);m.position.set(0,-9.83,-1.5),m.lookAt(0,-9.81,0);let h={uColor1:{value:new a(`#6a717d`)},uColor2:{value:new a(`#e1e6f1`)},tDotPattern:{value:f},resolution:{value:new t},time:{value:0}},g=new s(new i(100,32,32),new r({uniforms:h,side:1,fragmentShader:u,vertexShader:`
      varying vec2 vUv;
      varying vec3 vPos;
      void main(){
        vUv=uv;
        vPos=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`}));g.position.y=-12.15;let _=matchMedia(`(prefers-reduced-motion: reduce)`),v,y=0;function b(t){_.matches||(v=requestAnimationFrame(b)),y&&(t-y<1e3/30-1||e())||(h.time.value+=Math.min(100,t-y)/1e3,y=t,p.render(g,m))}function x(){cancelAnimationFrame(v);let e=Math.min(1,960/Math.max(d.clientWidth,d.clientHeight)),t=Math.round(d.clientWidth*e),n=Math.round(d.clientHeight*e);t&&n&&(p.setSize(t,n,!1),h.resolution.value.set(t,n),m.aspect=t/n,m.updateProjectionMatrix(),y=0,b(performance.now()))}new ResizeObserver(x).observe(d),_.addEventListener(`change`,x)}d().catch(e=>console.warn(`Using static room lighting`,e));