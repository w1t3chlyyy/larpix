const $=s=>document.querySelector(s), audio=new Audio(), modal=$('dialog'), panel=$('article')
function icon(el,name){
 el.style.setProperty('--icon','url(icons/'+name+'.svg)')
 if(el.tagName==='BUTTON')el.innerHTML='<i></i>'
}
document.querySelectorAll('[data-i]').forEach(el=>icon(el,el.dataset.i))
function button(root,label,action,img){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=action
 if(img){
 const i=document.createElement('i')
 icon(i,img)
 b.prepend(i)
 }
 root.append(b)
 return b
}
const genres=['Вечерний чилл','Альтернатива, не как у всех','Это русский поп','Инди местного разлива','Хочется электроники','Это поп!','На полной скорости']
const tracks=['North — Aurora','Mono — Echo','Луна — Свет','Тени — Снег','Vector — Pulse','Neon — Dance','Drift — Race'].map((name,i)=>({name,url:i+'.mp3'}))
let index=0,likes=JSON.parse(localStorage.likes||'[]'),blocked=[],random=false
genres.forEach((g,i)=>{
 const b=button($('aside'),g,()=>select(i))
 const img=new Image()
 img.src=i+'.png'
 b.prepend(img)
})
function render(){
 const t=tracks[index]
 $('#track span').textContent=t.name
 $('#like').classList.toggle('active',likes.includes(t.name))
 $('#cover').style.backgroundImage=index?'url('+index%7+'.png),linear-gradient(#232323,#080808)':''
 $('#cover b').hidden=!!index
 $('#cover').style.filter=index?'none':''
 document.querySelectorAll('aside button').forEach((b,i)=>b.classList.toggle('active',i===index))
}
function select(i){
 index=i
 blocked=blocked.filter(v=>v!==i)
 modal.close()
 audio.src=tracks[i].url
 render()
 start()
}
function start(){audio.play().catch(e=>{if(e.name!=='AbortError')openPanel('Не удалось открыть трек')})}
function step(d){
 let ids=tracks.map((_,i)=>i).filter(i=>!blocked.includes(i)&&i!==index)
 select(random?ids[Math.floor(Math.random()*ids.length)]??index:(d>0?ids.find(i=>i>index)??ids[0]:ids.reverse().find(i=>i<index)??ids[0])??index)
}
$('#play').onclick=()=>audio.paused?start():audio.pause()
audio.onpause=audio.onplay=()=>{
 document.body.classList.toggle('playing',!audio.paused)
 icon($('#play'),audio.paused?'play':'pause')
 $('#play').title=audio.paused?'Воспроизвести':'Пауза'
}
audio.onended=$('#next').onclick=()=>step(1)
$('#prev').onclick=()=>step(-1)
$('#ban').onclick=()=>{if(blocked.length>=tracks.length-1)blocked=[];blocked.push(index);step(1)}
$('#sound').onclick=()=>{audio.muted=!audio.muted;icon($('#sound'),audio.muted?'volume-x':'volume-2')}
$('#like').onclick=()=>{
 const n=tracks[index].name
 likes=likes.includes(n)?likes.filter(t=>t!==n):[...likes,n]
 localStorage.likes=JSON.stringify(likes)
 render()
}
const seek=$('#track input')
audio.ontimeupdate=()=>{
 const p=audio.currentTime/audio.duration||0
 seek.value=p*1000
 $('#track').style.backgroundImage='linear-gradient(90deg,#57efdd40 '+p*100+'%,transparent 0)'
}
seek.oninput=()=>{if(audio.duration)audio.currentTime=audio.duration*seek.value/1000}
function openPanel(title){
 panel.innerHTML='<h2>'+title+'</h2>'
 modal.showModal()
}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
function list(title,filter=()=>true,search=false){
 openPanel(title)
 const field=document.createElement('input'),box=document.createElement('div')
 if(search){field.placeholder='Трек или исполнитель';panel.append(field);field.focus()}
 panel.append(box)
 field.oninput=()=>{
 box.replaceChildren()
 tracks.forEach((t,i)=>{
 if(filter(t,i)&&t.name.toLowerCase().includes(field.value.trim().toLowerCase()))button(box,t.name,()=>select(i),index===i?'audio-lines':'play')
 })
 if(!box.children.length)box.textContent=search?'Ничего не найдено':'Здесь пока нет треков'
 }
 field.oninput()
}
function add(){button(panel,'Добавить аудиофайлы',()=>$('#files').click(),'plus')}
$('#files').onchange=e=>{
 const first=tracks.length
 for(const f of e.target.files)tracks.push({name:f.name,url:URL.createObjectURL(f)})
 if(tracks.length>first)select(first)
 e.target.value=''
}
function collection(){
 list('Мне нравится',t=>likes.includes(t.name))
 add()
 button(panel,'Мои файлы',()=>list('Мои файлы',(_,i)=>i>=7),'library')
}
$('#queue').onclick=()=>list('Очередь',(_,i)=>!blocked.includes(i))
$('#settings').onclick=()=>{
 openPanel('Настроить волну')
 button(panel,random?'Перемешивание включено':'Включить перемешивание',()=>{random=!random;modal.close()},'shuffle')
 button(panel,audio.loop?'Отключить повтор':'Повторять трек',()=>{audio.loop=!audio.loop;modal.close()},'repeat')
 button(panel,'Вернуть скрытые треки ('+blocked.length+')',()=>{blocked=[];modal.close()})
}
$('#more').onclick=()=>{openPanel('Ещё');button(panel,'Очередь',$('#queue').onclick,'list-music');add()}
$('#profile').onclick=()=>{openPanel('Мой профиль');panel.append('Гость · Лайки хранятся в этом браузере. Файлы доступны до обновления страницы.');add()}
;['Поиск','Моя волна','Для вас и Тренды','Концерты','Книги и подкасты','Коллекция'].forEach((label,i)=>{
 const b=button($('nav'),label,[
 ()=>list('Поиск',()=>true,true),()=>{$('aside').scrollTo(0,0);if(audio.paused)start()},()=>list('Для вас'),()=>{openPanel(label);panel.append('Афиша пока недоступна')},()=>{openPanel(label);add()},collection
 ][i],['search','audio-lines','music-2','ticket','headphones','library'][i])
 if(i===1)b.className='active'
})
audio.src=tracks[0].url
render()
