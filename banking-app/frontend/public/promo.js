const D=60,$=s=>document.querySelector(s),fr=$('#frame');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=x=>{x=clamp(x);return x*x*(3-2*x)},eo=x=>x>=1?1:1-Math.pow(2,-10*x),ei=x=>x*x*x,lerp=(a,b,k)=>a+(b-a)*k;
const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const win=(t,a,b,c,d)=>sm((t-a)/(b-a))*(1-sm((t-c)/(d-c)));

/* renderer + lights */
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));fr.insertBefore(R.domElement,fr.firstChild);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x04170f,.014);
const cam=new THREE.PerspectiveCamera(40,16/9,.1,150);
scene.add(new THREE.HemisphereLight(0x9fe0c0,0x0a2a1f,.7));
const sun=new THREE.DirectionalLight(0xffcf8a,2);sun.position.set(-6,3,8);scene.add(sun);
const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.1},o));
const box=(w,h,d,c,x,y,z,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,o));m.position.set(x,y,z);scene.add(m);return m};
const ground=new THREE.Mesh(new THREE.PlaneGeometry(120,120),mat(0x083326,{roughness:.9}));ground.rotation.x=-Math.PI/2;scene.add(ground);

/* neighborhood */
const H1=[],H2=[],hs=[];
for(let i=0;i<14;i++){const h=1.5+rnd(i)*2.6,m=box(1.7,h,1.5,0x0b3f30,-14+i*2.15,0,-6,{emissive:0x04170f});m.geometry.translate(0,h/2,0);m.position.y=0;m.scale.y=.001;H1.push({x:m.position.x,h,m});}
for(let i=0;i<14;i++){const h=2+rnd(i+40)*3.4,m=box(2.2,h,1.8,0x0b3f30,-26+i*4,0,22,{emissive:0x04170f});m.geometry.translate(0,h/2,0);H2.push({x:m.position.x,h});}

/* shop (open front), crates, phone, people */
box(2.4,2.2,.1,0x0f5a43,0,1.1,-1);box(.1,2.2,2.1,0x0f5a43,-1.2,1.1,0);box(.1,2.2,2.1,0x0f5a43,1.2,1.1,0);
box(2.7,.12,2.5,0x0a3b2d,0,2.25,0);const aw=box(2.7,.08,.9,0xd4a64a,0,2.0,1.2,{metalness:.5,roughness:.35});aw.rotation.x=.3;
box(1.8,.9,.4,0x6b4a22,0,.45,-.75);
const crates=[0,1,2,3,4,5].map(i=>box(.32,.28,.32,0xb98a3e,-1.7+(i%3)*.36,.14+Math.floor(i/3)*.29,1.5,{roughness:.8}));
function fig(dress,wrap){const g=new THREE.Group(),m=c=>mat(c,{roughness:.75});
  const a=(geo,c,y)=>{const o=new THREE.Mesh(geo,m(c));o.position.y=y;g.add(o);return o};
  a(new THREE.CylinderGeometry(.2,.3,1,16),dress,.75);a(new THREE.SphereGeometry(.16,20,16),0x8a5a3c,1.42);
  a(new THREE.SphereGeometry(.185,20,12,0,6.283,0,1.35),wrap,1.46);a(new THREE.CylinderGeometry(.09,.09,.3,10),0x2b1d14,.15);
  const arm=a(new THREE.CylinderGeometry(.05,.05,.5,8),dress,1.15);arm.rotation.x=Math.PI/2;arm.position.set(.25,1.15,.25);scene.add(g);return g}
