// t('key',{n:3}) reads the current language, then English. Hebrew never assumes a boy or a girl.
const packs={en:{},he:{}}; let lang='en';
export const add=(en,he)=>{Object.assign(packs.en,en);Object.assign(packs.he,he||{});};
export const setLang=l=>{lang=l==='he'?'he':'en'; if(typeof document!=='undefined')document.documentElement.lang=lang;};
export const getLang=()=>lang; export const rtl=()=>lang==='he';
export const t=(k,v)=>{let s=packs[lang][k]??packs.en[k]??k; if(v)for(const q in v)s=s.replaceAll('{'+q+'}',v[q]); return s;};
export const missing=()=>Object.keys(packs.en).filter(k=>!(k in packs.he));
