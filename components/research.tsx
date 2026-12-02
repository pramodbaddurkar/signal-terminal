'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bookmark, ExternalLink, FlaskConical, Newspaper, RefreshCw } from 'lucide-react';
import { companies, companyByTicker, Company, themes } from '../lib/universe';
import { compact, DataResult, dateLabel, fields, money, move, percent, Resource, StatementKind, Story } from '../lib/data';
import { demoDate, demoHistory, demoMetrics, demoStatements, demoStories } from '../lib/demo';
import { PriceChart, Spark } from './chart';

export type Mode = 'demo'|'provider';
type RequestState<K extends Resource> = {key:string; result?:DataResult<K>; error?:string};
export function useResearch<K extends Resource>(ticker:string, resource:K, enabled:boolean) {
  const [state,setState] = useState<RequestState<K>>();
  const [attempt,retry] = useState(0);
  const key = ticker+':'+resource+':'+attempt;
  useEffect(()=>{
    if (!enabled) return;
    const controller = new AbortController();
    fetch('/api/research?'+new URLSearchParams({ticker,resource}),{signal:controller.signal})
      .then(async response=>{
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? 'Unable to load data.');
        setState({key,result:body});
      })
      .catch(error=>{if (!controller.signal.aborted) setState({key,error:error instanceof Error ? error.message : 'Unable to load data.'});});
    return ()=>controller.abort();
  },[enabled,key,resource,ticker]);
  return { ...enabled && state?.key===key ? state : {}, retry:()=>retry(i=>i+1) };
}

export function LoadState({error,retry}:{error?:string;retry:()=>void}) {
  return <div className="empty" role="status">{error?<><p>{error}</p><button className="button" onClick={retry}><RefreshCw size={15}/> Retry</button></>:<>Loading provider data…</>}</div>;
}

export function Mark({company}:{company:Company}) {
  return <span className="company-mark" style={{color:company.color,backgroundColor:company.color+'17',borderColor:company.color+'25'}} aria-hidden="true">{company.ticker.slice(0,2)}</span>;
}
export function CompanyLink({company}:{company:Company}) {
  return <Link className="company-link" href={'/company/'+company.ticker}><Mark company={company}/><span><strong>{company.ticker}</strong><small>{company.name}</small></span></Link>;
}

export function StoryList({stories,full=false}:{stories:Story[];full?:boolean}) {
  if (!stories.length) return <div className="empty"><Newspaper size={21}/><p>No stories for this selection.</p></div>;
  return <div className={full?'stories all-stories':'stories'}>{stories.map(story=><article key={story.date+story.title}>
    <div className="story-meta"><span>{story.source}</span><time dateTime={story.date}>{dateLabel(story.date)}</time></div>
    <h3>{story.url?<a href={story.url} target="_blank" rel="noreferrer">{story.title} <ExternalLink size={13}/></a>:story.title}</h3>
    {full && <p>{story.summary}</p>}
    <div className="story-tags">{story.tickers.filter(companyByTicker).slice(0,5).map(ticker=><Link key={ticker} href={'/company/'+ticker}>{ticker}</Link>)}</div>
  </article>)}</div>;
}

function CompanyPrices({company,mode}:{company:Company;mode:Mode}) {
  const feed = useResearch(company.ticker,'history',mode==='provider');
  const history = mode==='demo'?demoHistory(company.ticker):feed.result?.data;
  return <section className="panel chart-panel">
    <div className="panel-head"><div><h2>Price performance</h2><p>USD · Daily trading sessions</p></div></div>
    {history?<PriceChart history={history} title={company.ticker+' · '+company.name} source={mode==='demo'?'Synthetic demo':'Alpha Vantage · EOD'}/>:<LoadState error={feed.error} retry={feed.retry}/>}
  </section>;
}

