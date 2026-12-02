'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { companies, companyByTicker } from '../lib/universe';
import { dateLabel, money, percent, PricePoint } from '../lib/data';
import { demoHistory } from '../lib/demo';
import { Assumptions, dcf, portfolioRisk, Position } from '../lib/models';
import { PriceChart } from './chart';
import { CompanyLink, Mode } from './research';

const assumptions: Assumptions = {fcf:45000,shares:24500,growth:20,discount:10,terminal:3,years:5,netDebt:-18000};
const inputs: [keyof Assumptions,string,number][] = [
  ['fcf','Base free cash flow ($M)',100],['shares','Diluted shares (M)',100],['netDebt','Net debt ($M)',100],
  ['growth','Annual FCF growth (%)',.1],['discount','Discount rate (%)',.1],['terminal','Terminal growth (%)',.1],['years','Forecast years',1],
];
export function Valuation() {
  const [values,setValues]=useState(assumptions);
  const [symbol,setSymbol]=useState('');
  const [scenario,setScenario]=useState('Base');
  useEffect(()=>{const candidate=new URLSearchParams(location.search).get('symbol');if(candidate && companyByTicker(candidate))setSymbol(candidate);},[]);
  const valuation=dcf(values);
  return <>
    <div className="page-heading"><div><div className="eyebrow">WORKBENCH</div><h1>Valuation Lab</h1><p>Model a discounted cash flow and see how assumptions affect intrinsic value.</p></div><span className="demo-chip">Hypothetical model</span></div>
    <div className="split wide-right"><section className="panel"><div className="panel-head"><div><h2>Model assumptions</h2><p>Unlevered cash flows · USD millions</p></div></div><div className="form-pad">
      <label>Research symbol<select value={symbol} onChange={e=>setSymbol(e.target.value)}><option value="">Generic company</option>{companies.map(company=><option key={company.ticker}>{company.ticker}</option>)}</select></label>
      <p className="muted">Symbol is a label. Enter your own estimates or use an illustrative scenario.</p>
      <div className="segments">{['Bear','Base','Bull'].map(option=><button key={option} aria-pressed={scenario===option} onClick={()=>{setScenario(option);setValues({...assumptions,growth:option==='Bear'?10:option==='Bull'?30:20,discount:option==='Bear'?12:option==='Bull'?9:10});}}>{option}</button>)}</div>
      <div className="input-grid">{inputs.map(([key,label,step])=><label key={key}>{label}<input type="number" step={step} value={Number.isNaN(values[key])?'':values[key]} onChange={event=>{setValues({...values,[key]:event.target.valueAsNumber});setScenario('Custom');}}/></label>)}</div>
    </div></section>
    <div className="stack"><section className="panel model-result"><div className="eyebrow">ESTIMATED VALUE PER SHARE {symbol&&' / '+symbol}</div><strong>{valuation?money(valuation.perShare):'—'}</strong><p>{valuation?'Hypothetical equity value divided by diluted shares.':'Enter positive FCF, shares and discount rate. Terminal growth must be below the discount rate, with 1–30 forecast years.'}</p></section>
    {valuation&&<section className="panel"><div className="panel-head"><div><h2>Cash flow forecast</h2><p>Present values · USD millions</p></div></div><div className="table-scroll"><table><thead><tr><th>Period</th><th>Free cash flow</th><th>Discounted value</th></tr></thead><tbody>
      {valuation.rows.map(row=><tr key={row.year}><th scope="row">Year {row.year}</th><td>{money(row.cash,0)}</td><td>{money(row.present,0)}</td></tr>)}
      <tr><th scope="row">Terminal value</th><td>—</td><td>{money(valuation.terminalValue,0)}</td></tr><tr><th scope="row">Enterprise value</th><td>—</td><td>{money(valuation.enterprise,0)}</td></tr>
      <tr><th scope="row">Equity value</th><td>—</td><td>{money(valuation.equity,0)}</td></tr>
    </tbody></table></div></section>}
    </div></div>
    {valuation&&<section className="panel"><div className="panel-head"><div><h2>Sensitivity analysis</h2><p>Per-share value by discount rate and terminal growth</p></div></div><div className="table-scroll"><table><thead><tr><th>Discount rate</th>{[-1,0,1].map(offset=><th key={offset}>{(values.terminal+offset).toFixed(1)}% terminal growth</th>)}</tr></thead><tbody>{[-2,-1,0,1,2].map(offset=><tr key={offset}><th>{(values.discount+offset).toFixed(1)}%</th>{[-1,0,1].map(delta=>{const estimate=dcf({...values,discount:values.discount+offset,terminal:values.terminal+delta});return <td className={delta===0&&offset===0?'positive highlight':''} key={delta}>{estimate?money(estimate.perShare):'—'}</td>;})}</tr>)}</tbody></table></div></section>}
  </>;
}

