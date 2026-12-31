// Annual local-calendar decorations. Preferences are intentionally shared:
// changing seasons never changes a member's existing ON/OFF choice.
export function seasonalProfileTheme(now=new Date()){
 const month=now.getMonth(),day=now.getDate();
 if(month===11)return 'christmas';
 if(month===0||(month===1&&day<=14))return 'love';
 return null;
}
export function nextSeasonBoundary(now=new Date()){
 const year=now.getFullYear(),theme=seasonalProfileTheme(now);
 if(theme==='christmas')return new Date(year+1,0,1);
 if(theme==='love')return new Date(year,1,15);
 return new Date(year,11,1);
}
