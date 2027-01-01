import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const V=THREE.Vector3, Q=THREE.Quaternion, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2, soft=(t,a,b)=>{ const u=clamp((t-a)/(b-a)); return u*u*(3-2*u) };
const X=new V(1,0,0), Y=new V(0,1,0), Z=new V(0,0,1);

/* The lights and the camera, shared by everyone: a warm key light with a soft shadow, a rim light behind, a cool fill and a room to reflect. */
export function studio(canvas){
  const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'}); R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=.92; R.shadowMap.enabled=true; R.setClearColor(0,0);
  const S=new THREE.Scene(), pm=new THREE.PMREMGenerator(R); S.environment=pm.fromScene(new RoomEnvironment(),.04).texture; pm.dispose(); S.environmentIntensity=.46; S.environmentRotation.y=.6;
  const key=new THREE.DirectionalLight("#fff0df",3.1), rim=new THREE.DirectionalLight('#ffd9d2',2.6), fill=new THREE.DirectionalLight('#ffe9e2',.8); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.radius=4; key.shadow.bias=-.0004; key.shadow.normalBias=.006;
  Object.assign(key.shadow.camera,{left:-.7,right:.7,top:.6,bottom:-.8,near:.2,far:4}); rim.target=fill.target=key.target; S.add(key,key.target,rim,fill);
  const cam=new THREE.PerspectiveCamera(20,1,.1,10);
  return {R,S,cam,key,resize(w,h,d){ R.setPixelRatio(d); R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix() },
    aim(h){ key.target.position.copy(h); key.position.set(h.x+.9,h.y+.9,h.z+1.3); rim.position.set(h.x-1.3,h.y+.7,h.z-1); fill.position.set(h.x-1.4,h.y+.1,h.z+1.2) }} }

export {clamp,mix,ease,soft,X,Y,Z,V};
