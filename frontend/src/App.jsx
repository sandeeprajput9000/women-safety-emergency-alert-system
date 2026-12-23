import React, { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Bell, ChevronRight, ContactRound, History as HistoryIcon, LocateFixed, LogOut, Menu, ShieldCheck, Siren, Settings as SettingsIcon, UserRound, Users, X } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const api = axios.create({ baseURL: API })
api.interceptors.request.use(config => { const token = localStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config })

function openDB(){ return new Promise((resolve,reject)=>{const r=indexedDB.open('SurakshaDB',1);r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains('alerts'))db.createObjectStore('alerts',{keyPath:'client_id'});if(!db.objectStoreNames.contains('contacts'))db.createObjectStore('contacts',{keyPath:'id'})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}) }
async function idbPut(store,value){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(value);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function idbGetAll(store){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function idbDelete(store,key){const db=await openDB();return new Promise(resolve=>{db.transaction(store,'readwrite').objectStore(store).delete(key).oncomplete=resolve})}

function getLocation(){
  return new Promise((resolve,reject)=>{
    if (!window.isSecureContext) return reject(new Error('Location requires HTTPS or localhost.'));
    if (!navigator.geolocation) return reject(new Error('This browser or device does not support GPS.'));
    navigator.geolocation.getCurrentPosition(
      p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude,accuracy:p.coords.accuracy,timestamp:p.timestamp}),
      e=>{
        const messages={
          1:'Location permission denied. Allow location access in browser/site settings.',
          2:'Location is unavailable. Check device GPS, Wi-Fi, and network settings.',
          3:'Location request timed out. Please try again outdoors or near a window.'
        };
        reject(new Error(messages[e.code]||e.message||'Unable to get location.'));
      },
      {enableHighAccuracy:true,timeout:15000,maximumAge:30000}
    )
  })
}
function mapsLink(lat,lon){return `https://www.google.com/maps?q=${lat},${lon}`}

function Logo(){return <Link to="/" className="flex items-center gap-2 no-underline text-forest"><ShieldCheck size={30}/><div><b className="block leading-4">Suraksha</b><small className="text-[10px] tracking-widest text-slate-500">WOMEN SAFETY</small></div></Link>}

