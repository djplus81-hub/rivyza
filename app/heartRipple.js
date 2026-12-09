export function heartRipple(x,y){
  if(typeof document==='undefined'||!Number.isFinite(x)||!Number.isFinite(y))return;
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('aria-hidden','true');
  Object.assign(svg.style,{position:'fixed',left:x+'px',top:y+'px',width:'150px',height:'150px',transform:'translate(-50%,-50%)',pointerEvents:'none',zIndex:'2147483600',overflow:'visible'});
  svg.dataset.rivyzaRipple='true';
  const active=document.querySelectorAll('[data-rivyza-ripple]');
  if(active.length>=8)active[0].remove();
  document.body.appendChild(svg);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(let i=0;i<(reduced?1:3);i++){
    const p=document.createElementNS(ns,'path');
    p.setAttribute('d','M50 81 C40 72 12 54 12 33 C12 12 37 8 50 28 C63 8 88 12 88 33 C88 54 60 72 50 81Z');
    p.setAttribute('fill','none');p.setAttribute('stroke','#ff303b');p.setAttribute('stroke-width','2.8');
    Object.assign(p.style,{filter:'blur(1px) drop-shadow(0 0 3px #ff0028)',transformOrigin:'50% 50%',opacity:'0'});
    svg.appendChild(p);
    p.animate([{opacity:.9,transform:'scale(.35)'},{opacity:.55,offset:.35,transform:'scale(.8)'},{opacity:0,transform:'scale(1.5)'}],{duration:reduced?180:560,delay:i*110,easing:'ease-out',fill:'both'});
  }
  setTimeout(()=>svg.remove(),800);
}
