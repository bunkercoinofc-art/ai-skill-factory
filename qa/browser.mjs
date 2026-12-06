import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('public/index.html','utf8');
fs.mkdirSync('evidence',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
let count=0; const log=[];
function check(c,n){assert(c,n);count++;log.push('PASS '+n)}
try{
for(const width of [320,360,390,412,760,768,1024,1280,1440]){
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.setContent(html,{waitUntil:'domcontentloaded'});
await page.locator('.price-card').first().waitFor();
check(await page.locator('.price-card').count()===3,width+' three plans');
check(await page.locator('.solution').count()===9,width+' nine solutions');
check(await page.locator('#faq details').count()===6,width+' six FAQ entries');
await page.locator('#faq details summary').first().click();check(await page.locator('#faq details').first().getAttribute('open')!==null,width+' FAQ opens');
await page.locator('#faq details summary').first().click();check(await page.locator('#faq details').first().getAttribute('open')===null,width+' FAQ closes');
check(await page.locator('#faq .service-strip a').getAttribute('href')==='https://arcanora-intelligence.onrender.com/api/health',width+' status link');
for(const lang of ['en','pt']){
await page.locator('#'+lang).click();
check(await page.locator('html').getAttribute('lang')===(lang==='pt'?'pt-BR':'en'),width+' '+lang+' locale');
for(const annual of [false,true,false,true]){
await page.locator(annual?'#annual':'#monthly').click();
check(await page.locator('#price-1').innerText()===(annual?'$99.99':'$9.99'),width+' '+lang+' NEXUS '+annual);
check(await page.locator('#price-2').innerText()===(annual?'$299.99':'$29.99'),width+' '+lang+' TITAN '+annual);
check(await page.locator('.period').first().innerText()===(annual?(lang==='pt'?'/ ano':'/ year'):(lang==='pt'?'/ mês':'/ month')),width+' '+lang+' period '+annual);
check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+lang+' no horizontal overflow');
}
}
await page.locator('#goal').fill('Planejar uma API para atendimento');
await page.locator('#plan-form button[type=submit]').click();
check((await page.locator('#result').innerText()).includes('Plano proposto'),width+' planner');
check(await page.locator('#result-actions').isVisible(),width+' export actions');
if(width<=1050){await page.locator('#menu').click();check(await page.locator('#nav').isVisible(),width+' mobile nav opens');await page.keyboard.press('Escape');check(!(await page.locator('#nav').isVisible()),width+' mobile nav closes');}
check(errors.length===0,width+' no JS errors: '+errors.join(';'));
if([390,1440].includes(width)){await page.locator('#monthly').click();await page.screenshot({path:'evidence/pt-'+width+'.png',fullPage:true,animations:'disabled'});}
await page.close();
}
}finally{fs.writeFileSync('evidence/results.txt',log.join('\n')+'\n'+count+' passed\n');await browser.close()}
console.log(count+' browser checks passed');
