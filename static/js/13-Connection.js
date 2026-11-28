function Connection({onContinue}) {
  const [state,setState]=S('not-connected'),[detail,setDetail]=S('');
  const active=R(null);
  E(()=>()=>{if(active.current)active.current.abort()},[]);
  async function permissionState() {
    if (window.location.protocol !== 'https:') return 'unknown';
    if (!navigator.permissions || typeof navigator.permissions.query !== 'function') return 'unknown';
    for (const name of ['loopback-network','local-network-access']) {
      try { return (await navigator.permissions.query({name})).state; } catch (_) { /* Unsupported permission name. */ }
    }
    return 'unknown';
  }
  async function connect() {
    if (active.current) return;
    const ctrl=new AbortController(); active.current=ctrl;
    setState('connecting');setDetail('');
    // Start fetch immediately in the click handler so the browser can request access.
    const promise=ReviewAPI.health(ctrl.signal);
    setState('waiting');
    let timedOut=false;
    const timer=setTimeout(()=>{timedOut=true;ctrl.abort()},30000);
    try {
      const response=await promise;
      if(!response.ok){setState('failed');setDetail('The backend responded with HTTP '+response.status+'. Check that the Literature Reviewer backend is running on this address.');return}
      let body;try {body=await response.json()}catch(_){setState('failed');setDetail('The service did not return the expected health response.');return}
      if(!body||body.status!=='ok'){setState('failed');setDetail('The service did not return the expected Literature Reviewer health response.');return}
      setState('connected');setDetail('The local backend responded successfully.');
    } catch(error) {
      if(timedOut){setState('unavailable');setDetail('The connection timed out. Start the backend, then try again. A pending browser permission prompt can also cause a timeout.');return}
      if(error.name==='AbortError')return;
      const status=await permissionState();
      if(status==='denied'){setState('denied');setDetail('Local network access is blocked. Open this website?s browser site settings, allow loopback or local network access, and retry.');return}
      setState('unavailable');setDetail('The browser could not reach or read the local backend. Confirm it is running. A blocked browser permission, CORS configuration, or browser security policy can look the same; check the browser console for details.');
    } finally {clearTimeout(timer);if(active.current===ctrl)active.current=null}
  }
  const labels={'not-connected':'Not connected',connecting:'Connecting',waiting:'Waiting for browser permission or backend response',connected:'Connected',unavailable:'Backend unavailable',denied:'Permission denied',failed:'Connection failed'};
  const busy=state==='connecting'||state==='waiting';
  return h('div',{className:'login'},h('div',{className:'lbrand'},h(Logo,{s:56}),h('h1',{style:{fontSize:34}},'AI Literature Reviewer'),h('p',null,'Smarter research. Better decisions.')),
    h('div',{className:'lform'},h('div',null,h('h2',null,'Connect to your local backend'),h('p',null,'To use the Literature Reviewer, start the local backend on your computer and connect it to this website.'),
      h('p',{style:{marginTop:14}},h('b',null,'Backend address: '),h('code',null,ReviewAPI.base)),
      h('p',{style:{marginTop:8}},h('b',null,'Website origin: '),h('code',null,window.location.origin)),
      h('p',{role:'status',style:{marginTop:12}},h('b',null,'Status: '),labels[state]),detail&&h('p',{className:state==='connected'?'mu':'err'},detail),
      h('ol',{className:'mu',style:{paddingLeft:20,marginTop:16}},h('li',null,'Obtain and configure the backend package on this computer.'),h('li',null,'Start the backend at the address above.'),h('li',null,'Click Connect and allow local network access if your browser asks.')),
      state==='connected'?h('button',{className:'btn',style:{width:'100%',marginTop:16},onClick:onContinue},'Continue to Login'):h('button',{className:'btn',style:{width:'100%',marginTop:16},type:'button',disabled:busy,onClick:connect},busy?'Connecting...':state==='not-connected'?'Connect to Local Backend':'Retry connection'))));
}
