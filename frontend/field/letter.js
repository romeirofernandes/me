// The shore post opens a letter on the island instead of a mail app.
import { profile } from "../src/content/profile.js";
import { sendMessage } from "../src/lib/contact.js";

const $ = (s) => document.querySelector(s);

export function mountLetter({clear,sounds}){
  const letter=$("#letter-dialog"),letterForm=$("#letter"),letterText=$("#letter-message"),letterEmail=$("#letter-email"),
    letterSend=$("#letter-send"),letterStatus=$("#letter-status");
  $("#letter-title").textContent="To "+profile.name+" · "+profile.location;
  $("#letter-greeting").textContent="Dear "+profile.name.split(" ")[0]+",";
  let posting=false;
  function letterNote(text,error=false){letterStatus.textContent=text;letterStatus.classList.toggle("error",error)}
  function openLetter(){
    clear();document.exitPointerLock?.();
    letter.classList.remove("sent");letterSend.textContent="Send letter";letterNote("⌘ Enter to send");
    letter.showModal();(letterText.value.trim()?letterEmail:letterText).focus();
  }
  $("#letter-cancel").onclick=()=>letter.close();
  letter.onclick=e=>{
    if(e.target!==letter)return;
    const b=letter.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)letter.close();
  };
  letter.addEventListener("beforetoggle",clear);
  for(const field of [letterText,letterEmail])field.addEventListener("input",()=>field.classList.remove("invalid"));
  letterForm.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){e.preventDefault();letterForm.requestSubmit()}});
  letterForm.onsubmit=async e=>{
    e.preventDefault();
    if(posting)return;
    const message=letterText.value.trim(),email=letterEmail.value.trim();
    const missing=[[letterText,!message],[letterEmail,!email||!letterEmail.checkValidity()]].filter(([,bad])=>bad).map(([f])=>f);
    if(missing.length){
      for(const f of missing){f.classList.remove("invalid");void f.offsetWidth;f.classList.add("invalid")}
      missing[0].focus();letterNote(!message?"Write a few words first.":"Add an email so I can write back.",true);return;
    }
    posting=true;letterSend.setAttribute("aria-busy","true");letterSend.textContent="Sending…";letterNote("Sealing the envelope…");
    try{await sendMessage({email,message})}
    catch{letterSend.textContent="Retry";letterNote("Couldn't send. Try again.",true);return}
    finally{posting=false;letterSend.removeAttribute("aria-busy")}
    sounds.click();letterSend.textContent="Sent";letterNote("Posted. I'll write back soon.");
    letter.classList.add("sent");
    setTimeout(()=>{letter.close();letterForm.reset();letter.classList.remove("sent")},1100);
  };
  return {open:openLetter,get isOpen(){return letter.open}};
}
