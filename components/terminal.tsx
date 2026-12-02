'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Activity, AudioLines, Bookmark, ChartNoAxesCombined, CircleHelp, Clock3, Command, Cpu, Globe2, Layers3, LayoutDashboard, Menu, Newspaper, Search, Settings2, X } from 'lucide-react';
import { companies, companyByTicker, Company, themes } from '../lib/universe';
import { DataResult, dateLabel, money, move, percent } from '../lib/data';
import { demoDate, demoHistory, demoMetrics, demoStories, themeSeries } from '../lib/demo';
import { PriceChart, Spark } from './chart';
import { CompanyView, DemoChip, EquityTable, LoadState, Mark, Mode, NewsView, StoryList, useResearch } from './research';
import { Portfolio, Valuation } from './workbench';

const nav = [
  {group:'RESEARCH',links:[
    {key:'market',label:'Market Overview',icon:LayoutDashboard},
    {key:'sectors',label:'Sector Research',icon:Layers3},
    {key:'watchlist',label:'Watchlist',icon:Bookmark},
    {key:'news',label:'News Desk',icon:Newspaper},
  ]},
  {group:'WORKBENCH',links:[
    {key:'valuation',label:'Valuation Lab',icon:ChartNoAxesCombined},
    {key:'portfolio',label:'Portfolio & Risk',icon:Activity},
  ]},
];
const starter=['NVDA','AMD','TTD','PUBM','MSFT'];
const tape=['NVDA','AMD','MSFT','TTD','PUBM','APP'];
const sectors: string[] = ['All sectors',...themes];