const labels: Record<StatementKind,string> = {income:'Income statement',balance:'Balance sheet',cashflow:'Cash flow'};
export function StatementsView({company,mode}:{company:Company;mode:Mode}) {
  const [kind,setKind] = useState<StatementKind>('income');
  const [interval,setInterval] = useState<'annual'|'quarterly'>('annual');
  const [all,setAll] = useState(false);
  const feed = useResearch(company.ticker,kind,mode==='provider');
  const reports = mode==='demo' ? demoStatements(company.ticker,kind) : feed.result?.data;
  const periods = reports?.[interval].slice(0,6);
  const baseline = fields[kind];
  const extra = all && periods ? [...new Set(periods.flatMap(p=>Object.keys(p.values)))].filter(key=>!baseline.some(([known])=>known===key)).map(key=>[key,key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,s=>s.toUpperCase())]) : [];
  return <section className="panel">
    <div className="panel-head wrap"><div><h2>Financial statements</h2><p>{mode==='demo'?'Synthetic demo · USD':feed.result?'Alpha Vantage · Latest fiscal period '+dateLabel(feed.result.asOf!,true):'Alpha Vantage · Reported currency by period'}</p></div><div className="segments"><button aria-pressed={interval==='annual'} onClick={()=>setInterval('annual')}>Annual</button><button aria-pressed={interval==='quarterly'} onClick={()=>setInterval('quarterly')}>Quarterly</button></div></div>
    <div className="tabs">{(Object.keys(labels) as StatementKind[]).map(option=><button key={option} aria-pressed={option===kind} onClick={()=>setKind(option)}>{labels[option]}</button>)}{mode==='provider'&&<button aria-pressed={all} onClick={()=>setAll(!all)}>{all?'Show key rows':'Show all rows'}</button>}</div>
    {periods ? periods.length ? <div className="table-scroll"><table><thead><tr><th>Reported line item</th>{periods.map(period=><th key={period.date}>{dateLabel(period.date,true)} <small>{period.currency}</small></th>)}</tr></thead><tbody>{[...baseline,...extra].map(([key,label])=><tr key={key}><th scope="row">{label}</th>{periods.map(period=><td key={period.date}>{period.values[key]==null?'—':compact(period.values[key])}</td>)}</tr>)}</tbody></table></div>:<div className="empty">No reports for this interval.</div>:<LoadState error={feed.error} retry={feed.retry}/>}
  </section>;
}

export function CompanyView({company,mode,saved,toggle}:{company:Company;mode:Mode;saved:boolean;toggle:()=>void}) {
  const [tab,setTab] = useState('Overview');
  const info = demoMetrics(company.ticker);
  const tabs = ['Overview','Financials','News'];
  return <>
    <div className="page-heading"><div><div className="eyebrow">COMPANY RESEARCH / {company.theme.toUpperCase()}</div><h1>{company.name}</h1><p>{company.ticker} <span className="dot-sep">·</span> {company.segment}</p></div><button className={'button '+(saved?'selected':'')} onClick={toggle}><Bookmark size={16} fill={saved?'currentColor':'none'}/>{saved?'Saved to watchlist':'Add to watchlist'}</button></div>
    <div className="tabs page-tabs">{tabs.map(option=><button key={option} aria-pressed={tab===option} onClick={()=>setTab(option)}>{option}</button>)}<Link href={'/valuation?symbol='+company.ticker}>DCF model</Link></div>
    {tab==='Overview'&&<>
      {mode==='demo'&&<div className="metric-grid">{[['Market cap',money(info.cap/1e9,2)+'B'],['Revenue · sample',money(info.revenue/1e9,2)+'B'],['Revenue growth',percent(info.growth)],['Forward P/E · sample',info.multiple?info.multiple.toFixed(1)+'×':'—']].map(([label,value])=><div className="panel metric" key={label}><span>{label}</span><strong>{value}</strong><small>Synthetic demo</small></div>)}</div>}
      <CompanyPrices company={company} mode={mode}/>
      <section className="panel"><div className="panel-head"><div><h2>Research peers</h2><p>{company.theme} coverage</p></div><Link className="text-link" href="/sectors">Compare sectors</Link></div><div className="peers">{companies.filter(peer=>peer.theme===company.theme && peer.ticker!==company.ticker).map(peer=><CompanyLink key={peer.ticker} company={peer}/>)}</div></section>
    </>}
    {tab==='Financials'&&<StatementsView company={company} mode={mode}/>}
    {tab==='News'&&<NewsView mode={mode} initial={company.ticker} embedded/>}
  </>;
}

