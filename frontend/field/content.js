// What the island shows from the portfolio: landmarks with a caption, the pages
// on each cottage's desk, and display names for the rowboats.
import { projects } from "../src/content/projects.js";
import { experience } from "../src/content/experience.js";
import { achievements } from "../src/content/achievements.js";
import { profile,socials } from "../src/content/profile.js";
import { boatDesigns } from "./rowing.js";

export const sites = [
  {
    x: 4,
    z: -13,
    name: "Trailhead",
    text: "The campfire is just ahead, beside the trail. West to the balloon meadow and east to the koi pond.",
  },
  {
    x: 6,
    z: 61,
    kind: "mailbox",
    name: "Shore post",
    text: "Write to " + profile.name + " in " + profile.location + ".",
    letter: true,
  },
  {
    x: -43,
    z: 26,
    kind: "dial",
    name: "Sundial",
    text: "A little brass dial set into the stone.",
  },
];
export const collections={
 journal:[{name:"From Bombay",image:profile.avatar,text:profile.bio[0]},{name:"Field notes",text:profile.bio[1]},{name:"Résumé",text:profile.role+" · "+profile.location,url:profile.resume}],
 post:socials.map(item=>({name:item.label,text:item.id==="mail"?profile.email:item.href,url:item.href})),
 projects:projects.map(p=>({name:p.name,image:p.image,text:p.description,url:p.live})),experience:experience.map(p=>({name:p.company,image:p.logo,text:p.position+" · "+p.period+". "+p.description[0]})),achievements:achievements.map(p=>({name:p.project,image:p.image,text:p.place+" · "+p.name+". "+p.summary}))};
export const boatName=v=>boatDesigns[v.id]?boatDesigns[v.id].name[0]+boatDesigns[v.id].name.slice(1).toLowerCase()+" rowboat":"Rowboat";