function SymbolDialog({close}:{close:()=>void}) {
  const [query,setQuery]=useState('');
  const input=useRef<HTMLInputElement>(null);
  const router=useRouter();
  const results=companies.filter(company=>(company.ticker+' '+company.name+' '+company.theme).toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(()=>{input.current?.focus();},[]);
  function open(ticker:string){router.push('/company/'+ticker);close();}
  return <div className="overlay" onClick={close}><div className="dialog" role="dialog" aria-modal="true" aria-label="Search companies" onClick={e=>e.stopPropagation()}><form className="dialog-search" onSubmit={e=>{e.preventDefault();if(results[0])open(results[0].ticker);}}><Search size={19}/><input ref={input} placeholder="Search ticker, company or sector" value={query} onChange={e=>setQuery(e.target.value)}/><button type="button" className="icon-button" aria-label="Close search" onClick={close}><X size={18}/></button></form><div className="results">{results.map(company=><button key={company.ticker} onClick={()=>open(company.ticker)}><Mark company={company}/><span><strong>{company.ticker}</strong><small>{company.name}</small></span><span className="result-sector">{company.theme}</span></button>)}{!results.length&&<div className="empty">No matching companies.</div>}</div></div></div>;
}

export default function Terminal({view,ticker}:{view:string;ticker?:string}) {
  const [mode,setMode]=useState<Mode>('demo');
  const [saved,setSaved]=useState(starter);
  const [search,setSearch]=useState(false);
  const [settings,setSettings]=useState(false);
  const [menu,setMenu]=useState(false);
  const [configured,setConfigured]=useState<boolean|null>(null);
  const searchTrigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    try {
      if(localStorage.getItem('signal.mode')==='provider')setMode('provider');
      const existing:unknown=JSON.parse(localStorage.getItem('signal.watchlist')??'null');
      if(Array.isArray(existing))setSaved([...new Set(existing.filter(item=>typeof item==='string'&&companyByTicker(item)))]);
    } catch {}
    const listen=(event:KeyboardEvent)=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setSearch(open=>!open);}
      if(event.key==='Escape'){setSearch(false);setSettings(false);setMenu(false);}
    };
    window.addEventListener('keydown',listen);
    return ()=>window.removeEventListener('keydown',listen);
  },[]);
  useEffect(()=>{
    if(!settings)return;
    let active=true;
    fetch('/api/research?status=1').then(r=>r.json()).then(body=>{if(active)setConfigured(!!body.configured);}).catch(()=>{if(active)setConfigured(false);});
    return ()=>{active=false;};
  },[settings]);
  function toggle(symbol:string){
    const next=saved.includes(symbol)?saved.filter(item=>item!==symbol):[...saved,symbol];
    setSaved(next);try{localStorage.setItem('signal.watchlist',JSON.stringify(next));}catch{}
  }
  function changeMode(next:Mode){setMode(next);try{localStorage.setItem('signal.mode',next);}catch{}setSettings(false);}
  const activeCompany=ticker?companyByTicker(ticker):undefined;
  const title=activeCompany?'Company Research':nav.flatMap(item=>item.links).find(item=>item.key===view)?.label;
  return <div className="shell">
    {menu&&<button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
    <aside className={'sidebar '+(menu?'open':'')}>
      <Link className="brand" href="/"><div className="brand-mark"><AudioLines size={23} strokeWidth={2.5}/></div><div><strong>SIGNAL<span>.</span></strong><small>INVESTMENT INTELLIGENCE</small></div></Link>
      <div className="workspace"><div className="workspace-icon"><Globe2 size={17}/></div><div><strong>Research Workspace</strong><small>US equities</small></div></div>
      <nav aria-label="Main navigation">{nav.map(group=><div className="nav-group" key={group.group}><p>{group.group}</p>{group.links.map(({key,label,icon:Icon})=><Link key={key} href={key==='market'?'/':'/'+key} aria-current={key===view?'page':undefined}><Icon size={17}/>{label}{key==='watchlist'&&<span className="nav-count">{saved.length}</span>}</Link>)}</div>)}</nav>
      <div className="side-bottom"><button onClick={()=>{setMenu(false);setSettings(true);}}><Settings2 size={17}/> Data settings</button><div className="side-status"><span className={mode==='demo'?'status-dot amber':'status-dot'}/><div><strong>{mode==='demo'?'Demo workspace':'Provider workspace'}</strong><small>{mode==='demo'?'Synthetic market data':'Daily close data'}</small></div></div></div>
    </aside>
    <div className="body">
      <header className="topbar"><div className="breadcrumbs"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={()=>setMenu(true)}><Menu size={21}/></button><span>Workspace</span><span className=" slash">/</span><strong>{title}</strong></div><div className="top-actions"><button ref={searchTrigger} className="search-trigger" onClick={()=>setSearch(true)}><Search size={16}/><span>Search companies</span><kbd><Command size={11}/> K</kbd></button><button className="icon-button top-settings" aria-label="Data settings" onClick={()=>setSettings(true)}><CircleHelp size={20}/></button><span className="avatar" title="Personal workspace">S</span></div></header>
      {mode==='demo'&&<div className="tape" aria-label="Illustrative market ticker">{tape.map(symbol=>{const data=demoMetrics(symbol);return <Link href={'/company/'+symbol} key={symbol}><strong>{symbol}</strong><span>{money(data.price)}</span><span className={data.change>=0?'positive':'negative'}>{percent(data.change)}</span></Link>;})}</div>}
      <main id="main">
        {view==='market'&&<Market mode={mode} saved={saved} toggle={toggle} openSettings={()=>setSettings(true)}/>}
        {(view==='watchlist'||view==='sectors')&&<Coverage isWatchlist={view==='watchlist'} mode={mode} saved={saved} toggle={toggle} openSearch={()=>setSearch(true)}/>}
        {view==='company'&&activeCompany&&<CompanyView company={activeCompany} mode={mode} saved={saved.includes(activeCompany.ticker)} toggle={()=>toggle(activeCompany.ticker)}/>}
        {view==='news'&&<NewsView mode={mode}/>}
        {view==='valuation'&&<Valuation/>}
        {view==='portfolio'&&<Portfolio mode={mode}/>}
        <footer><span>SIGNAL <b>·</b> Investment Intelligence</span><button onClick={()=>setSettings(true)}><Clock3 size={13}/>{mode==='demo'?'Synthetic snapshot · '+dateLabel(demoDate,true):'Alpha Vantage · End-of-day data'}</button></footer>
      </main>
    </div>
    {search&&<SymbolDialog close={()=>{setSearch(false);searchTrigger.current?.focus();}}/>}
    {settings&&<div className="overlay" onClick={()=>setSettings(false)}><div className="dialog data-dialog" role="dialog" aria-modal="true" aria-label="Data settings" onClick={e=>e.stopPropagation()}><div className="panel-head"><div><h2>Data settings</h2><p>Choose the source for this workspace.</p></div><button className="icon-button" aria-label="Close data settings" onClick={()=>setSettings(false)}><X size={18}/></button></div>
      <div className="form-pad"><button className="mode-option" aria-pressed={mode==='demo'} onClick={()=>changeMode('demo')}><strong>Synthetic demo</strong><span>Fixed sample prices, statements and research briefs.</span></button><button className="mode-option" aria-pressed={mode==='provider'} onClick={()=>changeMode('provider')}><strong>Alpha Vantage <small>{configured===null?'Checking setup':configured?'Key configured':'Key required'}</small></strong><span>Provider-supplied closing prices, company statements and headlines.</span></button><p className="muted">Set <code>ALPHA_VANTAGE_API_KEY</code> in <code>.env.local</code> and restart the app. Coverage depends on your plan.</p></div>
    </div></div>}
  </div>;
}

