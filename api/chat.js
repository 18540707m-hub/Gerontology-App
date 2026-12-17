const crypto = require('node:crypto');

// A private family chat. The OpenAI key and access code exist only on the server.
const windows = new Map();
const digest = s => crypto.createHash('sha256').update(s).digest();
const equal = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));
const formats = {
  'audio/mpeg':'mp3', 'audio/mp4':'m4a', 'audio/wav':'wav', 'audio/x-wav':'wav',
  'audio/ogg':'ogg', 'audio/webm':'webm', 'audio/flac':'flac',
  'video/mp4':'mp4', 'video/webm':'webm'
};
function decodeBase64(value, max) {
  if (typeof value !== 'string' || !value.length || value.length > Math.ceil(max/3)*4 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) return null;
  const bytes=Buffer.from(value,'base64');
  return bytes.length && bytes.length<=max ? bytes : null;
}
async function transcribe(bytes, mime, key) {
  const form=new FormData();
  form.append('file',new Blob([bytes],{type:mime}),`recording.${formats[mime]}`);
  form.append('model','gpt-transcribe');
  form.append('language','ru');
  const r=await fetch('https://api.openai.com/v1/audio/transcriptions',{
    method:'POST',headers:{Authorization:`Bearer ${key}`},body:form,signal:AbortSignal.timeout(25000)
  });
  if (!r.ok) throw new Error('transcription');
  const data=await r.json(); return String(data.text || '').slice(0,12000);
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin;
  const allowed = (process.env.ALLOWED_ORIGINS || 'https://18540707m-hub.github.io').split(',').map(s => s.trim());
  let sameOrigin = false;
  try { const url = new URL(origin); sameOrigin = url.protocol === 'https:' && url.host === req.headers.host; } catch (_) {}
  if (!origin || (!sameOrigin && !allowed.includes(origin))) return res.status(403).json({error:'Недопустимый адрес приложения.'});
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({error:'Метод не поддерживается.'});
  const code = process.env.CHAT_ACCESS_CODE;
  const key = process.env.OPENAI_API_KEY;
  if (!code || code.length < 16 || !key) return res.status(503).json({error:'Чат ещё не настроен на сервере.'});
  const supplied = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!supplied || !equal(supplied, code)) return res.status(401).json({error:'Неверный код доступа.'});
  const now = Date.now(), bucket = Math.floor(now / 600000);
  const rateKey = `${req.headers['x-forwarded-for'] || 'family'}:${bucket}`;
  if (windows.size > 1000) windows.clear();
  const count = windows.get(rateKey) || 0;
  if (count >= 20) return res.status(429).json({error:'Слишком много запросов. Попробуйте позже.'});
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch (_) { return res.status(400).json({error:'Неверный запрос.'}); }
  const messages = body && body.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 9 ||
      messages.some(m => !m || !['user','assistant'].includes(m.role) || typeof m.content !== 'string' || !m.content.trim() || m.content.length > 2000) ||
      messages[messages.length - 1].role !== 'user') return res.status(400).json({error:'Проверьте длину сообщения.'});
  let media=null, frames=[];
  if (body.media) {
    const mime=body.media.mime;
    const bytes=decodeBase64(body.media.data,2*1024*1024);
    if (!Object.hasOwn(formats,mime) || !bytes) return res.status(400).json({error:'Формат или размер записи не поддерживается.'});
    const supplied=body.media.frames || [];
    if (!Array.isArray(supplied) || supplied.length>3 || (mime.startsWith('audio/') && supplied.length)) return res.status(400).json({error:'Неверные кадры видео.'});
    for (const f of supplied) {
      const image=decodeBase64(f,180000);
      if (!image) return res.status(400).json({error:'Кадр видео слишком большой.'});
      frames.push(`data:image/jpeg;base64,${f}`);
    }
    media={mime,bytes};
  }
  windows.set(rateKey, count + 1);
  try {
    let transcript='', mediaNote='';
    if (media) {
      try { transcript=await transcribe(media.bytes,media.mime,key); }
      catch (_) {
        if (!media.mime.startsWith('video/') || !frames.length) return res.status(502).json({error:'Не удалось расшифровать запись.'});
        mediaNote='Звук видео расшифровать не удалось. Ответ основан на кадрах.';
      }
    }
    const input=messages.map(m=>({role:m.role,content:m.content.trim()}));
    if (media) {
      const last=input[input.length-1];
      const text=last.content+(transcript ? `\nРасшифровка выбранной записи:\n${transcript}` : '')+(mediaNote ? `\n${mediaNote}` : '');
      last.content=frames.length ? [{type:'input_text',text},...frames.map(image_url=>({type:'input_image',image_url}))] : text;
    }
    const response = await fetch('https://api.openai.com/v1/responses', {
      method:'POST', signal:AbortSignal.timeout(25000),
      headers:{'Authorization':`Bearer ${key}`, 'Content-Type':'application/json'},
      body:JSON.stringify({model:process.env.OPENAI_MODEL || 'gpt-4.1-mini', store:false,
        max_output_tokens:450,
        instructions: 'Ты Джон, внимательный журналист и биограф. Твоя миссия помогать работать над семейным архивом. Общайся по-русски, уважительно на «вы», естественно и тепло. Пиши ясно, без снисходительности, фамильярности и преувеличенных похвал. Слушай, принимай поправки и не придумывай факты, цитаты или чувства человека. Отделяй предположения от известных фактов. Уважай границы, паузы и право не отвечать. Не дави на болезненные темы и не ставь диагнозов. ' +
          (body.mode==='interview' ? 'В режиме интервью задавай не более одного открытого ненаводящего вопроса за ответ. Следуй за рассказом человека, уточняй время, место и людей лишь когда это уместно. Не предполагай, что событие произошло.' : 'В свободном разговоре отвечай на выбранную человеком тему. Можно обсуждать книги, повседневность, идеи и любые другие допустимые темы. Не превращай разговор в интервью и не добавляй вопрос автоматически.'),
        input})
    });
    if (!response.ok) return res.status(502).json({error:'Сервис ответов временно недоступен. Проверьте настройки API и баланс.'});
    const result = await response.json();
    const answer = (result.output || []).flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('\n').trim();
    if (!answer) return res.status(502).json({error:'Сервис не вернул текст ответа.'});
    return res.status(200).json({answer,mediaNote});
  } catch (_) { return res.status(502).json({error:'Не удалось получить ответ. Попробуйте позже.'}); }
};
