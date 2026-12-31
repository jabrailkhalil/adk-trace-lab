const paths={
 book:'M12 6C8 3 5 4 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3 0-6-1-10 2v14',
 data:'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 tool:'M20.7 7.2a6 6 0 0 1-7.4 7.7L7 21a2.6 2.6 0 0 1-3.7-3.7L9.5 11a6 6 0 0 1 7.6-7.7L13 7.5 16.5 11z',
 warn:'m12 3 10 17H2L12 3Zm0 6v4m0 3v.2',
 success:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-13 0 3 3 5-6',
 check:'M4 12l5 5L20 6',
 agent:'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2m7 0V3h2M8 12v2m8-2v2M1 12v3m22-3v3',
 end:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
 next:'m5 12h14m-6-6 6 6-6 6',back:'M19 12H5m6-6-6 6 6 6',
 right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
 chart:'M4 20V4M4 20h17M9 16v-5m5 5V4m5 12V8',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v6m0-10v.2',
 flow:'M6 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6M18 22a3 3 0 1 0 0-6 3 3 0 1 0 0 6M6 8v2q0 2 2 2h8q2 0 2 2v2',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v5m0 12v5M1 12h5m12 0h5M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 download:'M12 3v12m-5-5 5 5 5-5m-14 6v5h18v-5',
 close:'M6 6l12 12m0-12L6 18', copy:'M9 9H21V21H9ZM15 5V3H3V15H5',
 link:'M14 4h6v6m-9 3 9-9M10 5H4v15h15v-6',
 switch:'M2 7h18l-4-4m6 14H4l4 4',pause:'M8 4v16m8-16v16',folder:'M3 6V4h6l3 3h9v13H3z'
}
function icon(key,size=18){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
function drawing(n){
 const blue='#3856fa',ink='#192766'
 const slab=(x,y,w,h,b,top,left,right)=>'<g transform="translate('+x+' '+y+')" stroke="'+ink+'" stroke-width="1.45" stroke-linejoin="round"><path fill="'+left+'" d="M-'+w+' 0v'+b+'l'+w+' '+h+'v-'+b+'Z"/><path fill="'+right+'" d="M'+w+' 0v'+b+'l-'+w+' '+h+'v-'+b+'Z"/><path fill="'+top+'" d="M0 -'+h+'L'+w+' 0 0 '+h+' -'+w+' 0Z"/></g>'
 const chip=(x,y,color,symbol)=>'<g transform="translate('+x+' '+y+')"><rect x="-15" y="-15" width="32" height="32" rx="10" fill="#213069"/><rect x="-17" y="-18" width="32" height="32" rx="10" fill="'+color+'" stroke="'+ink+'" stroke-width="1.45"/><path d="'+symbol+'" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>'
 const pieces=['<path d="M-16 3a15 15 0 1 0 3-12m-4-5 1 10 10-1" />','<path d="M-15 0h22m-4-6 6 6-6 6m-12-19v26"/>','<path d="M-17 -8h34M-17 0h34M-17 8h13m9 0h1m6 0h1m6 0h1"/>']
 return '<svg class="drawing" viewBox="0 0 375 150" fill="none" aria-hidden="true">'+
 '<defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle r="1.15" cx="2" cy="2" fill="#cad1ea"/></pattern><radialGradient id="fade"><stop stop-color="white"/><stop offset=".67" stop-color="#fff"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient><mask id="grid"><rect width="375" height="150" fill="url(#fade)"/></mask></defs><rect width="375" height="150" fill="url(#dots)" mask="url(#grid)"/>'+
 '<g stroke="#98a5d7" stroke-dasharray="4 4" stroke-width="1.2"><path d="M65 107 236 19M128 134 322 35M71 42 251 133M219 38 349 104"/><path d="M82 63v28M305 70v32"/></g>'+
 '<path fill="#dfe5fc" d="m116 103 68-35 68 35-68 35z"/>'+
 '<path stroke="#5168db" stroke-width="2" d="m25 67 49 25 43-22 63 32 65-33 51 26 62-32"/>'+
 slab(184,92,68,34,7,'#fafbff','#d6dffb','#b1c1f3')+slab(184,73,68,34,8,'#f8faff','#dae4ff','#bdccff')+slab(184,53,68,34,9,blue,'#2039b9','#243fc9')+
 '<g stroke="white" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" transform="translate(184 53) matrix(1 -.49 1 .49 0 0)">'+pieces[n]+'</g>'+
 slab(74,88,25,13,5,'#fff','#d2defc','#a9bdfd')+slab(296,91,25,13,5,'#fff','#d2defc','#a9bdfd')+
 chip(74,57,n===0?'#ff795b':'#5161f7',n===0?'M-6 -7 4 3M4 -7-6 3':n===1?'M-5-8V4M3-8V4':'M-8-2H6')+
 chip(296,54,n===2?'#ff795b':'#0f9d83',n===2?'M-1-10v9m0 5v.3':'M-8-2l5 5L7-8')+
 '<g stroke="'+ink+'" stroke-width="1.4"><circle cx="25" cy="67" r="4" fill="white"/><circle cx="358" cy="63" r="4" fill="white"/><path d="M118 17v12m-6-6h12m144 96v12m-6-6h12"/></g></svg>'
}
