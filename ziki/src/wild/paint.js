// Shared little helpers for the drawn effects of the run: one noise, one vertex shader, and the rule for what keeps its colour.
import * as THREE from 'three';
export const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}`;
const VS=`varying vec2 u;varying vec3 wp;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const shader=(fs,un,o={})=>new THREE.ShaderMaterial({vertexShader:o.vs||VS,fragmentShader:NOISE+'\nvarying vec2 u;varying vec3 wp;uniform float t;'+fs,uniforms:{t:{value:0},...un},transparent:true,depthWrite:false,fog:false,...o.m});
// Layer 1 is drawn after the grey, so what lives there keeps its colour. Its see-through things must leave that mark alone.
export const keepMark=(m,cover=false,add=false)=>{m.transparent=true;m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=cover?THREE.OneMinusSrcAlphaFactor:THREE.OneFactor;return m;};
