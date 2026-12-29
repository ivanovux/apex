'use strict';
// Compatibility with a cached copy of the pre-migration landing page.
const origin='./app.html';
document.querySelector('[data-login]').onclick=()=>location.assign(origin+'#login');
for (const btn of document.querySelectorAll('[data-join]')) btn.onclick=()=>location.assign(origin+'#signup');
const viewer=window.ApexViewer,canvas=document.querySelector('.tour-model canvas'),pose={angle:.86,tilt:1.375};
const paint=()=>{if(canvas.isConnected)viewer.show(canvas,'cts','b8cbdc',pose,false)};
viewer.controls(canvas,pose,paint,false);
new ResizeObserver(paint).observe(canvas.parentElement);
paint();
