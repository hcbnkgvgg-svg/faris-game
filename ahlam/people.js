/* الناس: ٣٥ شخصية من ملفات اللاعب، بهيكل عظمي مولّد وحركات محسوبة بالكود */
const makePeople=(gl,prog,WARP,FOG,mul,trs,I,nm)=>{
const {sin,cos,abs,PI,max,min,hypot}=Math,N=26;
const SK=`layout(location=0)in vec4 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in vec4 b;uniform mat4 B[${N}];uniform mat4 LVP;
uniform float U;mat4 sk(){float w=b.z/255.;return B[int(b.x)]*w+B[int(b.y)]*(1.-w);}`;
const P=prog(SK+`uniform mat4 VP;uniform vec3 O,dim;${WARP}out vec3 vW,vN,vP;out vec2 vU;out vec4 vS;flat out float vK;void main(){mat4 m=sk();vec3 w=(m*vec4(p.xyz*U,1.)).xyz;vN=mat3(m)*n;vW=w;vU=uv/8000.;vK=p.w;vP=(w+O)/dim;vS=LVP*vec4(w+normalize(vN)*.03,1.);gl_Position=VP*vec4(warp(w),1.);}`,
`in vec3 vW,vN,vP;in vec2 vU;in vec4 vS;flat in float vK;uniform vec3 eye;uniform float inC,hit,tl,skin;uniform vec3 tint;uniform mediump sampler2DArray tx;uniform mediump sampler3D vol;uniform sampler2DShadow sh;${FOG}out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(eye-vW),c=texture(tx,vec3(vU,vK)).rgb;if(abs(vK-tl)<.5)c=tint*(.55+.9*dot(c,vec3(.33)));
vec3 l=inC>.5?texture(vol,vP).rgb:vec3(1,1,0);l.r=max(l.r,.28);float nl=max(dot(N,sunD),0.),s=l.g;
if(nl>0.){vec3 h=vS.xyz/vS.w*.5+.5;if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.&&h.z<1.){float e=.0005;s=(texture(sh,vec3(h.xy+e,h.z-.001))+texture(sh,vec3(h.xy-e,h.z-.001))+texture(sh,vec3(h.x+e,h.y-e,h.z-.001))+texture(sh,vec3(h.x-e,h.y+e,h.z-.001)))*.25;}}
vec3 L=ambC*(l.r*1.25)*mix(vec3(.62,.55,.58),vec3(1.1),N.y*.5+.5)+sunC*nl*s+sunC*.12*l.g+vec3(1.,.62,.3)*l.b;
vec3 r=c*L*1.15;float f=pow(1.-max(dot(N,V),0.),3.);r+=(fogC*.35+sunC*.12)*f*l.r;r=mix(r,vec3(1.8),hit);
float d=distance(vW,eye);r=mix(hs(r),fogC,1.-exp(-d*d*fogK*fogK));if(skin>.5){float w=max(0.,.35-abs(nl-.12));r+=c*vec3(.9,.25,.12)*w*.5*sunC;r+=sunC*pow(max(dot(N,normalize(V+sunD)),0.),34.)*.10;}o=vec4(tone(r),1.);}`);
const Q=prog(SK+`void main(){gl_Position=LVP*(sk()*vec4(p.xyz*.001,1.));}`,`out vec4 o;void main(){o=vec4(1);}`);
const NM={npc1:'أبو طاقية',npc2:'أبو قبوع',npc3:'أبو سديري',npc4:'أبو جاكيت',npc5:'العم متقاعد',npc6:'أم شال',npc7:'خالة الجري',npc8:'أم جينز',npc9:'رجل الأعمال',npc10:'أبو كرش',npc11:'كابتن بنطلون',npc12:'الدب الهارب',npc13:'أبو فيست',npc14:'أم قصّة',npc15:'المشبوه',npc16:'أبو كشتة',npc17:'أم بوت',npc18:'الشرطي صفّارة',npc19:'الرقيب صلعة',npc20:'العريفة',cit1:'المدير',cit2:'أبلة رياضيات',cit3:'أبو زحمة',cit4:'مندوب التأمين',cit5:'موظفة الموارد',cit6:'أبو بلوفر',cit7:'أم الواجبات',cit8:'المحاسب',cit9:'صاحبة الدوام',cit10:'جاركم',cit11:'الكاشير',cit12:'أبو قميص',cit13:'السكرتيرة',cit14:'المشرفة',ale:'أبو شورت'};
const C={ready:false,ch:[],hand:null,I(m){I=m}};let TX;
C.load=async(url,step)=>{
 const r=await fetch(url);if(!r.ok)throw Error('people '+r.status);const rd=r.body.getReader(),bits=[];let got=0;for(;;){const{done,value}=await rd.read();if(done)break;bits.push(value);got+=value.length;step(min(got/6436131,1))}
 const J=JSON.parse(await new Blob(bits).text());bits.length=0;
 const raw=await new Response(new Blob([Uint8Array.from(atob(J.b64),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(raw,0,J.nv*20),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(raw,J.nv*20,J.ni*2),gl.STATIC_DRAW);
 gl.activeTexture(gl.TEXTURE1);TX=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,TX);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,8,gl.SRGB8_ALPHA8,384,384,J.tex.length);
 for(let i=0;i<J.tex.length;i++){const b=await createImageBitmap(await(await new Response(Uint8Array.from(atob(J.tex[i]),c=>c.charCodeAt(0)))).blob(),{colorSpaceConversion:'none'});gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,TX);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,384,384,1,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close();J.tex[i]=0}
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,TX);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.activeTexture(gl.TEXTURE0);
 for(const c of J.chars){c.va=gl.createVertexArray();gl.bindVertexArray(c.va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const o=c.v*20,a=(i,n,t,z,f)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,z,20,o+f)};a(0,4,gl.SHORT,false,0);a(1,3,gl.BYTE,true,8);a(2,2,gl.SHORT,false,12);a(3,4,gl.UNSIGNED_BYTE,false,16);c.nm=NM[c.id]||'واحد من الناس';if(c.id=='hand')C.hand=c;else C.ch.push(c)}
 {const M=J.arms,fr=new Int16Array(await new Response(new Blob([Uint8Array.from(atob(M.b64),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());M.b64=0;M.fr=fr;for(const c of M.parts){c.va=gl.createVertexArray();gl.bindVertexArray(c.va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const o=c.v*20,a=(i,n,t,z,f)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,z,20,o+f)};a(0,4,gl.SHORT,false,0);a(1,3,gl.BYTE,true,8);a(2,2,gl.SHORT,false,12);a(3,4,gl.UNSIGNED_BYTE,false,16)}C.arms=M}
 gl.bindVertexArray(null);C.ready=true};
C.id=k=>C.ch.findIndex(c=>c.id==k);
/* ===== الوضعيات =====  0 ارتفاع 1 ميل 2 لف 3 جنب 4 راس↕ 5 راس↔ 6 حجم الراس 7 الرقبة 8 عضد ي 11 ساعد ي 14 عضد ش 17 ساعد ش 20 فخذ 21 ركبة 22 فخذ 23 ركبة 24 فتحة */
const set=(p,...v)=>{for(let i=0;i<v.length;i++)p[i]=v[i]};
const arms=(p,a,b,c,d)=>{for(let i=0;i<3;i++){p[8+i]=a[i];p[11+i]=b[i];p[14+i]=c[i];p[17+i]=d[i]}};
const key=(K,p)=>{p-=Math.floor(p);const n=K.length;let i=0;while(i<n-1&&K[i+1][0]<=p)i++;const a=K[(i-1+n)%n],b=K[i],c=K[(i+1)%n],d=K[(i+2)%n],t1=i+1<n?c[0]:1,t=(p-b[0])/(t1-b[0]),t2=t*t,t3=t2*t;return .5*((2*b[1])+(-a[1]+c[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(-a[1]+3*b[1]-3*c[1]+d[1])*t3)*PI/180};
const RUN={h:[[0,36],[.14,20],[.35,-14],[.5,6],[.7,46],[.85,48]],k:[[0,16],[.13,40],[.35,16],[.5,78],[.62,106],[.8,64],[.92,22]],a:[[0,6],[.15,20],[.35,-30],[.5,-16],[.7,0],[.85,6]]},
 WALK={h:[[0,27],[.15,17],[.5,-12],[.62,0],[.8,28]],k:[[0,4],[.13,17],[.35,5],[.5,22],[.65,58],[.85,14]],a:[[0,2],[.1,-7],[.4,11],[.6,-20],[.8,1]]};
const legs=(p,f,K,m=1)=>{if(K==RUN){const q=f*2-Math.floor(f*2);p[0]=q>.7?.055*sin((q-.7)/.3*PI):0}p[20]=-key(K.h,f)*m;p[21]=key(K.k,f)*m;p[25]=-key(K.a,f)*m;p[22]=-key(K.h,f+.5)*m;p[23]=key(K.k,f+.5)*m;p[26]=-key(K.a,f+.5)*m};
/* ذراع الركض: الكوع مثني ٩٠ درجة ويتأرجح عكس الرجل */
const swing=(p,f,amp,el,out=.26)=>{const a=sin((f+.2)*2*PI)*amp,L=-a-.12,Q=a-.12;arms(p,[out,-cos(L),sin(L)],[-.12,-cos(L+el),sin(L+el)],[-out,-cos(Q),sin(Q)],[.12,-cos(Q+el),sin(Q+el)])};
const ST={
 run(p,f){legs(p,f,RUN);const s=sin((f+.2)*2*PI);p[27]=1;p[1]=.2;p[2]=s*.2;p[3]=sin(f*4*PI)*.02;p[4]=-.12;p[5]=-s*.16;swing(p,f,.85,1.6)},
 walk(p,f){legs(p,f,WALK);const s=sin((f+.2)*2*PI);p[1]=.04;p[2]=s*.1;p[3]=s*.03;p[5]=-s*.08;swing(p,f,.42,.35,.18)},
 zombie(p,f){legs(p,f,WALK);const s=sin(f*2*PI);p[1]=.16;p[3]=s*.12;p[4]=.12;p[5]=s*.2;arms(p,[.2,.02+s*.1,1],[.05,.1+s*.1,1],[-.2,.12-s*.1,1],[-.05,-.12-s*.1,1])},
 naruto(p,f){legs(p,f,RUN);p[27]=1;p[1]=.72;p[4]=-.62;arms(p,[.3,-.62,-.8],[.22,-.55,-.85],[-.3,-.62,-.8],[-.22,-.55,-.85])},
 panic(p,f){legs(p,f,RUN);p[27]=1;p[1]=.02;const a=sin(f*4*PI)*.32;p[5]=sin(f*2*PI)*.3;arms(p,[.55,.95,a],[.12,1,-a*.6],[-.55,.95,-a],[-.12,1,a*.6])},
 stomp(p,f){legs(p,f,WALK,1.15);const s=sin((f+.2)*2*PI);p[1]=.12;p[2]=s*.22;p[3]=s*.09;swing(p,f,.6,.7,.5)},
 robot(p,f,t){f=Math.floor(f*6)/6;legs(p,f,WALK,1.2);const k=Math.floor(t*4),a=k%2?1:-1;p[2]=a*.22;p[5]=[0,.7,0,-.7][k%4];p[3]=k%8==7?.35:0;arms(p,[1,.05,.1],[.15,a,.45],[-1,.05,.1],[-.15,-a,.45])},
 idle(p,f,t){const b=sin(t*2.2);p[1]=.05+b*.015;p[3]=sin(t*1.1)*.03;p[5]=sin(t*.9)*.2;p[20]=-.1;p[21]=.16;p[22]=.04;p[23]=.1;p[24]=.05;arms(p,[.24,-1,.1],[.1,-1,.38+b*.04],[-.24,-1,.1],[-.1,-1,.38+b*.04])},
 tee(p,f,t){p[0]=.1+sin(t*3)*.04;p[3]=sin(t*2)*.05;arms(p,[1,0,0],[1,0,0],[-1,0,0],[-1,0,0])}};
C.styles=Object.keys(ST);
const EX={
 fall(p,t){set(p,0,.35,sin(t*3)*.2,sin(t*2.3)*.3,-.5,sin(t*4)*.4);arms(p,[.8,.7,sin(t*9)*.6],[.5,.9,cos(t*9)*.7],[-.8,.7,cos(t*8.4)*.6],[-.5,.9,sin(t*8.4)*.7]);p[20]=sin(t*8)*.7-.35;p[22]=-sin(t*8)*.7-.35;p[21]=.8+cos(t*8)*.45;p[23]=.8-cos(t*8)*.45;p[25]=p[26]=.5;p[24]=.35},
 land(p){set(p,0,.75,.25,0,-.55,-.2);arms(p,[.55,-.6,.5],[.1,-1,.25],[-.7,.35,-.7],[-.6,.5,-.8]);p[20]=-1.75;p[21]=1.7;p[22]=-.35;p[23]=1.85;p[24]=.35;p[26]=.7;p[27]=1},
 emerge(p,t){set(p,0,sin(t*7)*.15,sin(t*5)*.25,sin(t*6)*.18,-.35,sin(t*9)*.4);arms(p,[.25,1,.2+sin(t*9)*.4],[.1,.7,.8],[-.25,1,.2-sin(t*9)*.4],[-.1,.7,.8]);p[20]=p[22]=-.1;p[21]=p[23]=.2},
 cling(p,t){set(p,0,.55,0,0,-1.05+sin(t*1.3)*.06,sin(t*.7)*.45);arms(p,[.55,-.9,.35],[-.1,-1,.35],[-.8,-.2,.6],[.1,.6,.9]);p[20]=-1.75;p[21]=2.05;p[22]=-1.6;p[23]=2;p[24]=.55},
 dance(p,t){const s=sin(t*8),c=cos(t*4);set(p,abs(s)*.05,.1,c*.5,s*.16,0,-c*.4);arms(p,[.6,.2+s*.8,.4],[.2,1,.3],[-.6,.2-s*.8,.4],[-.2,1,.3]);p[20]=-.2-max(0,s)*.7;p[22]=-.2-max(0,-s)*.7;p[21]=.3+max(0,s)*.9;p[23]=.3+max(0,-s)*.9;p[24]=.14;p[27]=1},
 slap(p,t,o){p[1]=-.1+o*.4;p[2]=.9-o*1.9;arms(p,[.6,-.4,-.4],[.4,.2,.7],[-.9,.35,-.7+o*1.7],[-.5+o*.9,.3,-.4+o*1.6]);p[4]=-.2},
 toss(p,t,o){p[1]=-.3+o*.3;arms(p,[.5,-.2,.8],[.2,.2,1],[-.5,1,-.5+o*.6],[-.2,1-o*.6,-.8+o*1.6])},
 bang(p,t,o){const k=o>.93?1:0;p[1]=-.04-k*.12;p[2]=-.25;p[4]=.05;arms(p,[.75,-.75,-.1],[-.55,-.35,.35],[-.3,.02+k*.5,1],[-.12,.05+k*1.1,1]);p[3]=.05},
 ride(p,t){set(p,0,.4,0,0,-.2,sin(t*3)*.2);arms(p,[.7,.7,.2],[.3,1,.1],[-.6,-.4,.5],[-.3,.1,1]);p[20]=-.9;p[21]=1;p[22]=-.5;p[23]=.9;p[24]=.2},
 scared(p,t){set(p,0,.12,0,sin(t*40)*.03,-.1,sin(t*2)*.5);arms(p,[.5,-.6,.5],[-.7,.9,.2],[-.5,-.6,.5],[.7,.9,.2]);p[20]=-.35;p[21]=.6;p[22]=-.35;p[23]=.6;p[24]=-.05;p[25]=p[26]=-.25;p[27]=1},
 ragdoll(p,t){EX.fall(p,t*.8);p[1]=-.5}};
const Z=28;C.set=(e,name,f,t,o)=>{const p=e.T||(e.T=new Float32Array(Z));p.fill(0);p[6]=1;if(ST[name])ST[name](p,f,t);else if(name=='slap'||name=='toss'||name=='bang'){(e.sv>.7?ST.run:ST.idle)(p,f,t);EX[name](p,t,o)}else EX[name](p,t,o);p[6]=e.hd||1};
C.blend=(e,k)=>{if(!e.P||e.mode=='m'){e.mode='p';e.P=null}if(!e.P){e.P=e.T.slice();return}for(let i=0;i<Z;i++)e.P[i]+=(e.T[i]-e.P[i])*k};
/* مسافة الخطوة الكاملة بالمتر، عشان القدم ما تتزحلق على الأرض */
C.stride=(n,v)=>n=='walk'||n=='zombie'||n=='robot'||n=='stomp'?1.5:1.35+v*.27;
/* ===== العظام ===== */
const arc=(a,x,y,z)=>{const l=hypot(x,y,z)||1;x/=l;y/=l;z/=l;const[c0,c1,c2]=a,vx=c1*z-c2*y,vy=c2*x-c0*z,vz=c0*y-c1*x,c=c0*x+c1*y+c2*z,k=c<-.999?0:1/(1+c),m=nm();m[0]=vx*vx*k+c;m[1]=vx*vy*k+vz;m[2]=vx*vz*k-vy;m[3]=0;m[4]=vx*vy*k-vz;m[5]=vy*vy*k+c;m[6]=vy*vz*k+vx;m[7]=0;m[8]=vx*vz*k+vy;m[9]=vy*vz*k-vx;m[10]=vz*vz*k+c;m[11]=0;m[12]=m[13]=m[14]=0;m[15]=1;return m};
const about=(M,j,R,ox=0,oy=0,oz=0)=>{const a=trs(M,j[0]+ox,j[1]+oy,j[2]+oz);return mul(mul(a,R),trs(I,-j[0],-j[1],-j[2]))};
const jobs=[],pool=[];C.begin=()=>{jobs.length=0};
/* root: مصفوفة الجسم، P: الوضعية، gz: قوة القلتشة */
C.add=(k,root,p,hit=0,gz=0,tint=null)=>{const c=C.ch[k];if(!c)return;const J=c.J,j=pool[jobs.length]||(pool[jobs.length]={B:new Float32Array(N*16)}),b=j.B;j.c=c;j.hit=hit;j.tint=tint;j.root=root;
 const g=()=>gz?(Math.random()-.5)*gz:0,put=(i,m)=>b.set(m,i*16),R=(x,y=0,z=0,s=1,q=s)=>trs(I,0,0,0,x,y,z,s,q,s);
 /* تثبيت القدم: ارفع أو نزّل الجسم لين تلمس القدم الواطية الأرض */
 const lt=J[7][1]-J[8][1],ls=J[8][1]-J[11][1],low=(h,k,a)=>{const s=-h+0,q=h+k;return lt*cos(h)+ls*cos(q)+max(0,sin(q+a))*.13+max(0,-sin(q+a))*.05},gy=p[27]>.02||p[20]||p[22]?max(low(p[20],p[21],p[25]),low(p[22],p[23],p[26]))-(lt+ls):0;
 const M0=trs(root,g()*.5,p[0]+gy+g()*.3,g()*.5),PV=about(M0,J[0],R(p[1]*.3,p[2]*.3,p[3]));put(0,PV);const CH=about(PV,J[1],R(p[1]*.7,p[2]*.7,p[3]*.5));put(1,CH);
 put(2,about(CH,J[2],R(p[4],p[5],0,p[6]*(1+g()),p[6]*(1+g())),0,p[7],0));
 for(const[s,o,i]of[[0,8,3],[1,14,5]]){const S=J[i],E=J[i+1],A=arc(c.ad[s],p[o]+g(),p[o+1]+g(),p[o+2]+g()),U=about(CH,S,A);put(i,U);const d=[E[0]-S[0],E[1]-S[1],E[2]-S[2]],ex=S[0]+A[0]*d[0]+A[4]*d[1]+A[8]*d[2],ey=S[1]+A[1]*d[0]+A[5]*d[1]+A[9]*d[2],ez=S[2]+A[2]*d[0]+A[6]*d[1]+A[10]*d[2];
  put(i+1,mul(mul(trs(CH,ex,ey,ez),arc(c.ad[s],p[o+3],p[o+4],p[o+5])),trs(I,-E[0],-E[1],-E[2])))}
 for(const[s,o,i]of[[1,20,7],[-1,22,9]]){const T=about(M0,J[i],R(p[o]+g(),0,s*p[24]));put(i,T);const K=about(T,J[i+1],R(p[o+1]));put(i+1,K);const F=i==7?11:12;put(F,about(K,J[F],R(p[s>0?25:26])))}
 j.pel=PV;jobs.push(j);return j};
const go=(p,j)=>{gl.uniformMatrix4fv(p.u['B[0]'],false,j.B);gl.bindVertexArray(j.c.va);gl.drawElements(gl.TRIANGLES,j.c.n,gl.UNSIGNED_SHORT,j.c.i*2)};
C.shadow=L=>{if(!jobs.length)return;gl.useProgram(Q.p);gl.uniformMatrix4fv(Q.u.LVP,false,L);for(const j of jobs)go(Q,j)};
C.draw=(env,L,city,on)=>{if(!jobs.length)return;let cur=TX;env(P);gl.uniformMatrix4fv(P.u.LVP,false,L);gl.uniform1i(P.u.sh,0);gl.uniform1i(P.u.tx,1);gl.uniform1i(P.u.vol,2);gl.uniform1f(P.u.inC,on?1:0);gl.uniform1f(P.u.U,.001);gl.uniform1f(P.u.skin,0);gl.uniform3fv(P.u.O,city.O);gl.uniform3fv(P.u.dim,city.dim||[1,1,1]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,TX);if(city.vt){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,city.vt)}gl.activeTexture(gl.TEXTURE0);
 for(const j of jobs){const tx=j.c.mon?MTX:TX;if(tx!=cur){cur=tx;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tx);gl.activeTexture(gl.TEXTURE0)}gl.uniform1f(P.u.hit,j.hit);gl.uniform1f(P.u.tl,j.tint?j.c.l:-9);gl.uniform3fv(P.u.tint,j.tint||[1,1,1]);go(P,j)}};
/* الذراعين: مجسم وحركات Drillimpact (CC0)، منعّمة وعليها كم ثوب ينثني معها */
const HB=new Float32Array(N*16),HB2=new Float32Array(N*16),T1=new Float32Array(50*12);let up=0;
C.handBegin=()=>{up=0};
const samp=(c,t,k)=>{const M=C.arms,[f0,n]=M.clips[c],x=max(0,min(n-1.001,t*30)),i=Math.floor(x),f=x-i,a=(f0+i)*600,b=a+600,F=M.fr;for(let j=0;j<600;j++){const v=F[a+j]*(1-f)+F[b+j]*f;T1[j]=k==null?v:T1[j]+(v-T1[j])*k}};
C.len=c=>(C.arms.clips[c][1]-1)/30;
C.armPose=(c0,t0,c1,t1,k,PR,PL)=>{if(k<1){samp(c0,t0);samp(c1,t1,k)}else samp(c1,t1);const m=nm();for(let j=0;j<50;j++){const o=j*12;for(let r_=0;r_<3;r_++){for(let c=0;c<3;c++)m[c*4+r_]=T1[o+r_*4+c]/26000;m[12+r_]=T1[o+r_*4+3]/8000}m[3]=m[7]=m[11]=0;m[15]=1;(j<25?HB:HB2).set(mul(j<25?PR:PL,m),(j%25)*16)}up=1;const[b,x,y,z]=C.arms.tip,q=HB,o=b*16;return trs(I,q[o]*x+q[o+4]*y+q[o+8]*z+q[o+12],q[o+1]*x+q[o+5]*y+q[o+9]*z+q[o+13],q[o+2]*x+q[o+6]*y+q[o+10]*z+q[o+14])};
C.cuff=()=>{const[b,x,y,z]=C.arms.cuff;return[HB,HB2].map((q,i)=>trs(q.subarray(b*16,b*16+16),i?-x:x,y+.043,z+.012))};
C.drawHand=(env,sun)=>{if(!up)return;env(P);const far=nm();far.fill(0);far[15]=1;far[12]=9;gl.uniformMatrix4fv(P.u.LVP,false,far);gl.uniform1i(P.u.sh,0);gl.uniform1i(P.u.tx,1);gl.uniform1i(P.u.vol,2);gl.uniform1f(P.u.inC,0);gl.uniform1f(P.u.wave,0);gl.uniform1f(P.u.bend,0);gl.uniform1f(P.u.hit,0);gl.uniform1f(P.u.tl,-9);gl.uniform1f(P.u.U,.00005);gl.uniform1f(P.u.skin,.4);gl.uniform3fv(P.u.sunC,sun);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,TX);gl.activeTexture(gl.TEXTURE0);C.arms.parts.forEach((c,i)=>{gl.bindVertexArray(c.va);gl.uniformMatrix4fv(P.u['B[0]'],false,i?HB2:HB);gl.drawElements(gl.TRIANGLES,c.n,gl.UNSIGNED_SHORT,c.i*2)})};
/* ===== حركات Universal Animation Library منقولة على هيكل كل شخصية ===== */
let MV=null;C.loadMoves=async url=>{const J=await(await fetch(url)).json();MV={w:J.w,c:J.clips,d:new Int16Array(Uint8Array.from(atob(J.b64),c=>c.charCodeAt(0)).buffer)};C.moves=J.clips};
const MT=new Float32Array(64);C.motion=(e,cl,t,loop,dT)=>{const[o,n,d]=MV.c[cl],w=MV.w,D=MV.d;let x=t/d;x=(loop?x-Math.floor(x):max(0,min(x,1)))*(n-1);const i=min(n-2,Math.floor(x)),f=x-i,a=(o+i)*w,b=a+w;for(let j=0;j<w;j++)MT[j]=(D[a+j]*(1-f)+D[b+j]*f)/10000;
 if(!e.V||e.mode!='m'){e.V=MT.slice(0,w);e.mb=1}else{if(e.mc!=cl)e.mb=0;const k=e.mb=min(1,e.mb+dT/.17),q=k*k;for(let j=0;j<w;j++)e.V[j]+=(MT[j]-e.V[j])*q}e.mc=cl;e.mode='m'};
const basis=(v,o)=>{let yx=v[o],yy=v[o+1],yz=v[o+2],l=hypot(yx,yy,yz)||1;yx/=l;yy/=l;yz/=l;let zx=v[o+3],zy=v[o+4],zz=v[o+5];const d=zx*yx+zy*yy+zz*yz;zx-=d*yx;zy-=d*yy;zz-=d*yz;l=hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;const m=nm();m[0]=yy*zz-yz*zy;m[1]=yz*zx-yx*zz;m[2]=yx*zy-yy*zx;m[3]=0;m[4]=yx;m[5]=yy;m[6]=yz;m[7]=0;m[8]=zx;m[9]=zy;m[10]=zz;m[11]=m[12]=m[13]=m[14]=0;m[15]=1;return m};
const ptm=(m,j)=>[m[0]*j[0]+m[4]*j[1]+m[8]*j[2]+m[12],m[1]*j[0]+m[5]*j[1]+m[9]*j[2]+m[13],m[2]*j[0]+m[6]*j[1]+m[10]*j[2]+m[14]],piv=(q,Rm,j)=>mul(mul(trs(I,q[0],q[1],q[2]),Rm),trs(I,-j[0],-j[1],-j[2])),dirn=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=hypot(x,y,z)||1;return[x/l,y/l,z/l]};
C.addMotion=(k,root,v,hit=0,gz=0,tint=null,hd=1)=>{const c=C.ch[k];if(!c)return;const J=c.J,j=pool[jobs.length]||(pool[jobs.length]={B:new Float32Array(N*16)}),b=j.B;j.c=c;j.hit=hit;j.tint=tint;j.root=root;const leg=J[0][1]-J[11][1],g=()=>gz?(Math.random()-.5)*gz:0,put=(i,m)=>b.set(mul(root,m),i*16);
 const P_=piv([J[0][0]+v[1]*leg+g()*.3,J[0][1]+v[0]*leg,J[0][2]+v[2]*leg+g()*.3],basis(v,3),J[0]);put(0,P_);const H_=piv(ptm(P_,J[1]),basis(v,9),J[1]);put(1,H_);put(2,piv(ptm(H_,J[2]),mul(basis(v,15),trs(I,0,0,0,0,0,0,hd*(1+g()))),J[2]));
 for(const[s,o,i]of[[0,21,3],[1,27,5]]){const U=piv(ptm(H_,J[i]),arc(c.ad[s],v[o]+g(),v[o+1]+g(),v[o+2]+g()),J[i]);put(i,U);put(i+1,piv(ptm(U,J[i+1]),arc(c.ad[s],v[o+3],v[o+4],v[o+5]),J[i+1]))}
 for(const[o,i,F]of[[33,7,11],[39,9,12]]){const T=piv(ptm(P_,J[i]),arc(dirn(J[i],J[i+1]),v[o]+g(),v[o+1],v[o+2]+g()),J[i]);put(i,T);const K=piv(ptm(T,J[i+1]),arc(dirn(J[i+1],J[F]),v[o+3],v[o+4],v[o+5]),J[i+1]);put(i+1,K);const f=F==11?45:48;put(F,piv(ptm(K,J[F]),arc([0,0,1],v[f],v[f+1],v[f+2]),J[F]))}
 j.pel=mul(root,P_);jobs.push(j);return j};