export function NewsView({mode,initial='MARKET',embedded=false}:{mode:Mode;initial?:string;embedded?:boolean}) {
  const [ticker,setTicker] = useState(initial);
  const [theme,setTheme] = useState('All themes');
  const feed=useResearch(ticker,'news',mode==='provider');
  const all = mode==='demo'?demoStories.filter(story=>ticker==='MARKET'||story.tickers.includes(ticker)):feed.result?.data;
  const stories = all?.filter(story=>theme==='All themes' || story.tickers.some(symbol=>companyByTicker(symbol)?.theme===theme));
  return <>
    {!embedded&&<div className="page-heading"><div><div className="eyebrow">RESEARCH</div><h1>News Desk</h1><p>Follow company coverage and developments across your research universe.</p></div></div>}
    <section className="panel"><div className="panel-head wrap"><div><h2>{mode==='demo'?'Illustrative briefs':'Provider headlines'}</h2><p>{mode==='demo'?'Synthetic scenarios · '+dateLabel(demoDate,true):feed.result?.asOf?'Alpha Vantage · Latest '+dateLabel(feed.result.asOf,true):'Alpha Vantage · Publication time by source'}</p></div>
      {!embedded&&<div className="toolbar"><select aria-label="Filter news by ticker" value={ticker} onChange={e=>setTicker(e.target.value)}><option value="MARKET">All coverage</option>{companies.map(company=><option key={company.ticker}>{company.ticker}</option>)}</select><select aria-label="Filter news by theme" value={theme} onChange={e=>setTheme(e.target.value)}>{['All themes',...themes].map(option=><option key={option}>{option}</option>)}</select></div>}</div>
      {stories?<StoryList stories={stories} full/>:<LoadState error={feed.error} retry={feed.retry}/>}</section>
  </>;
}

type SortKey = 'ticker'|'price'|'change'|'cap'|'revenue'|'multiple';
export function EquityTable({items,mode,saved,toggle,extended=false,prices={}}:{items:Company[];mode:Mode;saved:string[];toggle:(ticker:string)=>void;extended?:boolean;prices?:Record<string,DataResult<'history'>>}) {
  const [sort,setSort] = useState<{key:SortKey;asc:boolean}>({key:'cap',asc:false});
  const columns: [SortKey,string][] = [['ticker','Company'],['price','Close'],['change','Day move'], ...(extended && mode==='demo'?[['cap','Market cap'],['revenue','Revenue'],['multiple','Fwd P/E']] as [SortKey,string][]:[])];
  const rows = items.map(company=>{
    const result = prices[company.ticker];
    const history = result?.data;
    const price = history?.at(-1)?.close;
    const prior = history?.at(-2)?.close;
    const metrics = mode==='demo'?demoMetrics(company.ticker):{price,change:price&&prior?move(price,prior):null,cap:null,revenue:null,multiple:null};
    const points = mode==='demo'?demoHistory(company.ticker):history;
    return {company,metrics,points,asOf:mode==='demo'?demoDate:result?.asOf};
  }).sort((a,b)=>{
    if(sort.key==='ticker') return a.company.ticker.localeCompare(b.company.ticker)*(sort.asc?1:-1);
    const av=a.metrics[sort.key],bv=b.metrics[sort.key];
    return av==null?(bv==null?0:1):bv==null?-1:(av-bv)*(sort.asc?1:-1);
  });
  if(!rows.length) return <div className="empty">No companies match this view.</div>;
  return <div className="table-scroll"><table className="equity-table"><thead><tr>{columns.map(([key,label])=><th key={key} aria-sort={sort.key===key?(sort.asc?'ascending':'descending'):'none'}><button onClick={()=>setSort({key,asc:sort.key===key?!sort.asc:key==='ticker'})}>{label}{sort.key===key&&<span>{sort.asc?' ↑':' ↓'}</span>}</button></th>)}<th>{mode==='demo'?'1M trend':'Session date'}</th><th><span className="sr-only">Watchlist</span></th></tr></thead><tbody>
    {rows.map(({company,metrics:m,points,asOf})=><tr key={company.ticker}><th scope="row"><CompanyLink company={company}/></th><td>{m.price==null?'—':money(m.price)}</td><td className={m.change==null?'':m.change>=0?'positive':'negative'}>{m.change==null?'—':percent(m.change)}</td>{extended&&mode==='demo'&&<><td>${compact(m.cap!)}</td><td>${compact(m.revenue!)}</td><td>{m.multiple==null?'—':m.multiple.toFixed(1)+'×'}</td></>}<td>{mode==='demo'&&points?<Spark values={points.slice(-22).map(point=>point.close)} color={points.at(-1)!.close>=points.at(-22)!.close?'var(--mint)':'var(--rose)'}/>:asOf?dateLabel(asOf,true):'—'}</td><td><button className={'icon-button '+(saved.includes(company.ticker)?'selected':'')} aria-label={(saved.includes(company.ticker)?'Remove ':'Save ')+company.ticker} aria-pressed={saved.includes(company.ticker)} onClick={()=>toggle(company.ticker)}><Bookmark size={16} fill={saved.includes(company.ticker)?'currentColor':'none'}/></button></td></tr>)}
  </tbody></table></div>;
}

export function DemoChip(){return <span className="demo-chip"><FlaskConical size={13}/> Synthetic demo</span>;}