type Shared = {mode:Mode;saved:string[];toggle:(symbol:string)=>void};
const cards=[
  {label:'AI Silicon',subtitle:'Accelerators & custom silicon',symbol:'NVDA',icon:Cpu,theme:'AI Silicon',color:'#6ce1bf'},
  {label:'AI Infrastructure',subtitle:'Compute, networking & power',symbol:'VRT',icon:Layers3,theme:'AI Infrastructure',color:'#83baff'},
  {label:'AdTech',subtitle:'Programmatic & commerce media',symbol:'TTD',icon:Globe2,theme:'AdTech',color:'#b8a4fc'},
];
function Market({mode,saved,toggle,openSettings}:Shared&{openSettings:()=>void}) {
  const [symbol,setSymbol]=useState('NVDA');
  const [scope,setScope]=useState('All sectors');
  const history=useResearch(symbol,'history',mode==='provider');
  const news=useResearch('MARKET','news',mode==='provider');
  const data=mode==='demo'?demoHistory(symbol):history.result?.data;
  const preview=scope==='All sectors' ? tape.map(symbol=>companyByTicker(symbol)!) : companies.filter(company=>company.theme===scope);
  const stories=mode==='demo'?demoStories.slice(0,3):news.result?.data.slice(0,3);
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="status-dot"/> US EQUITIES <span className="dot-sep">/</span> RESEARCH DESK</div><h1>Market Overview</h1><p>Track equities, price performance, and sector news across your research universe.</p></div><div className="heading-actions"><button className="button" onClick={openSettings}><Clock3 size={15}/>{mode==='demo'?'Nov 27, 2026 snapshot':'End-of-day data'}</button>{mode==='demo'?<DemoChip/>:<span className="demo-chip provider">Alpha Vantage</span>}</div></div>
    <div className="sector-cards">{cards.map(({label,subtitle,symbol,icon:Icon,theme,color})=>{
      const peers=companies.filter(company=>company.theme===theme);
      const avg=peers.reduce((sum,company)=>sum+demoMetrics(company.ticker).change,0)/peers.length;
      const series=peers.map(company=>demoHistory(company.ticker).slice(-22));
      const values=series[0].map((_,i)=>100+series.reduce((sum,points)=>sum+move(points[i].close,points[0].close),0)/series.length);
      return <Link className="panel sector-card" href={'/sectors?theme='+encodeURIComponent(theme)} key={label}><div className="sector-label"><span style={{color,backgroundColor:color+'15'}}><Icon size={17}/></span><div><h2>{label}</h2><small>{subtitle}</small></div></div>{mode==='demo'?<div className="sector-value"><div><strong className={avg>=0?'positive':'negative'}>{percent(avg)}</strong><small>Avg. day move · {peers.length} names</small></div><Spark values={values} color={color}/></div>:<div className="sector-value"><small>{peers.length} covered companies · including {symbol}</small></div>}</Link>;
    })}</div>
    <div className="split dashboard-split">
      <section className="panel chart-panel"><div className="panel-head"><div><h2>Price performance</h2><p>Daily close and trading volume</p></div><select aria-label="Chart symbol" value={symbol} onChange={e=>setSymbol(e.target.value)}>{companies.map(company=><option key={company.ticker}>{company.ticker}</option>)}</select></div>
      {data?<PriceChart key={symbol+mode} history={data} title={symbol+' · '+companyByTicker(symbol)?.name} source={mode==='demo'?'Synthetic demo':'Alpha Vantage · EOD'}/>:<LoadState error={history.error} retry={history.retry}/>}
      </section>
      <section className="panel feed-panel"><div className="panel-head"><div><h2><Newspaper size={18}/> Intelligence Feed</h2><p>{mode==='demo'?'Illustrative research briefs':'Latest provider headlines'}</p></div></div>{stories?<StoryList stories={stories}/>:<LoadState error={news.error} retry={news.retry}/>}<div className="panel-tail"><Link className="text-link" href="/news">Open News Desk</Link></div></section>
    </div>
    <section className="panel"><div className="panel-head wrap"><div><h2>Equity coverage</h2><p>Research universe · {mode==='demo'?'Synthetic demo':'Select a company for provider data'}</p></div><div className="toolbar"><select aria-label="Filter equity coverage by theme" value={scope} onChange={e=>setScope(e.target.value)}>{sectors.map(option=><option key={option}>{option}</option>)}</select><Link className="button" href="/sectors">Compare companies</Link></div></div><EquityTable items={preview} mode={mode} saved={saved} toggle={toggle} extended prices={history.result?{[symbol]:history.result}:{}}/></section>
  </>;
}

