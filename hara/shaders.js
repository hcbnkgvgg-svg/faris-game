// كل الشيدرات
window.HARA_GL = (() => {
const H = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArray;
uniform vec3 uEye, uSun, uSunCol, uZen, uHor, uGrd, uFog, uLampCol; uniform float uWet, uTime, uNight, uFogD; uniform vec2 uBk;
`;
const SKY = `
vec3 skyc(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(h,.42)); float s=max(dot(d,uSun),0.); c+=uSunCol*(.035*pow(s,6.)+.10*pow(s,48.))*(1.-uNight*.7); return mix(c,uGrd,smoothstep(0.,-.25,d.y)); }
vec3 fogit(vec3 c,vec3 p){ vec3 v=p-uEye; float d=length(v); vec3 r=v/max(d,1e-3); float f=1.-exp(-d*uFogD*exp(-max(p.y,0.)*.05)); float s=max(dot(r,uSun),0.); return mix(c,uFog+uSunCol*.10*pow(s,5.)*(1.-uNight),f); }`;
const LIT = `
uniform sampler2DShadow uShad; uniform mat4 uSVP; uniform float uSoft;
float shadow(vec3 p,vec3 n){ vec4 q=uSVP*vec4(p+n*.045+uSun*.02,1.); vec3 s=q.xyz*.5+.5; if(any(greaterThan(abs(q.xyz),vec3(1.)))) return 1.; float t=uSoft,r=0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) r+=texture(uShad,vec3(s.xy+vec2(i,j)*t,s.z)); return r/9.; }
float ggx(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=r*r,a2=a*a,nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.; float k=(r+1.)*(r+1.)*.125,nv=max(dot(n,v),.02),nl=max(dot(n,l),0.); return a2/(3.1416*d*d)*.25/((nv*(1.-k)+k)*(nl*(1.-k)+k))*nl; }
float fres(float c,float f0,float r){ return f0+(max(1.-r,f0)-f0)*pow(1.-c,5.); }`;

const worldVS = H + `
layout(location=0)in vec3 aP; layout(location=1)in vec4 aN; layout(location=2)in vec2 aU; layout(location=3)in vec4 aC; layout(location=4)in vec4 aB;
uniform mat4 uVP; out vec3 vP,vN,vC; out vec2 vU; out vec4 vB; flat out float vL,vF;
void main(){ vec3 p=aP; float f=aC.a*255.; if(f<200.&&f>.5){ float w=f/100.; p+=vec3(sin(uTime*1.1+p.x*.55+p.y*.3),sin(uTime*1.7+p.z*.9)*.45,cos(uTime*.9+p.z*.5+p.y*.4))*.085*w+vec3(sin(uTime*4.3+dot(p,vec3(3.1,2.,2.7))))*.014*w; }
 vP=p; vN=aN.xyz; vL=floor(aN.w*127.+.5); vU=aU; vC=aC.rgb*1.3; vC*=vC; vF=f; vB=aB*aB; vB.yz*=.6; vB.w*=3.; gl_Position=uVP*vec4(p,1.); }`;
const worldFS = H + SKY + LIT + `
uniform sampler2DArray uAlb,uNrm; uniform sampler2D uNoise; uniform float uRefl; in vec3 vP,vN,vC; in vec2 vU; in vec4 vB; flat in float vL,vF; out vec4 o;
void main(){ if(uRefl>.5&&vP.y<-.01) discard; vec3 V=normalize(uEye-vP); float dist=length(uEye-vP);
 vec4 al=texture(uAlb,vec3(vU,vL)); vec3 nm=texture(uNrm,vec3(vU,vL)).xyz; vec3 N=normalize(vN); if(!gl_FrontFacing&&vL>4.5&&uRefl<.5||(uRefl>.5&&gl_FrontFacing&&vL>4.5&&vL!=7.&&vL!=8.&&vL!=6.)) { if(vL==5.||vL==9.) N=-N; }
 if(vL==9.&&dot(N,V)<0.) N=-N;
 vec3 Ng=N; vec3 px=dFdx(vP),py=dFdy(vP); vec2 ux=dFdx(vU),uy=dFdy(vU); vec3 a=cross(py,N),b=cross(N,px); vec3 T=a*ux.x+b*uy.x,B=a*ux.y+b*uy.y; float mx=max(dot(T,T),dot(B,B));
 if(mx>0.&&vL!=9.){ float k=inversesqrt(mx); vec2 t=(nm.xy*2.-1.); N=normalize(T*k*t.x-B*k*t.y+N*sqrt(max(.05,1.-dot(t,t)))); }
 float r=clamp(nm.z,.08,1.); vec3 c=al.rgb*vC; float hole=(vL==3.&&nm.z<.12)?1.:0.;
 if(vL<1.5){ float g=texture(uNoise,vP.xz*.11+vP.y*vec2(.07,.13)).r; float damp=smoothstep(.95,.0,vP.y-g*.9)*(.35+.4*uWet); c*=mix(vec3(1.),vec3(.52,.54,.42),damp*step(-.5,Ng.y)); c*=.86+.28*g; }
 float up=max(Ng.y,0.); if(vL!=9.&&vL!=5.){ c*=1.-.38*uWet*up; r=mix(r,r*.42,uWet*up*step(.5,up)); }
 float sh=uSunCol.g>.001?shadow(vP,Ng):0.; float nl=max(dot(N,uSun),0.);
 vec3 amb=mix(uGrd,mix(uHor,uZen,.55),N.y*.5+.5)*vB.x; vec3 bn=uSunCol*vec3(1.,.86,.68)*dot(vB.yz,uBk);
 vec3 lamp=uLampCol*vB.w; vec3 E=amb*1.05+bn+lamp+uSunCol*nl*sh*.3183+uZen*.02; vec3 col=c*E;
 if(vL==9.||vL==5.){ float bl=max(dot(-N,uSun),0.); col+=c*(vL==9.?vec3(1.1,1.25,.35):vec3(1.))*uSunCol*bl*sh*(vL==9.?.26:.14); }
 float f0=vL==8.?.45:.04,F=fres(max(dot(N,V),0.),f0,r); vec3 R=reflect(-V,N); vec3 sc=vL==8.?c*1.6:vec3(1.); float s=ggx(N,V,uSun,max(r,.16))*sh*(vL==9.?.35:1.);
 col+=uSunCol*s*(vL==8.?.6:.05)*sc; col+=(skyc(R)*vB.x*(.35+.65*smoothstep(-.1,.4,R.y))+lamp*.5)*F*sc*(1.-r*.6);
 if(hole>.5){ float k=fract(sin(dot(floor(vP.xz*.31+vP.y*.29),vec2(12.99,78.23)))*43758.5); col=vec3(.006)+uNight*step(.38,k)*vec3(1.9,.92,.32)*(.7+.6*k); }
 if(vF>250.) col=mix(vec3(.95,.75,.45)*(amb+uSunCol*.12*sh+.05),vec3(9.,4.6,1.5)*(.93+.07*sin(uTime*9.+vP.x*7.)),clamp(uLampCol.r*1.2,0.,1.));
 o=vec4(min(fogit(col,vP),vec3(40.)),1.); }`;

const floorVS = H + `
layout(location=0)in vec3 aP; layout(location=1)in vec3 aU; uniform mat4 uVP; out vec3 vP; out vec2 vU; flat out float vR; void main(){ vP=aP; vU=aU.xy; vR=aU.z; gl_Position=uVP*vec4(aP,1.); }`;
const floorFS = H + SKY + LIT + `
uniform sampler2D uDiff,uNH,uRgh,uNoise,uLM,uMir; uniform vec4 uLMr; uniform vec2 uRes; uniform float uPom,uMirOn; uniform vec4 uLp[6]; in vec3 vP; in vec2 vU; flat in float vR; out vec4 o;
void main(){ vec3 e=uEye-vP; float dist=length(e); vec3 V=e/dist; vec3 T=vR>.5?vec3(0,0,1):vec3(1,0,0), B=vR>.5?vec3(1,0,0):vec3(0,0,-1);
 vec2 gx=dFdx(vU),gy=dFdy(vU),uv=vU; float hs=.0145*(1.-smoothstep(5.,11.,dist))*uPom; float ssh=1.,h; vec3 tv=vec3(dot(V,T),-dot(V,B),V.y);
 if(hs>.0004){ float n=mix(30.,12.,tv.z); vec2 st=-tv.xy/max(tv.z,.16)*hs/n; float d=0.,dd=1./n,s=1.-textureGrad(uNH,uv,gx,gy).b,ps=s; for(int i=0;i<30;i++){ if(d>=s) break; uv+=st; d+=dd; ps=s; s=1.-textureGrad(uNH,uv,gx,gy).b; } float a=d-s,b=ps-(d-dd); uv-=st*clamp(a/max(a+b,1e-4),0.,1.);
  h=textureGrad(uNH,uv,gx,gy).b; if(uSun.y>.05){ vec2 ls=vec2(dot(uSun,T),-dot(uSun,B))/uSun.y*hs; float m=0.; for(int i=1;i<=7;i++){ float t=float(i)/7.*.55; m=max(m,textureGrad(uNH,uv+ls*t,gx,gy).b-h-t); } ssh=1.-smoothstep(.01,.13,m)*(1.-smoothstep(4.,9.,dist)); } }
 vec4 nh=textureGrad(uNH,uv,gx,gy); h=nh.b; vec3 c=textureGrad(uDiff,uv,gx,gy).rgb; float r=textureGrad(uRgh,uv,gx,gy).r; float joint=smoothstep(.8,.97,r);
 vec2 t=nh.rg*2.-1.; vec3 N=normalize(T*t.x+B*t.y+vec3(0,1,0)*sqrt(max(.05,1.-dot(t,t))));
 vec4 n1=texture(uNoise,vP.xz/27.+.31),n2=texture(uNoise,vP.zx/7.3); c*=.86+.3*n2.r; c=mix(c,c*vec3(.9,1.02,.86),n1.g*.5);
 float lv=smoothstep(.47,.72,n1.r*.78+n2.r*.22)*uWet; float w=smoothstep(-.05,.13,lv*1.22-.06-h*.86)*step(.004,lv); float dmp=uWet*(.72+.28*lv);
 c*=mix(1.,.62,dmp); c=mix(c,c*vec3(.62,.66,.68),w); float rr=mix(r,mix(r*.46,.8,joint*.75),dmp); rr=mix(rr,.035,w);
 vec2 rp=(texture(uNoise,vP.xz*.55+uTime*vec2(.013,.009)).rg-texture(uNoise,vP.xz*.5-uTime*vec2(.011,.012)).gr); N=normalize(mix(N,vec3(rp.x*.022,1.,rp.y*.022),w));
 vec4 lm=texture(uLM,(vP.xz-uLMr.xy)*uLMr.zw); lm*=lm; lm.yz*=.6; lm.w*=3.; float cav=mix(.55,1.,smoothstep(.05,.6,h))*mix(1.,.8,joint);
 float sh=uSunCol.g>.001?shadow(vP,vec3(0,1,0))*ssh:0.; float nl=max(dot(N,uSun),0.);
 vec3 amb=mix(uHor,uZen,.6)*lm.x*cav, bn=uSunCol*vec3(1.,.86,.68)*dot(lm.yz,uBk)*cav; vec3 lamp=uLampCol*lm.w*cav;
 vec3 col=c*(amb*1.05+bn+lamp+uSunCol*nl*sh*.3183+uZen*.02);
 float nv=max(dot(N,V),0.),F=fres(nv,.03,min(rr,.93)); float s=ggx(N,V,uSun,max(rr,.09)); col+=uSunCol*min(s,30.)*sh*.045;
 vec3 lsp=vec3(0.); if(uLampCol.r>.01) for(int i=0;i<6;i++){ vec3 l=uLp[i].xyz-vP; float d2=dot(l,l); l*=inversesqrt(d2); lsp+=vec3(ggx(N,V,l,max(rr,.12)))*uLp[i].w/(d2+.4); } col+=uLampCol*min(lsp,vec3(12.))*.10*min(1.,lm.w*4.);
 vec3 rc; if(uMirOn>.5){ vec2 su=gl_FragCoord.xy/uRes; vec3 f=normalize(vec3(-V.x,0.,-V.z)); vec2 q=vec2(dot(N.xz,vec2(-f.z,f.x)),dot(N.xz,f.xz)); su+=q*vec2(.10,.16)*mix(1.,.6,w)/(1.+dist*.08); rc=textureLod(uMir,su,clamp(rr*7.5,0.,5.5)).rgb; } else rc=skyc(reflect(-V,N))*(lm.x*.9+.06);
 col+=rc*F*mix(cav,1.,w)*mix(1.-rr*.55,1.,w);
 o=vec4(min(fogit(col,vP),vec3(40.)),1.); }`;

const waterVS = H + `layout(location=0)in vec3 aP; uniform mat4 uVP; out vec3 vP; void main(){ vP=aP; gl_Position=uVP*vec4(aP,1.); }`;
const waterFS = H + SKY + LIT + `
uniform sampler2D uNoise,uMir; uniform mat4 uVP; uniform float uMirOn; in vec3 vP; out vec4 o;
float hgt(vec2 p){ float r=length(p),a=0.; a+=sin(r*26.-uTime*7.)*.35*exp(-abs(r-1.15)*1.6); for(int i=0;i<8;i++){ float k=float(i)*.7854+.3927; float d=length(p-vec2(sin(k),cos(k))*1.55); a+=sin(d*34.-uTime*9.+k)*.4*exp(-d*3.2); } return a+(texture(uNoise,p*.35+uTime*.02).r-texture(uNoise,p*.31-uTime*.017).g)*1.6; }
void main(){ vec2 p=vP.xz; float e=.02; float h0=hgt(p); vec3 N=normalize(vec3(h0-hgt(p+vec2(e,0)),e*22.,h0-hgt(p+vec2(0,e)))); vec3 V=normalize(uEye-vP),R=reflect(-V,N); R.y=abs(R.y); float F=fres(max(dot(N,V),0.),.02,.0);
 vec3 Q=vP+R*9.; vec4 q=uVP*vec4(Q.x,-Q.y,Q.z,1.); vec2 u=q.xy/q.w*.5+.5; vec3 rc=skyc(R); if(uMirOn>.5&&q.w>0.){ vec2 b=smoothstep(vec2(0.),vec2(.06),u)*smoothstep(vec2(1.),vec2(.94),u); rc=mix(rc,textureLod(uMir,u,1.2).rgb,b.x*b.y); }
 float sh=uSunCol.g>.001?shadow(vP,vec3(0,1,0)):0.; vec3 deep=vec3(.012,.085,.10)*(mix(uHor,uZen,.6)*1.6+uSunCol*sh*.35+uLampCol*.12); deep*=.8+.5*h0*.4;
 vec3 c=mix(deep,rc,F)+uSunCol*min(ggx(N,V,uSun,.09),40.)*sh*.03; o=vec4(min(c,vec3(40.)),1.); }`;

const dropVS = H + `layout(location=0)in vec4 aR; uniform mat4 uVP; uniform float uPx; out float vA; 
void main(){ float k=aR.x,a=aR.y*6.2832,t=fract(aR.z+uTime*(.9+.25*aR.w)); vec3 p; float sz=1.;
 if(k<.34){ float i=floor(aR.y*8.); a=i*.7854+.3927; float u=t; float rr=mix(2.3,1.45,u)+ (aR.w-.5)*.05; p=vec3(sin(a)*rr,.86+u*2.6*.62-u*u*1.75,cos(a)*rr)+(vec3(aR.w,aR.z,fract(aR.w*7.3))-.5)*.05*(.4+u); }
 else if(k<.52){ float u=t; float r=u*.34*(.5+aR.w*.6); p=vec3(sin(a)*r,2.7+u*2.5*(.75+.3*aR.w)-u*u*2.85,cos(a)*r); }
 else if(k<.74){ float u=t; float r=.57+u*.10+aR.w*.02; p=vec3(sin(a)*r,2.38-u*u*.74,cos(a)*r); sz=.8; }
 else { float u=t; float r=1.14+u*.16+aR.w*.02; p=vec3(sin(a)*r,1.67-u*u*.95,cos(a)*r); sz=.85; }
 vec4 q=uVP*vec4(p,1.); gl_Position=q; gl_PointSize=clamp(uPx*.021*sz*(.6+.8*aR.w)/q.w,1.,26.); vA=(k<.52?.55:.42)*smoothstep(0.,.08,t)*clamp(uPx*.021/q.w,.15,1.); }`;
const dropFS = H + `in float vA; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; vec3 c=mix(uHor,uZen,.4)*.95+uSunCol*.16+uLampCol*.22; c*=.7+.9*smoothstep(.5,.0,length(p-vec2(-.3,-.35))); o=vec4(c,1.)*vA*(1.-d*d); }`;

const skyVS = H + `out vec2 vX; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vX=p; gl_Position=vec4(p,.99999,1.); }`;
const skyFS = H + SKY + `in vec2 vX; uniform mat4 uIVP; uniform sampler2D uNoise; out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec4 a=uIVP*vec4(vX,1.,1.); vec3 d=normalize(a.xyz/a.w-uEye); vec3 c=skyc(d); float s=max(dot(d,uSun),0.);
 if(d.y>.0){ vec2 p=d.xz/(d.y+.16); vec2 w=uTime*vec2(.0011,.0006); float n=texture(uNoise,p*.045+w).r*.6+texture(uNoise,p*.13+w*1.7).g*.27+texture(uNoise,p*.41+w*2.).r*.13; float m=texture(uNoise,p*.045+w+uSun.xz*.012).r*.6+texture(uNoise,p*.13+w*1.7+uSun.xz*.02).g*.27+.065; float cl=smoothstep(.5,.78,n)*smoothstep(.0,.16,d.y); float lit=clamp(.55+(n-m)*3.2,0.,1.);
  vec3 cc=mix(uZen*.8+uHor*.35,uSunCol*.23+uHor*.55,lit)+uSunCol*.28*pow(s,14.)*(1.-cl); c=mix(c,cc*mix(1.,.55,uNight),cl*.82);
  if(uNight>.5){ vec2 g=d.xz/(1.+d.y)*300.; vec2 i=floor(g); float r=h21(i); float st=smoothstep(.982,1.,r)*smoothstep(.45,.0,length(fract(g)-.5-.25*(vec2(h21(i+3.),h21(i+7.))-.5))); c+=vec3(.8,.9,1.2)*st*1.5*(1.-cl)*(.75+.25*sin(uTime*2.+r*900.))*smoothstep(.02,.25,d.y); } }
 float disk=mix(.99962,.99955,uNight); float dk=smoothstep(disk,disk+.00013,dot(d,uSun)); c+=dk*(uNight>.5?vec3(2.6,2.7,2.9)*(.75+.5*texture(uNoise,(d.xy-uSun.xy)*9.).r):uSunCol*7.);
 float az=atan(d.x,d.z); float mt=.035+.055*texture(uNoise,vec2(az*.32,.3)).r+.02*texture(uNoise,vec2(az*1.1,.7)).g; if(d.y<mt&&d.y>-.02) c=mix(c,mix(uFog,uZen*.5+uHor*.35,.45),.8*smoothstep(mt,mt-.004,d.y));
 o=vec4(min(c,vec3(40.)),1.); }`;
const shVS = `#version 300 es
layout(location=0)in vec3 aP; uniform mat4 uVP; void main(){ gl_Position=uVP*vec4(aP,1.); }`;
const bxVS = `#version 300 es
layout(location=0)in vec3 aP; uniform mat4 uVP; uniform vec3 uLo,uHi; void main(){ gl_Position=uVP*vec4(mix(uLo,uHi,aP),1.); }`;
const shFS = `#version 300 es
precision mediump float; void main(){}`;
const PV = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const PF = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uA,uB; uniform vec2 uT; uniform float uX,uE,uTime,uNight;
`;
const down = PF + `void main(){ vec3 c=texture(uA,u).rgb*4.; c+=texture(uA,u+uT*vec2(1,1)).rgb+texture(uA,u+uT*vec2(-1,1)).rgb+texture(uA,u+uT*vec2(1,-1)).rgb+texture(uA,u+uT*vec2(-1,-1)).rgb; c/=8.; if(uX>0.){ c*=uE; float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uX,uX+1.4,l); c=min(c,vec3(14.)); } o=vec4(c,1.); }`;
const upf = PF + `void main(){ vec2 t=uT; vec3 c=texture(uA,u).rgb*4.; c+=2.*(texture(uA,u+vec2(t.x,0)).rgb+texture(uA,u-vec2(t.x,0)).rgb+texture(uA,u+vec2(0,t.y)).rgb+texture(uA,u-vec2(0,t.y)).rgb); c+=texture(uA,u+t).rgb+texture(uA,u-t).rgb+texture(uA,u+vec2(t.x,-t.y)).rgb+texture(uA,u+vec2(-t.x,t.y)).rgb; o=vec4(c/16.*uX,1.); }`;
const final = PF + `
vec3 aces(vec3 v){ v=vec3(dot(v,vec3(.59719,.35458,.04823)),dot(v,vec3(.07600,.90834,.01566)),dot(v,vec3(.02840,.13383,.83777))); vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; v=a/b; return clamp(vec3(dot(v,vec3(1.60475,-.53108,-.07367)),dot(v,vec3(-.10208,1.10813,-.00605)),dot(v,vec3(-.00327,-.07276,1.07602))),0.,1.); }
void main(){ vec3 c=texture(uA,u).rgb*uE; vec3 n=(texture(uA,u+vec2(uT.x,0)).rgb+texture(uA,u-vec2(uT.x,0)).rgb+texture(uA,u+vec2(0,uT.y)).rgb+texture(uA,u-vec2(0,uT.y)).rgb)*.25*uE; vec3 k=c/(1.+c),kn=n/(1.+n); c*=clamp(1.+(dot(k-kn,vec3(.33)))*1.6,.8,1.25);
 c+=texture(uB,u).rgb*uX; c=aces(c*1.55); vec2 q=u-.5; c*=1.-dot(q,q)*.42; c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.07); c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.011; o=vec4(c,1.); }`;
return { worldVS, worldFS, floorVS, floorFS, waterVS, waterFS, dropVS, dropFS, skyVS, skyFS, bxVS, shVS, shFS, PV, down, up: upf, final };
})();
