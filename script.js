import '/assets/photo-viewer.js';
import {renderProjectCards,heroSlides} from '/assets/project-cards.js';
import {serviceNames,objectTypeLabels,workTypeLabels,normalizeProject,matchesService,matchesProjectFilters,photosForWork,projectWorkTypes} from '/assets/catalog.js';
(()=>{
const api='/.netlify/functions/site-api';
const qs=s=>document.querySelector(s);
const heroGallery=qs('#hero-gallery');
let heroReady=false;
function startHeroGallery(slides){
 if(!heroGallery||heroReady||!slides.length)return;
 heroReady=true;
 const image=qs('#hero-photo'),controls=heroGallery.querySelector('.hero-gallery-controls');
 function display(slide){
  if(image.getAttribute('src')!==slide.src)image.src=slide.src;
  image.alt=slide.alt;
  qs('#hero-caption').textContent='ОБ’ЄКТ ОМЕГАБУД · ФОТО РОБІТ';
 }
 display(slides[0]);
 if(slides.length<2)return;
 const pause=controls.querySelector('[data-hero-pause]');
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let index=0,timer,loading=false,paused=motion.matches;
 function schedule(){
  clearTimeout(timer);
  if(!paused&&!document.hidden)timer=setTimeout(next,6000);
 }
 async function next(){
  if(loading)return;
  clearTimeout(timer);
  loading=true;
  index=(index+1)%slides.length;
  const slide=slides[index],preload=new Image();
  preload.src=slide.src;
  try{await preload.decode();display(slide);}
  catch{/* Keep the last working cover visible. */}
  finally{loading=false;schedule();}
 }
 function setPaused(value){
  paused=value;
  pause.textContent=paused?'Відтворити':'Пауза';
  pause.setAttribute('aria-label',paused?'Відновити зміну фото':'Призупинити зміну фото');
  schedule();
 }
 pause.addEventListener('click',()=>setPaused(!paused));
 controls.querySelector('[data-hero-next]').addEventListener('click',next);
 document.addEventListener('visibilitychange',schedule);
 motion.addEventListener('change',event=>{if(event.matches)setPaused(true);});
 controls.hidden=false;
 setPaused(paused);
}
if(heroGallery)startHeroGallery(JSON.parse(heroGallery.dataset.slides));
const menu=qs('.menu-toggle'),nav=qs('#main-nav');
function closeMenu(){nav?.classList.remove('open');menu?.setAttribute('aria-expanded','false');menu?.setAttribute('aria-label','Відкрити меню');}
menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Закрити меню':'Відкрити меню');});nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){closeMenu();menu.focus();}});
const storage={get(key){try{return localStorage.getItem(key)}catch{return null}},set(key,value){try{localStorage.setItem(key,value)}catch{}}};
let requestId=crypto.randomUUID();
let consent=storage.get('omegabud-analytics')==='yes',session='',source='',campaign='',gaId='',gaLoaded=false,viewSent=false;
function startSession(){try{session=sessionStorage.getItem('omegabud-session')||crypto.randomUUID();sessionStorage.setItem('omegabud-session',session);const params=new URLSearchParams(location.search);const ref=document.referrer?new URL(document.referrer).hostname:'';source=params.get('utm_source')||sessionStorage.getItem('omegabud-source')||(ref!==location.hostname?ref:'');campaign=params.get('utm_campaign')||sessionStorage.getItem('omegabud-campaign')||'';sessionStorage.setItem('omegabud-source',source);sessionStorage.setItem('omegabud-campaign',campaign);}catch{session=crypto.randomUUID();}}
function eventData(type,service=''){return {type,path:location.pathname,session,service:service||document.body.dataset.service||'',source,campaign};}
function track(type,service=''){if(!consent||navigator.doNotTrack==='1'||location.pathname.startsWith('/admin'))return;const data=eventData(type,service);fetch(api+'?action=event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:true}).catch(()=>{});if(gaLoaded)window.gtag('event',type,{service:data.service});}
function loadGa(){if(!consent||navigator.doNotTrack==='1'||!/^G-[A-Z0-9]{5,20}$/.test(gaId)||gaLoaded)return;gaLoaded=true;window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};window.gtag('js',new Date());window.gtag('config',gaId,{send_page_view:true});const tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(gaId);document.head.append(tag);}
function startAnalytics(){if(!consent||navigator.doNotTrack==='1')return;startSession();if(!viewSent){track('page_view');viewSent=true;}loadGa();observeServices();}
const seen=new Set();let observer;
function observeServices(){if(!consent||!('IntersectionObserver'in window))return;observer?.disconnect();observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&e.intersectionRatio>=.5){const id=e.target.dataset.service;if(!seen.has(id)){seen.add(id);track('service_impression',id);}observer.unobserve(e.target);}},{threshold:.5});document.querySelectorAll('.service-card[data-service]').forEach(x=>{if(!seen.has(x.dataset.service))observer.observe(x)});}
function chooseConsent(allowed){consent=allowed;storage.set('omegabud-analytics',allowed?'yes':'no');qs('#consent').hidden=true;if(allowed){if(window.gtag)window.gtag('consent','update',{analytics_storage:'granted'});startAnalytics();}else{observer?.disconnect();if(gaId){window['ga-disable-'+gaId]=true;if(window.gtag)window.gtag('consent','update',{analytics_storage:'denied'});}try{sessionStorage.removeItem('omegabud-session');sessionStorage.removeItem('omegabud-source');sessionStorage.removeItem('omegabud-campaign')}catch{}session='';}}
qs('#accept-analytics')?.addEventListener('click',()=>{if(gaId)window['ga-disable-'+gaId]=false;chooseConsent(true)});qs('#decline-analytics')?.addEventListener('click',()=>chooseConsent(false));document.querySelectorAll('[data-consent-settings]').forEach(b=>b.addEventListener('click',()=>{qs('#consent').hidden=false;}));if(!storage.get('omegabud-analytics'))qs('#consent').hidden=false;
document.addEventListener('click',e=>{const el=e.target.closest('[data-track]');if(el)track(el.dataset.track,el.dataset.service)});
const form=qs('#lead-form');
const quoteSteps=form?[...form.querySelectorAll('[data-quote-step]')]:[];
let selectedPlans=[],currentQuoteStep=0,isSubmitting=false;
const maxPlanBytes=4*1024*1024;
function quoteFilesError(message){const box=qs('#quote-files-error');if(box)box.textContent=message;}
function renderPlanFiles(){const list=qs('#plan-file-list');if(!list)return;list.replaceChildren();selectedPlans.forEach((file,index)=>{const row=document.createElement('li'),name=document.createElement('span'),size=document.createElement('small'),remove=document.createElement('button');name.textContent=file.name;size.textContent=(file.size/1024/1024).toLocaleString('uk-UA',{maximumFractionDigits:2})+' МБ';name.append(size);remove.type='button';remove.textContent='Прибрати';remove.setAttribute('aria-label','Прибрати файл '+file.name);remove.addEventListener('click',()=>{if(isSubmitting)return;selectedPlans.splice(index,1);requestId=crypto.randomUUID();quoteFilesError('');renderPlanFiles();});row.append(name,remove);list.append(row);});}
function addPlanFiles(files){if(isSubmitting)return;const candidates=[...selectedPlans];for(const file of files){if(!/\.(pdf|jpe?g|png|webp)$/i.test(file.name)){quoteFilesError('Оберіть PDF, JPG, PNG або WebP. Інші файли не додано.');return;}if(!file.size){quoteFilesError('Файл «'+file.name+'» порожній. Оберіть інший.');return;}if(!candidates.some(x=>x.name===file.name&&x.size===file.size&&x.lastModified===file.lastModified))candidates.push(file);}if(candidates.length>3){quoteFilesError('Можна додати до 3 файлів. Спочатку приберіть зайві.');return;}if(candidates.reduce((sum,f)=>sum+f.size,0)>maxPlanBytes){quoteFilesError('Разом файли мають займати до 4 МБ. Зменште PDF або прикріпіть менше файлів.');return;}selectedPlans=candidates;requestId=crypto.randomUUID();quoteFilesError('');renderPlanFiles();}
function updateAreaState(){if(!form||!quoteSteps.length)return;const unknown=form.elements.areaUnknown.checked;form.elements.area.disabled=unknown;form.elements.area.required=!unknown;form.elements.area.setCustomValidity('');}
function setDefaultAreaBasis(){if(!form||!quoteSteps.length)return;form.elements.areaBasis.value=({'natiazhni-steli':'ceiling','mashynna-shtukaturka':'walls','maliarni-roboty':'surfaces','plytkovi-roboty':'surfaces','hipsokartonni-roboty':'surfaces','demontazhni-roboty':'surfaces'})[form.elements.service.value]||'premises';}
function updateScreedFields(){
 const fields=qs('#quote-screed');
 if(!fields)return;
 const active=form.elements.service.value==='napivsukha-stiazhka';
 fields.hidden=!active;
 for(const field of fields.querySelectorAll('input,select'))field.disabled=!active;
}
function showQuoteStep(index,focus=true){currentQuoteStep=index;quoteSteps.forEach((step,i)=>step.hidden=i!==index);document.querySelectorAll('[data-step-marker]').forEach((marker,i)=>{if(i===index)marker.setAttribute('aria-current','step');else marker.removeAttribute('aria-current');});if(index===1){const f=form.elements;qs('#quote-review').textContent=[f.service.options[f.service.selectedIndex].textContent,f.areaUnknown.checked?'Площу потрібно уточнити':`${f.area.value.replace(',','.')} м² · ${f.areaBasis.options[f.areaBasis.selectedIndex].textContent}`,`${f.city.value.trim()}, ${f.district.value.trim()}`].join('\n');}if(focus){form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});quoteSteps[index].querySelector('h2').focus({preventScroll:true});}}
function validateQuoteStep(index){const f=form.elements;f.phone.setCustomValidity('');if(index===0){f.workDescription.setCustomValidity(f.workDescription.value.trim().length>=5?'':'Опишіть роботи щонайменше п’ятьма символами.');const raw=f.area.value.trim().replace(',','.');f.area.setCustomValidity(f.areaUnknown.checked||(/^\d{1,6}(?:\.\d{1,2})?$/.test(raw)&&Number(raw)>0&&Number(raw)<=100000)?'':'Вкажіть площу від 0,01 до 100 000 м² або позначте «Ще не знаю площу».');for(const name of ['city','district'])f[name].setCustomValidity(f[name].value.trim()?'':'Заповніть це поле.');}else{f.name.setCustomValidity(f.name.value.trim()?'':'Вкажіть ваше ім’я.');const phone=f.phone.value.trim(),digits=phone.replace(/\D/g,'');f.phone.setCustomValidity(/^0\d{9}$/.test(digits)||/^380\d{9}$/.test(digits)||(/^\+[\d ()-]+$/.test(phone)&&/^[1-9]\d{7,14}$/.test(digits))?'':'Вкажіть номер, наприклад +380 97 123 45 67.');}for(const field of quoteSteps[index].querySelectorAll('input,select,textarea')){if(!field.disabled&&!field.checkValidity()){showQuoteStep(index,false);field.reportValidity();return false;}}return true;}
if(quoteSteps.length){const initialService=new URLSearchParams(location.search).get('service');if([...form.elements.service.options].some(x=>x.value===initialService))form.elements.service.value=initialService;setDefaultAreaBasis();updateScreedFields();updateAreaState();showQuoteStep(0,false);qs('#quote-next').addEventListener('click',()=>{if(validateQuoteStep(0))showQuoteStep(1);});qs('#quote-back').addEventListener('click',()=>{if(!isSubmitting)showQuoteStep(0);});form.elements.areaUnknown.addEventListener('change',updateAreaState);form.elements.service.addEventListener('change',()=>{setDefaultAreaBasis();updateScreedFields()});qs('#quote-files').addEventListener('change',event=>{addPlanFiles([...event.target.files]);event.target.value='';});const zone=qs('#plan-dropzone');zone.addEventListener('dragover',event=>{event.preventDefault();zone.classList.add('dragging');});zone.addEventListener('dragleave',()=>zone.classList.remove('dragging'));zone.addEventListener('drop',event=>{event.preventDefault();zone.classList.remove('dragging');addPlanFiles([...event.dataTransfer.files]);});}
form?.addEventListener('input',event=>{if('setCustomValidity'in event.target)event.target.setCustomValidity('');requestId=crypto.randomUUID();});
form?.addEventListener('submit',async event=>{
 event.preventDefault();if(isSubmitting)return;
 if(quoteSteps.length){if(currentQuoteStep===0){if(validateQuoteStep(0))showQuoteStep(1);return;}if(!validateQuoteStep(0)||!validateQuoteStep(1))return;}
 const d=Object.fromEntries([...new FormData(form)].filter(([key])=>key!=='plans'));
 const status=form.querySelector('.form-status'),button=form.querySelector('button[type=submit]');
 const payload={...d,...eventData('lead_submit',d.service),formVersion:quoteSteps.length?2:undefined,areaUnknown:form.elements.areaUnknown?.checked===true,requestId,privacy:form.elements.privacy.checked,analytics:consent&&navigator.doNotTrack!=='1'};
 const body=new FormData();body.set('data',JSON.stringify(payload));selectedPlans.forEach(file=>body.append('plans',file,file.name));
 const disabledState=[...form.querySelectorAll('input,select,textarea,button')].map(field=>[field,field.disabled]);
 isSubmitting=true;disabledState.forEach(([field])=>field.disabled=true);button.textContent=selectedPlans.length?'Надсилаємо заявку та файли…':'Надсилаємо заявку…';status.classList.remove('error');status.textContent='';
 try{const response=await fetch(api+'?action=lead',{method:'POST',body,signal:AbortSignal.timeout(45000)});let data;try{data=await response.json();}catch{throw new Error(response.status===413?'Файли завеликі. Прикріпіть файли загальним розміром до 4 МБ.':'Сервіс заявок тимчасово недоступний.');}if(!response.ok||!data.ok)throw new Error(data.error||'Не вдалося надіслати заявку.');if(consent&&gaLoaded)window.gtag('event','generate_lead',{service:d.service});quoteSteps.forEach(step=>step.hidden=true);if(qs('.quote-progress'))qs('.quote-progress').hidden=true;status.replaceChildren();const success=document.createElement('div');success.className='quote-success';const mark=document.createElement('span');mark.className='quote-success-mark';mark.textContent='✓';const heading=document.createElement('h2');heading.textContent='Заявку отримали.';const message=document.createElement('p');message.textContent='Дані про роботи'+(selectedPlans.length?' та прикріплені файли':'')+' збережено. Ми зв’яжемося з вами за вказаним номером, щоб уточнити деталі для кошторису.';const again=document.createElement('button');again.type='button';again.className='button outline';again.textContent='Надіслати ще одну заявку';again.addEventListener('click',()=>{form.reset();selectedPlans=[];renderPlanFiles();requestId=crypto.randomUUID();quoteFilesError('');updateAreaState();setDefaultAreaBasis();updateScreedFields();status.replaceChildren();if(qs('.quote-progress'))qs('.quote-progress').hidden=false;showQuoteStep(0);});success.append(mark,heading,message,again);status.append(success);requestId=crypto.randomUUID();status.focus();}
 catch(error){status.classList.add('error');status.textContent=(error.name==='TimeoutError'?'Не отримали підтвердження надсилання. Дані форми збережені на цій сторінці; спробуйте ще раз або зателефонуйте.':error.message||'Не вдалося надіслати заявку.')+' Телефон: +38 (097) 962-30-63.';status.focus();}
 finally{isSubmitting=false;disabledState.forEach(([field,disabled])=>field.disabled=disabled);button.textContent='Надіслати заявку →';}
});

