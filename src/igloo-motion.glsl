uniform float time, dtRatio;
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
                