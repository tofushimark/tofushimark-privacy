// 公開版だけの部分：画像保存、ホーム画面対応
{
const downloads={save:async({filename,data})=>{const f=new File([data],filename,{type:'image/png'});if(navigator.canShare?.({files:[f]})){try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}}const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}};
window.claude={use:async n=>n==='downloads'?downloads:null};
addEventListener('load',()=>{document.getElementById('install').hidden=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;navigator.serviceWorker?.register('sw.js').catch(()=>{})});
}
