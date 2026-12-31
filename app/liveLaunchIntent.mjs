// A directory launch is locked to DJ mode, while the normal creation flow
// retains its existing category selection. No automatic broadcast on click:
// the user still confirms Start in the lobby.
export const DJ_DIRECTORY_CATEGORY='dj';
export function liveStartOptions(launchCategory,selectedCategory){
 const djOnly=launchCategory===DJ_DIRECTORY_CATEGORY;
 const category=djOnly||selectedCategory==='dj'?'dj':'normal';
 return {category,title:category==='dj'?'DJ LIVE':'LIVE',...(djOnly?{requireCategory:'dj'}:{})};
}
export function validateRequiredLiveCategory(required,category){
 return required==null||(required==='dj'&&category==='dj');
}
export function canResumeRequiredLiveCategory(required,existingCategory){
 return required==null||required===existingCategory;
}