function Nav(){const [open,setOpen]=useState(false);const token=localStorage.getItem('token');const user=JSON.parse(localStorage.getItem('user')||'{}');return <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">{token?<><Logo/><nav className="hidden items-center gap-6 md:flex"><Link to="/dashboard" className="text-sm font-semibold text-slate-600 no-underline">Dashboard</Link><Link to="/contacts" className="text-sm font-semibold text-slate-600 no-underline">Contacts</Link><Link to="/history" className="text-sm font-semibold text-slate-600 no-underline">History</Link>{user.role==='admin'&&<Link to="/admin" className="text-sm font-semibold text-slate-600 no-underline">Admin</Link>}</nav><button onClick={()=>setOpen(!open)} className="btn border border-slate-200 bg-white p-2 text-forest md:hidden">{open?<X/>:<Menu/>}</button></>:<><Logo/><div className="flex gap-2"><Link to="/login" className="btn border border-slate-200 bg-white text-forest no-underline">Sign in</Link><Link to="/register" className="btn btn-primary no-underline">Get started</Link></div></>}</div>{open&&<nav className="grid border-t px-5 py-3 md:hidden">{[['Dashboard','/dashboard'],['Contacts','/contacts'],['Location','/location'],['History','/history'],['Settings','/settings']].map(([n,p])=><Link key={p} to={p} onClick={()=>setOpen(false)} className="border-b py-3 text-sm font-bold text-slate-700 no-underline">{n}</Link>)}</nav>}</header>}

function Protected({children,admin=false}){const token=localStorage.getItem('token');const user=JSON.parse(localStorage.getItem('user')||'{}');if(!token)return <Navigate to="/login" replace/>;if(admin&&user.role!=='admin')return <Navigate to="/dashboard" replace/>;return children}

function Shell({children,active}){const navigate=useNavigate();const items=[['Dashboard','/dashboard',ShieldCheck],['Contacts','/contacts',Users],['Live Location','/location',LocateFixed],['History','/history',HistoryIcon],['Profile','/profile',UserRound],['Settings','/settings',SettingsIcon]];return <div className="min-h-[calc(100vh-65px)] bg-[#f5f8f6]"><div className="mx-auto flex max-w-7xl"><aside className="hidden w-60 shrink-0 border-r border-slate-100 bg-white p-5 md:block"><div className="grid gap-1">{items.map(([n,p,I])=><button key={p} onClick={()=>navigate(p)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold ${active===p?'bg-[#edf5f1] text-forest':'text-slate-500'} border-0 cursor-pointer text-left`}><I size={18}/>{n}</button>)}</div><button onClick={()=>{localStorage.clear();navigate('/login')}} className="mt-8 flex items-center gap-3 border-0 bg-transparent px-3 py-3 text-sm font-bold text-red-500 cursor-pointer"><LogOut size={18}/>Logout</button></aside><main className="min-w-0 flex-1 p-5 md:p-8">{children}</main></div></div>}

function Landing(){return <><Nav/><main><section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24"><div><div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#edf5f1] px-3 py-2 text-xs font-bold text-forest"><ShieldCheck size={15}/> Your safety, always with you</div><h1 className="m-0 max-w-xl text-5xl leading-[1.05] text-forest md:text-6xl">Help is one tap away.</h1><p className="my-6 max-w-lg text-lg leading-8 text-slate-600">A private, reliable emergency companion for sharing your live location and alerting your trusted circle.</p><div className="flex flex-wrap gap-3"><Link to="/register" className="btn btn-primary no-underline">Create free account <ChevronRight size={18}/></Link><Link to="/login" className="btn border border-slate-200 bg-white text-forest no-underline">Sign in</Link></div></div><div className="relative mx-auto w-full max-w-md"><div className="card overflow-hidden p-6"><div className="flex items-center justify-between"><div><small className="text-slate-500">Emergency status</small><h3 className="m-1 text-forest">You are protected</h3></div><span className="h-3 w-3 rounded-full bg-emerald-500"></span></div><div className="my-8 text-center"><button className="sos-ring mx-auto flex h-44 w-44 items-center justify-center rounded-full border-[12px] border-red-100 bg-coral text-xl font-black text-white shadow-xl">SOS</button><p className="text-xs font-bold text-slate-400">PRESS AND HOLD IN EMERGENCY</p></div><div className="grid grid-cols-3 gap-3">{[['3','Contacts'],['GPS','Active'],['100%','Private']].map(([v,n])=><div key={n} className="rounded-xl bg-slate-50 p-3 text-center"><b className="block text-forest">{v}</b><small className="text-slate-500">{n}</small></div>)}</div></div></div></section></main></>}

function Auth({mode}){const navigate=useNavigate();const [form,setForm]=useState({name:'',email:'',password:''});const [error,setError]=useState('');const [loading,setLoading]=useState(false);async function submit(e){e.preventDefault();setLoading(true);setError('');try{const path=mode==='login'?'/auth/login':'/auth/register';const {data}=await api.post(path,form);localStorage.setItem('token',data.token);localStorage.setItem('user',JSON.stringify(data.user));navigate('/dashboard')}catch(x){setError(x.response?.data?.error||'Unable to continue. Check your connection.')}finally{setLoading(false)}}return <><Nav/><main className="mx-auto grid min-h-[calc(100vh-65px)] max-w-5xl items-center px-5 py-10 md:grid-cols-2"><div className="hidden h-[520px] rounded-l-[28px] bg-forest p-10 text-white md:flex md:flex-col md:justify-end"><ShieldCheck size={44}/><h2 className="mb-2 mt-5 text-3xl">Safety starts with being prepared.</h2><p className="text-emerald-100">One trusted network. One clear signal.</p></div><form onSubmit={submit} className="card p-7 md:rounded-l-none md:p-10"><h1 className="mb-1 text-3xl text-forest">{mode==='login'?'Welcome back':'Create account'}</h1><p className="mb-7 text-sm text-slate-500">{mode==='login'?'Sign in to your safety dashboard':'Join your trusted safety network'}</p>{mode==='register'&&<label className="mb-4 block text-sm font-bold">Full name<input className="field mt-2" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}<label className="mb-4 block text-sm font-bold">Email<input className="field mt-2" type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label className="mb-5 block text-sm font-bold">Password<input className="field mt-2" type="password" minLength={6} required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>{error&&<p className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-600">{error}</p>}<button disabled={loading} className="btn btn-primary w-full">{loading?'Please wait...':mode==='login'?'Sign in':'Create account'}</button><p className="mt-5 text-center text-sm text-slate-500">{mode==='login'?<>New here? <Link to="/register" className="font-bold text-forest">Create account</Link></>:<>Already registered? <Link to="/login" className="font-bold text-forest">Sign in</Link></>}</p></form></main></>}

function Status(){const [online,setOnline]=useState(navigator.onLine);useEffect(()=>{const a=()=>setOnline(true),b=()=>setOnline(false);window.addEventListener('online',a);window.addEventListener('offline',b);return()=>{window.removeEventListener('online',a);window.removeEventListener('offline',b)}},[]);return <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${online?'bg-emerald-50 text-emerald-700':'bg-red-50 text-red-700'}`}><span className={`h-2 w-2 rounded-full ${online?'bg-emerald-500':'bg-red-500'}`}/>{online?'Internet available':'Offline mode'}</span>}

function Dashboard(){const user=JSON.parse(localStorage.getItem('user')||'{}');const [loc,setLoc]=useState(null);const [contacts,setContacts]=useState([]);const [alerts,setAlerts]=useState([]);const [message,setMessage]=useState('');useEffect(()=>{Promise.all([api.get('/contacts').catch(()=>null),api.get('/alerts').catch(()=>null)]).then(([c,a])=>{if(c?.data)setContacts(c.data);else idbGetAll('contacts').then(setContacts);if(a?.data)setAlerts(a.data)})},[]);async function sos(){let location=loc;try{location=await getLocation();setLoc(location)}catch(e){setMessage('GPS unavailable. Alert can still be sent without coordinates.')}const event={client_id:crypto.randomUUID(),lat:location?.lat,lon:location?.lon,alert_type:'SOS',mode:navigator.onLine?'online':'offline',delivery_status:navigator.onLine?'provider_pending':'sms_link_opened_pending',created_at:new Date().toISOString()};if(navigator.onLine){try{await api.post('/alerts',{lat:event.lat,lon:event.lon,alert_type:'SOS',mode:'online'});setMessage('SOS sent to the emergency service API. Provider confirmation pending.') }catch{await idbPut('alerts',event);setMessage('Server unavailable: alert saved locally.')}}else{await idbPut('alerts',event);setMessage('Offline SOS activated: siren, local record and SMS options prepared.')}}async function alarm(){const ctx=new (window.AudioContext||window.webkitAudioContext)();const osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=880;gain.gain.value=.08;osc.connect(gain);gain.connect(ctx.destination);osc.start();setMessage('Emergency siren started.');setTimeout(()=>{osc.stop();ctx.close()},5000)}async function sms(){const location=loc?mapsLink(loc.lat,loc.lon):'Location unavailable';const text=`EMERGENCY ALERT! I need help. My current location is: ${location}. Please contact me immediately.`;const recipients=contacts.map(c=>c.phone).filter(Boolean).join(',');window.location.href=`sms:${recipients}?body=${encodeURIComponent(text)}`;setMessage('Messaging app opened, if supported. Delivery cannot be confirmed by this website.') }return <Shell active="/dashboard"><div className="mb-6 flex items-center justify-between"><div><p className="mb-1 text-sm text-slate-500">Emergency dashboard</p><h1 className="m-0 text-3xl text-forest">Good day, {user.name||'User'}</h1></div><Status/></div>{message&&<div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-800">{message}</div>}<div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]"><div className="card flex min-h-[330px] flex-col items-center justify-center p-6"><small className="mb-4 font-bold text-slate-500">EMERGENCY SOS</small><button onClick={sos} className="sos-ring flex h-52 w-52 flex-col items-center justify-center rounded-full border-[14px] border-red-100 bg-coral text-white shadow-xl cursor-pointer"><Siren size={46}/><b className="mt-2 text-3xl">SOS</b></button><p className="mt-5 text-xs font-bold text-slate-400">TAP TO SEND EMERGENCY ALERT</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1"><div className="card p-5"><div className="flex items-center justify-between"><div><small className="text-slate-500">Trusted contacts</small><h2 className="m-1 text-3xl text-forest">{contacts.length}</h2></div><ContactRound className="text-forest"/></div><Link to="/contacts" className="mt-4 flex items-center justify-between text-sm font-bold text-forest no-underline">Manage contacts <ChevronRight size={16}/></Link></div><div className="card p-5"><div className="flex items-center justify-between"><div><small className="text-slate-500">Alert history</small><h2 className="m-1 text-3xl text-forest">{alerts.length}</h2></div><Bell className="text-coral"/></div><Link to="/history" className="mt-4 flex items-center justify-between text-sm font-bold text-forest no-underline">View history <ChevronRight size={16}/></Link></div></div></div><div className="mt-5 grid gap-4 md:grid-cols-3"><button onClick={sms} className="card flex items-center gap-3 p-5 text-left text-forest border-0 cursor-pointer"><Bell/><div><b>Open SMS</b><small className="block text-slate-500">Prefilled emergency message</small></div></button><button onClick={alarm} className="card flex items-center gap-3 p-5 text-left text-forest border-0 cursor-pointer"><Siren/><div><b>Play siren</b><small className="block text-slate-500">Works without internet</small></div></button><Link to="/location" className="card flex items-center gap-3 p-5 text-left text-forest no-underline"><LocateFixed/><div><b>Share location</b><small className="block text-slate-500">View live coordinates</small></div></Link></div></Shell>}

function Contacts(){const [list,setList]=useState([]);const [form,setForm]=useState({name:'',phone:'',relationship:'',priority:1});useEffect(()=>{api.get('/contacts').then(r=>setList(r.data)).catch(()=>idbGetAll('contacts').then(setList))},[]);async function save(e){e.preventDefault();if(!/^[+\d][\d\s-]{7,15}$/.test(form.phone))return alert('Enter a valid phone number');try{const r=await api.post('/contacts',form);setList([...list,r.data])}catch{const v={...form,id:crypto.randomUUID()};await idbPut('contacts',v);setList([...list,v])}setForm({name:'',phone:'',relationship:'',priority:1})}async function remove(c){try{await api.delete(`/contacts/${c.id}`)}catch{await idbDelete('contacts',c.id)}setList(list.filter(x=>x.id!==c.id))}return <Shell active="/contacts"><h1 className="mb-6 text-3xl text-forest">Emergency contacts</h1><div className="grid gap-5 lg:grid-cols-[1fr_340px]"><div className="grid gap-3">{list.length?list.map(c=><div key={c.id} className="card flex items-center justify-between p-5"><div className="flex items-center gap-4"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#edf5f1] text-forest"><UserRound/></div><div><b>{c.name}</b><small className="block text-slate-500">{c.relationship||'Trusted contact'} · {c.phone}</small></div></div><button onClick={()=>remove(c)} className="rounded-lg border-0 bg-red-50 px-3 py-2 text-sm font-bold text-red-600 cursor-pointer">Remove</button></div>):<div className="card p-8 text-center text-slate-500">No trusted contacts yet.</div>}</div><form onSubmit={save} className="card h-fit p-5"><h3 className="mt-0 text-forest">Add trusted contact</h3><input className="field mb-3" placeholder="Full name" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/><input className="field mb-3" placeholder="Phone number" required value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/><input className="field mb-3" placeholder="Relationship" value={form.relationship} onChange={e=>setForm({...form,relationship:e.target.value})}/><select className="field mb-4" value={form.priority} onChange={e=>setForm({...form,priority:Number(e.target.value)})}><option value="1">Priority 1</option><option value="2">Priority 2</option><option value="3">Priority 3</option></select><button className="btn btn-primary w-full">Add contact</button></form></div></Shell>}

function LocationPage(){
  const [loc,setLoc]=useState(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const [watching,setWatching]=useState(false);
  const [permission,setPermission]=useState('checking');
  const watchId=React.useRef(null);

  useEffect(()=>{
    if (!navigator.permissions?.query) { setPermission('prompt'); return; }
    navigator.permissions.query({name:'geolocation'}).then(r=>{
      setPermission(r.state);
      r.onchange=()=>setPermission(r.state);
    }).catch(()=>setPermission('prompt'));
  },[]);

  useEffect(()=>()=>{ if(watchId.current!==null) navigator.geolocation.clearWatch(watchId.current) },[]);

  async function locate(){
    setLoading(true);
    setError('');
    try { setLoc(await getLocation()) }
    catch(e){ setError(e.message); setPermission('denied') }
    finally { setLoading(false) }
  }

  function toggleLive(){
    if(watching){
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current=null;
      setWatching(false);
      return;
    }
    if(!window.isSecureContext){setError('Location requires HTTPS or localhost.');return;}
    if(!navigator.geolocation){setError('This browser or device does not support GPS.');return;}
    setError('');
    watchId.current=navigator.geolocation.watchPosition(
      p=>{setLoc({lat:p.coords.latitude,lon:p.coords.longitude,accuracy:p.coords.accuracy,timestamp:p.timestamp});setWatching(true);setPermission('granted')},
      e=>{
        const messages={1:'Location permission denied. Allow location access in browser/site settings.',2:'Location is unavailable. Check device GPS settings.',3:'Location request timed out. Please try again.'};
        setError(messages[e.code]||e.message);
        setWatching(false);
      },
      {enableHighAccuracy:true,timeout:15000,maximumAge:30000}
    );
  }

  async function shareLocation(){
    if(!loc){setError('Get your current location before sharing.');return;}
    const url=mapsLink(loc.lat,loc.lon);
    const text=`My live location: ${url}`;
    try{
      if(navigator.share) await navigator.share({title:'My live location',text,url});
      else{
        await navigator.clipboard.writeText(`${text} ${url}`);
        setError('');
        alert('Location link copied to clipboard.');
      }
    }catch(e){ if(e.name!=='AbortError')setError('Location could not be shared. Copy the Google Maps link instead.') }
  }

  return <Shell active="/location">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="m-0 text-3xl text-forest">Live location</h1>
      <span className={`rounded-full px-3 py-2 text-xs font-bold ${permission==='granted'?'bg-emerald-50 text-emerald-700':permission==='denied'?'bg-red-50 text-red-700':'bg-slate-100 text-slate-600'}`}>
        Location: {permission==='granted'?'Allowed':permission==='denied'?'Denied':'Permission required'}
      </span>
    </div>
    <div className="card p-5">
      <div className="mb-5 flex flex-wrap gap-3">
        <button onClick={locate} disabled={loading} className="btn btn-primary"><LocateFixed size={18}/>{loading?'Getting location...':'Get current location'}</button>
        <button onClick={toggleLive} className={`btn ${watching?'border border-red-200 bg-red-50 text-red-600':'border border-slate-200 bg-white text-forest'}`}>{watching?'Stop live updates':'Start live updates'}</button>
        {loc&&<button onClick={shareLocation} className="btn border border-slate-200 bg-white text-forest">Share location</button>}
      </div>
      {error&&<div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</div>}
      {loc?<>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4"><small className="text-slate-500">Latitude</small><b className="block text-forest">{loc.lat.toFixed(6)}</b></div>
          <div className="rounded-xl bg-slate-50 p-4"><small className="text-slate-500">Longitude</small><b className="block text-forest">{loc.lon.toFixed(6)}</b></div>
          <div className="rounded-xl bg-slate-50 p-4"><small className="text-slate-500">Accuracy</small><b className="block text-forest">{loc.accuracy?`${Math.round(loc.accuracy)} metres`:'Unknown'}</b></div>
        </div>
        <a className="btn btn-primary no-underline" target="_blank" rel="noreferrer" href={mapsLink(loc.lat,loc.lon)}>Open in Google Maps</a>
        <iframe className="mt-5 h-[420px] w-full rounded-xl border" title="Live map" src={`https://www.google.com/maps?q=${loc.lat},${loc.lon}&z=16&output=embed`}/>
      </>:<p className="text-slate-500">Tap “Get current location” or “Start live updates”. Your location is not read automatically.</p>}
    </div>
  </Shell>}

function History(){const [alerts,setAlerts]=useState([]);useEffect(()=>{api.get('/alerts').then(r=>setAlerts(r.data)).catch(()=>idbGetAll('alerts').then(setAlerts))},[]);return <Shell active="/history"><h1 className="mb-6 text-3xl text-forest">Emergency history</h1><div className="card overflow-x-auto"><table className="w-full min-w-[700px] border-collapse text-sm"><thead className="bg-slate-50 text-left"><tr>{['Alert','Date','Type','Mode','Status','Location'].map(h=><th key={h} className="p-4">{h}</th>)}</tr></thead><tbody>{alerts.map(a=><tr key={a.id||a.client_id} className="border-t"><td className="p-4 font-bold">#{String(a.id||a.client_id).slice(-6)}</td><td className="p-4">{new Date(a.created_at).toLocaleString()}</td><td className="p-4">{a.alert_type}</td><td className="p-4">{a.mode}</td><td className="p-4">{a.delivery_status}</td><td className="p-4">{a.lat&&a.lon?<a target="_blank" rel="noreferrer" className="font-bold text-forest" href={mapsLink(a.lat,a.lon)}>Map</a>:'-'}</td></tr>)}</tbody></table>{!alerts.length&&<p className="p-8 text-center text-slate-500">No emergency alerts recorded.</p>}</div></Shell>}

function Profile(){const [p,setP]=useState(JSON.parse(localStorage.getItem('user')||'{}'));async function save(e){e.preventDefault();try{const r=await api.put('/profile',p);setP(r.data);localStorage.setItem('user',JSON.stringify(r.data));alert('Profile saved')}catch(x){alert(x.response?.data?.error||'Unable to save profile')}}return <Shell active="/profile"><h1 className="mb-6 text-3xl text-forest">Profile</h1><form onSubmit={save} className="card max-w-xl p-6"><label className="mb-4 block text-sm font-bold">Full name<input className="field mt-2" value={p.name||''} onChange={e=>setP({...p,name:e.target.value})}/></label><label className="mb-4 block text-sm font-bold">Phone<input className="field mt-2" value={p.phone||''} onChange={e=>setP({...p,phone:e.target.value})}/></label><label className="mb-5 block text-sm font-bold">Email<input className="field mt-2" value={p.email||''} onChange={e=>setP({...p,email:e.target.value})}/></label><button className="btn btn-primary">Save changes</button></form></Shell>}

function Settings(){const [enabled,setEnabled]=useState(Notification.permission==='granted');async function notifications(){if(!('Notification'in window))return alert('Notifications are not supported');const permission=await Notification.requestPermission();setEnabled(permission==='granted')}return <Shell active="/settings"><h1 className="mb-6 text-3xl text-forest">Settings</h1><div className="card max-w-xl divide-y p-2">{[['Browser notifications','Receive app status alerts',notifications],[ 'Offline emergency mode','Keep essential pages and local alerts available',()=>alert('Offline emergency mode is enabled')]].map(([t,d,a])=><div key={t} className="flex items-center justify-between p-4"><div><b>{t}</b><small className="block text-slate-500">{d}</small></div><button onClick={a} className={`rounded-full px-3 py-2 text-xs font-bold border-0 cursor-pointer ${enabled&&t.includes('notifications')?'bg-emerald-100 text-emerald-700':'bg-slate-100 text-slate-600'}`}>{enabled&&t.includes('notifications')?'Enabled':'Configure'}</button></div>)}</div></Shell>}

function Emergency(){return <Dashboard/>}

function Admin(){const [data,setData]=useState({users:[],alerts:[]});useEffect(()=>{Promise.all([api.get('/admin/users'),api.get('/admin/alerts')]).then(([u,a])=>setData({users:u.data,alerts:a.data})).catch(()=>{})},[]);return <Shell active="/admin"><h1 className="mb-6 text-3xl text-forest">Admin dashboard</h1><div className="mb-5 grid gap-4 md:grid-cols-3">{[['Users',data.users.length],['Alerts',data.alerts.length],['Offline',data.alerts.filter(a=>a.mode==='offline').length]].map(([n,v])=><div key={n} className="card p-5"><small className="text-slate-500">{n}</small><h2 className="m-1 text-3xl text-forest">{v}</h2></div>)}</div><div className="card p-5"><h3 className="mt-0 text-forest">Recent alerts</h3>{data.alerts.slice(0,10).map(a=><div key={a.id} className="border-t py-3 text-sm"><b>Alert #{a.id}</b> · {a.alert_type} · {a.mode} · {new Date(a.created_at).toLocaleString()}</div>)}</div></Shell>}

export default function App(){return <><Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/><Route path="/contacts" element={<Protected><Contacts/></Protected>}/><Route path="/emergency" element={<Protected><Emergency/></Protected>}/><Route path="/location" element={<Protected><LocationPage/></Protected>}/><Route path="/history" element={<Protected><History/></Protected>}/><Route path="/profile" element={<Protected><Profile/></Protected>}/><Route path="/settings" element={<Protected><Settings/></Protected>}/><Route path="/admin" element={<Protected admin><Admin/></Protected>}/></Routes></>}