function Coverage({isWatchlist,mode,saved,toggle,openSearch}:Shared&{isWatchlist:boolean;openSearch:()=>void}) {
  const [theme,setTheme]=useState('All sectors');
  const [query,setQuery]=useState('');
  const [prices,setPrices]=useState<Record<string,DataResult<'history'>>>({});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{const chosen=new URLSearchParams(location.search).get('theme');if(chosen&&sectors.includes(chosen))setTheme(chosen);},[]);
  const items=companies.filter(company=>(!isWatchlist||saved.includes(company.ticker))&&(theme==='All sectors'||company.theme===theme)&&(company.ticker+' '+company.name+' '+company.segment).toLowerCase().includes(query.trim().toLowerCase()));
  async function load(items:Company[]) {
    setLoading(true);setError('');
    const results:Record<string,DataResult<'history'>>={};
    const errors = new Map<string, string[]>();
    for(const company of items){
      try{const response=await fetch('/api/research?'+new URLSearchParams({ticker:company.ticker,resource:'history'}));const body=await response.json();if(!response.ok)throw new Error(body.error);results[company.ticker]=body;}
      catch(error){
        const message = error instanceof Error ? error.message : 'Closing price unavailable.';
        errors.set(message,[...(errors.get(message) ?? []),company.ticker]);
      }
    }
    setPrices(previous=>({...previous,...results}));
    setError(Array.from(errors,([message,symbols])=>symbols.join(', ')+' · '+message).join(' / '));
    setLoading(false);
  }
  const ai=themeSeries('AI'), ad=themeSeries('AdTech');
  return <>
    <div className="page-heading"><div><div className="eyebrow">RESEARCH</div><h1>{isWatchlist?'Watchlist':'Sector Research'}</h1><p>{isWatchlist?'Your saved companies, available on this browser.':'Compare companies across technology, financials, energy, healthcare, industrials and consumer markets.'}</p></div>{isWatchlist?<button className="button primary" onClick={openSearch}><Search size={15}/> Find companies</button>:mode==='demo'&&<DemoChip/>}</div>
    {!isWatchlist && mode==='demo'&&<div className="split equal">
      <section className="panel chart-panel"><div className="panel-head"><div><h2>AI basket</h2><p>Mean of constituent price returns · Equal initial weights</p></div></div><PriceChart history={ai} title="AI research universe" indexed source="Synthetic demo"/></section>
      <section className="panel chart-panel"><div className="panel-head"><div><h2>AdTech basket</h2><p>Mean of constituent price returns · Equal initial weights</p></div></div><PriceChart history={ad} title="AdTech research universe" indexed source="Synthetic demo"/></section>
    </div>}
    <section className="panel">
      <div className="panel-head wrap"><div><h2>{isWatchlist?'Saved companies':'Peer comparison'}</h2><p>{items.length} companies · {mode==='demo'?'Synthetic demo · Revenue and multiples are samples':'Alpha Vantage · USD closing prices'}</p></div><div className="toolbar"><input aria-label="Filter companies" placeholder="Find a company…" value={query} onChange={e=>setQuery(e.target.value)}/>{mode==='provider'&&<button className="button" disabled={loading||!items.length} onClick={()=>load(items)}>{loading?'Loading closes…':'Load visible closes'}</button>}</div></div>
      <div className="tabs">{sectors.map(option=><button key={option} aria-pressed={theme===option} onClick={()=>setTheme(option)}>{option}</button>)}</div>
      {error&&mode==='provider'&&<div className="notice" role="status">{error}</div>}
      <EquityTable items={items} mode={mode} saved={saved} toggle={toggle} extended prices={prices}/>
    </section>
  </>;
}