const sample: Position[] = [{ticker:'NVDA',shares:20,cost:148},{ticker:'MSFT',shares:8,cost:440},{ticker:'PUBM',shares:70,cost:15}];
export function Portfolio({mode}:{mode:Mode}) {
  const [positions,setPositions]=useState<Position[]>([]);
  const [ticker,setTicker]=useState('NVDA');
  const [prices,setPrices]=useState<Record<string,PricePoint[]>>({});
  const [status,setStatus]=useState('');
  const [loading,setLoading]=useState(false);
  useEffect(()=>{
    try {
      const stored=localStorage.getItem('signal.positions');
      const parsed:unknown=JSON.parse(stored ?? '[]');
      if(Array.isArray(parsed)) setPositions(parsed.filter(p=>p && companyByTicker(p.ticker) && Number.isFinite(p.shares) && p.shares>0 && Number.isFinite(p.cost) && p.cost>=0));
    } catch {}
  },[]);
  function save(next:Position[]) {setPositions(next);try{localStorage.setItem('signal.positions',JSON.stringify(next));}catch{}}
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const shares=Number(form.get('shares')),cost=Number(form.get('cost'));
    if(!companyByTicker(ticker)||!Number.isFinite(shares)||shares<=0||!Number.isFinite(cost)||cost<0)return;
    save([...positions.filter(position=>position.ticker!==ticker),{ticker,shares,cost}]);
  }
  async function refresh() {
    setLoading(true);
    const next:Record<string,PricePoint[]> = {};
    const errors:string[] = [];
    for (const position of positions) {
      try {
        const reply=await fetch('/api/research?'+new URLSearchParams({ticker:position.ticker,resource:'history'}));
        const body=await reply.json();
        if(!reply.ok) throw new Error(body.error);
        next[position.ticker]=body.data;
      } catch (error) {errors.push(position.ticker+' · '+(error instanceof Error?error.message:'Unavailable'));}
    }
    setPrices(next);setStatus(errors.join(' / '));setLoading(false);
  }
  const input=mode==='demo'?Object.fromEntries(positions.map(p=>[p.ticker,demoHistory(p.ticker)])):prices;
  const risk=portfolioRisk(positions,input);
  const metrics=[['Market value',risk.complete?money(risk.total):'—'],['Unrealized P/L',risk.complete?money(risk.total-risk.basis):'—'],['Annualized volatility',risk.volatility==null?'—':risk.volatility.toFixed(2)+'%'],['Maximum drawdown',risk.drawdown==null?'—':percent(risk.drawdown)]];
  return <>
    <div className="page-heading"><div><div className="eyebrow">WORKBENCH</div><h1>Portfolio & Risk</h1><p>Track manual holdings, exposure and historical risk in USD.</p></div>{mode==='provider'&&<button className="button" disabled={loading||!positions.length} onClick={refresh}>{loading?'Loading prices…':'Load closing prices'}</button>}</div>
    {status&&mode==='provider'&&<div role="status" className="notice">{status}</div>}
    <div className="metric-grid">{metrics.map(([name,value])=><div className="panel metric" key={name}><span>{name}</span><strong>{value}</strong><small>{name.includes('volatility')||name.includes('drawdown')?'Up to 63 daily returns':mode==='demo'?'Synthetic marks':risk.complete?'Aligned closing prices':'Aligned closes required'}</small></div>)}</div>
    <section className="panel"><div className="panel-head wrap"><div><h2>Holdings</h2><p>Saved in this browser · Long positions</p></div>{mode==='demo'&&!positions.length&&<button className="button" onClick={()=>save(sample)}>Load sample holdings</button>}</div>
    <form className="holding-form" onSubmit={submit}><label>Symbol<select value={ticker} onChange={e=>setTicker(e.target.value)}>{companies.map(company=><option key={company.ticker}>{company.ticker}</option>)}</select></label><label>Shares<input type="number" name="shares" min=".000001" step="any" placeholder="20" required/></label><label>Average cost ($)<input type="number" name="cost" min="0" step="any" placeholder="150.00" required/></label><button className="button primary" type="submit"><Plus size={15}/> {positions.some(p=>p.ticker===ticker)?'Update holding':'Add holding'}</button></form>
    {positions.length?<div className="table-scroll"><table><thead><tr><th>Holding</th><th>Shares</th><th>Avg. cost</th><th>Value</th><th>P/L</th><th>Weight</th><th>Close date</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{positions.map(position=>{const row=risk.rows.find(item=>item.ticker===position.ticker);return <tr key={position.ticker}><th scope="row"><CompanyLink company={companyByTicker(position.ticker)!}/></th><td>{position.shares}</td><td>{money(position.cost)}</td><td>{row?money(row.value):'—'}</td><td>{row?money(row.value-row.basis):'—'}</td><td>{row&&risk.complete?(100*row.value/risk.total).toFixed(1)+'%':'—'}</td><td>{row?dateLabel(row.history.at(-1)!.date,true):'—'}</td><td><button className="icon-button" aria-label={'Remove '+position.ticker+' position'} onClick={()=>save(positions.filter(p=>p.ticker!==position.ticker))}><Trash2 size={16}/></button></td></tr>;})}</tbody></table></div>:<div className="empty">Add a holding to calculate exposure and risk.</div>}
    </section>
    {risk.series.length>1&&<section className="panel chart-panel"><div className="panel-head"><div><h2>Portfolio value history</h2><p>Current shares held constant · Common session dates · Excludes cash flows and dividends</p></div></div><PriceChart history={risk.series} title="Holdings value" source={mode==='demo'?'Synthetic demo':'Alpha Vantage · EOD'}/></section>}
  </>;
}
