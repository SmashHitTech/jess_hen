const { useState, useEffect, useRef, useCallback, useMemo } = React;

// ═══════════════════════════════════════════════════════════════════
//  LAST TOAST ON THE COAST — Jess's Hen Party
//  Two-page app: Scoreboard + Games Programme
//  Navy / brass / seafoam / sand — genuinely nautical
//  Shared persistent state via window.storage
// ═══════════════════════════════════════════════════════════════════

if (!window.storage) {
  window.storage = {
    async get(key) {
      const value = window.localStorage.getItem(key);
      return value === null ? null : { value };
    },
    async set(key, value) {
      window.localStorage.setItem(key, value);
    },
    async delete(key) {
      window.localStorage.removeItem(key);
    },
  };
}

// ─── REGISTRIES ────────────────────────────────────────────────────
class PlayerRegistry {
  static PLAYERS = [
    { id: 0, name: "Jess",      emoji: "⚓", photo: null, accent: "#CE202F" },
    { id: 1, name: "Liv",       emoji: "🐚", photo: null, accent: "#1B8EAD" },
    { id: 2, name: "Lyds",      emoji: "🌊", photo: null, accent: "#063477" },
    { id: 3, name: "Lily",      emoji: "🐠", photo: null, accent: "#C38648" },
    { id: 4, name: "Ruth",      emoji: "⭐", photo: null, accent: "#5690C7" },
    { id: 5, name: "Katherine", emoji: "🧭", photo: null, accent: "#CE202F" },
    { id: 6, name: "Laura",     emoji: "🦀", photo: null, accent: "#1B8EAD" },
    { id: 7, name: "Kate",      emoji: "🐬", photo: null, accent: "#063477" },
    { id: 8, name: "Kim",       emoji: "🔱", photo: null, accent: "#C38648" },
  ];
  static fresh() { return this.PLAYERS.map(p => ({ ...p, points: 0 })); }
  static byId(id) { return this.PLAYERS.find(p => p.id === id); }
}

class EventRegistry {
  static EVENTS = [
    { id: "general",     name: "General",              emoji: "⚓", blurb: "Open waters — untagged scoring" },
    { id: "floaty",      name: "Floaty Race",           emoji: "🛟", blurb: "Swim-cap sprint across the pool" },
    { id: "handstand",   name: "Underwater Handstand",  emoji: "🤿", blurb: "Champion — hold steady below deck" },
    { id: "synchro",     name: "Synchro Swimming",      emoji: "🧜", blurb: "Team routine · Lily & Lyds are your captains" },
    { id: "hoops",       name: "Hoop the Banana",       emoji: "🍌", blurb: "Champion — ring toss on the high seas" },
    { id: "cotton",      name: "Blindfold Cotton Pick",  emoji: "🏴‍☠️", blurb: "Navigate blind through the cotton" },
    { id: "peachy",      name: "Peachy Panic",          emoji: "🍑", blurb: "30 seconds — stab as many as you can" },
    { id: "marshmallow", name: "Chubby Bunny",          emoji: "🐰", blurb: "Champion — stuff your cheeks for glory" },
  ];
  static byId(id) { return this.EVENTS.find(e => e.id === id) || this.EVENTS[0]; }
}

class GameRegistry {
  static GAMES = [
    { id: 1, title: "Floaty Race", emoji: "🛟", subtitle: "With Swim Cap", type: "all", typeLabel: "All Hands",
      description: "Mount your vessel, don your swim cap, and race to the far shore. First across wins. You're representing your crew — style counts.",
      rules: ["Everyone races at the same time","Swim cap must be worn — no exceptions","Fall off your floaty and restart from the wall","First to touch the far end wins"],
      scoring: "+5 Gold · +3 Silver · +1 Bronze", vibe: "Chaotic", duration: "~5 min", accent: "#CE202F" },
    { id: 2, title: "Underwater Handstand", emoji: "🤿", subtitle: "Champion Event", type: "champion", typeLabel: "Send Your Best",
      description: "Each crew sends one diver below deck — upside-down underwater. Longest hold wins. Legs must break the surface to start the clock.",
      rules: ["Each crew picks one champion","Legs must break the surface to start timing","Clock stops when anything other than hands touches the bottom","One attempt only — no second dives"],
      scoring: "+5 to the winning champion", vibe: "Tense", duration: "~5 min", accent: "#1B8EAD" },
    { id: 3, title: "Synchronised Swimming", emoji: "🧜", subtitle: "Team Routine", type: "team", typeLabel: "Crew Event",
      description: "Ten minutes to choreograph a synchronised swimming masterpiece on dry dock. Then perform it for the fleet. Lily and Lyds are the captains — their ruling is final.",
      rules: ["10 minutes planning time out of the water","Routine performed in the pool","30 seconds minimum, 2 minutes maximum","Lily and Lyds are the captains — no appeals","Creativity, synchronisation and drama all count"],
      scoring: "Captains award +5 / +3 / +1", vibe: "Iconic", duration: "~20 min", accent: "#063477", judges: ["Lily","Lyds"] },
    { id: 4, title: "Hoop the Banana", emoji: "🍌", subtitle: "Champion Event", type: "champion", typeLabel: "Send Your Best",
      description: "A banana bobs in the open water. Your champion tosses hoops from the shore. Most hoops landed in 60 seconds wins. The banana is slippery. So are your chances.",
      rules: ["Each crew picks one champion","Stand at the pool edge — no leaning","60 seconds on the clock","Only hoops fully around the banana count","No touching the banana by hand"],
      scoring: "+5 to the winning champion", vibe: "Ridiculous", duration: "~10 min", accent: "#C38648" },
    { id: 5, title: "Blindfolded Cotton Picking", emoji: "🏴‍☠️", subtitle: "All Hands", type: "all", typeLabel: "All Hands",
      description: "Blindfolded. A bowl of cotton wool balls. A spoon. A second bowl on your head. Navigate blind and transfer as many as you can in 30 seconds.",
      rules: ["Blindfold stays on — no peeking through the fog","Use only the spoon","Receiving bowl sits on your head","30 seconds per sailor","Only balls in the top bowl at the foghorn count"],
      scoring: "+5 Gold · +3 Silver · +1 Bronze", vibe: "Hilarious", duration: "~15 min", accent: "#5690C7" },
    { id: 6, title: "Peachy Panic", emoji: "🍑", subtitle: "Speed Round", type: "all", typeLabel: "All Hands",
      description: "30 seconds. A peach. Cocktail sticks. Stab as many in as you can. Most sticks standing wins. Don't overthink it.",
      rules: ["30 seconds on the clock","One peach per sailor","Sticks must stand upright to count","No pre-poking — go on the foghorn","Dropped sticks are lost at sea"],
      scoring: "+5 Gold · +3 Silver · +1 Bronze", vibe: "Frantic", duration: "~10 min", accent: "#CE202F" },
    { id: 7, title: "Chubby Bunny", emoji: "🐰", subtitle: "Champion Event", type: "champion", typeLabel: "Send Your Best",
      description: "Each crew's champion stuffs marshmallows one by one, saying 'Chubby Bunny' after each. Most marshmallows while still being understood wins.",
      rules: ["Each crew picks one champion","One marshmallow at a time","Say \"Chubby Bunny\" clearly after each","If we can't understand you — overboard","Whole marshmallows only, no chewing","Spit one out = ship scuttled"],
      scoring: "+5 to the winning champion", vibe: "Disgusting", duration: "~10 min", accent: "#1B8EAD" },
  ];
  static getAll() { return this.GAMES; }
}

// ─── STORAGE ───────────────────────────────────────────────────────
class StorageService {
  static KEY = "henOlympics_v3";
  static _empty() {
    const eventMedals = {};
    EventRegistry.EVENTS.forEach(e => { eventMedals[e.id] = { gold: null, silver: null, bronze: null }; });
    return { version: 0, scores: {}, eventScores: {}, eventMedals, log: [] };
  }
  static async load() {
    try {
      const r = await window.storage.get(this.KEY, true);
      if (!r) return this._empty();
      return { ...this._empty(), ...JSON.parse(r.value) };
    } catch { return this._empty(); }
  }
  static async save(data) {
    try { await window.storage.set(this.KEY, JSON.stringify(data), true); } catch {}
  }
  static async reset() {
    try { await window.storage.delete(this.KEY, true); } catch {}
  }
}

