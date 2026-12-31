$('dialog').addEventListener('close',()=>{$('#panel').innerHTML='';$('#modalError').textContent=''})
function dismissMenu(){
 const menu=$('#menu')
 if(menu){menu.setAttribute('aria-expanded','false');$('nav').classList.remove('open')}
}
document.addEventListener('click',e=>{if(!e.target.closest('header'))dismissMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav.open')){dismissMenu();$('#menu').focus()}})
start()
