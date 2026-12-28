// The "Check with Hobwell" bookmarklet on /check. Clicked on a builder's website, a directory listing or a social
// page, it reads that page in the person's own browser (company numbers, VAT and Gas Safe numbers, the postcode, the
// business described in the page's Schema.org data, and the domain of its email links) and opens
// /check/from-page with them, which picks the right check. Everything runs inside the bookmark itself, since most
// sites' Content Security Policy blocks loading a script from another site, and it opens a new tab rather than an
// overlay, since most sites block being framed by (or framing) another site.
// String.raw, so the patterns' backslashes (\d, \b, \s) reach the bookmark as written.
const SOURCE = String.raw`(()=>{const d=document,b=d.body?d.body.innerText:'',t=b.slice(0,400000),f=(d.querySelector('footer')||{}).innerText||'';
const nums=new Set();for(const m of t.matchAll(/\b(?:company|registration|registered|reg\.?|co\.?|crn)\s*(?:no\.?|number|num\.?|#)?\s*[:.]?\s*((?:SC|NI|OC|SO|NC)?\d{6,8})\b/gi))nums.add(m[1].toUpperCase());
let name='',pc='';const walk=x=>{if(!x||typeof x!='object')return;if(Array.isArray(x))return x.slice(0,50).forEach(walk);const ty=[].concat(x['@type']||[]).join(' ');
if(!name&&/Business|Organi[sz]ation|Contractor|Plumber|Electrician|Roofing|Locksmith|Painter|ProfessionalService/i.test(ty)&&typeof x.name=='string'){name=x.name;const a=Array.isArray(x.address)?x.address[0]:x.address;if(a&&typeof a.postalCode=='string')pc=a.postalCode;
const id=[x.identifier&&(x.identifier.value||x.identifier),x.taxID].filter(v=>typeof v=='string').join(' ');const n=/\b((?:SC|NI|OC|SO|NC)?\d{8}|(?:SC|NI|OC|SO|NC)\d{6})\b/i.exec(id);if(n)nums.add(n[1].toUpperCase())}
['@graph','mainEntity','provider','publisher','itemListElement','item'].forEach(k=>walk(x[k]))};
d.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{try{walk(JSON.parse(s.textContent||''))}catch(e){}});
const vat=(/\bGB\s?(\d{3}\s?\d{4}\s?\d{2})\b/.exec(t)||/\bVAT\s*(?:reg(?:istration|\.)?\s*)?(?:no\.?|number|num\.?|#)?\s*[:.]?\s*(\d{3}\s?\d{4}\s?\d{2})\b/i.exec(t)||[])[1]||'';
const gas=(/gas\s*safe[^\d\n]{0,40}(\d{6,7})\b/i.exec(t)||[])[1]||'';nums.delete(gas);
if(!pc)pc=(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/.exec(f)||/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/.exec(t)||[''])[0];
const mail=[...d.querySelectorAll('a[href^="mailto:"]')].map(a=>a.getAttribute('href').slice(7).split('?')[0].split('@')[1]||'').find(Boolean)||'';
if(!name){const og=d.querySelector('meta[property="og:site_name"]');name=(og&&og.content)||d.title.split(/\s[|\-–—:]\s/)[0]}
const q=new URLSearchParams({n:[...nums].slice(0,5).join(','),name:name.trim().slice(0,120),pc:pc.slice(0,10),vat:vat.replace(/\s/g,''),gas,ed:mail.toLowerCase().slice(0,100),url:location.href.slice(0,500)});
const u='https://hobwell.co.uk/check/from-page?'+q;window.open(u,'_blank')||(location.href=u)})()`

export const BOOKMARKLET_HREF = `javascript:${encodeURIComponent(SOURCE.replace(/\n/g, ''))}`