// ─── STATE MANAGER ─────────────────────────────────────────────────
class StateManager {
  constructor() { this._data = StorageService._empty(); this._listeners = new Set(); this._lastV = -1; this._timer = null; }
  async init() {
    const r = await StorageService.load(); this._data = r; this._lastV = r.version || 0;
    this._notify(); this._timer = setInterval(() => this._poll(), 2000);
  }
  destroy() { if (this._timer) clearInterval(this._timer); }
  subscribe(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
  get state() { return this._data; }
  get players() { return PlayerRegistry.fresh().map(p => ({ ...p, points: this._data.scores[p.id] || 0 })); }
  async addScore(pid, pts, evId) {
    const d = this._data;
    d.scores[pid] = Math.max(0, (d.scores[pid] || 0) + pts);
    const k = `${pid}:${evId}`; d.eventScores[k] = Math.max(0, (d.eventScores[k] || 0) + pts);
    const entry = { id: Date.now() + "-" + Math.random().toString(36).slice(2,7), ts: Date.now(), playerId: pid, points: pts, eventId: evId, type: "score" };
    d.log.unshift(entry); if (d.log.length > 60) d.log.length = 60;
    this._medals(); d.version = (d.version||0)+1; this._lastV = d.version; this._notify(); await StorageService.save(d); return entry;
  }
  async undo() {
    const d = this._data; const last = d.log.find(e => e.type === "score"); if (!last) return null;
    d.scores[last.playerId] = Math.max(0, (d.scores[last.playerId]||0) - last.points);
    const k = `${last.playerId}:${last.eventId}`; d.eventScores[k] = Math.max(0, (d.eventScores[k]||0) - last.points);
    d.log = d.log.filter(e => e.id !== last.id);
    d.log.unshift({ id: Date.now()+"-u", ts: Date.now(), playerId: last.playerId, points: -last.points, eventId: last.eventId, type: "undo" });
    if (d.log.length > 60) d.log.length = 60;
    this._medals(); d.version = (d.version||0)+1; this._lastV = d.version; this._notify(); await StorageService.save(d); return last;
  }
  async resetAll() { this._data = StorageService._empty(); this._data.version = (this._lastV||0)+1; this._lastV = this._data.version; this._notify(); await StorageService.save(this._data); }
  _medals() {
    const d = this._data;
    EventRegistry.EVENTS.forEach(ev => {
      if (ev.id === "general") return;
      const s = PlayerRegistry.PLAYERS.map(p => ({ pid: p.id, pts: d.eventScores[`${p.id}:${ev.id}`]||0 })).filter(x => x.pts > 0).sort((a,b) => b.pts - a.pts);
      d.eventMedals[ev.id] = { gold: s[0]?.pid ?? null, silver: s[1]?.pid ?? null, bronze: s[2]?.pid ?? null };
    });
  }
  async _poll() {
    const r = await StorageService.load(); if (!r || (r.version||0) <= this._lastV) return;
    this._data = r; this._lastV = r.version||0; this._notify();
  }
  _notify() { this._listeners.forEach(fn => fn(this._data)); }
}

// ─── HELPERS ───────────────────────────────────────────────────────
class RankHelper {
  static sort(p) { return [...p].sort((a,b) => b.points - a.points || a.id - b.id); }
  static rankMap(p) { const s = this.sort(p); const m = {}; s.forEach((x,i) => { m[x.id] = i; }); return m; }
  static maxPts(p) { return Math.max(10, ...p.map(x => x.points)); }
  static totalPts(p) { return p.reduce((s,x) => s + x.points, 0); }
  static medalChar(i) { return ["🥇","🥈","🥉"][i] ?? null; }
  static mvp(p) { const s = this.sort(p); return (s.length && s[0].points > 0) ? s[0] : null; }
  static medalsFor(pid, em) { let g=0,s=0,b=0; Object.values(em||{}).forEach(m => { if(m.gold===pid)g++; else if(m.silver===pid)s++; else if(m.bronze===pid)b++; }); return {gold:g,silver:s,bronze:b}; }
}

class CommentaryEngine {
  static T = {
    score: [ ({p,pts,ev}) => `${p.name} hauls in ${pts} from ${ev.name}`, ({p,pts}) => `A steady ${pts} for ${p.name}. Good sailing.`, ({p,pts,ev}) => `${ev.name}: ${p.name} adds ${pts} to the log` ],
    big: [ ({p,pts,ev}) => `TIDAL WAVE — ${p.name} crashes in with +${pts} on ${ev.name}!`, ({p}) => `Full sail. ${p.name} is unstoppable.` ],
    lead: [ ({p}) => `⚓ NEW CAPTAIN — ${p.name} takes the helm!`, ({p}) => `All hands! ${p.name} commands the fleet.` ],
    first: [ ({p}) => `ANCHORS AWEIGH — ${p.name} breaks the calm!` ],
    milestone: [ ({p,m}) => `${p.name} crosses ${m} pts — new waters charted.` ],
    undo: [ ({p,pts}) => `Captain's correction — ${Math.abs(pts)} struck from ${p.name}'s log.`, () => `Belay that order.` ],
  };
  static line(type, ctx) { const pool = this.T[type] || this.T.score; return pool[Math.floor(Math.random()*pool.length)](ctx); }
}

// ─── CONFETTI ──────────────────────────────────────────────────────
class ConfettiEngine {
  constructor(c) { this._c=c; this._x=c.getContext("2d"); this._p=[]; this._on=false; this._rs=this._rs.bind(this); this._rs(); window.addEventListener("resize",this._rs); }
  destroy() { window.removeEventListener("resize",this._rs); }
  _rs() { const d=devicePixelRatio||1; this._c.width=innerWidth*d; this._c.height=innerHeight*d; this._c.style.width=innerWidth+"px"; this._c.style.height=innerHeight+"px"; this._x.setTransform(d,0,0,d,0,0); }
  burst(x,y,o={}) {
    const n=o.count??50, cols=o.colors||["#CE202F","#1B8EAD","#063477","#C38648","#FFFFFF"];
    for(let i=0;i<n;i++) this._p.push({ x,y, vx:(Math.random()-.5)*14, vy:(Math.random()-.75)*16-2, rot:Math.random()*360, rs:(Math.random()-.5)*12, col:cols[Math.floor(Math.random()*cols.length)], sz:Math.random()*7+3, sh:Math.random()<.3?"c":"r", life:1 });
    if(!this._on) this._lp();
  }
  _lp() {
    this._on=true; this._x.clearRect(0,0,this._c.width,this._c.height);
    this._p=this._p.filter(p=>p.life>.02);
    this._p.forEach(p=>{
      p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.vx*=.99;p.rot+=p.rs;p.life-=.017;
      this._x.save();this._x.globalAlpha=p.life;this._x.translate(p.x,p.y);this._x.rotate(p.rot*Math.PI/180);this._x.fillStyle=p.col;
      if(p.sh==="c"){this._x.beginPath();this._x.arc(0,0,p.sz/2,0,Math.PI*2);this._x.fill();}else{this._x.fillRect(-p.sz/2,-p.sz/2,p.sz,p.sz*.55);}
      this._x.restore();
    });
    if(this._p.length) requestAnimationFrame(()=>this._lp()); else{this._on=false;this._x.clearRect(0,0,this._c.width,this._c.height);}
  }
}

class FloatingPoints {
  static spawn(x,y,pts,color="#CE202F") {
    const el=document.createElement("div"); el.className="fpt"; el.textContent=(pts>0?"+":"")+pts;
    el.style.left=x+"px"; el.style.top=y+"px"; el.style.color=color;
    document.body.appendChild(el); setTimeout(()=>el.remove(),1300);
  }
}

// ─── NAUTICAL SVG COMPONENTS ───────────────────────────────────────
const CompassRose = () => (
  <svg className="compass" viewBox="0 0 200 200" width="120" height="120" aria-hidden="true">
    <g transform="translate(100,100)">
      <circle r="95" fill="none" stroke="var(--rope-bold)" strokeWidth="1.5"/>
      <circle r="80" fill="none" stroke="var(--rope)" strokeWidth="1"/>
      <circle r="6" fill="var(--brass)"/>
      {[0,90,180,270].map(a=><g key={a} transform={`rotate(${a})`}>
        <polygon points="0,-88 6,-55 0,-62 -6,-55" fill="var(--brass)" opacity={a===0?1:.5}/>
        <polygon points="0,-88 4,-70 0,-74 -4,-70" fill={a===0?"var(--sand)":"var(--brass)"} opacity={a===0?1:.3}/>
      </g>)}
      {[45,135,225,315].map(a=><g key={a} transform={`rotate(${a})`}>
        <polygon points="0,-72 4,-48 0,-52 -4,-48" fill="var(--brass)" opacity=".3"/>
      </g>)}
      {[["N",0],["E",90],["S",180],["W",270]].map(([l,a])=>
        <text key={l} transform={`rotate(${a}) translate(0,-66) rotate(${-a})`} textAnchor="middle" dominantBaseline="central"
          style={{fontSize:"10px",fontFamily:"var(--ff-mono)",fontWeight:700,fill:"var(--brass)",letterSpacing:"1px"}}>{l}</text>
      )}
    </g>
  </svg>
);

const AnchorSVG = ({size=60,className=""}) => (
  <svg className={`anchor-svg ${className}`} viewBox="0 0 100 120" width={size} height={size*1.2} aria-hidden="true">
    <circle cx="50" cy="18" r="10" fill="none" stroke="var(--brass)" strokeWidth="3"/>
    <line x1="50" y1="28" x2="50" y2="100" stroke="var(--brass)" strokeWidth="3.5" strokeLinecap="round"/>
    <line x1="30" y1="60" x2="70" y2="60" stroke="var(--brass)" strokeWidth="3" strokeLinecap="round"/>
    <path d="M20,100 Q50,75 80,100" fill="none" stroke="var(--brass)" strokeWidth="3.5" strokeLinecap="round"/>
    <circle cx="20" cy="100" r="4" fill="var(--brass)"/>
    <circle cx="80" cy="100" r="4" fill="var(--brass)"/>
  </svg>
);

const WaveDivider = () => (
  <svg className="wave-div" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0,20 Q150,0 300,20 Q450,40 600,20 Q750,0 900,20 Q1050,40 1200,20" fill="none" stroke="var(--rope-bold)" strokeWidth="1.5"/>
    <path d="M0,28 Q150,10 300,28 Q450,46 600,28 Q750,10 900,28 Q1050,46 1200,28" fill="none" stroke="var(--rope)" strokeWidth="1" opacity=".5"/>
  </svg>
);

const SignalFlags = () => {
  const flags = [
    ["#CE202F","#FFFFFF"],["#063477","#1B8EAD"],["#FFFFFF","#CE202F"],["#C38648","#063477"],
    ["#1B8EAD","#FFFFFF"],["#CE202F","#063477"],["#FFFFFF","#1B8EAD"],["#063477","#CE202F"],
    ["#1B8EAD","#C38648"],["#CE202F","#FFFFFF"],["#063477","#1B8EAD"],["#FFFFFF","#CE202F"],
  ];
  return (
    <div className="bunting" aria-hidden="true">
      <svg className="bunting-rope" viewBox="0 0 600 16" preserveAspectRatio="none">
        <path d="M0,6 Q75,14 150,6 Q225,14 300,6 Q375,14 450,6 Q525,14 600,6" fill="none" stroke="var(--brass)" strokeWidth="1.5" opacity=".5"/>
      </svg>
      <div className="bunting-flags">
        {flags.map((f,i)=>(
          <div key={i} className="flag" style={{"--f1":f[0],"--f2":f[1],animationDelay:`${i*0.15}s`}}/>
        ))}
      </div>
    </div>
  );
};

const OceanWaves = () => (
  <div className="ocean" aria-hidden="true">
    <div className="ocean-wave w1"/>
    <div className="ocean-wave w2"/>
    <div className="ocean-wave w3"/>
  </div>
);

// ─── SHARED UI ─────────────────────────────────────────────────────
const Avatar = ({player, size=48}) => (
  <div className="avatar" style={{width:size,height:size,fontSize:size*.48,borderColor:player.accent}} aria-label={player.name}>
    {player.photo ? <img src={player.photo} alt={player.name}/> : <span className="av-em">{player.emoji}</span>}
  </div>
);
const relTime = ts => { const d=Math.floor((Date.now()-ts)/1000); if(d<5)return"just now"; if(d<60)return d+"s ago"; if(d<3600)return Math.floor(d/60)+"m ago"; return Math.floor(d/3600)+"h ago"; };
const useStateMgr = () => {
  const ref=useRef(null); const [,setT]=useState(0); const [ready,setReady]=useState(false);
  if(!ref.current) ref.current=new StateManager();
  useEffect(()=>{ let m=true; ref.current.init().then(()=>{if(m)setReady(true);}); const u=ref.current.subscribe(()=>{if(m)setT(t=>t+1);}); return()=>{m=false;u();ref.current.destroy();}; },[]);
  return {mgr:ref.current, ready};
};

// ─── SCOREBOARD COMPONENTS ─────────────────────────────────────────
const Podium = ({players}) => {
  const top3=RankHelper.sort(players).slice(0,3);
  const arr=[top3[1],top3[0],top3[2]].filter(Boolean);
  const ri=p=>top3.indexOf(p); const hts=[130,96,68];
  return (<div className="podium">{arr.map(p=>{const r=ri(p);return(
    <div key={p.id} className={`pod-slot r${r}`}>
      <div className="pod-av-wrap"><Avatar player={p} size={r===0?68:56}/>{r===0&&<span className="pod-crown">⚓</span>}</div>
      <div className="pod-name">{p.name}</div>
      <div className="pod-pts">{p.points}<span className="u">pts</span></div>
      <div className={`pod-stand s${r}`} style={{height:hts[r]}}><div className="stand-lbl">{["I","II","III"][r]}</div><div className="stand-mdl">{RankHelper.medalChar(r)}</div></div>
    </div>);})}</div>);
};

const RaceTrack = ({players}) => {
  const sorted=RankHelper.sort(players); const max=RankHelper.maxPts(players);
  const w=pts=>max===0?6:Math.max(6,Math.min(92,(pts/max)*86+6));
  const [scored,setScored]=useState(new Set()); const prev=useRef({});
  useEffect(()=>{const c=new Set();players.forEach(p=>{if(prev.current[p.id]!==undefined&&prev.current[p.id]!==p.points)c.add(p.id);prev.current[p.id]=p.points;});if(c.size){setScored(c);const t=setTimeout(()=>setScored(new Set()),700);return()=>clearTimeout(t);}},[players]);
  return(<div className="track">{sorted.map((p,i)=>(
    <div key={p.id} className="tr-row"><div className="tr-num">{String(i+1).padStart(2,"0")}</div>
      <div className="tr-lane"><div className="tr-bg">
        <div className="tr-fill" style={{width:`${w(p.points)}%`,background:`linear-gradient(90deg,${p.accent}18,${p.accent}bb)`,boxShadow:`0 0 24px ${p.accent}33`}}>
          <div className="tr-info"><span className="tr-name">{p.name}</span><span className="tr-pts">{p.points} pts</span></div>
        </div>
        <div className={`runner ${scored.has(p.id)?"scored":""}`} style={{left:`calc(${w(p.points)}% - 22px)`,borderColor:p.accent}}>
          {p.photo?<img src={p.photo} alt={p.name}/>:<span>{p.emoji}</span>}
        </div>
        <div className="tr-finish"/>
      </div></div></div>))}</div>);
};

const EventSelector = ({cur, onSelect}) => {
  const ev=EventRegistry.byId(cur);
  return(<div className="ev-sel"><div className="ev-hdr"><div className="eyebrow">Now Scoring</div>
    <div className="ev-title"><span className="ev-em">{ev.emoji}</span><span>{ev.name}</span></div>
    <div className="ev-blurb">{ev.blurb}</div></div>
    <div className="ev-chips">{EventRegistry.EVENTS.map(e=>(
      <button key={e.id} className={`ev-chip ${e.id===cur?"active":""}`} onClick={()=>onSelect(e.id)}>
        <span>{e.emoji}</span><span>{e.name}</span></button>))}</div></div>);
};

const ScoreBoard = ({players, onScore}) => {
  const rm=RankHelper.rankMap(players);
  return(<div className="scoreboard">{players.map(p=>{const r=rm[p.id];const m=RankHelper.medalChar(r);return(
    <div key={p.id} className="sc" style={{"--ac":p.accent}}>
      <div className="sc-top"><Avatar player={p} size={52}/><div className="sc-meta"><div className="sc-name">{p.name}</div>
        <div className="sc-rank">{m&&<span>{m}</span>}<span className="sc-rk">#{r+1}</span></div></div></div>
      <div className="sc-pts"><span className="sc-num">{p.points}</span><span className="sc-u">pts</span></div>
      <div className="sc-btns">
        <button className="bp bm" onClick={e=>onScore(p.id,-1,e)}>−1</button>
        <button className="bp b1" onClick={e=>onScore(p.id,1,e)}>+1</button>
        <button className="bp b3" onClick={e=>onScore(p.id,3,e)}>+3</button>
        <button className="bp b5" onClick={e=>onScore(p.id,5,e)}>+5</button>
      </div></div>);})}</div>);
};

const Ticker = ({lines}) => {
  const content = lines.length === 0
    ? <div className="tk-line">All quiet on deck. The fleet awaits the starting horn…</div>
    : <div className="tk-scroll" style={{animationDuration:`${Math.max(25,lines.length*6)}s`}}>{[...lines,...lines].map((l,i)=>(<span key={i} className={`tk-line tl-${l.kind}`}><span className="tk-dot">●</span>{l.text}</span>))}</div>;
  return(<div className="ticker"><div className="tk-badge">LIVE</div><div className="tk-content">{content}</div></div>);
};

const MedalTable = ({players, em}) => {
  const rows=players.map(p=>({p,...RankHelper.medalsFor(p.id,em)})).sort((a,b)=>b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze);
  const any=rows.some(r=>r.gold+r.silver+r.bronze>0);
  return(<div className="medals"><table className="mt"><thead><tr><th>#</th><th>Sailor</th><th>🥇</th><th>🥈</th><th>🥉</th><th>Tot</th></tr></thead>
    <tbody>{rows.map((r,i)=>{const t=r.gold+r.silver+r.bronze;return(
      <tr key={r.p.id} className={t>0?"hm":"nm"}><td className="rk">{i+1}</td>
        <td><div className="mt-pl"><Avatar player={r.p} size={30}/><span>{r.p.name}</span></div></td>
        <td className="mc">{r.gold||"—"}</td><td className="mc">{r.silver||"—"}</td><td className="mc">{r.bronze||"—"}</td>
        <td className="mt-tot">{t}</td></tr>);})}</tbody></table>
    {!any&&<div className="mt-empty">Medals awarded per voyage as the fleet sails on.</div>}</div>);
};

const MVPCard = ({players, em}) => {
  const mvp=RankHelper.mvp(players);
  if(!mvp) return(<div className="mvp empty"><AnchorSVG size={44} className="mvp-anchor"/><div className="eyebrow">Captain of the Fleet</div><div className="mvp-etitle">No captain yet</div><div className="mvp-esub">The seas are calm. Cast off to begin.</div></div>);
  const md=RankHelper.medalsFor(mvp.id,em); const tot=RankHelper.totalPts(players); const sh=tot>0?Math.round(mvp.points/tot*100):0;
  return(<div className="mvp" style={{"--ac":mvp.accent}}><div className="mvp-bar"/>
    <div className="mvp-hdr"><div className="eyebrow">Captain of the Fleet</div><div className="mvp-sh">{sh}% of all haul</div></div>
    <div className="mvp-body"><Avatar player={mvp} size={88}/><div className="mvp-info"><div className="mvp-name">{mvp.name}</div>
      <div className="mvp-pts">{mvp.points}<span className="u"> pts</span></div>
      <div className="mvp-mds"><span>🥇 {md.gold}</span><span>🥈 {md.silver}</span><span>🥉 {md.bronze}</span></div></div></div></div>);
};

const ActivityLog = ({log, onUndo, canUndo}) => {
  const items=log.slice(0,20);
  return(<div className="activity"><div className="act-hdr"><div className="eyebrow">Ship's Log</div>
    <button className="btn-undo" onClick={onUndo} disabled={!canUndo}>↶ Belay last</button></div>
    {items.length===0?<div className="act-empty">No entries in the log.</div>:
      <ul className="act-list">{items.map(e=>{const p=PlayerRegistry.byId(e.playerId);const ev=EventRegistry.byId(e.eventId);if(!p)return null;
        return(<li key={e.id} className={`act-item ${e.type==="undo"?"is-undo":""}`}><Avatar player={p} size={26}/>
          <div className="ai-body"><div className="ai-line"><strong>{p.name}</strong>
            <span className={`ai-pts ${e.points<0?"neg":"pos"}`}>{e.points>0?"+":""}{e.points}</span>
            <span className="ai-ev">{ev.emoji} {ev.name}</span></div>
            <div className="ai-time">{relTime(e.ts)}</div></div></li>);})}</ul>}</div>);
};

// ─── PROGRAMME COMPONENTS ──────────────────────────────────────────
const TypeBadge = ({type,label}) => {
  const ic={all:"⚓",champion:"🏅",team:"🧜"};
  return <span className={`tb tb-${type}`}><span>{ic[type]||"⚓"}</span><span>{label}</span></span>;
};

const GameCard = ({game,index,expanded,onToggle}) => {
  const isOpen=expanded===game.id;
  return(<div className={`gc ${isOpen?"open":""}`} style={{"--ac":game.accent,"--del":`${index*.07}s`}}>
    <button className="gc-hdr" onClick={()=>onToggle(game.id)}>
      <div className="gc-num">{String(index+1).padStart(2,"0")}</div>
      <div className="gc-em">{game.emoji}</div>
      <div className="gc-titles"><h2 className="gc-title">{game.title}</h2><div className="gc-sub">{game.subtitle}</div></div>
      <div className="gc-right"><TypeBadge type={game.type} label={game.typeLabel}/><div className={`gc-chev ${isOpen?"flip":""}`}>▾</div></div>
    </button>
    <div className={`gc-body ${isOpen?"vis":""}`}>
      <div className="gc-desc">{game.description}</div>
      <div className="gc-meta"><div className="gc-chip"><span className="gc-cl">Vibe</span><span className="gc-cv">{game.vibe}</span></div>
        <div className="gc-chip"><span className="gc-cl">Time</span><span className="gc-cv">{game.duration}</span></div>
        <div className="gc-chip sc-chip"><span className="gc-cl">Scoring</span><span className="gc-cv">{game.scoring}</span></div></div>
      {game.judges&&<div className="gc-judges"><span className="gc-jl">Captains:</span>{game.judges.map(j=><span key={j} className="gc-jn">{j}</span>)}</div>}
      <div className="gc-rules"><div className="gc-rl">Orders</div><ol className="gc-ol">{game.rules.map((r,i)=><li key={i}>{r}</li>)}</ol></div>
    </div></div>);
};

const ProgrammePage = () => {
  const [exp,setExp]=useState(null);
  const toggle=id=>setExp(p=>p===id?null:id);
  return(<div className="prog-wrap">
    <div className="prog-hdr"><div className="eyebrow prog-ey">PROGRAMME · LAST TOAST ON THE COAST</div>
      <h2 className="prog-title"><span className="prog-t1">The</span><span className="prog-t2">Voyages</span></h2>
      <div className="prog-sub"><span>7 events</span><span className="sep">·</span><span>Pool deck</span><span className="sep">·</span><span>May the best sailor win</span></div></div>
    <div className="prog-legend"><TypeBadge type="all" label="All Hands"/><TypeBadge type="champion" label="Send Your Best"/><TypeBadge type="team" label="Crew Event"/></div>
    <div className="prog-list">{GameRegistry.getAll().map((g,i)=><GameCard key={g.id} game={g} index={i} expanded={exp} onToggle={toggle}/>)}</div>
  </div>);
};

// ─── MAIN APP ──────────────────────────────────────────────────────
const App = () => {
  const {mgr,ready}=useStateMgr();
  const [page,setPage]=useState("score");
  const [curEv,setCurEv]=useState("general");
  const [commentary,setCommentary]=useState([]);
  const [showReset,setShowReset]=useState(false);
  const confRef=useRef(null); const ceRef=useRef(null); const milesRef=useRef(new Set());

  useEffect(()=>{
    const id="ltotc-styles"; if(document.getElementById(id))return;
    const el=document.createElement("style"); el.id=id; el.textContent=CSS;
    document.head.appendChild(el); return()=>{const e=document.getElementById(id);if(e)e.remove();};
  },[]);

  useEffect(()=>{if(ready&&confRef.current&&!ceRef.current)ceRef.current=new ConfettiEngine(confRef.current);return()=>ceRef.current?.destroy?.();},[ready]);

  const pushC=useCallback((text,kind="score")=>{setCommentary(p=>[{id:Date.now()+Math.random(),text,kind},...p].slice(0,12));},[]);

  const handleScore=useCallback(async(pid,pts,event)=>{
    if(!mgr)return;
    const before=mgr.players; const ldrB=RankHelper.sort(before)[0]; const bPts=before.find(p=>p.id===pid).points;
    const wasFirst=RankHelper.totalPts(before)===0;
    await mgr.addScore(pid,pts,curEv);
    const player=PlayerRegistry.byId(pid); const ev=EventRegistry.byId(curEv);
    const r=event.target.getBoundingClientRect();
    FloatingPoints.spawn(r.left+r.width/2-15,r.top,pts,player.accent);
    ceRef.current?.burst(r.left+r.width/2,r.top,{colors:[player.accent,"#CE202F","#FFFFFF"],count:pts>=5?65:40});
    const after=mgr.players; const aPts=after.find(p=>p.id===pid).points; const ldrA=RankHelper.sort(after)[0];
    if(wasFirst) pushC(CommentaryEngine.line("first",{p:player}),"first");
    else if(ldrB&&ldrA.id===pid&&ldrB.id!==pid){pushC(CommentaryEngine.line("lead",{p:player}),"lead");setTimeout(()=>ceRef.current?.burst(innerWidth/2,100,{count:80}),250);}
    else if(pts>=5) pushC(CommentaryEngine.line("big",{p:player,pts,ev}),"big");
    else pushC(CommentaryEngine.line("score",{p:player,pts,ev}),"score");
    for(const m of[25,50,75,100,150,200]){const k=`${pid}:${m}`;if(bPts<m&&aPts>=m&&!milesRef.current.has(k)){milesRef.current.add(k);pushC(CommentaryEngine.line("milestone",{p:player,m}),"milestone");break;}}
  },[mgr,curEv,pushC]);

  const handleUndo=useCallback(async()=>{if(!mgr)return;const e=await mgr.undo();if(!e)return;pushC(CommentaryEngine.line("undo",{p:PlayerRegistry.byId(e.playerId),pts:e.points}),"undo");},[mgr,pushC]);
  const handleReset=useCallback(async()=>{if(!mgr)return;await mgr.resetAll();milesRef.current=new Set();setCommentary([]);setShowReset(false);},[mgr]);

  if(!ready) return(<div className="boot"><AnchorSVG size={48} className="boot-anchor"/><div className="boot-mono">L · T · O · T · C</div><div className="boot-spin"><span/><span/><span/></div><div className="boot-lbl">Charting the course…</div></div>);

  const players=mgr.players; const st=mgr.state; const canUndo=(st.log||[]).some(e=>e.type==="score");

  return(<div className="root">
    <canvas ref={confRef} className="confetti"/>
    <div className="wave-bg" aria-hidden="true"/>
    <OceanWaves/>

    <header className="mast">
      <CompassRose/>
      <div className="mast-inner">
        <div className="mast-meta"><span className="mast-dot"/>LIVE · LAST TOAST ON THE COAST</div>
        <h1 className="mast-title"><span className="mt-1">Jess's</span><span className="mt-2">Last Toast</span><span className="mt-3">on the Coast</span></h1>
        <div className="mast-sub"><span>Nine sailors</span><span className="sep">·</span><span>Seven voyages</span><span className="sep">·</span><span>Lily & Lyds are your captains</span></div>
      </div>
      <SignalFlags/>
    </header>

    <nav className="nav">
      <button className={`nav-btn ${page==="score"?"active":""}`} onClick={()=>setPage("score")}>⚓ Scoreboard</button>
      <button className={`nav-btn ${page==="prog"?"active":""}`} onClick={()=>setPage("prog")}>🗺 The Voyages</button>
    </nav>

    {page==="score" && <>
      <Ticker lines={commentary}/>
      <main className="layout">
        <section className="sec"><div className="sec-lbl"><span className="sl-n">I</span><span className="sl-t">The Helm</span></div><Podium players={players}/></section>
        <WaveDivider/>
        <section className="sec"><div className="sec-lbl"><span className="sl-n">II</span><span className="sl-t">The Regatta</span></div><RaceTrack players={players}/></section>
        <WaveDivider/>
        <section className="sec"><div className="sec-lbl"><span className="sl-n">III</span><span className="sl-t">Current Voyage</span></div><EventSelector cur={curEv} onSelect={setCurEv}/></section>
        <section className="sec"><div className="sec-lbl"><span className="sl-n">IV</span><span className="sl-t">Log Points</span></div><ScoreBoard players={players} onScore={handleScore}/></section>
        <div className="dual">
          <section className="sec"><div className="sec-lbl"><span className="sl-n">V</span><span className="sl-t">Captain</span></div><MVPCard players={players} em={st.eventMedals}/></section>
          <section className="sec"><div className="sec-lbl"><span className="sl-n">VI</span><span className="sl-t">Harbour Medals</span></div><MedalTable players={players} em={st.eventMedals}/></section>
        </div>
        <WaveDivider/>
        <section className="sec"><div className="sec-lbl"><span className="sl-n">VII</span><span className="sl-t">Ship's Log</span></div><ActivityLog log={st.log||[]} onUndo={handleUndo} canUndo={canUndo}/></section>
        <footer className="foot"><AnchorSVG size={28} className="foot-anchor"/><button className="btn-reset" onClick={()=>setShowReset(true)}>↺ Scuttle all scores</button><div className="foot-mono">LTOTC · shared across all sailors · v3</div></footer>
      </main>
    </>}

    {page==="prog" && <main className="layout"><ProgrammePage/></main>}

    {showReset&&<div className="modal-bg" onClick={()=>setShowReset(false)}><div className="modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-ey">Abandon ship</div><h2 className="modal-title">Scuttle the fleet?</h2>
      <p className="modal-body">This sinks every score, medal and log entry for every sailor sharing this vessel. There is no salvage.</p>
      <div className="modal-btns"><button className="modal-cancel" onClick={()=>setShowReset(false)}>Cancel</button><button className="modal-confirm" onClick={handleReset}>Scuttle everything</button></div>
    </div></div>}
  </div>);
};

// ═══════════════════════════════════════════════════════════════════
//  CENTRAL STYLESHEET — Navy / Brass / Seafoam / Sand
//  No pink. No purple. Genuinely nautical.
// ═══════════════════════════════════════════════════════════════════
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,500;0,9..144,700;0,9..144,900;1,9..144,500&family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

:root {
  /* SAND — warm beige background, like the inspo images */
  --navy-900:#F2E8D5; --navy-800:#E8DCC6; --navy-700:#FFFFFF; --navy-600:#DDD1BB; --navy-500:#D2C5AD;
  /* TEXT — dark navy for readability */
  --sand:#063477; --sand-dim:#1B4A8A; --sand-mute:#5A7A9B;
  /* BRASS — warm gold/tan from the rope & compass */
  --brass:#C38648; --brass-dk:#A06E2E; --brass-glow:rgba(195,134,72,0.3);
  /* SEAFOAM — teal blue from the anchors & sea */
  --foam:#1B8EAD; --foam-soft:#5BB5CC;
  /* SIGNAL — maritime red from the flags */
  --signal:#CE202F; --signal-soft:#E05565; --signal-glow:rgba(206,32,47,0.25);
  /* STEEL — navy blue accent */
  --steel:#063477; --steel-dim:#04234F;
  /* METALS */
  --gold:#C38648; --gold-dk:#A06E2E; --silver:#9BB5C9; --bronze:#CD7F32;
  /* LINES — warm rope colour */
  --rope:rgba(195,134,72,0.2); --rope-bold:rgba(195,134,72,0.4);
  /* TYPE */
  --ff-display:'Fraunces',Georgia,serif; --ff-body:'DM Sans',system-ui,sans-serif; --ff-mono:'JetBrains Mono',ui-monospace,monospace;
  /* MOTION */
  --ease-out:cubic-bezier(.22,1,.36,1); --ease-back:cubic-bezier(.34,1.56,.64,1);
}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--navy-900);color:var(--sand);font-family:var(--ff-body);-webkit-font-smoothing:antialiased}