const owner=fig(0xd4a64a,0x0f5a43);owner.position.set(.1,0,1.7);
const staff=fig(0xe8dcc0,0x0f5a43);staff.position.set(1.95,0,1.9);staff.rotation.y=-Math.PI/2;
const phone=box(.1,.18,.012,0x111111,.35,1.15,2.15,{metalness:.6});phone.rotation.x=-.35;
const scr=new THREE.Mesh(new THREE.PlaneGeometry(.085,.16),new THREE.MeshBasicMaterial({color:0x2fa36b}));scr.position.z=.008;phone.add(scr);
const table=box(.8,.8,1,0x6b4a22,1.25,.4,1.9);
const sheets=[...Array(8)].map((_,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.36),new THREE.MeshStandardMaterial({color:0xf4ecd6,side:2}));scene.add(m);return m});
const frameG=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.8,1.2,.03)),new THREE.LineBasicMaterial({color:0xd4a64a}));frameG.position.set(.35,1.95,2.15);scene.add(frameG);
const nodes=[0,1,2,3].map(i=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.05,12,10),new THREE.MeshBasicMaterial({color:0x2fa36b}));m.position.set(.35-.5+i*.333,1.95,2.15);scene.add(m);return m});
const trav=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),new THREE.MeshBasicMaterial({color:0xffcf8a}));scene.add(trav);
const emblem=new THREE.Mesh(new THREE.TorusKnotGeometry(.9,.1,200,16,2,3),mat(0xd4a64a,{metalness:.85,roughness:.25}));emblem.position.set(0,2.6,6);scene.add(emblem);

/* particle formations */
const N=520,F=[0,1,2,3,4,5,6].map(()=>new Float32Array(N*3));
const topAt=x=>{let b=H1[0],d=1e9;H1.forEach(h=>{const q=Math.abs(h.x-x);if(q<d){d=q;b=h}});return b.h};
for(let i=0;i<N;i++){const s=i/N,j=i*3,x=-14+28*s,r=k=>rnd(i*7+k);
  F[0].set([x,.05,-6],j);F[1].set([x,topAt(x)+.06,-6],j);
  F[2].set([-1.7+r(1)*1.1,.12+r(2)*.6,1.35+r(3)*.3],j);
  const an=s*6.283;F[3].set([.35+Math.cos(an)*.65,1.95+Math.sin(an)*.65,2.15],j);
  const p=s*6.4,hx=.78,hy=.5;let cx,cy;if(p<1.56*1){cx=-hx+p/1.56*1.56;cy=hy}else if(p<2.56){cx=hx;cy=hy-(p-1.56)}else if(p<4.12){cx=hx-(p-2.56);cy=-hy}else{cx=-hx;cy=-hy+(p-4.12)};
  F[4].set([.35+cx,1.95+cy,2.15],j);
  const q=i%13,a=H2[q],b=H2[q+1],u=r(4);F[5].set([lerp(a.x,b.x,u),lerp(a.h,b.h,u)+Math.sin(Math.PI*u)*3+r(5),22-r(6)*4],j);
  const k=s*6.283,c=(2+Math.cos(3*k))*.4;F[6].set([c*Math.cos(2*k)*1.1,2.6+c*Math.sin(2*k)*1.1,6+Math.sin(3*k)*.45],j);}
const stops=[[0,0],[3,0],[7,1],[10.5,1],[14,2],[16,2],[19.5,3],[29,3],[33,4],[43,4],[47,5],[50,5],[54,6],[60,6]];
const inst=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({}),N);scene.add(inst);
const dum=new THREE.Object3D(),cG=new THREE.Color(0xe9b84f),cE=new THREE.Color(0x2fa36b),cD=new THREE.Color(0x14624a),cW=new THREE.Color(0xffcf8a),cc=new THREE.Color();
for(let i=0;i<N;i++)inst.setColorAt(i,cG);

/* camera rail (keys every 7.5 s) */
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const rail=new THREE.CatmullRomCurve3([V(0,6,14),V(0,3.5,9),V(1.4,1.5,4.6),V(-1.3,1.7,3.9),V(.35,1.9,4.4),V(2.6,1.7,4.2),V(0,1.3,-.3),V(0,1.8,3.5),V(0,2.6,12)],false,'centripetal');
const aim=new THREE.CatmullRomCurve3([V(0,0,0),V(0,.8,0),V(.2,1.2,1.8),V(.35,1.7,2.15),V(.35,1.9,2.15),V(1.1,1.2,1.9),V(0,1.3,3),V(0,2.4,6),V(0,2.6,6)],false,'centripetal');
const P=V(0,0,0),Lk=V(0,0,0);
function resize(){const w=fr.clientWidth,h=fr.clientHeight;R.setSize(w,h,false);R.domElement.style.width='100%';R.domElement.style.height='100%'}
addEventListener('resize',resize);resize();

