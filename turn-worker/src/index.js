export default {
  async fetch(req, env) {
    const cors = {'Access-Control-Allow-Origin':'*','Content-Type':'application/json'};
    if (req.method === 'OPTIONS') return new Response(null,{headers:{...cors,'Access-Control-Allow-Headers':'*'}});
    const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/'+env.TURN_KEY_ID+'/credentials/generate-ice-servers',{
      method:'POST',
      headers:{Authorization:'Bearer '+env.TURN_API_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify({ttl:43200})
    });
    return new Response(await r.text(),{status:r.status,headers:cors});
  }
}