/* ── Root + ocean atmosphere ─────────────────────────────────── */
.root{position:relative;min-height:100vh;overflow-x:hidden;
  background:var(--navy-900)}
.wave-bg{position:fixed;inset:0;pointer-events:none;z-index:0;
  background:
    radial-gradient(ellipse at 20% 0%, rgba(163,219,239,0.2), transparent 50%),
    radial-gradient(ellipse at 80% 10%, rgba(195,134,72,0.1), transparent 45%),
    radial-gradient(ellipse at 50% 100%, rgba(27,142,173,0.12), transparent 55%),
    linear-gradient(180deg, var(--navy-900) 0%, #F5EDD9 100%);
}
.root::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:1;opacity:.02;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence baseFrequency='0.65' numOctaves='4'/></filter><rect width='200' height='200' filter='url(%23n)'/></svg>");mix-blend-mode:overlay}

.confetti{position:fixed;inset:0;pointer-events:none;z-index:200}

/* ── Boot ─────────────────────────────────────────────────────── */
.boot{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:var(--navy-900);z-index:500}
.boot-mono{font-family:var(--ff-mono);font-size:11px;letter-spacing:8px;color:var(--brass);text-transform:uppercase}
.boot-spin{display:flex;gap:8px}
.boot-spin span{width:8px;height:8px;background:var(--brass);border-radius:50%;animation:bob 1.2s ease-in-out infinite}
.boot-spin span:nth-child(2){animation-delay:.15s}.boot-spin span:nth-child(3){animation-delay:.3s}
@keyframes bob{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-10px);opacity:1}}
.boot-lbl{font-family:var(--ff-display);font-style:italic;font-size:14px;color:var(--sand-mute)}

