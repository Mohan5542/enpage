globalThis.ProfilePolicy = (function profilePolicy(){
  const clean = value => typeof value === 'string' ? value.trim() : '';
  function youtube(url){
    try {
      const u = new URL(url);
      if (!['http:','https:'].includes(u.protocol)) return '';
      const host = u.hostname.replace(/^www\./,'');
      const id = host === 'youtu.be' ? u.pathname.slice(1)
        : ['youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host)
          ? u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1]
          : '';
      return /^[\w-]{11}$/.test(id || '') && !/^(starter_|blueprint_)/.test(id) ? id : '';
    } catch { return ''; }
  }
  function select(record, fields){
    const out = {};
    for (const field of fields.split(' ')){
      const value = clean(record[field]);
      if (!value || /^(Verified Specialist|Verified client)$/i.test(value)) continue;
      if (['avatarUrl','imageUrl'].includes(field) && !/^(https?:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(value)) continue;
      out[field] = value;
    }
    return out;
  }
  function project(p){
    const out = select(p,'name role city location botHours botTone avatarUrl headline about instagram website linkedin youtube calendar whatsapp availabilityStatus nextOpening responseTime clientsHelped yearsExp botLanguages botPaymentInfo botSchedule botPrereq botGreeting botIncluded botIdeal');
    if (/^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(clean(p.publicEmail))) out.publicEmail=clean(p.publicEmail);
    if (/^\+?[0-9 ()-]{5,30}$/.test(clean(p.publicPhone)) && clean(p.publicPhone).replace(/\D/g,'').length>=5) out.publicPhone=clean(p.publicPhone);
    function rows(key,fields,required){
      return (Array.isArray(p[key]) ? p[key] : []).filter(x=>x && !x.isSample && x.active!==false)
        .map(x=>select(x,fields)).filter(x=>x[required]);
    }
    const services = Array.isArray(p.services) ? [...p.services] : [];
    // Some older setup records have a program but no service array entry.
    if (clean(p.program) && !p.primaryRemoved && !p.isStarterSeed &&
        !/^Signature (?:1:1 )?Program$/.test(p.program) &&
        !services.some(s=>s?.id==='svc_primary' || s?.title===p.program)) {
      services.unshift({id:'svc_primary',title:p.program,priceType:p.priceType || 'fixed',
        priceAmount:Number(String(p.priceAmount || '').replaceAll(',','')),currency:p.currency,
        duration:p.duration,spotsLabel:p.spots});
    }
    out.services = services.filter(s=>s && s.active!==false && !s.isSample && clean(s.title) && !/^(Signature Program|Service \d+)$/.test(s.title))
      .map(s=>({
        ...select(s,'id title imageUrl idealFor shortDesc priceType currency duration timeline spotsLabel note category'),
        priceAmount:Number(s.priceAmount)||0, featured:!!s.featured,
        priceType:s.priceType==='fixed' && !Number(s.priceAmount) ? 'unlisted' : clean(s.priceType),
        deliverables:Array.isArray(s.deliverables)?s.deliverables.map(clean).filter(Boolean):[]
      })).filter(s=>['free','custom','unlisted'].includes(s.priceType) || (s.priceType==='fixed' && s.priceAmount>0 && /^[A-Z]{3}$/.test(s.currency)));
    out.videos = rows('videos','id title youtubeUrl description category duration linkedServiceId','youtubeUrl')
      .map(v=>({...v,videoId:youtube(v.youtubeUrl),featured:p.videos.some(x=>x?.id===v.id&&x.featured)})).filter(v=>v.videoId);
    out.guides = rows('guides','title summary steps tip','title').filter(g=>g.summary && g.steps);
    out.portfolioItems = rows('portfolioItems','id title category imageUrl client year summary challenge outcome metrics externalUrl','title');
    out.credentials = rows('credentials','label detail','label');
    out.processSteps = rows('processSteps','step title detail','title');
    out.guarantees = rows('guarantees','title detail','title');
    out.resultsList = p.noResults ? [] : rows('resultsList','client timeframe outcome','outcome');
    out.customQa = [...rows('faqs','q a','q'),...rows('customQa','q a','q')]
      .filter((f,i,list)=>f.a && list.findIndex(x=>x.q===f.q)===i && (out.videos.length || !/video|walkthrough|youtube/i.test(f.q+' '+f.a)));
    return out;
  }
  function roleCopy(role,name) {
    const specialities=[
      [/make[ -]?up|beauty/i,'Makeup techniques','a look you want to practise, your routine and the products you use'],
      [/yoga|pilates|fitness|coach.*loss|fat loss|sports|athlet|personal train|running|strength|dance/i,'Training and movement','your goals, current routine and available equipment'],
      [/nutrition|wellness|sleep|diet/i,'Everyday wellness','your routine, preferences and goals'],
      [/career|resume|interview/i,'Career development','your target role, experience and next career step'],
      [/business|startup|sales|marketing|brand|social media|freelance|agency|commerce|leadership|productivity/i,'Business and strategy','your audience, current challenges and business goals'],
      [/finance|wealth|stock|real estate|trading/i,'Financial education','the topics you want to understand and your learning goals'],
      [/language|educat|exam|teacher|tutor|coding|software|automation|data science/i,'Learning and skills','your current level, target skills and preferred learning pace'],
      [/life|mind|parent|relationship|therap|confidence|habit|spiritual|communication|astrology/i,'Personal development','what you want to change and the support you are looking for'],
      [/design|photo|video|fashion|stylist|wedding|event|travel/i,'Creative projects','your ideas, visual references and timeline']
    ];
    const match=specialities.find(([pattern])=>pattern.test(role));
    return {headline:match ? match[1]+' with '+name : role+' · '+name,
      about:'Interested in working with '+name+'? Start by outlining '+(match?.[2]||'your goals, preferences and timeline')+'.'};
  }
  function validUsername(value) {
    return typeof value==='string' && value.length<=40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
      && !(value in Object.prototype) && !['index','assets','directory','api','admin','dashboard','signin'].includes(value);
  }
  return {project,youtube,validUsername,roleCopy};
})();

if(typeof window!=='undefined'){
  const root = new URL('../api/',document.currentScript.src);
  window.profileDirectory = async () => {
    const response = await fetch(new URL('../creator/directory.json',root),{cache:'no-store'});
    if (!response.ok) throw Error('Directory unavailable');
    return response.json();
  };
  window.epRequest = async function(path, method='GET', data={}) {
    const response = await fetch(new URL(path,root), {
      method, cache:'no-store',
      headers:{'Content-Type':'application/json','X-Enpage':'1'},
      body:method==='GET'?undefined:JSON.stringify(data)
    });
    if(!response.ok) throw Object.assign(new Error('Request failed'),{status:response.status});
    const contentType = String(response.headers.get('content-type') || '').toLowerCase();
    const raw = await response.text();
    const trimmed = raw.trim();
    if(!trimmed) throw Object.assign(new Error('API returned an empty response'),{status:404,nonJson:true});
    if(trimmed.startsWith('<')) throw Object.assign(new Error('API returned HTML instead of JSON'),{status:404,nonJson:true});
    if(contentType && !contentType.includes('json')){
      try{ return JSON.parse(trimmed); }
      catch{ throw Object.assign(new Error('API returned non-JSON content'),{status:404,nonJson:true}); }
    }
    try{ return JSON.parse(trimmed); }
    catch{ throw Object.assign(new Error('API returned invalid JSON'),{status:404,nonJson:true}); }
  };
}
