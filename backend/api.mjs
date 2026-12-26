const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const fail=(error,status=400)=>json({ok:false,error},status);
export async function api(request,env){
 const url=new URL(request.url), path=url.pathname;
 if(path==='/api/auth/config')return json({enabled:false,google:false});
 if(path==='/api/auth/me')return json({user:null,authenticated:false});
 if(path==='/api/auth/logout')return json({ok:true});
 if(path.startsWith('/api/auth/'))return fail('api_key_missing',503);
 if(path==='/api/pay/status')return json({keysBound:false,mode:'setup',ready:false,project:env.SHIPSITE_PROJECT_ID,products:[]});
 if(path==='/api/pay/plan')return json({ok:true,plan:'free',active:false,tier:'free',status:'free',period:'local_day',batch_limit:1,row_limit:200,image_limit:200,remaining:null,reset_at:null,rules:'none',group_review:false,delivery_due_at:null});
 if(path.startsWith('/api/pay/'))return request.method==='GET'?Response.redirect(url.origin+'/pricing/',303):fail('sales_paused',403);
 if(['/api/tool/rules/module','/api/tool/batches/complete','/api/tool/export/authorize','/api/tool/export/consume'].includes(path)){
  if(request.method!=='POST')return fail('method_not_allowed',405);
  if(request.headers.get('origin')!==url.origin)return fail('invalid_origin',403);
  // Only subscribers use server reservations; free matching and exports run in the browser.
  return fail('plan_required',403);
 }
 if(request.method!=='POST'||!['/api/_site/contact','/api/_site/events'].includes(path))return fail('not_found',404);
 const origin=request.headers.get('origin');if(origin&&origin!==url.origin)return fail('invalid_origin',403);
 if(Number(request.headers.get('content-length'))>32768)return fail('too_large',413);
 const body=await request.json().catch(()=>null);if(!body||JSON.stringify(body).length>24576)return fail('invalid_request');
 const now=new Date().toISOString();
 if(path.endsWith('/contact')){
  const {name='',email,message}=body;
  if(typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||typeof message!=='string'||!message.trim()||message.length>4000||typeof name!=='string'||name.length>180)return fail('invalid_message');
  const id='msg_'+crypto.randomUUID().replaceAll('-','').slice(0,16);
  await env.DB.prepare('INSERT INTO shipsite_contact_messages(id,path,payload,created_at) VALUES(?,?,?,?)').bind(id,'/contact/',JSON.stringify({name,email,message}),now).run();
  return json({ok:true,id});
 }
 if(!/^(page_view|file_selected|task_start|task_complete|task_error|cta_click|price_view|paywall_shown|download|export|tool_start|tool_success|tool_error)$/.test(body.name))return fail('invalid_event');
 const props={};for(const [key,value] of Object.entries(body.props||{})){
  if(/^(retry|entrance|probe|site_version_id|tool|tool_id|operation|capability|reason|error|code|moment|offer|product|variant|experiment|where|tier|plan|format|source|action|duration_ms)$/.test(key)&&['number','string','boolean'].includes(typeof value)&&String(value).length<150)props[key]=value;
 }
 const page=/^\/[a-z0-9/-]{0,120}$/.test(body.path)?body.path:'/';
 await env.DB.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),body.name,page,JSON.stringify(props),now,'').run();
 return json({ok:true});
}