/* ── Masthead ─────────────────────────────────────────────────── */
.mast{position:relative;z-index:2;padding:48px 24px 32px;text-align:center;border-bottom:1px solid var(--rope);
  background:linear-gradient(180deg,rgba(232,220,198,0.5),transparent)}
.mast-inner{max-width:1100px;margin:0 auto}
.mast-meta{font-family:var(--ff-mono);font-size:10px;letter-spacing:5px;color:var(--brass);display:inline-flex;align-items:center;gap:9px;margin-bottom:16px}
.mast-dot{width:7px;height:7px;background:var(--foam);border-radius:50%;box-shadow:0 0 12px var(--foam);animation:pulse 1.4s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.7)}}
.mast-title{font-family:var(--ff-display);font-weight:900;line-height:.88;font-variation-settings:"opsz" 144;letter-spacing:-.03em}
.mast-title .mt-1{display:block;font-size:clamp(48px,9vw,100px);font-style:italic;font-weight:500;color:var(--brass)}
.mast-title .mt-2{display:block;font-size:clamp(44px,8.5vw,94px);font-weight:900;margin-top:-.08em;color:var(--sand)}
.mast-title .mt-3{display:block;font-size:clamp(36px,7vw,76px);font-weight:900;font-style:italic;color:var(--foam);margin-top:-.1em}
.mast-sub{margin-top:18px;font-size:11px;font-weight:600;letter-spacing:4px;text-transform:uppercase;color:var(--sand-dim)}
.mast-sub .sep{margin:0 12px;color:var(--brass)}