const mediaUrl=url=>/^\/\.netlify\/functions\/site-api\?action=media&id=[a-f0-9-]{36}\.(jpg|png|webp)$/.test(url||'');
function el(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value)node.textContent=value;return node;}
let projects=[];
function renderProjects(){
 const grid=qs('#portfolio-grid');if(!grid)return;grid.replaceChildren();
 const objectType=qs('#portfolio-object-filter')?.value||'all',workType=qs('#portfolio-work-filter')?.value||'all';
 const photoFilter=Object.hasOwn(workTypeLabels,document.body.dataset.service)?document.body.dataset.service:workType;
 const list=projects.filter(p=>matchesProjectFilters(p,objectType,photoFilter)).map(p=>({...p,photos:photosForWork(p,photoFilter)})).filter(p=>p.photos.length);qs('#portfolio-empty')?.toggleAttribute('hidden',list.length>0);
 if(qs('#portfolio-count'))qs('#portfolio-count').textContent='Об’єктів: '+list.length;
 if(qs('#portfolio-reset'))qs('#portfolio-reset').hidden=objectType==='all'&&workType==='all';
 grid.innerHTML=renderProjectCards(list,workTypeLabels);
}
qs('#portfolio-object-filter')?.addEventListener('change',renderProjects);qs('#portfolio-work-filter')?.addEventListener('change',renderProjects);
qs('#portfolio-reset')?.addEventListener('click',()=>{qs('#portfolio-object-filter').value='all';qs('#portfolio-work-filter').value='all';renderProjects();});
fetch(api+'?action=public').then(async r=>{if(!r.ok)throw new Error('content');return r.json()}).then(data=>{Object.assign(workTypeLabels,data.workTypes||{});projects=(data.projects||[]).filter(p=>p.published&&p.photos?.length&&p.photos.every(mediaUrl)).map(project=>normalizeProject(project));document.querySelectorAll('.object-grid .service-card').forEach(card=>{const project=projects.find(p=>matchesService(p,card.dataset.service));const slot=card.querySelector('.object-card-photo');if(!slot||!project)return;const image=document.createElement('img');image.src=project.photos[0];image.alt=project.title;image.loading='lazy';image.decoding='async';image.width=640;image.height=480;slot.append(image);slot.hidden=false;});if(document.body.dataset.service)projects=projects.filter(p=>matchesService(p,document.body.dataset.service)&&(!Object.hasOwn(workTypeLabels,document.body.dataset.service)||photosForWork(p,document.body.dataset.service).length));if(projects.length){document.querySelectorAll('[data-work-link]').forEach(x=>x.hidden=false);qs('#works')?.removeAttribute('hidden');renderProjects();}const s=data.settings||{};if(qs('#hero-title')&&s.headline)qs('#hero-title').textContent=s.headline;if(qs('#hero-description')&&s.description)qs('#hero-description').textContent=s.description;startHeroGallery(heroSlides(projects,s.hero));gaId=s.gaId||'';loadGa();}).catch(()=>{/* Core services and contacts remain available without portfolio data. */});
startAnalytics();
})();

