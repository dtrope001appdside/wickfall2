// The bones of the guardian and where its joints lie when it stands (metres, facing -z, the ground at 0). Read by the workshop (bake.mjs) and by the game.
export const BODY=0,HIPS=1,CHEST=2,NECK=3,HEAD=4,JAW=5,SUN=6,AL=7,AR=11,LL=15,LR=18,TAIL=21,HEART=25,CHAIN=26,EAR=28,BROW=30,LID=32,LOW=34,NB=36;
export const B={BODY,HIPS,CHEST,NECK,HEAD,JAW,SUN,AL,AR,LL,LR,TAIL,HEART,CHAIN,EAR,BROW,LID,LOW};
export const L1=1.50,L2=1.58,K1=1.16,K2=1.10;
// the point where a limb of two bones bends: it reaches from a to b, and the joint goes the way of the pole
const bend=(a,b,l1,l2,p)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],D=Math.hypot(...d),u=d.map(x=>x/D),c=(l1*l1+D*D-l2*l2)/(2*l1*D),h=l1*Math.sqrt(Math.max(0,1-c*c)),k=p[0]*u[0]+p[1]*u[1]+p[2]*u[2],q=p.map((x,i)=>x-k*u[i]),l=Math.hypot(...q);return a.map((x,i)=>x+u[i]*c*l1+q[i]/l*h);};
export const APOLE=[.40,.15,1],LPOLE=[.30,.2,-1]; // elbows behind, knees in front (right side)
const S=[1.12,2.95,-.80],W=[1.30,.42,-1.22],H=[.70,2.62,1.42],N=[.82,.86,1.98],F=[.84,.22,1.62];
// S shoulder, E elbow, W wrist; H hip, K knee, N hock, F ball of the foot; T root of the tail and TL the length of one of its bones
export const J={BODY:[0,2.55,.2],HIPS:[0,2.70,1.10],CHEST:[0,2.80,-.65],NECK:[0,3.25,-1.25],HEAD:[0,3.62,-2.25],JAW:[0,3.36,-2.50],S,W,E:bend(S,W,L1,L2,APOLE),H,N,F,K:bend(H,N,K1,K2,LPOLE),T:[0,2.94,2.15],TL:.80,
 // the head: it is enlarged HS times round HC
 HC:[0,3.72,-2.25],HS:1.24,
 EYE:[.425,3.785,-2.94],ER:.232,EARS:[.66,3.84,-2.30],BROWS:[.36,3.98,-2.95],
 HORN:[[.44,4.02,-2.42],[.86,4.17,-2.32],[1.34,4.26,-2.30],[1.72,4.56,-2.46],[1.80,5.04,-2.78],[1.58,5.44,-3.12]]};
