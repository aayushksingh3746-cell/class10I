const scenes=[
 ['Ek aur photo, please!','Sab aa gaye frame mein?','One phone at the front. Everyone at the back leaning in. And somehow, there was always room for one more.'],
 ['The other side of the ride','Ab hamari baari.','Phone idhar pass karo. The bags stayed on our laps and the camera went all the way round.'],
 ['Second floor, last corner','Seedhiyon ke paas.','How do you explain where 10 I is? Go up two floors. Walk to the last corner. Follow the noise.'],
 ['UNO with Shonali Ma’am','Ma’am, bas ek aur round!','One card left. For once, the whole class was waiting for someone to say just one word. UNO!'],
 ['The case of the missing class','Aaj test hai?','Ritesh Sir could read the test timetable just by looking at the empty benches. The quiz days were a different story.'],
 ['One last line','Make me proud.','After every “Seriously, guys?” came the part we remember best. “Tum sab mere bacche ho.”']
]
async function memories(){
 shell(spread('film','Chapter 03 · The photo story','Caught on <em>camera.</em>',copy.notice||'Six scenes from 10 I. Swipe through the ride, the jokes and the last bell.')+'<div class="storyWrap"><div id="scene" aria-live="polite"></div><div class="controls"><button type="button" id="rewind" aria-label="Previous memory" class="round">'+icon('back')+'</button><div id="frames">'+scenes.map(([s],i)=>'<button type="button" data-pic="'+i+'" aria-label="Scene '+(i+1)+'">'+String(i+1).padStart(2,'0')+'</button>').join('')+'</div><button type="button" id="forward" aria-label="Next memory" class="round">'+icon('arrow')+'</button></div></div><div class="bar postscript">'+link('wall','Sign my shirt '+icon('arrow'),'pill')+external('album','Download originals')+'</div><div class="prizes">'+tag('By unanimous decision')+'<h2>Class awards</h2>'+awards.map((v,i)=>'<div><em>0'+(i+1)+'</em>'+esc(copy['award'+i]||v)+'</div>').join('')+'</div><div class="end">'+tag('One last thing')+'<h3 class="written">'+esc(copy.letter||farewell)+'</h3></div>')
 $('.storyWrap').insertAdjacentHTML('beforebegin',chapterLinks())
 $('.postscript').insertAdjacentHTML('afterend','<section class="encore">'+tag('SST · An unexpected solo')+'<h2>Swasvit, mic tumhara.</h2><p>Shalini Ma’am ki class. Non-negative marks ke liye Swasvit ne gaana gaya. Us din answer sheet se zyada kaam awaaz aayi.</p>'+(isStudent()?link('recess','Lunch break →','link'):'')+'</section>')
 $('.postscript').insertAdjacentHTML('afterend','<div id="albums"></div>');albumView($('#albums'))
 const wrap=$('.storyWrap'),pics=['4.jpg','3.jpg','0.jpg','1.jpg','2.jpg','5.jpg']
 const gallery=()=>scenes.map((row,j)=>({src:pics[j],caption:copy['photo'+j]||row[0]}))
 wrap.tabIndex=0;wrap.setAttribute('aria-label','Memory slideshow. Use left and right arrows.')
 let pos=0
 function draw(n){
  if(!wrap.isConnected)return
  pos=(n+6)%6
  const i=pos,src=pics[i],a=scenes[i],title=copy['photo'+i]||a[0]
  $('#scene').innerHTML='<div class="storyScene">'+(src?'<button type="button" id="zoom" aria-label="Open full photo"><img alt="'+esc(title)+'" src="'+esc(src)+'"><span>'+icon('up')+'</span></button>':'<div class="still">'+illustration(i===4?'film':'deskart')+'</div>')+'<div class="tell">'+tag('Scene 0'+(i+1)+' / 06')+'<h2>'+esc(title)+'</h2><p>'+esc(copy['scene'+i]||a[2])+'</p><strong>'+esc(copy['heading'+i]||a[1])+'</strong></div></div>'
  if($('#zoom'))$('#zoom').onclick=()=>photoReader(gallery(),i,draw)
  all('[data-pic]').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 }
 draw(Math.min(5,Math.max(0,parseInt(params.get('scene'))||0)))
 $('#rewind').onclick=()=>draw(pos-1);$('#forward').onclick=()=>draw(pos+1)
 all('[data-pic]').forEach((b,i)=>b.onclick=()=>draw(i))
 wrap.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')draw(pos+(e.key==='ArrowLeft'?-1:1))}
 let start
 wrap.ontouchstart=e=>start=e.touches[0]
 wrap.ontouchend=e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.clientX;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(t.clientY-start.clientY))draw(pos+(dx<0?1:-1));start=null}
 try{
  const batch=await cachedImages([30,31,32,33,34,35])
  let changed=false
  for(let i=0;i<6;i++){
   const src=batch[30+i]?.src
   if(src&&src!==pics[i]){pics[i]=src;if(pos===i)changed=true}
  }
  if(changed)draw(pos)
 }catch{}
}
