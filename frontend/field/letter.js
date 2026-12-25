// The shore post opens a letter on the island instead of a mail app.
import { profile } from "../src/content/profile.js";
import { sendMessage } from "../src/lib/contact.js";

const $ = (s) => document.querySelector(s);

export function mountLetter({clear,sounds,touch,send=sendMessage}){
  const letter=$("#letter-dialog"),letterForm=$("#letter"),letterText=$("#letter-message"),letterEmail=$("#letter-email"),
    letterSend=$("#letter-send"),letterStatus=$("#letter-status");
  $("#letter-title").textContent="To "+profile.name+" · "+profile.location;
  $("#letter-greeting").textContent="Dear "+profile.name.split(" ")[0]+",";
  let posting=false,session=0,closeTimer;
  function letterNote(text,error=false){letterStatus.textContent=text;letterStatus.classList.toggle("error",error)}
  function openLetter(){
    session++;clearTimeout(closeTimer);
    clear();document.exitPointerLock?.();
    letter.classList.remove("sent");
    letterSend.textContent=posting?"Sending…":"Send letter";
    letterNote(posting?"Sealing the envelope…":touch.matches?"":"⌘ Enter to send");
    letter.showModal();(letterText.value.trim()?letterEmail:letterText).focus();
  }
  $("#letter-cancel").onclick=()=>letter.close();
  letter.addEventListener("beforetoggle",clear);
  for(const field of [letterText,letterEmail])field.addEventListener("input",()=>field.classList.remove("invalid"));
  letterForm.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){e.preventDefault();letterForm.requestSubmit()}});
  letterForm.onsubmit=async e=>{
    e.preventDefault();
    if(posting||letter.classList.contains("sent"))return;
    const opened=session;
    const message=letterText.value.trim(),email=letterEmail.value.trim();
    const missing=[[letterText,!message],[letterEmail,!email||!letterEmail.checkValidity()]].filter(([,bad])=>bad).map(([f])=>f);
    if(missing.length){
      for(const f of missing){f.classList.remove("invalid");void f.offsetWidth;f.classList.add("invalid")}
      missing[0].focus();letterNote(!message?"Write a few words first.":"Add an email so I can write back.",true);return;
    }
    posting=true;letterSend.setAttribute("aria-busy","true");letterSend.textContent="Sending…";letterNote("Sealing the envelope…");
    try{await send({email,message})}
    catch{letterSend.textContent="Retry";letterNote("Couldn't send. Try again.",true);return}
    finally{posting=false;letterSend.removeAttribute("aria-busy")}
    const unchanged=message===letterText.value.trim()&&email===letterEmail.value.trim();
    if(unchanged)letterForm.reset();
    if(opened!==session||!unchanged){
      letterSend.textContent="Send letter";letterNote("Previous letter posted.");
      return;
    }
    sounds.click();letterSend.textContent="Sent";letterNote("Posted. I'll write back soon.");
    letter.classList.add("sent");
    closeTimer=setTimeout(()=>{letter.close();letter.classList.remove("sent")},1100);
  };
  return {open:openLetter,get isOpen(){return letter.open}};
}
