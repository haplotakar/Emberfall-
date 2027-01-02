const loading=document.querySelector('#loading');
try{
 const {openReader}=await import('./stories-ui.js');
 const app=await openReader(document.querySelector('#reader'));
 window.tryBack=app.tryBack;
 loading.remove();
}catch{
 document.querySelector('#reader')?.remove();
 loading.textContent='The library could not open. Update Android System WebView and reopen Emberfall Stories. Your saves will stay on this device.';
}