/* ── Nav tabs ─────────────────────────────────────────────────── */
.nav{position:relative;z-index:3;display:flex;justify-content:center;gap:4px;padding:14px 24px;border-bottom:1px solid var(--rope);background:rgba(232,220,198,0.9);backdrop-filter:blur(8px)}
.nav-btn{padding:10px 24px;border:1px solid var(--rope);border-radius:8px;background:transparent;color:var(--sand-dim);font-family:var(--ff-body);font-size:13px;font-weight:700;letter-spacing:1px;cursor:pointer;transition:all .25s var(--ease-out)}
.nav-btn:hover{background:rgba(6,52,119,0.04);color:var(--sand);border-color:var(--rope-bold)}
.nav-btn.active{background:var(--navy-600);color:var(--brass);border-color:var(--brass);box-shadow:0 0 20px var(--brass-glow)}

/* ── Ticker ───────────────────────────────────────────────────── */
.ticker{position:relative;z-index:3;display:flex;align-items:stretch;background:var(--navy-800);border-bottom:1px solid var(--rope);overflow:hidden;height:42px}
.tk-badge{flex-shrink:0;display:flex;align-items:center;padding:0 16px;background:var(--foam);color:var(--navy-900);font-family:var(--ff-mono);font-size:10px;font-weight:700;letter-spacing:2.5px;position:relative}
.tk-badge::after{content:'';position:absolute;right:-10px;top:0;bottom:0;width:10px;background:linear-gradient(135deg,var(--foam) 50%,transparent 50%)}
.tk-content{flex:1;display:flex;align-items:center;overflow:hidden}
.tk-scroll{display:flex;white-space:nowrap;animation:tickScroll linear infinite}
@keyframes tickScroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.tk-line{display:inline-flex;align-items:center;gap:10px;padding:0 24px;font-size:13px;font-weight:500;color:var(--sand)}
.tk-dot{color:var(--foam);font-size:7px}
.tk-line.tl-lead,.tk-line.tl-big,.tk-line.tl-milestone,.tk-line.tl-first{font-weight:700;color:var(--brass)}
.tk-line.tl-lead .tk-dot,.tk-line.tl-big .tk-dot{color:var(--brass)}
.tk-line.tl-undo{color:var(--sand-mute);font-style:italic}