/* ===== حزم الشخصيات والوحوش (Quaternius و KayKit، CC0) بحركاتها الأصلية ===== */
C.mon=[];let MTX;const wait=()=>new Promise(r=>setTimeout(r,30));
C.loadPack=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const J=await r.json();await wait();
 const raw=await new Response(new Blob([Uint8Array.from(atob(J.b64),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();J.b64='';await wait();
 const A=new Int16Array(raw),n=J.nv,v=new Int16Array(n*10);for(let c=0;c<10;c++){let s=0,o=c*n;for(let i=0;i<n;i++){s=(s+A[o+i])<<16>>16;v[i*10+c]=s}}await wait();
 let o=n*10,s=0;const ix=new Uint16Array(J.ni);for(let i=0;i<J.ni;i++){s=(s+A[o+i])&65535;ix[i]=s}o+=J.ni;await wait();
 const fr=new Int16Array(J.nf);for(const[b,w,m]of J.bk)for(let c=0;c<w;c++){let q=0;for(let f=0;f<m;f++){q=(q+A[o+b+c*m+f])<<16>>16;fr[b+f*w+c]=q}}await wait();
 if(J.tex.length){MTX=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,MTX);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,7,gl.SRGB8_ALPHA8,384,384,J.tex.length);
  for(let i=0;i<J.tex.length;i++){const b=await createImageBitmap(new Blob([Uint8Array.from(atob(J.tex[i]),c=>c.charCodeAt(0))]),{colorSpaceConversion:'none'});gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,MTX);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,384,384,1,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close()}
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,MTX);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LOD,3);gl.activeTexture(gl.TEXTURE0);await wait()}
 const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);await wait();gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 for(const c of J.chars){c.va=gl.createVertexArray();gl.bindVertexArray(c.va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const q=c.v*20,a=(i,n,t,z,f)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,z,20,q+f)};a(0,4,gl.SHORT,false,0);a(1,3,gl.BYTE,true,8);a(2,2,gl.SHORT,false,12);a(3,4,gl.UNSIGNED_BYTE,false,16);c.fr=fr;c.mon=1;c.nm=MN(c.id);C.mon.push(c)}gl.bindVertexArray(null)};
