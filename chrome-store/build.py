from pathlib import Path
import json,shutil,zipfile
src=Path(__file__).resolve().parents[1]/'Legitti-Tab'
import tempfile
stage=tempfile.TemporaryDirectory()
out=Path(stage.name)
for f in src.iterdir():
 if f.suffix in ['.js','.css','.html','.ttf','.svg','.png'] or f.name in ['FontAwesome.txt','OFL.txt']:shutil.copyfile(f,out/f.name)
m=json.loads((src/'manifest.json').read_text())
m.pop('version_name')
m['permissions'].append('search')
m['optional_host_permissions']=['https://*/*']
m['content_security_policy']['extension_pages']=m['content_security_policy']['extension_pages'].replace('https: http:','https:')
m['description']='__MSG_description__'
m['default_locale']='en'
for lang,desc in [('en','Replace your new tab with a black and gold dashboard for weather, shortcuts, notes, search, timers and RSS feeds.'),('fi','Uusi välilehti mustan ja kullan sävyissä. Sää, pikakuvakkeet, muistiinpanot, haku, ajastimet ja RSS-syötteet.')]:
 folder=out/'_locales'/lang
 folder.mkdir(exist_ok=True,parents=True)
 (folder/'messages.json').write_text(json.dumps({'description':{'message':desc}},ensure_ascii=False,indent=2))
(out/'manifest.json').write_text(json.dumps(m,indent=2))
def edit(name,a,b):
 p=out/name
 s=p.read_text()
 assert s.count(a)==1,a
 p.write_text(s.replace(a,b))
edit('tab.js',"engine:'Brave'","engine:'Browser'")
edit('tab.js',"const engines={'The Pirate Bay':['skull-crossbones','https://thepiratebay.org/search.php?q='],","const engines={Browser:['magnifying-glass',null],")
edit('tab.js',"if(q)location.assign(url(q)||engines[prefs.engine][1]+encodeURIComponent(q));","""if(!q)return;
 const direct=url(q);
 if(direct)return location.assign(direct);
 if(prefs.engine==='Browser')return chrome.search.query({text:q,disposition:'CURRENT_TAB'});
 location.assign(engines[prefs.engine][1]+encodeURIComponent(q));""")
edit('tab.js','esc(k)+(k===prefs.engine?',"""esc(k==='Browser'?t('Browser Default','Selaimen oletus'):k)+(k===prefs.engine?""")
edit('feeds.js',"if(!address)return notify(t('Check the feed address','Tarkista osoite'),true);","if(!address?.startsWith('https://'))return notify(t('Use an HTTPS feed address','Käytä HTTPS-osoitetta'),true);")
edit('ui.js','async function originAccess(address,ask){',"""async function originAccess(address,ask){
 if(new URL(address).protocol!=='https:')return false;""")
edit('ui.js','checkRelease(true);releaseStatus();','chrome.runtime.requestUpdateCheck().then(({status})=>{$("#releaseState").textContent=status==="update_available"?t("Update pending","Päivitys odottaa"):status==="no_update"?t("Up to date","Ajan tasalla"):t("Try later","Yritä myöhemmin")}).catch(()=>releaseStatus());releaseStatus();')
edit('notes.js','checkRelease();','')
(out/'updates.js').write_text("""'use strict';
const installedVersion=chrome.runtime.getManifest().version;
function releaseStatus(){
 const status=document.querySelector('#releaseState');
 if(status)status.textContent='Chrome Web Store';
}
""")
with zipfile.ZipFile('New-Tab-by-Legitti-1.6.10-Chrome.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in sorted(out.rglob('*')):
  if f.is_file():z.write(f,f.relative_to(out))
with zipfile.ZipFile('New-Tab-by-Legitti-1.6.10-Chrome.zip') as z:
 assert 'manifest.json' in z.namelist() and z.testzip()==None
