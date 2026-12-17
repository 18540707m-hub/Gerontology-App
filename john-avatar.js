(() => {
  const asset=name=>new URL(name,document.baseURI).href;
  class JohnPortrait extends HTMLElement {
    connectedCallback(){
      if(this.firstChild)return;
      const img=document.createElement('img');img.src=asset('john-portrait.jpg?v=33');img.alt='Портрет Джона';img.width=160;img.height=160;
      this.append(img);
    }
  }
  class JohnVideo extends HTMLElement {
    connectedCallback(){
      if(this.firstChild)return;
      const clip=this.getAttribute('clip')||'intro';
      if(!/^(intro|step-[0-5])$/.test(clip))return;
      const stage=document.createElement('div');stage.className='john-video-stage';
      const video=document.createElement('video');
      video.poster=asset('john-portrait.jpg?v=33');
      for(const ext of ['webm','mp4']){
        const source=document.createElement('source');source.src=asset('john-video-v33/'+clip+'.'+ext);
        source.type=ext==='webm'?'video/webm':'video/mp4';video.append(source);
      }
      video.controls=true;video.playsInline=true;video.preload='auto';video.setAttribute('aria-label','Видео Джона');
      const play=document.createElement('button');play.type='button';play.className='john-play';play.textContent='Включить видео со звуком';
      const message=document.createElement('p');message.className='john-video-error';message.hidden=true;message.textContent='Видео не загрузилось. Можно переключиться на текст.';
      const attempt=()=>{
        video.play().then(()=>{play.hidden=true;}).catch(()=>{play.hidden=false;});
      };
      play.onclick=attempt;
      video.addEventListener('playing',()=>{play.hidden=true;});
      video.addEventListener('pause',()=>{if(!video.ended)play.hidden=false;});
      video.addEventListener('ended',()=>{play.textContent='Повторить видео';play.hidden=false;});
      video.addEventListener('error',()=>{play.hidden=true;message.hidden=false;});
      stage.append(video,play);this.append(stage,message);this.video=video;
      attempt();
    }
    disconnectedCallback(){this.video?.pause();}
  }
  if(!customElements.get('john-avatar'))customElements.define('john-avatar',JohnPortrait);
  if(!customElements.get('john-video'))customElements.define('john-video',JohnVideo);
  let utterance=null;
  function stop(){
    const old=utterance;utterance=null;if(window.speechSynthesis)window.speechSynthesis.cancel();
    if(old?._button)old._button.textContent='Прочитать текст';
  }
  function read(text,button){
    const same=utterance?._button===button;stop();if(same)return;
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){button.textContent='Озвучка недоступна';return;}
    const u=new SpeechSynthesisUtterance(text);u._button=button;utterance=u;u.lang='ru-RU';u.rate=.88;
    const voice=speechSynthesis.getVoices().find(v=>/^ru(?:-|$)/i.test(v.lang)&&v.localService)||speechSynthesis.getVoices().find(v=>/^ru(?:-|$)/i.test(v.lang));
    if(voice)u.voice=voice;
    button.textContent='Остановить озвучку';
    const done=()=>{if(utterance===u){utterance=null;button.textContent='Прочитать текст';}};
    u.onend=done;u.onerror=done;speechSynthesis.speak(u);
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-john-read]');if(b)read(b.dataset.johnRead,b);});
  window.JohnAvatar={read,stop};
})();
