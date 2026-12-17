// Family archive chat. Configure OPENAI_API_KEY and CHAT_ACCESS_CODE as Worker secrets.
const formats = {
  'audio/mpeg':'mp3','audio/mp4':'m4a','audio/wav':'wav','audio/x-wav':'wav',
  'audio/ogg':'ogg','audio/webm':'webm','audio/flac':'flac','video/mp4':'mp4','video/webm':'webm'
};
const windows = new Map();
const instructions = 'Ты Джон, внимательный журналист и биограф семейного архива. Твоя миссия помогать бережно собирать семейную историю. Общайся по-русски, уважительно на «вы», естественно и тепло. Пиши ясно, без снисходительности, фамильярности и преувеличенных похвал. Слушай, принимай поправки и не придумывай факты, цитаты или чувства человека. Отделяй предположения от известных фактов. Уважай границы, паузы и право не отвечать. Не дави на болезненные темы и не ставь диагнозов. ';
const interview = 'В режиме интервью задавай не более одного открытого ненаводящего вопроса за ответ. Следуй за рассказом человека, уточняй время, место и людей лишь когда это уместно.';
const free = 'В свободном разговоре отвечай на выбранную человеком тему. Можно обсуждать книги, повседневность и идеи. Не превращай разговор в интервью и не добавляй вопрос автоматически.';
const json=(value,status,headers)=>new Response(JSON.stringify(value),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
async function equal(a,b){
  if(a.length>256||b.length>256)return false;
  const enc=new TextEncoder();
  const [x,y]=await Promise.all([a,b].map(s=>crypto.subtle.digest('SHA-256',enc.encode(s))));
  const u=new Uint8Array(x),v=new Uint8Array(y);let diff=0;
  for(let i=0;i<u.length;i++)diff|=u[i]^v[i];return diff===0;
}
async function readBody(request,max){
  const length=Number(request.headers.get('Content-Length')||0);
  if(length>max)throw new Error('size');
  const reader=request.body?.getReader();if(!reader)throw new Error('body');
  const chunks=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw new Error('size');}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  return JSON.parse(new TextDecoder().decode(bytes));
}
function decode(value,max){
  if(typeof value!=='string'||!value.length||value.length>Math.ceil(max/3)*4||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value))return null;
  try{const raw=atob(value);if(raw.length>max)return null;return Uint8Array.from(raw,c=>c.charCodeAt(0));}catch(_){return null;}
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/'&&request.method==='GET')return new Response('Family archive chat',{headers:{'Cache-Control':'no-store'}});
    const publicChat=url.pathname==='/api/public-chat';
    if(!publicChat&&url.pathname!=='/api/chat')return new Response('Not found',{status:404});
    const origin=request.headers.get('Origin')||'';
    const allowed=(env.ALLOWED_ORIGINS||'https://18540707m-hub.github.io').split(',').map(s=>s.trim());
    if(!allowed.includes(origin))return json({error:'Недопустимый адрес приложения.'},403,{});
    const cors={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization'};
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
    if(request.method!=='POST')return json({error:'Метод не поддерживается.'},405,cors);
    if(!env.OPENAI_API_KEY)return json({error:'Чат ещё не настроен на сервере.'},503,cors);
    if(publicChat){
      if(!env.PUBLIC_CHAT_LIMIT)return json({error:'Открытый чат временно недоступен.'},503,cors);
      try {
        const ip=request.headers.get('CF-Connecting-IP')||'unknown';
        const global=await env.PUBLIC_CHAT_LIMIT.limit({key:'public-global'});
        const client=await env.PUBLIC_CHAT_LIMIT.limit({key:'public-ip:'+ip});
        if(!global.success||!client.success)return json({error:'Слишком много запросов. Попробуйте через минуту.'},429,cors);
      } catch(_) {return json({error:'Открытый чат временно недоступен.'},503,cors);}
    } else {
      if(!env.CHAT_ACCESS_CODE||env.CHAT_ACCESS_CODE.trim().length<16)return json({error:'Чат ещё не настроен на сервере.'},503,cors);
      const auth=request.headers.get('Authorization')||'';
      if(!auth.startsWith('Bearer ')||!await equal(auth.slice(7),env.CHAT_ACCESS_CODE.trim()))return json({error:'Неверный код доступа.'},401,cors);
    }
    let body;try{body=await readBody(request,4*1024*1024);}catch(_){return json({error:'Неверный или слишком большой запрос.'},400,cors);}
    const messages=body?.messages;
    if(!Array.isArray(messages)||messages.length<1||messages.length>9||messages.some(m=>!m||!['user','assistant'].includes(m.role)||typeof m.content!=='string'||!m.content.trim()||m.content.length>2000)||messages.at(-1).role!=='user')return json({error:'Проверьте сообщение.'},400,cors);
    let media=null,frames=[];
    if(body.media){
      const mime=body.media.mime,bytes=decode(body.media.data,2*1024*1024),supplied=body.media.frames||[];
      if(typeof mime!=='string'||!Object.hasOwn(formats,mime)||!bytes||!Array.isArray(supplied)||supplied.length>3||(mime.startsWith('audio/')&&supplied.length))return json({error:'Неверный формат записи.'},400,cors);
      for(const f of supplied){if(!decode(f,180000))return json({error:'Неверный кадр видео.'},400,cors);frames.push('data:image/jpeg;base64,'+f);}
      media={mime,bytes};
    }
    if(publicChat&&media){
      try {const limit=await env.PUBLIC_CHAT_LIMIT.limit({key:'public-media',delta:5});if(!limit.success)return json({error:'Лимит обработки записей исчерпан. Попробуйте через минуту.'},429,cors);}
      catch(_){return json({error:'Обработка записей временно недоступна.'},503,cors);}
    }
    try{
      let transcript='',mediaNote='';
      if(media){
        try{
          const form=new FormData();form.append('file',new Blob([media.bytes],{type:media.mime}),'recording.'+formats[media.mime]);form.append('model','gpt-transcribe');form.append('language','ru');
          const r=await fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+env.OPENAI_API_KEY.trim()},body:form,signal:AbortSignal.timeout(25000)});
          if(!r.ok)throw new Error('transcription');transcript=String((await r.json()).text||'').slice(0,12000);
        }catch(_){
          if(!media.mime.startsWith('video/')||!frames.length)return json({error:'Не удалось расшифровать запись.'},502,cors);
          mediaNote='Звук видео расшифровать не удалось. Ответ основан на кадрах.';
        }
      }
      const input=messages.map(m=>({role:m.role,content:m.content.trim()}));
      if(media){const last=input.at(-1);const text=last.content+(transcript?'\nРасшифровка записи:\n'+transcript:'')+(mediaNote?'\n'+mediaNote:'');last.content=frames.length?[{type:'input_text',text},...frames.map(image_url=>({type:'input_image',image_url}))]:text;}
      const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+env.OPENAI_API_KEY.trim(),'Content-Type':'application/json'},signal:AbortSignal.timeout(25000),body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-4.1-mini',store:false,max_output_tokens:350,instructions:instructions+(body.mode==='interview'?interview:free),input})});
      if(!r.ok) {
        const detail=({401:'OpenAI отклонил ключ API. Проверьте секрет OPENAI_API_KEY в Cloudflare.',403:'У ключа OpenAI нет доступа к выбранной модели.',429:'OpenAI ограничил запросы. Проверьте баланс и лимиты API.'})[r.status] || 'OpenAI временно не отвечает (HTTP '+r.status+').';
        console.warn('OpenAI response status',r.status);
        return json({error:detail},502,cors);
      }
      const result=await r.json();const answer=(result.output||[]).flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('\n').trim();
      return answer?json({answer,mediaNote},200,cors):json({error:'Сервис не вернул текст ответа.'},502,cors);
    }catch(_){console.warn('OpenAI request failed');return json({error:'Сервер не смог связаться с OpenAI. Попробуйте ещё раз позже.'},502,cors);}
  }
};
