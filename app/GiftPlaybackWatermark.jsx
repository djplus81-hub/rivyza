"use client";

export default function GiftPlaybackWatermark({visible}) {
  if (!visible) return null;
  return <div aria-hidden="true" data-rivyza-gift-watermark="true" style={{
    position:'fixed',
    left:'calc(12px + env(safe-area-inset-left, 0px))',
    bottom:'calc(12px + env(safe-area-inset-bottom, 0px))',
    zIndex:1051,pointerEvents:'none',userSelect:'none',
    display:'inline-flex',flexDirection:'column',alignItems:'center',
    padding:'6px 9px 5px',borderRadius:9,
    background:'linear-gradient(135deg,rgba(14,9,24,.78),rgba(15,12,30,.48))',
    border:'1px solid rgba(185,131,255,.30)',boxShadow:'0 2px 9px rgba(0,0,0,.36)',
    lineHeight:1.05,fontFamily:'Arial,Helvetica,sans-serif'
  }}>
    <span style={{
      fontSize:'clamp(14px,4.3vw,19px)',fontWeight:900,letterSpacing:'.7px',
      color:'#fff',background:'linear-gradient(95deg,#00cfff 0%,#3987ff 40%,#a866ff 70%,#ff58da 100%)',
      WebkitBackgroundClip:'text',backgroundClip:'text',WebkitTextFillColor:'transparent',
      filter:'drop-shadow(0 1px 2px rgba(0,0,0,.65))'
    }}>RIVYZA</span>
    <span style={{display:'block',width:'100%',height:2,marginTop:4,borderRadius:2,
      background:'linear-gradient(90deg,#00cfff,#8130ff,#ff36d2)',boxShadow:'0 0 5px rgba(111,60,255,.68)'}}/>
  </div>;
}
