const https=require('https'),fs=require('fs'),os=require('os'),path=require('path');
const {chromium}=require('playwright'),{execFileSync}=require('child_process'),crypto=require('crypto');
process.chdir(__dirname);
// Throwaway certificate for the fake ESPN server
if(!fs.existsSync('k.pem'))execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout','k.pem','-out','c.pem','-days','365','-subj','/CN=test'],{stdio:'ignore'});
const EXT=path.resolve('../extension'),ID=crypto.createHash('sha256').update(Buffer.from(JSON.parse(fs.readFileSync('../extension/manifest.json')).key,'base64')).digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)));
const ME='{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}',YOU='{11111111-2222-3333-4444-555555555555}',L=609447951;
const T='96febd07-52b0-44ee-b5b4-fc5732fe96e9',U='7651b83e-78f1-4d07-b6ce-320b068d068c',V='e54b257b-63f5-454f-8940-e8570a5f907c';
let writes=[],reject=false,moved=false;const P=(playerId,fullName)=>({playerId,playerPoolEntry:{player:{fullName}}});
const it=[{type:'TRADE',playerId:20,fromTeamId:2,toTeamId:1},{type:'TRADE',playerId:10,fromTeamId:1,toTeamId:2}];
const pend=[{id:T,teamId:1,type:'TRADE_PROPOSAL',items:it},{id:U,teamId:2,type:'TRADE_PROPOSAL',items:it},{id:V,teamId:2,type:'TRADE_ACCEPT',items:it}];
https.createServer({key:fs.readFileSync('k.pem'),cert:fs.readFileSync('c.pem')},(q,r)=>{const h=q.headers.host,ck=q.headers.cookie||'';
 if(h.startsWith('lm-api')){if(!ck.includes('espn_s2=secret')){r.writeHead(401);return r.end('{}')}
  if(h.includes('writes')){let b='';q.on('data',d=>b+=d);q.on('end',()=>{writes.push(JSON.parse(b));if(reject){r.writeHead(409);return r.end(JSON.stringify({messages:['Trade deadline has passed']}))}r.end(JSON.stringify({id:T,status:'PENDING'}))});return}
  return r.end(JSON.stringify({scoringPeriodId:63,settings:{name:'Extension Test League',tradeSettings:{revisionHours:24}},pendingTransactions:pend,teams:[{id:1,name:"Richard's Rowdy Team",owners:[ME],roster:{entries:moved?[]:[P(10,'Jayson Tatum')]}},{id:2,name:"Michael's Magnificent Team",owners:[YOU],roster:{entries:[P(20,'Bam Adebayo')]}}]}))}
 r.setHeader('content-type','text/html');r.end('<h1>'+h+'</h1>')}).listen(8443,async()=>{
 const c=await chromium.launchPersistentContext(fs.mkdtempSync(os.tmpdir()+'/p'),{channel:'chromium',headless:true,ignoreHTTPSErrors:true,args:['--no-sandbox','--no-proxy-server',`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--ignore-certificate-errors','--host-resolver-rules=MAP * 127.0.0.1:8443']});
 let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log(v?'PASS':'FAIL',n,v?'':JSON.stringify(x))};
 const p=await c.newPage();await p.goto('https://fbanon.com/');await p.waitForTimeout(1000);
 const ask=(m,pg=p)=>pg.evaluate(([i,m])=>new Promise(r=>chrome.runtime.sendMessage(i,m,x=>r(x??{err:chrome.runtime.lastError?.message}))),[ID,m]);
 const trade=async(t,act,shot)=>{const w=c.waitForEvent('page',{timeout:8000});const res=ask({type:'trade',trade:{leagueId:L,...t}});const g=await w;await g.waitForFunction(()=>!document.querySelector('#go').hidden||/not sent/i.test(document.querySelector('#title').textContent),{timeout:8000});
  if(shot){await g.setViewportSize({width:424,height:560});await g.screenshot({path:path.join(os.tmpdir(),shot)})}const out=await act(g,res);const v=await res;if(!g.isClosed())await g.close();return[v,out]};
 const go=g=>g.click('#go');const prop={action:'propose',withTeamId:2,send:[10],receive:[20],comment:'<b>hi</b>'};
 let r=await ask({type:'ping'});ok('ping',r.ok,r);
 r=await ask({type:'status',leagueId:L});ok('logged out detected',r.code==='ESPN_LOGGED_OUT',r);
 await c.addCookies([{name:'SWID',value:ME,domain:'.espn.com',path:'/',secure:true},{name:'espn_s2',value:'secret',domain:'.espn.com',path:'/',secure:true,httpOnly:true}]);
 r=await ask({type:'status',leagueId:L});ok('status finds team, no SWID leaked',r.teamId===1&&!JSON.stringify(r).includes('AAAA'),r);
 r=await ask({type:'league',leagueId:L});ok('league read: rosters and trades, no SWIDs',r.ok&&r.teamId===1&&r.teams.length===2&&r.trades.length===3&&r.trades[2].stage==='review'&&!/AAAA|1111/.test(JSON.stringify(r).replace(/"id":"[^"]+"/g,'')),r);
 [r]=await trade(prop,go,'confirm.png');ok('propose',r.ok&&r.tradeId===T&&writes.at(-1).type==='TRADE_PROPOSAL'&&writes.at(-1).items.length===2&&writes.at(-1).memberId===ME,[r,writes]);
 [r]=await trade({action:'cancel',tradeId:T},go);ok('cancel',r.ok&&writes.at(-1).executionType==='CANCEL',r);
 [r]=await trade({action:'accept',tradeId:U},go);ok('accept',r.ok&&writes.at(-1).type==='TRADE_ACCEPT'&&writes.at(-1).relatedTransactionId===U,r);
 [r]=await trade({action:'decline',tradeId:U},go);ok('decline',r.ok&&writes.at(-1).type==='TRADE_DECLINE',r);
 let n=writes.length;const none=()=>{};
 [r]=await trade({action:'accept',tradeId:T},none);ok("can't accept own offer",r.code==='NOT_YOUR_TRADE',r);
 [r]=await trade({action:'cancel',tradeId:U},none);ok("can't cancel theirs",r.code==='NOT_YOUR_TRADE',r);
 [r]=await trade({action:'accept',tradeId:V},none);ok('already accepted blocked',r.code==='ALREADY_ACCEPTED',r);
 [r]=await trade(prop,g=>g.close());ok('closing window sends nothing',r.code==='USER_CANCELED',r);
 let b;[r]=await trade(prop,async g=>{b=await ask({type:'trade',trade:{leagueId:L,...prop}});await g.close()});ok('second request is refused',b.code==='BUSY',b);
 [r]=await trade(prop,g=>{moved=true;return go(g)});ok('roster change caught',r.code==='ROSTER_CHANGED',r);moved=false;
 r=await ask({type:'trade',trade:{...prop,leagueId:1}});ok('other league blocked',r.code==='LEAGUE_NOT_ALLOWED',r);
 r=await ask({type:'trade',trade:{...prop,leagueId:L,send:['x']}});ok('bad input blocked',r.code==='BAD_REQUEST',r);
 r=await ask({type:'trade',trade:{...prop,leagueId:18245}});ok('trading is off for the FBA league',r.code==='TRADING_OFF',r);
 r=await ask({type:'status',leagueId:18245});ok('FBA league can sign in',r.teamId===1,r);
 ok('none of those reached ESPN',writes.length===n,writes.length-n);
 reject=true;[r]=await trade(prop,go);ok('ESPN rejection shown',r.code==='ESPN_REJECTED'&&/deadline/.test(r.message),r);reject=false;
 [r]=await trade(prop,async g=>{await g.waitForTimeout(40000);await go(g)});ok('still works after 40s wait',r.ok,r);
 const e=await c.newPage();await e.goto('https://evil.example/');ok('other sites have no access',await e.evaluate(()=>!globalThis.chrome?.runtime?.sendMessage));
 const pop=await c.newPage();await pop.goto(`chrome-extension://${ID}/popup.html`);await pop.waitForTimeout(1500);ok('popup',/Connected/.test(await pop.textContent('#status')),await pop.textContent('#status'));
 await c.close();console.log(bad?bad+' FAILED':'ALL PASSED');process.exit(bad?1:0)});