/* kinetic type */
const L=[
 {s:'A plan begins.',a:4.5,b:11.5,sz:'8cqw',y:'40%'},
 {s:'Save with purpose.',a:19.5,b:28,sz:'6.6cqw',y:'84%'},
 {s:'Reviewed with care.',a:34.5,b:44,sz:'6.2cqw',y:'84%',au:'care.'},
 {s:'Micro-SACCO',a:53,b:99,sz:'9.5cqw',y:'76%'},
 {s:'Grow together.',a:55.5,b:99,sz:'4.8cqw',y:'90%',sf:1}];
L.forEach((w,k)=>{const e=document.createElement('div');e.className='ln'+(w.sf?' sf':'');e.style.top=w.y;e.style.fontSize=w.sz;w.el=e;
  const gs=w.au?w.s.indexOf(w.au):1e9;w.L=[...w.s].map((c,i)=>{const s=document.createElement('span');s.className='l'+(i>=gs?' au':'');s.textContent=c===' '?'\u00a0':c;e.appendChild(s);return s});
  fr.insertBefore(e,$('#cap'))});
function type(t){L.forEach((w,k)=>w.L.forEach((el,i)=>{const lt=t-w.a,pi=eo(clamp((lt-i*.045)/1.2)),po=ei(clamp((t-(w.b-.8)-i*.02)/.8));
  const r1=rnd(i+k*30),r2=rnd(i+k*30+9);
  el.style.transform=`translate(${(r1-.5)*40*(1-pi)}cqw,${(r2-.3)*22*(1-pi)-3*po}cqw) rotate(${(r2-.5)*120*(1-pi)}deg) scale(${.6+.4*pi})`;
  el.style.opacity=clamp(pi*2.5)*(1-po);el.style.filter=po>0?`blur(${po*6}px)`:'none'}))}

/* voiceover captions */
const VO=[[1,'Before the day begins, there is a plan. A shop to open. A family to support. A future worth building, one thoughtful step at a time.'],
[16,'With Micro-SACCO, members can keep an eye on their savings and manage everyday account needs with a little more clarity.'],
[31,'When a bigger goal needs support, members can submit a loan application for the SACCO to review. Clear steps. Careful decisions. People at the center.'],
[46,'Because progress is built together: with patience, good planning, and a community that looks out for one another. Micro-SACCO. Grow together.']];
let voice=false,blk=-1;
function say(i){speechSynthesis.cancel();if(voice&&playing&&i>=0){const u=new SpeechSynthesisUtterance(VO[i][1]);u.rate=.92;speechSynthesis.speak(u)}}

