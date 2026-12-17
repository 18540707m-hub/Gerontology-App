(() => {
  let utterance=null;
  function stop(){
    const old=utterance;utterance=null;if(window.speechSynthesis)window.speechSynthesis.cancel();
    if(old?._button)old._button.textContent='Прочитать устройством';
  }
  function read(text,button){
    const same=utterance?._button===button;stop();if(same)return;
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){button.textContent='Озвучка недоступна';return;}
    const u=new SpeechSynthesisUtterance(text);u._button=button;utterance=u;u.lang='ru-RU';u.rate=.88;
    const voice=speechSynthesis.getVoices().find(v=>/^ru(?:-|$)/i.test(v.lang)&&v.localService)||speechSynthesis.getVoices().find(v=>/^ru(?:-|$)/i.test(v.lang));
    if(voice)u.voice=voice;
    button.textContent='Остановить озвучку';
    const done=()=>{if(utterance===u){utterance=null;button.textContent='Прочитать устройством';}};
    u.onend=done;u.onerror=done;speechSynthesis.speak(u);
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-john-read]');if(b)read(b.dataset.johnRead,b);});
  window.JohnAvatar={read,stop};
})();
