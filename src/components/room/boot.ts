// Runs inline before the first paint (see app/[locale]/page.tsx) and decides how the
// visitor starts: in the room or on the page. Phones in portrait, browsers without
// WebGL2 and a remembered "Read as page" start on the page; ?room and ?page (or the
// old ?3d / ?list) force one or the other.
export const BOOT_SCRIPT = `(function(){try{
var d=document.documentElement,q=location.search,gl=false;
try{var c=document.createElement('canvas');gl=!!c.getContext('webgl2');}catch(e){}
d.setAttribute('data-gl',gl?'1':'0');
var m=null;try{m=localStorage.getItem('room-mode');}catch(e){}
if(/[?&](room|3d)\\b/.test(q))m='room';else if(/[?&](page|list)\\b/.test(q)||location.hash.length>1)m='page';
else if(!m)m=matchMedia('(max-width: 760px) and (orientation: portrait)').matches?'page':'room';
if(!gl)m='page';
d.setAttribute('data-mode',m);
}catch(e){document.documentElement.setAttribute('data-mode','page');}})();`;

// Without JavaScript the room never starts; show the page.
export const NOSCRIPT_CSS = "html[data-mode] .pv{display:block!important}html[data-mode] .room{display:none!important}html,body{overflow:auto!important;height:auto!important}";