/* frame */
function frame(t){
  const u=clamp(t/D*(.98)+.01,0,.999);rail.getPoint(u,P);aim.getPoint(u,Lk);
  cam.position.set(P.x+Math.sin(t*1.9)*.02,P.y+Math.cos(t*1.5)*.02,P.z);cam.up.set(Math.sin(.05*Math.sin(t*.3)),1,0);cam.lookAt(Lk);
  sun.intensity=lerp(2.4,1.1,sm(t/18));sun.color.setHSL(.09,.8,lerp(.7,.85,sm(t/18)));

  hs.length=0;H1.forEach((h,i)=>{h.m.scale.y=Math.max(.001,eo(clamp((t-6.2-i*.08)/1.4)))});
  crates.forEach((c,i)=>c.scale.setScalar(Math.max(.001,eo(clamp((t-13.4-i*.2)/1.2)))));
  phone.scale.setScalar(Math.max(.001,eo(clamp((t-12)/1.5))));
  frameG.scale.setScalar(Math.max(.001,eo(clamp((t-16.5)/2)))*(1-sm((t-44)/1.5)));
  nodes.forEach(n=>n.scale.setScalar(frameG.scale.x*win(t,34,35,43,44)));
  const tp=sm((t-35.5)/4.5);trav.position.set(lerp(nodes[0].position.x,nodes[2].position.x,tp),1.95,2.15);trav.scale.setScalar(win(t,35,36,43,44));
  staff.scale.setScalar(Math.max(.001,eo(clamp((t-29.5)/1.5))));table.scale.setScalar(staff.scale.x);
  sheets.forEach((m,i)=>{const e=sm((t-31-i*.4)/2.2),v=clamp((t-30.5)/1);m.scale.setScalar(Math.max(.001,v));
    m.position.set(lerp(-1+rnd(i)*3,1.25,e),lerp(1+rnd(i+9)*1.2,.83+i*.012,e),lerp(.8+rnd(i+3)*2,1.9,e));
    m.rotation.set(lerp(rnd(i+5)*3,-Math.PI/2,e),lerp(rnd(i+6)*6,0,e),lerp(rnd(i+7)*3,0,e))});
  emblem.scale.setScalar(Math.max(.001,eo(clamp((t-51.5)/3))));emblem.rotation.y=t*.4;emblem.rotation.x=t*.2;

  let k=0;while(k<stops.length-2&&t>stops[k+1][0])k++;
  const [t0,f0]=stops[k],[t1,f1]=stops[k+1],A=F[f0],B=F[f1],raw=(t-t0)/(t1-t0),mv=f0!==f1;
  const prog=.72*sm((t-20)/6),sc=.05*clamp(t/1.5);
  for(let i=0;i<N;i++){const e=mv?sm(raw*1.5-rnd(i)*.5):0,b=mv?Math.sin(Math.PI*e):0,j=i*3;
    dum.position.set(lerp(A[j],B[j],e)+Math.sin(t*1.7+i)*.025+b*Math.sin(i*3.1+t*3)*.6,lerp(A[j+1],B[j+1],e)+Math.cos(t*1.3+i*2)*.025+b*Math.cos(i*2.3+t*2)*.6,lerp(A[j+2],B[j+2],e)+Math.sin(t*1.1+i*.7)*.025+b*Math.sin(i*1.7)*.6);
    dum.rotation.set(t+i,t*.7+i,0);dum.scale.setScalar(sc*(1+.7*b)*(f1===6&&raw>.5?1.2:1));dum.updateMatrix();inst.setMatrixAt(i,dum.matrix);
    const ring=t>19&&t<34&&(f1===3||f0===3||f1===4||f0===4);
    cc.copy(ring?(i/N<prog?cG:cD):i%7===0?cW:i%3===0?cE:cG);inst.setColorAt(i,cc)}
  inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;
  R.render(scene,cam);

  const dn=sm(t/16);fr.style.setProperty('--g1',`rgb(${lerp(120,16,dn)|0},${lerp(86,74,dn)|0},${lerp(42,54,dn)|0})`);
  $('#end').style.opacity=.62*sm((t-52.5)/2.5);
  $('#veil').style.opacity=Math.max(1-sm(t/.8),sm((t-59.4)/.6));
  $('#chip').style.opacity=sm((t-40)/.6)*(1-sm((t-44)/1));
  type(t);
  const bi=VO.reduce((a,v,i)=>t>=v[0]?i:a,-1);
  if(bi!==blk){blk=bi;say(bi)}
  const cp=bi>=0&&t<VO[bi][0]+12.8?bi:-1;$('#cap').textContent=cp>=0?VO[cp][1]:'';$('#cap').style.opacity=cp>=0?.9:0;
  $('#fill').style.width=(t/D*100)+'%';const s=Math.floor(t);$('#tc').textContent=`${s>=60?1:0}:${String(s%60).padStart(2,'0')} / 1:00`;$('#bar').setAttribute('aria-valuenow',s);
}

/* transport */
let t=0,playing=true,last=performance.now();
if(matchMedia('(prefers-reduced-motion: reduce)').matches){playing=false;t=57}
const setPlay=p=>{playing=p;$('#pp').textContent=p?'Pause':'Play';if(!p)speechSynthesis.cancel();else say(blk)};setPlay(playing);
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(playing){t+=dt;if(t>=D){t-=D;blk=-1}}frame(t);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
$('#pp').onclick=()=>setPlay(!playing);
$('#rp').onclick=()=>{t=0;blk=-1;setPlay(true)};
$('#vo').onclick=()=>{voice=!voice;$('#vo').textContent='Voiceover: '+(voice?'on':'off');say(voice?blk:-1)};
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();setPlay(!playing)}});
const bar=$('#bar');let drag=false;const seek=e=>{const r=bar.getBoundingClientRect();t=clamp((e.clientX-r.left)/r.width)*(D-.01);blk=-1};
bar.addEventListener('pointerdown',e=>{drag=true;bar.setPointerCapture(e.pointerId);seek(e)});bar.addEventListener('pointermove',e=>{if(drag)seek(e)});bar.addEventListener('pointerup',()=>drag=false);