const PRE={L:'كورة ',M:'روبوت '},NMS={Alien:'الفضائي',Birb:'الطير الزعلان',BlueDemon:'الوحش الأزرق',Bunny:'الأرنب المتوحش',Cactoro:'الصبّارة',Dino:'الديناصور',Fish:'السمكة',Frog:'الضفدع',Monkroose:'القرد',MushroomKing:'ملك الفطر',Ninja:'النينجا',Orc:'الغول',Orc_Skull:'الغول الجمجمة',Yeti:'رجل الثلج',Cat:'البس',Chicken:'الدجاجة',Dog:'الكلب',GreenBlob:'اللزقة',GreenSpikyBlob:'اللزقة أم شوك',Mushnub:'الفطر',Mushnub_Evolved:'الفطر المعصّب',Pigeon:'الحمامة',PinkBlob:'العلك',Wizard:'الساحر',Alpaking:'الجوزة الطيّارة',Alpaking_Evolved:'أم ثلاث عيون',Armabee:'النحلة',Armabee_Evolved:'النحلة المعصّبة',Dragon:'التنين الصغير',Dragon_Evolved:'التنين الأحمر',Ghost:'الجني',Ghost_Skull:'الجني الجمجمة',Glub:'الطرزان الطاير',Glub_Evolved:'أبو طابقين',Goleling:'الخفاش',Goleling_Evolved:'ملك الخفافيش',Hywirl:'الدخان',Squidle:'أبو قرون',Astronaut_BarbaraTheBee:'رائدة النحل',Astronaut_FernandoTheFlamingo:'رائد الفلامنجو',Astronaut_FinnTheFrog:'رائد الضفادع',Astronaut_RaeTheRedPanda:'رائد الباندا',Enemy_ExtraSmall:'فضائي نتفة',Enemy_Flying:'فضائي طيّار',Enemy_Large:'فضائي كبير',Enemy_Small:'فضائي صغير',Mech_BarbaraTheBee:'روبوت النحلة',Mech_FernandoTheFlamingo:'روبوت الفلامنجو',Mech_FinnTheFrog:'روبوت الضفدع',Mech_RaeTheRedPanda:'روبوت الباندا',Barbarian:'الهمجي',Knight:'الفارس',Mage:'المشعوذ',Rogue:'قاطعة الطريق',Rogue_Hooded:'اللص',Skeleton_Mage:'هيكل ساحر',Skeleton_Minion:'هيكل عظمي',Skeleton_Rogue:'هيكل حرامي',Skeleton_Warrior:'هيكل محارب',Cow:'البقرة أم بدلة',Pug:'الكلب أبو بدلة',Elf:'القزاز الأخضر',Goblin_Female:'الغولة',Goblin_Male:'الغول الصغير',Witch:'الساحرة',Zombie_Female:'الزومبية',Zombie_Male:'الزومبي',VikingHelmet:'أبو قرنين',Chef_Hat:'الشيف',Chef_Male:'مساعد الشيف',Chef_Female:'الشيفة',Knight_Male:'فارس الحديد',Knight_Golden_Male:'الفارس الذهبي',Knight_Golden_Female:'الفارسة الذهبية',Pirate_Male:'القرصان',Pirate_Female:'القرصانة',Worker_Male:'عامل البناء',Worker_Female:'المهندسة',Doctor_Male_Old:'الدكتور الشايب',Doctor_Male_Young:'الدكتور',Doctor_Female_Old:'الدكتورة الكبيرة',Doctor_Female_Young:'الدكتورة',Cowboy_Male:'راعي البقر',Cowboy_Hair:'الكاوبوي',Cowboy_Female:'راعية البقر',Suit_Male:'المدير الجديد',Suit_Female:'المديرة',OldClassy_Male:'الباشا',OldClassy_Female:'الهانم',Viking_Male:'الفايكنج',Viking_Female:'الفايكنجية',Kimono_Male:'لاعب الكاراتيه',Kimono_Female:'لاعبة الكاراتيه',Ninja_Male:'النينجا الأسود',Ninja_Male_Hair:'نينجا أبو شعر',Ninja_Female:'النينجا الخفية',Ninja_Sand:'نينجا الرمل',Ninja_Sand_Female:'نينجا الصحراء',Soldier_Male:'الجندي',Soldier_Female:'الجندية',BlueSoldier_Male:'جندي البحرية',BlueSoldier_Female:'جندية البحرية',Casual_Bald:'الأصلع',Casual_Male:'ولد الحارة',Casual2_Male:'ولد الجيران',Casual3_Male:'أبو فنيلة',Casual_Female:'بنت الحارة',Casual2_Female:'بنت الجيران',Casual3_Female:'أم فنيلة'};
NMS.Elf='أبو طرطور';NMS.Glub='أبو عرف';
const MN=id=>{const[c,...r_]=id.split('_'),n=r_.join('_');return(c=='L'?PRE.L:'')+(NMS[n]||'وحش غريب')};
/* عينة من حركة: مصفوفات كل المفاصل بين إطارين */
const msamp=(c,cl,t,loop,out,k)=>{const q=c.c[cl]||c.c.idle,n=q[1],d=q[2]||1;let x=t/d;x=loop?x-Math.floor(x):min(x,1);x*=n-1;const i=min(n-2,Math.floor(x)),f=x-i,w=c.j*12,a=c.f+(q[0]+i)*w,b=a+w,F=c.fr;for(let j=0;j<w;j++){const v=F[a+j]*(1-f)+F[b+j]*f;out[j]=k==null?v:out[j]+(v-out[j])*k}};
const T2=new Float32Array(26*12);C.mdur=(c,cl)=>(c.c[cl]||c.c.idle)[2]||1;
C.addMon=(k,root,s,hit=0,gz=0)=>{const c=C.mon[k];if(!c)return;const j=pool[jobs.length]||(pool[jobs.length]={B:new Float32Array(N*16)}),b=j.B;j.c=c;j.hit=hit;j.tint=null;j.root=root;j.pel=root;
 if(s.k<1){msamp(c,s.c0,s.t0,s.l0,T2);msamp(c,s.c1,s.t1,s.l1,T2,s.k)}else msamp(c,s.c1,s.t1,s.l1,T2);
 const r=root;for(let i=0;i<c.j;i++){const o=i*12,O=i*16,g=gz?1+(Math.random()-.5)*gz:1;for(let col=0;col<4;col++){const sc=col<3?g/8000:1/4000,x=T2[o+col]*sc,y=T2[o+4+col]*sc,z=T2[o+8+col]*sc,w=col==3?1:0;for(let q=0;q<4;q++)b[O+col*4+q]=r[q]*x+r[4+q]*y+r[8+q]*z+r[12+q]*w}}
 jobs.push(j);return j};
C.jobs=jobs;return C};