/* ── Layout ───────────────────────────────────────────────────── */
.layout{position:relative;z-index:2;max-width:1100px;margin:0 auto;padding:44px 24px 80px;display:flex;flex-direction:column;gap:56px}
.sec{position:relative}
.sec-lbl{display:flex;align-items:baseline;gap:16px;margin-bottom:22px;padding-bottom:12px;border-bottom:1px solid var(--rope)}
.sl-n{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:26px;color:var(--brass);line-height:1}
.sl-t{font-family:var(--ff-body);font-weight:700;font-size:10px;letter-spacing:4px;text-transform:uppercase;color:var(--sand-dim)}
.eyebrow{font-family:var(--ff-body);font-size:10px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:var(--sand-mute);margin-bottom:4px}
.dual{display:grid;grid-template-columns:1fr 1.3fr;gap:48px}
@media(max-width:860px){.dual{grid-template-columns:1fr;gap:56px}}

/* ── Avatar ───────────────────────────────────────────────────── */
.avatar{position:relative;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;border:2px solid var(--rope-bold);background:var(--navy-700);flex-shrink:0}
.avatar img{width:100%;height:100%;object-fit:cover;display:block}
.av-em{line-height:1;filter:drop-shadow(0 2px 4px rgba(6,52,119,.15))}

