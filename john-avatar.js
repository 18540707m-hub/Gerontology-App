(() => {
  let serial=0,enabled=false,utterance=null,lastText='Здравствуйте! Я Джон. Помогу вам собрать семейный архив.',voiceStatus='';
  const synth=window.speechSynthesis;
  try{enabled=localStorage.getItem('john-voice-v1')==='on';}catch(_){}
  const portrait=id=>`<svg viewBox="0 0 180 180" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="bg${id}" cx=".35" cy=".25" r=".85"><stop stop-color="#80648f"/><stop offset="1" stop-color="#30233e"/></radialGradient>
    <linearGradient id="skin${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5cfaa"/><stop offset=".56" stop-color="#dca383"/><stop offset="1" stop-color="#b57565"/></linearGradient>
    <linearGradient id="coat${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4b5965"/><stop offset="1" stop-color="#26323e"/></linearGradient>
    <linearGradient id="hair${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e1d9ce"/><stop offset=".5" stop-color="#a7a2a4"/><stop offset="1" stop-color="#746d79"/></linearGradient>
    <clipPath id="clip${id}"><circle cx="90" cy="90" r="86"/></clipPath>
  </defs>
  <circle cx="90" cy="90" r="89" fill="#a5cdb3"/><circle cx="90" cy="90" r="87" fill="#483552"/>
  <g clip-path="url(#clip${id})">
    <circle cx="90" cy="90" r="86" fill="url(#bg${id})"/>
    <path d="M-3 145 Q42 113 82 113 L101 113 Q145 116 184 147 V185 H-3Z" fill="url(#coat${id})"/>
    <path d="M65 119 L90 163 116 119 104 111 76 111Z" fill="#e7dfd0"/>
    <path d="M80 98 L78 118 Q90 133 103 118 L100 96Z" fill="url(#skin${id})"/>
    <path d="M79 116 L90 128 101 116 109 122 98 139 90 129 82 139 71 122Z" fill="#f3e9d8"/>
    <path d="M87 128 L94 128 97 139 90 160 84 139Z" fill="#527c68"/>
    <path d="M63 117 L52 131 66 137 59 145 87 174 74 129Z M116 117 L130 132 116 138 123 145 94 174 106 130Z" fill="#52606a" stroke="#29323e" stroke-width="1.5"/>
    <g class="john-head">
      <path d="M57 65 Q48 54 49 76 Q50 88 59 87 M121 64 Q131 55 130 76 Q128 88 119 87" fill="url(#skin${id})" stroke="#a86e61" stroke-width="1.5"/>
      <path d="M56 57 Q58 27 90 26 Q121 26 125 58 L120 87 Q116 105 101 113 Q90 120 79 113 Q61 103 57 85Z" fill="url(#skin${id})" stroke="#a87264" stroke-width="1.5"/>
      <path d="M56 73 Q48 61 50 49 Q50 33 67 26 Q77 17 94 21 Q112 19 124 34 Q133 44 124 68 L120 72 117 53 Q105 48 98 39 Q83 53 60 52Z" fill="url(#hair${id})" stroke="#736b75" stroke-width="1.5"/>
      <g fill="none" stroke="#ece1d8" stroke-linecap="round" opacity=".65" stroke-width="1.8">
        <path d="M56 44 Q71 27 90 27 M62 47 Q82 43 97 29 M83 45 Q97 38 103 29 M105 32 Q117 36 123 46 M52 54 L55 62 M120 52 L123 60"/>
      </g>
      <path d="M65 65 Q73 60 81 64 M99 64 Q109 60 116 65" fill="none" stroke="#77656a" stroke-width="3.2" stroke-linecap="round"/>
      <g class="john-eyes">
        <ellipse cx="74" cy="72" rx="5.5" ry="3.5" fill="#f6e3d1"/><ellipse cx="106" cy="72" rx="5.5" ry="3.5" fill="#f6e3d1"/>
        <circle cx="75" cy="72" r="2.8" fill="#4a484c"/><circle cx="105" cy="72" r="2.8" fill="#4a484c"/>
        <circle cx="76" cy="71" r=".8" fill="#fff"/><circle cx="106" cy="71" r=".8" fill="#fff"/>
      </g>
      <g fill="#ede5d2" fill-opacity=".1" stroke="#51494e" stroke-width="2.1">
        <rect x="61" y="66" width="24" height="16" rx="6"/><rect x="95" y="66" width="24" height="16" rx="6"/>
        <path d="M85 71 Q90 68 95 71 M61 70 L56 67 M119 70 L124 67" fill="none"/>
      </g>
      <path d="M89 71 Q86 84 84 87 Q89 91 95 87" fill="none" stroke="#aa7263" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M62 84 Q69 88 76 86 M104 86 Q112 89 118 84 M73 94 Q74 99 78 102 M107 94 Q106 100 102 103" fill="none" stroke="#ae796b" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>
      <path class="john-mouth" d="M80 98 Q90 103 100 98 Q91 106 80 98Z" fill="#855659" stroke="#88565a" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M84 108 Q90 110 96 108" fill="none" stroke="#bd8674" stroke-width="1.2" stroke-linecap="round"/>
    </g>
  </g></svg>`;
  class JohnPortrait extends HTMLElement{
    connectedCallback(){if(!this.firstChild){this.setAttribute('role','img');this.setAttribute('aria-label','Портрет Джона');this.innerHTML=portrait(++serial);}}
  }
  if(!customElements.get('john-avatar'))customElements.define('john-avatar',JohnPortrait);
  function state(value){document.documentElement.dataset.johnState=value;}
  function controls(){
    document.querySelectorAll('[data-john-voice]').forEach(b=>{
      b.textContent=enabled?'Выключить голос':'Включить голос';b.setAttribute('aria-pressed',String(enabled));
      b.disabled=!synth;b.title=synth?'Озвучка голосом браузера. Некоторые голоса используют интернет.':'Озвучка недоступна в этом браузере';
    });
    document.querySelectorAll('[data-john-voice-status]').forEach(e=>e.textContent=voiceStatus);
  }
  function stop(){if(synth)synth.cancel();utterance=null;state('idle');}
  function speak(text){
    if(text)lastText=text;
    if(!enabled||!synth||!lastText)return;
    stop();
    const voices=synth.getVoices(),russian=voices.filter(v=>/^ru(?:-|$)/i.test(v.lang));
    if(voices.length&&!russian.length){voiceStatus='Русский голос в браузере не найден.';enabled=false;controls();return;}
    const u=new SpeechSynthesisUtterance(lastText);utterance=u;u.lang='ru-RU';u.rate=.88;u.pitch=.92;
    if(russian.length)u.voice=russian.find(v=>v.localService)||russian[0];
    u.onstart=()=>{if(utterance===u)state('speaking');};
    u.onend=()=>{if(utterance===u){utterance=null;state('idle');}};
    u.onerror=e=>{if(utterance!==u)return;utterance=null;state('idle');if(e.error!=='interrupted'&&e.error!=='canceled'){voiceStatus='Озвучка недоступна. Проверьте голосовой движок устройства.';controls();}};
    synth.speak(u);
  }
  function toggle(){
    enabled=!enabled;voiceStatus=enabled?'Голос браузера может использовать интернет.':'';
    try{localStorage.setItem('john-voice-v1',enabled?'on':'off');}catch(_){}
    controls();if(enabled)speak(lastText);else stop();
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-john-voice]'))toggle();});
  window.addEventListener('john:state',e=>{if(e.detail==='listening'||e.detail==='thinking'){stop();state(e.detail);}else if(e.detail==='idle'&&document.documentElement.dataset.johnState!=='speaking')state('idle');});
  window.addEventListener('john:reply',e=>speak(String(e.detail||'')));
  window.addEventListener('john:guide',e=>speak(String(e.detail||'')));
  window.JohnAvatar={speak,stop,refresh:controls};
  if(synth)synth.addEventListener('voiceschanged',controls);
  document.addEventListener('DOMContentLoaded',controls);
  state('idle');
})();
