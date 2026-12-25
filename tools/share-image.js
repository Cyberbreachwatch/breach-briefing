// Rebuilds the share image from the briefing, so its numbers always match the page.
// Use: node tools/share-image.js index.html share-image.png [other-copy.html ...]
// Counts the entries, draws the image, and updates the image's alt text in every page given.
const fs=require('fs'),vm=require('vm'),{chromium}=require('playwright');
const[page,out,...rest]=process.argv.slice(2),h=fs.readFileSync(page,'utf8');
const js=h.match(/<script>([\s\S]*?)<\/script>/)[1],a=js.indexOf("const G='"),z=js.indexOf('\n];',js.indexOf('const D=['))+3;
if(a<0||z<3)throw Error('entries not found');
const D=vm.runInNewContext(js.slice(a,z)+';D'),total=D.length,sup=D.filter(e=>e.v===1).length;
const to=js.match(/disclosed or updated from \d+(?: \w+)? to (\d+ \w+ \d{4})/)?.[1]||js.match(/ to (\d+ \w+ \d{4}), involving/)[1];
const font=h.match(/@font-face\s*{[^}]*}/g).join(''),fam=font.match(/font-family:\s*['"]?([^;'"]+)/)[1],logo=h.match(/<img class="dk" src="([^"]+)"/)[1];
const dots=Array.from({length:total},(_,i)=>`<i${i<sup?' class="s"':''}></i>`).join('');
const html=`<!DOCTYPE html><meta charset="utf-8"><style>${font}*{box-sizing:border-box;margin:0}body{width:1200px;height:627px;background:#12295c;color:#fff;font-family:'${fam}',sans-serif;padding:56px 64px;display:grid;grid-template-columns:1fr 430px;column-gap:64px;grid-template-rows:auto 1fr auto}
.b{grid-column:1/3;display:flex;align-items:center;gap:16px;font-size:30px;font-weight:600}.b img{width:67px;height:60px}
.l{align-self:center}h1{font-size:67px;line-height:1.05;letter-spacing:-.03em;font-weight:600}.l p{font-size:29px;line-height:1.35;margin-top:22px;color:#cfdcff}
.r{align-self:center}.g{display:grid;grid-template-columns:repeat(12,1fr);gap:9px}.g i{aspect-ratio:1;border-radius:50%;background:#3d5698}.g .s{background:#fff}
.u{font-size:30px;font-weight:600;align-self:end;white-space:nowrap}.k{font-size:25px;line-height:1.3;align-self:end}.k b{font-weight:600}</style>
<div class="b"><img src="${logo}">Cyber Breach Watch</div><div class="l"><h1>What ${total} Australian cyber incidents teach us</h1><p>A free briefing, explained<br>clearly for everyone</p></div><div class="r"><div class="g" style="width:350px;margin-left:auto">${dots}</div></div><div class="u">cyberbreachwatch.au<span style="font-weight:400;font-size:23px;color:#cfdcff;margin-left:22px">To ${to}</span></div><div class="k" style="width:350px;margin-left:auto"><b>${sup} of ${total}</b> came<br>through a supplier</div>`;
const alt=`What ${total} Australian cyber incidents teach us. ${sup} of ${total} came through a supplier. To ${to}. cyberbreachwatch.au`;
(async()=>{const b=await chromium.launch();try{const p=await b.newPage({viewport:{width:1200,height:627},deviceScaleFactor:2});await p.setContent(html);await p.evaluate(()=>document.fonts.ready);
const[t,w]=await p.evaluate(()=>[document.documentElement.scrollHeight,document.documentElement.scrollWidth]);if(t>627||w>1200)throw Error('the image no longer fits: change the layout');
await p.screenshot({path:out});
for(const f of[page,...rest]){const s=fs.readFileSync(f,'utf8'),n=s.replace(/(<img src="share-image\.png"[^>]*? alt=")[^"]*"/,(_,x)=>x+alt+'"');if(!n.includes(alt))throw Error('share image not found in '+f);fs.writeFileSync(f,n)}
console.log(alt)}finally{await b.close()}})().catch(e=>{console.error(e.message);process.exit(1)});
