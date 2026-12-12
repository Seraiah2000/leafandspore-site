// Dec 12: reading progress bar for the beginner guides
(function(){var b=document.createElement('i');b.className='bar';b.setAttribute('aria-hidden','true');document.body.appendChild(b);
var a=document.querySelector('.art');if(!a)return;var t=0;
function u(){t=0;var r=a.getBoundingClientRect(),h=r.height-innerHeight*0.6,p=h>0?Math.min(1,Math.max(0,-r.top/h)):0;b.style.width=(p*100)+'%'}
addEventListener('scroll',function(){if(!t){t=1;requestAnimationFrame(u)}},{passive:true});u()})();
