// Touch screens have no keyboard, so buttons drop their " · K" shortcut hints.
// Labels change as the game runs, so every update is trimmed as it lands.
export function hideKeyHintsOnTouch(){
  if(!matchMedia("(pointer:coarse)").matches)return;
  const hint=/ · (?:[A-Z]|Esc|\[ \])$/;
  const trim=root=>{
    for(const el of root.querySelectorAll?.("button,a,.map-field>span")??[])
      if(el.childElementCount===0&&hint.test(el.textContent))el.textContent=el.textContent.replace(hint,"");
  };
  trim(document);
  new MutationObserver(changes=>{for(const c of changes){const el=c.target.nodeType===1?c.target:c.target.parentElement;if(el)trim(el.parentElement??el)}})
    .observe(document.body,{subtree:true,childList:true,characterData:true});
}