/* ── Podium ───────────────────────────────────────────────────── */
.podium{display:flex;align-items:flex-end;justify-content:center;gap:16px;padding:28px 0 0;min-height:250px}
.pod-slot{display:flex;flex-direction:column;align-items:center;gap:8px;animation:rise .7s var(--ease-back) both}
.pod-slot.r0{animation-delay:.15s}.pod-slot.r1{animation-delay:.05s}.pod-slot.r2{animation-delay:.25s}
@keyframes rise{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
.pod-av-wrap{position:relative}
.pod-slot.r0 .avatar{border-color:var(--brass);box-shadow:0 0 30px var(--brass-glow)}
.pod-slot.r1 .avatar{border-color:var(--silver)}
.pod-slot.r2 .avatar{border-color:var(--bronze)}
.pod-crown{position:absolute;top:-22px;left:50%;transform:translateX(-50%);font-size:24px;color:var(--brass);filter:drop-shadow(0 2px 6px var(--brass-glow));animation:sway 3s ease-in-out infinite}
@keyframes sway{0%,100%{transform:translateX(-50%) rotate(-6deg)}50%{transform:translateX(-50%) translateY(-4px) rotate(6deg)}}
.pod-name{font-family:var(--ff-display);font-weight:700;font-size:15px}
.pod-pts{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:22px;color:var(--brass);line-height:1}
.pod-pts .u{font-family:var(--ff-body);font-style:normal;font-weight:600;font-size:9px;color:var(--sand-mute);letter-spacing:2px;text-transform:uppercase;margin-left:4px}
.pod-stand{width:105px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:10px 0 14px;border-radius:4px 4px 0 0;transition:height .9s var(--ease-back)}
.pod-stand.s0{background:linear-gradient(180deg,var(--brass),var(--brass-dk));box-shadow:0 -6px 30px var(--brass-glow),inset 0 1px 0 rgba(255,255,255,.4)}
.pod-stand.s1{background:linear-gradient(180deg,var(--silver),var(--steel-dim));box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
.pod-stand.s2{background:linear-gradient(180deg,var(--bronze),#8B5A2E);box-shadow:inset 0 1px 0 rgba(255,255,255,.15)}
.stand-lbl{font-family:var(--ff-display);font-weight:900;font-size:24px;color:var(--navy-900);opacity:.8}
.stand-mdl{font-size:20px;filter:drop-shadow(0 2px 4px rgba(6,52,119,.12))}

/* ── Race track ───────────────────────────────────────────────── */
.track{background:linear-gradient(180deg,var(--navy-700),var(--navy-800));border:1px solid var(--rope);border-radius:14px;padding:16px 14px 16px 8px}
.tr-row{display:flex;align-items:center;height:50px;margin-bottom:8px}.tr-row:last-child{margin-bottom:0}
.tr-num{width:30px;flex-shrink:0;font-family:var(--ff-mono);font-size:11px;font-weight:600;color:var(--sand-mute);text-align:center;letter-spacing:1px}
.tr-lane{flex:1;position:relative}
.tr-bg{position:relative;height:38px;background:rgba(6,52,119,0.04);border-radius:8px;border:1px solid var(--rope);overflow:visible}
.tr-fill{position:absolute;top:0;left:0;bottom:0;border-radius:7px;transition:width .9s var(--ease-back);min-width:38px}
.tr-info{position:absolute;left:12px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:1px;pointer-events:none;z-index:1}
.tr-name{font-family:var(--ff-display);font-weight:700;font-size:12px;color:var(--sand);text-shadow:0 1px 2px rgba(255,255,255,.6)}
.tr-pts{font-family:var(--ff-mono);font-size:9px;font-weight:600;letter-spacing:1px;color:rgba(240,235,224,.7);text-shadow:0 1px 2px rgba(255,255,255,.6)}
.runner{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:3px solid var(--sand);overflow:hidden;background:var(--navy-700);display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 2px 10px rgba(6,52,119,0.1);transition:left .9s var(--ease-back);z-index:2}
.runner img{width:100%;height:100%;object-fit:cover}
.runner.scored{animation:boing .6s var(--ease-back)}
@keyframes boing{0%{transform:translateY(-50%) scale(1)}45%{transform:translateY(-85%) scale(1.3)}100%{transform:translateY(-50%) scale(1)}}
.tr-finish{position:absolute;right:-1px;top:-3px;bottom:-3px;width:8px;border-radius:0 6px 6px 0;
  background:repeating-linear-gradient(180deg,var(--sand) 0,var(--sand) 4px,var(--navy-900) 4px,var(--navy-900) 8px);opacity:.25}

/* ── Event selector ───────────────────────────────────────────── */
.ev-sel{background:linear-gradient(145deg,var(--navy-700),var(--navy-800));border:1px solid var(--rope);border-radius:14px;padding:24px 26px;position:relative;overflow:hidden}
.ev-sel::before{content:'';position:absolute;top:-40%;right:-10%;width:300px;height:300px;background:radial-gradient(circle,var(--brass-glow),transparent 60%);opacity:.4;pointer-events:none}
.ev-hdr{margin-bottom:20px;position:relative;z-index:1}
.ev-title{font-family:var(--ff-display);font-size:30px;font-weight:700;display:flex;align-items:center;gap:12px;line-height:1}
.ev-em{font-size:28px}
.ev-blurb{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:14px;color:var(--sand-dim);margin-top:6px}
.ev-chips{display:flex;flex-wrap:wrap;gap:7px;position:relative;z-index:1}
.ev-chip{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;background:rgba(6,52,119,0.03);border:1px solid var(--rope);border-radius:999px;color:var(--sand-dim);font-family:var(--ff-body);font-size:12px;font-weight:600;cursor:pointer;transition:all .25s var(--ease-out)}
.ev-chip:hover{background:rgba(6,52,119,0.05);color:var(--sand);border-color:var(--rope-bold)}
.ev-chip.active{background:var(--navy-500);color:var(--brass);border-color:var(--brass);box-shadow:0 4px 18px var(--brass-glow)}

/* ── Score cards ──────────────────────────────────────────────── */
.scoreboard{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:12px}
.sc{background:linear-gradient(160deg,var(--navy-700),var(--navy-800));border:1px solid var(--rope);border-radius:12px;padding:14px 12px 12px;position:relative;overflow:hidden;transition:all .3s var(--ease-out)}
.sc::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:var(--ac);opacity:.6}
.sc::after{content:'';position:absolute;top:-30%;right:-30%;width:160px;height:160px;background:radial-gradient(circle,var(--ac),transparent 60%);opacity:.06;pointer-events:none;transition:opacity .3s}
.sc:hover{border-color:var(--rope-bold);transform:translateY(-2px);box-shadow:0 8px 24px rgba(6,52,119,0.08)}
.sc:hover::after{opacity:.15}
.sc-top{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.sc-meta{flex:1;min-width:0}
.sc-name{font-family:var(--ff-display);font-weight:700;font-size:15px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-rank{display:flex;align-items:center;gap:5px;margin-top:1px}
.sc-rk{font-family:var(--ff-mono);font-size:10px;font-weight:600;letter-spacing:1px;color:var(--sand-mute)}
.sc-pts{display:flex;align-items:baseline;gap:5px;margin-bottom:12px;font-family:var(--ff-display);line-height:1}
.sc-num{font-style:italic;font-weight:500;font-size:38px;color:var(--sand);font-variation-settings:"opsz" 144}
.sc-u{font-family:var(--ff-body);font-weight:600;font-size:10px;color:var(--sand-mute);letter-spacing:2px;text-transform:uppercase}
.sc-btns{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.bp{padding:8px 5px;border:1px solid var(--rope);border-radius:7px;background:rgba(6,52,119,0.03);color:var(--sand);font-family:var(--ff-body);font-weight:700;font-size:13px;cursor:pointer;transition:all .2s var(--ease-out)}
.bp:hover{transform:translateY(-1px)}
.bp:active{transform:scale(.93)}
.bp.bm{background:rgba(206,32,47,0.06);border-color:rgba(206,32,47,0.2);color:var(--signal);font-size:12px}
.bp.bm:hover{background:rgba(206,32,47,0.12)}
.bp.b1{}
.bp.b3{background:rgba(27,142,173,0.1);border-color:rgba(27,142,173,0.35);color:var(--foam-soft)}
.bp.b3:hover{background:rgba(27,142,173,0.18)}
.bp.b5{background:linear-gradient(135deg,var(--brass),var(--brass-dk));border-color:transparent;color:var(--navy-900);font-weight:800}
.bp.b5:hover{box-shadow:0 5px 18px var(--brass-glow)}

/* ── Floating points ──────────────────────────────────────────── */
.fpt{position:fixed;font-family:var(--ff-display);font-style:italic;font-weight:700;font-size:32px;pointer-events:none;z-index:800;text-shadow:0 0 12px currentColor,0 2px 8px rgba(0,0,0,.5);animation:fup 1.2s var(--ease-out) forwards}
@keyframes fup{0%{opacity:1;transform:translateY(0) scale(1)}50%{opacity:1;transform:translateY(-60px) scale(1.3)}100%{opacity:0;transform:translateY(-130px) scale(.75)}}

/* ── MVP ──────────────────────────────────────────────────────── */
.mvp{background:linear-gradient(145deg,var(--navy-700),var(--navy-800));border:1px solid var(--rope);border-radius:14px;padding:26px;position:relative;overflow:hidden}
.mvp.empty{padding:36px 26px;text-align:center}
.mvp-bar{position:absolute;top:0;left:0;right:0;height:4px;background:var(--ac);box-shadow:0 0 16px var(--ac)}
.mvp::before{content:'';position:absolute;top:-40%;right:-20%;width:240px;height:240px;background:radial-gradient(circle,var(--ac,var(--brass)),transparent 60%);opacity:.1;pointer-events:none}
.mvp-hdr{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:20px;position:relative;z-index:1}
.mvp-sh{font-family:var(--ff-mono);font-size:11px;font-weight:600;color:var(--sand-mute);letter-spacing:1px}
.mvp-body{display:flex;align-items:center;gap:18px;position:relative;z-index:1}
.mvp-info{flex:1}
.mvp-name{font-family:var(--ff-display);font-weight:900;font-size:34px;line-height:.95;letter-spacing:-.02em;font-variation-settings:"opsz" 144}
.mvp-pts{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:24px;color:var(--brass);margin-top:2px;line-height:1}
.mvp-pts .u{font-family:var(--ff-body);font-style:normal;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--sand-mute);font-weight:600}
.mvp-mds{margin-top:8px;display:flex;gap:12px;font-family:var(--ff-mono);font-size:12px;font-weight:600;color:var(--sand-dim)}
.mvp-etitle{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:26px;color:var(--sand);margin-top:4px}
.mvp-esub{font-size:13px;color:var(--sand-mute);margin-top:4px}

/* ── Medal table ──────────────────────────────────────────────── */
.medals{background:rgba(195,134,72,0.06);border:1px solid var(--rope);border-radius:14px;overflow:hidden}
.mt{width:100%;border-collapse:collapse}
.mt thead th{padding:12px 10px;font-size:9px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;color:var(--sand-mute);text-align:left;background:rgba(6,52,119,0.03);border-bottom:1px solid var(--rope)}
.mt thead th:nth-child(n+3){text-align:center}
.mt tbody tr{border-bottom:1px solid var(--rope);transition:background .2s}
.mt tbody tr:last-child{border-bottom:none}
.mt tbody tr:hover{background:rgba(6,52,119,0.02)}
.mt td{padding:10px;font-size:13px}
.mt .rk{font-family:var(--ff-mono);font-size:11px;color:var(--sand-mute);font-weight:600}
.mt-pl{display:flex;align-items:center;gap:8px;font-family:var(--ff-display);font-weight:700;font-size:13px}
.mc{text-align:center;font-family:var(--ff-mono);font-weight:600;color:var(--sand-dim)}
tr.hm .mc{color:var(--sand)} tr.nm td{opacity:.5}
.mt-tot{text-align:center;font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:17px;color:var(--brass)}
.mt-empty{padding:14px 18px;font-family:var(--ff-display);font-style:italic;font-size:13px;color:var(--sand-mute);text-align:center;border-top:1px solid var(--rope)}

/* ── Activity log ─────────────────────────────────────────────── */
.activity{background:rgba(195,134,72,0.06);border:1px solid var(--rope);border-radius:14px;padding:20px 20px 8px}
.act-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--rope)}
.btn-undo{padding:6px 13px;background:transparent;border:1px solid var(--rope);border-radius:6px;color:var(--sand-dim);font-family:var(--ff-body);font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;cursor:pointer;transition:all .2s}
.btn-undo:hover:not(:disabled){background:rgba(206,32,47,0.08);border-color:rgba(206,32,47,0.25);color:var(--signal-soft)}
.btn-undo:disabled{opacity:.3;cursor:not-allowed}
.act-empty{font-family:var(--ff-display);font-style:italic;font-size:13px;color:var(--sand-mute);padding:18px 0 24px;text-align:center}
.act-list{list-style:none;max-height:340px;overflow-y:auto;padding-right:4px}
.act-list::-webkit-scrollbar{width:4px}.act-list::-webkit-scrollbar-thumb{background:var(--rope-bold);border-radius:2px}
.act-item{display:flex;gap:10px;padding:9px 0;border-bottom:1px solid var(--rope);animation:slideIn .4s var(--ease-out)}
.act-item:last-child{border-bottom:none}
@keyframes slideIn{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)}}
.ai-body{flex:1;min-width:0}
.ai-line{display:flex;align-items:center;gap:8px;font-size:13px;flex-wrap:wrap}
.ai-line strong{font-family:var(--ff-display);font-weight:700;font-size:13px;color:var(--sand)}
.ai-pts{font-family:var(--ff-mono);font-weight:700;font-size:11px;padding:2px 6px;border-radius:4px}
.ai-pts.pos{color:var(--brass);background:rgba(195,134,72,0.15)}.ai-pts.neg{color:var(--signal-soft);background:rgba(206,32,47,0.1)}
.ai-ev{font-family:var(--ff-display);font-style:italic;font-size:12px;color:var(--sand-dim);display:inline-flex;align-items:center;gap:3px}
.ai-time{font-family:var(--ff-mono);font-size:10px;color:var(--sand-mute);letter-spacing:.5px;margin-top:1px}
.act-item.is-undo .ai-line strong,.act-item.is-undo .ai-ev{color:var(--sand-mute)}

/* ── Footer ───────────────────────────────────────────────────── */
.foot{display:flex;flex-direction:column;align-items:center;gap:16px;padding-top:28px;border-top:1px solid var(--rope)}
.btn-reset{padding:9px 24px;background:transparent;border:1px solid var(--rope);border-radius:6px;color:var(--sand-mute);font-family:var(--ff-body);font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;cursor:pointer;transition:all .2s}
.btn-reset:hover{color:var(--signal);border-color:rgba(206,32,47,0.25)}
.foot-mono{font-family:var(--ff-mono);font-size:10px;color:var(--sand-mute);letter-spacing:1.5px;opacity:.7}

/* ── Modal ────────────────────────────────────────────────────── */
.modal-bg{position:fixed;inset:0;background:rgba(242,232,213,0.92);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;z-index:600;padding:24px;animation:fadeIn .2s}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.modal{background:var(--navy-800);border:1px solid var(--rope-bold);border-radius:14px;padding:32px 28px 24px;max-width:420px;width:100%;animation:modalIn .3s var(--ease-back)}
@keyframes modalIn{from{opacity:0;transform:translateY(20px) scale(.95)}to{opacity:1;transform:translateY(0) scale(1)}}
.modal-ey{font-family:var(--ff-mono);font-size:10px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:var(--signal)}
.modal-title{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:30px;margin:6px 0 12px;line-height:1.1}
.modal-body{font-size:14px;color:var(--sand-dim);line-height:1.6;margin-bottom:22px}
.modal-btns{display:flex;gap:10px;justify-content:flex-end}
.modal-cancel,.modal-confirm{padding:9px 18px;border-radius:8px;font-family:var(--ff-body);font-weight:700;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;cursor:pointer;transition:all .2s;border:1px solid var(--rope)}
.modal-cancel{background:transparent;color:var(--sand-dim)}.modal-cancel:hover{background:rgba(6,52,119,0.04);color:var(--sand)}
.modal-confirm{background:var(--signal);border-color:var(--signal);color:var(--sand)}.modal-confirm:hover{background:#A8412E;box-shadow:0 5px 18px var(--signal-glow)}

/* ── Programme page ───────────────────────────────────────────── */
.prog-wrap{max-width:900px;margin:0 auto}
.prog-hdr{text-align:center;padding-bottom:28px;border-bottom:1px solid var(--rope);margin-bottom:28px}
.prog-ey{margin-bottom:16px}
.prog-title{font-family:var(--ff-display);font-weight:900;line-height:.88;font-variation-settings:"opsz" 144;letter-spacing:-.03em}
.prog-t1{display:block;font-size:clamp(32px,6vw,64px);font-style:italic;font-weight:500;color:var(--brass)}
.prog-t2{display:block;font-size:clamp(56px,12vw,120px);color:var(--sand);margin-top:-.05em}
.prog-sub{margin-top:18px;font-size:11px;font-weight:600;letter-spacing:4px;text-transform:uppercase;color:var(--sand-dim)}
.prog-sub .sep{margin:0 12px;color:var(--brass)}
.prog-legend{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding-bottom:24px;border-bottom:1px solid var(--rope);margin-bottom:20px}
.tb{display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;border:1px solid var(--rope);background:rgba(6,52,119,0.03);color:var(--sand-dim)}
.tb-all{border-color:rgba(27,142,173,0.3);color:var(--foam)}.tb-champion{border-color:rgba(200,169,81,.3);color:var(--brass)}.tb-team{border-color:rgba(155,93,229,.3);color:var(--steel)}
.prog-list{display:flex;flex-direction:column;gap:12px}

/* Game cards */
.gc{background:linear-gradient(160deg,var(--navy-700),var(--navy-800));border:1px solid var(--rope);border-radius:12px;overflow:hidden;transition:border-color .3s,box-shadow .3s;animation:cardIn .5s var(--ease-out) both;animation-delay:var(--del,0s)}
@keyframes cardIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.gc:hover{border-color:var(--rope-bold)}.gc.open{border-color:var(--ac);box-shadow:0 4px 20px rgba(6,52,119,0.08),0 0 24px color-mix(in srgb,var(--ac) 15%,transparent)}
.gc::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:var(--ac);opacity:0;transition:opacity .3s}.gc.open::before{opacity:.7}
.gc-hdr{display:flex;align-items:center;gap:14px;padding:16px 20px;width:100%;border:none;background:none;color:var(--sand);cursor:pointer;text-align:left;font-family:inherit;position:relative}
.gc-hdr:hover{background:rgba(6,52,119,0.02)}
.gc-num{font-family:var(--ff-mono);font-size:11px;font-weight:600;color:var(--ac);letter-spacing:1px;flex-shrink:0;width:26px}
.gc-em{font-size:28px;flex-shrink:0;filter:drop-shadow(0 2px 4px rgba(6,52,119,.15))}
.gc-titles{flex:1;min-width:0}
.gc-title{font-family:var(--ff-display);font-weight:700;font-size:20px;line-height:1.1;margin:0}
.gc-sub{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:12px;color:var(--sand-dim);margin-top:2px}
.gc-right{display:flex;align-items:center;gap:12px;flex-shrink:0}
.gc-chev{font-size:16px;color:var(--sand-mute);transition:transform .3s var(--ease-out);line-height:1}.gc-chev.flip{transform:rotate(180deg)}
.gc-body{max-height:0;overflow:hidden;transition:max-height .45s var(--ease-out),padding .35s;padding:0 20px}.gc-body.vis{max-height:700px;padding:0 20px 22px}
.gc-desc{font-family:var(--ff-display);font-style:italic;font-weight:500;font-size:15px;line-height:1.55;color:var(--sand);padding:6px 0 18px;border-top:1px solid var(--rope)}
.gc-meta{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
.gc-chip{display:flex;flex-direction:column;gap:2px;padding:9px 14px;background:rgba(6,52,119,0.04);border:1px solid var(--rope);border-radius:8px;min-width:70px}
.gc-cl{font-family:var(--ff-mono);font-size:8px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:var(--sand-mute)}
.gc-cv{font-family:var(--ff-display);font-weight:700;font-size:14px;color:var(--sand)}
.sc-chip .gc-cv{font-size:12px;color:var(--brass)}
.gc-judges{display:flex;align-items:center;gap:8px;margin-bottom:14px;padding:9px 14px;background:rgba(6,52,119,0.06);border:1px solid rgba(6,52,119,0.15);border-radius:8px}
.gc-jl{font-family:var(--ff-mono);font-size:9px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:var(--steel)}
.gc-jn{font-family:var(--ff-display);font-weight:700;font-size:14px;color:var(--sand);padding:2px 10px;background:rgba(6,52,119,0.08);border-radius:5px}
.gc-rules{padding:14px 16px;background:rgba(6,52,119,0.03);border:1px solid var(--rope);border-radius:8px}
.gc-rl{font-family:var(--ff-mono);font-size:8px;font-weight:600;letter-spacing:2.5px;text-transform:uppercase;color:var(--sand-mute);margin-bottom:10px}
.gc-ol{list-style:none;counter-reset:rule;display:flex;flex-direction:column;gap:7px}
.gc-ol li{counter-increment:rule;display:flex;align-items:baseline;gap:10px;font-size:12px;font-weight:500;color:var(--sand-dim);line-height:1.5}
.gc-ol li::before{content:counter(rule,decimal-leading-zero);font-family:var(--ff-mono);font-size:10px;font-weight:600;color:var(--ac);letter-spacing:1px;flex-shrink:0;width:20px}

/* ── Responsive ───────────────────────────────────────────────── */
@media(max-width:640px){
  .mast{padding:36px 18px 24px}
  .layout{padding:32px 16px 60px;gap:44px}
  .scoreboard{grid-template-columns:repeat(2,1fr);gap:8px}
  .sc{padding:10px 8px 10px}.sc-num{font-size:32px}
  .ev-sel{padding:18px 16px}.ev-title{font-size:22px}
  .mvp{padding:20px 18px}.mvp-name{font-size:26px}.mvp-body{flex-direction:column;align-items:flex-start;gap:12px}
  .podium{gap:6px;min-height:220px}.pod-stand{width:80px}
  .runner{width:38px;height:38px;font-size:16px}.tr-name{font-size:11px}
  .mast-sub{font-size:10px;letter-spacing:2.5px}.mast-sub .sep{margin:0 8px}
  .tk-line{font-size:12px;padding:0 18px}.tk-badge{padding:0 12px;font-size:9px}
  .nav-btn{padding:8px 16px;font-size:12px}
  .gc-hdr{padding:12px 14px;gap:10px}.gc-title{font-size:16px}.gc-em{font-size:22px}
  .gc-right{flex-direction:column;align-items:flex-end;gap:5px}
  .tb{font-size:9px;padding:4px 9px}.prog-legend{gap:6px}
  .compass{width:70px;height:70px}
  .bunting-flags{gap:10px}
  .flag{width:14px;height:20px}
}

/* ── NAUTICAL VISUALS ─────────────────────────────────────────── */

/* Compass rose in masthead */
.compass{position:absolute;top:24px;right:48px;opacity:.35;animation:compassSpin 120s linear infinite}
@keyframes compassSpin{to{transform:rotate(360deg)}}
@media(max-width:800px){.compass{right:16px;top:16px}}

/* Signal flag bunting */
.bunting{position:relative;width:100%;max-width:600px;margin:20px auto 0;overflow:hidden}
.bunting-rope{width:100%;height:16px;display:block}
.bunting-flags{display:flex;justify-content:center;gap:14px;margin-top:-6px}
.flag{width:18px;height:26px;clip-path:polygon(0 0,100% 0,50% 100%);
  background:linear-gradient(180deg,var(--f1) 50%,var(--f2) 50%);
  animation:flagWave 2.5s ease-in-out infinite;transform-origin:top center}
@keyframes flagWave{0%,100%{transform:rotate(-3deg) scaleY(1)}50%{transform:rotate(3deg) scaleY(.95)}}

/* Wave divider between sections */
.wave-div{width:100%;height:22px;display:block;margin:-12px 0}

/* Ocean waves at bottom */
.ocean{position:fixed;bottom:0;left:0;right:0;height:80px;pointer-events:none;z-index:1;overflow:hidden}
.ocean-wave{position:absolute;bottom:0;left:-5%;width:110%;height:100%;
  background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 100'><path d='M0,40 Q180,0 360,40 Q540,80 720,40 Q900,0 1080,40 Q1260,80 1440,40 L1440,100 L0,100Z' fill='%231B8EAD' opacity='0.25'/></svg>") repeat-x;
  background-size:1440px 100%;animation:waveMove linear infinite}
.ocean-wave.w1{animation-duration:12s;opacity:.7;bottom:0}
.ocean-wave.w2{animation-duration:16s;animation-direction:reverse;opacity:.5;bottom:-8px;
  background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 100'><path d='M0,50 Q180,10 360,50 Q540,90 720,50 Q900,10 1080,50 Q1260,90 1440,50 L1440,100 L0,100Z' fill='%23063477' opacity='0.2'/></svg>") repeat-x;background-size:1440px 100%}
.ocean-wave.w3{animation-duration:20s;opacity:.4;bottom:-14px;
  background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 100'><path d='M0,60 Q180,25 360,60 Q540,95 720,60 Q900,25 1080,60 Q1260,95 1440,60 L1440,100 L0,100Z' fill='%235690C7' opacity='0.2'/></svg>") repeat-x;background-size:1440px 100%}
@keyframes waveMove{from{background-position-x:0}to{background-position-x:1440px}}

/* Rope-effect card borders via box-shadow overlay */
.sc::after,.gc::before,.ev-sel::before{border-radius:inherit}
.track,.activity,.medals,.ev-sel,.mvp{
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><circle cx='4' cy='4' r='.6' fill='%23C38648' opacity='.04'/></svg>");
  background-repeat:repeat}

/* Anchor SVG styling */
.anchor-svg{opacity:.25;display:block}
.boot-anchor{opacity:.3;margin-bottom:8px;animation:anchorDrop .8s var(--ease-back)}
@keyframes anchorDrop{from{opacity:0;transform:translateY(-20px)}to{opacity:.3;transform:translateY(0)}}
.mvp-anchor{margin:0 auto 8px;opacity:.2}
.foot-anchor{opacity:.18;margin-bottom:4px}
`;

const rootEl = document.getElementById("root");
if (rootEl) {
  const root = ReactDOM.createRoot(rootEl);
  root.render(<App />);
}
