'use client';

import { useId, useState } from 'react';
import { compact, dateLabel, money, move, percent, PricePoint } from '../lib/data';

const ranges = {'1W':6,'1M':22,'3M':64,'6M':127,'1Y':261};
type Range = keyof typeof ranges;

export function Spark({values, color = 'var(--mint)'}:{values:number[];color?:string}) {
  const min = Math.min(...values), span = Math.max(...values)-min || 1;
  return <svg viewBox="0 0 82 29" className="spark" aria-hidden="true"><polyline points={values.map((n,i) => `${i*81/Math.max(1,values.length-1)},${26-(n-min)/span*23}`).join(' ')} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/></svg>;
}

export function PriceChart({history,title,indexed=false,source,initial='3M'}:{history:PricePoint[];title:string;indexed?:boolean;source:string;initial?:Range}) {
  const [range,setRange] = useState<Range>(initial);
  const [hover,setHover] = useState<number|null>(null);
  const id = useId();
  const raw = history.slice(-ranges[range]);
  if (raw.length < 2) return <div className="empty">Price history is unavailable.</div>;
  const points = indexed ? raw.map(p => ({...p,close:p.close/raw[0].close*100})) : raw;
  const first = points[0], latest = points.at(-1)!;
  const change = move(latest.close,first.close);
  const active = hover === null ? null : points[Math.min(hover,points.length-1)];
  const lo = Math.min(...points.map(p=>p.close));
  const hi = Math.max(...points.map(p=>p.close));
  const interval = Math.max((hi-lo)/4, hi*.002, .01);
  const min = lo-interval*.55, max = hi+interval*.55;
  const x = (i:number) => 18+i*696/(points.length-1);
  const y = (n:number) => 15+(max-n)/(max-min)*187;
  const path = points.map((p,i)=>`${i?'L':'M'}${x(i)},${y(p.close)}`).join(' ');
  const volumes = points.some(p=>p.volume !== null);
  const volumeMax = Math.max(1,...points.map(p=>p.volume ?? 0));
  const ticks = Array.from({length:5},(_,i)=>max-(max-min)*i/4);
  const labels = Array.from({length:Math.min(5,points.length)},(_,i)=>Math.round(i*(points.length-1)/(Math.min(5,points.length)-1)));
  const shown = active ?? latest;
  return <>
    <div className="chart-top"><div><div className="chart-instrument">{title}</div><div className="chart-number">{indexed?shown.close.toFixed(2):money(shown.close)} <span className={change>=0?'positive':'negative'}>{percent(change)}</span></div></div>
      <div className="segments" aria-label="Chart range">{(Object.keys(ranges) as Range[]).map(option=><button key={option} aria-pressed={range===option} onClick={()=>{setRange(option);setHover(null);}}>{option}</button>)}</div></div>
    <div className="chart-viewport">
      <svg viewBox="0 0 780 267" className="plot" role="img" aria-label={title+' daily closing prices. Use left and right arrows to inspect points.'} tabIndex={0}
        onPointerLeave={()=>setHover(null)}
        onPointerMove={event=>{ const bounds = event.currentTarget.getBoundingClientRect(); const pos = ((event.clientX-bounds.left)/bounds.width*780-18)/696; setHover(Math.max(0,Math.min(points.length-1,Math.round(pos*(points.length-1))))); }}
        onBlur={()=>setHover(null)}
        onKeyDown={event=>{if (['ArrowLeft','ArrowRight'].includes(event.key)) {event.preventDefault();setHover(i=>Math.max(0,Math.min(points.length-1,(i??points.length-1)+(event.key==='ArrowLeft'?-1:1))));}}}>
        <defs><linearGradient id={id} x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#53e2bc" stopOpacity=".22"/><stop offset="1" stopColor="#53e2bc" stopOpacity=".01"/></linearGradient></defs>
        {ticks.map((tick,i)=><g key={i}><line x1="18" x2="714" y1={y(tick)} y2={y(tick)} className="gridline"/><text x="732" y={y(tick)+4}>{indexed?tick.toFixed(0):money(tick,0)}</text></g>)}
        {labels.map(i=><g key={i}><line x1={x(i)} x2={x(i)} y1="15" y2="237" className="gridline vertical"/><text x={x(i)} y="259" textAnchor={i===0?'start':i===points.length-1?'end':'middle'}>{dateLabel(points[i].date)}</text></g>)}
        <path d={path + ` L714,202 L18,202 Z`} fill={`url(#${id})`}/>
        {volumes && points.map((p,i)=>{const h=(p.volume??0)/volumeMax*29;return <rect key={p.date} x={x(i)-1} y={237-h} width={Math.min(9,500/points.length)} height={h} fill={i>0 && p.close<points[i-1].close?'#955760':'#338d7d'} opacity=".61"/>;})}
        <path d={path} stroke="#56e6bd" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
        {active && hover !== null && <line x1={x(Math.min(hover,points.length-1))} x2={x(Math.min(hover,points.length-1))} y1="15" y2="237" stroke="#708c97" strokeDasharray="3 4"/>}
        <circle cx={x(active && hover !== null?Math.min(hover,points.length-1):points.length-1)} cy={y(shown.close)} r="4" fill="#67f0cd" stroke="#112c2a" strokeWidth="2"/>
      </svg>
    </div>
    <div className="chart-foot"><span><i/> {indexed?'Rebased to 100':'Daily close'}{volumes?' · Volume':''} · {source}</span><span>{active?dateLabel(active.date,true)+(active.volume!==null?' · '+compact(active.volume)+' shares':''):dateLabel(first.date)+' – '+dateLabel(latest.date,true)}{raw.length<ranges[range]?' · Partial history':''}</span></div>
  </>;
}
