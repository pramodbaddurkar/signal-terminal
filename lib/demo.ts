import { companies, companyByTicker } from './universe';
import { DataResult, PricePoint, ResearchProvider, Resource, StatementKind, Statements, Story, fields, move } from './data';

export const demoDate = '2026-11-27';
// Fixed synthetic dataset. No external quotes, filings or stories enter Demo mode.
const tape = [
  [177.85,2.34,4320,187.1,37.4], [214.62,1.82,349,31.6,31.2], [352.18,1.46,1650,62.4,47.1],
  [143.36,-0.74,151,4.2,62.0], [115.80,3.12,26,0.7,null], [158.70,2.05,61,9.2,32.6],
  [123.49,0.91,155,8.7,40.6], [86.24,-1.16,44,5.1,null], [489.20,0.64,3637,285.8,28.3],
  [164.82,3.28,392,4.5,93.8], [231.65,-0.35,2820,368.1,24.6], [58.41,-1.24,28,2.8,30.4],
  [13.84,1.69,0.65,0.31,17.2], [22.64,-0.82,3.2,0.69,24.1], [528.12,2.71,177,6.1,56.1], [27.18,0.42,1.4,1.9,11.3],
  [354.23,1.23,91,4.5,68], [195.41,-0.47,130,9.3,44],
  [277.16,0.41,752,177.6,14], [349.13,0.59,673,39.4,29],
  [115.86,-0.82,493,338.8,15], [284.15,1.34,91,24.9,36],
  [876.39,0.74,788,62.1,38], [329.27,-1.17,298,405,17],
  [412.14,1.05,196,65.8,21], [238.27,0.67,252,38.7,32],
  [991.32,-0.26,438,264.6,49], [161.48,0.28,371,85.3,23],
];
export function demoMetrics(ticker: string) {
  const index = companies.findIndex(company => company.ticker === ticker);
  const [price, change, cap, revenue, multiple] = tape[index];
  return { price:price!, change:change!, cap:cap! * 1e9, revenue:revenue! * 1e9, multiple, growth: index === 0 ? 42.6 : 6 + (index * 11 % 38) };
}

export function demoHistory(ticker: string): PricePoint[] {
  const { price, change } = demoMetrics(ticker);
  const seed = companies.findIndex(company => company.ticker === ticker) + 1;
  const points: PricePoint[] = [];
  const rand = (n: number) => { const raw = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return raw - Math.floor(raw); };
  const date = new Date(demoDate + 'T12:00:00Z');
  const shape = [0, .06, .025, .22, .17, .34, .23, .38, .41, .34, .63, .59, .82, .73, .81, 1];
  while (points.length < 261) {
    if (date.getUTCDay() % 6 !== 0) points.unshift({ date:date.toISOString().slice(0,10), close:0, volume:0 });
    date.setUTCDate(date.getUTCDate() - 1);
  }
  const factor = (i: number) => {
    const progress = i / 260;
    const local = ((i + seed * 3) % 90) / 90 * (shape.length - 1);
    const step = Math.floor(local);
    const wave = shape[step] + (shape[step + 1] - shape[step]) * (local - step);
    const trend = .58 + progress * (.27 + seed % 4 * .03) + Math.sin(i / 17 + seed) * .024;
    const endTrend = .78 + (i - 197) * .003 + wave * .075;
    return (i >= 198 && seed === 1 ? endTrend : trend) + (rand(i) - .5) * .034;
  };
  const priorFactor = (1 / (1 + change / 100)) - factor(259);
  return points.map((point,i) => {
    const taper = Math.max(0, (i - 216) / 43);
    const close = i === 260 ? price : price * (factor(i) + priorFactor * taper);
    return {...point, close:Math.round(close * 100) / 100, volume:Math.round((.32 + rand(i+77) * .68) * (seed === 1 ? 225e6 : 26e6))};
  });
}

export const demoStories: Story[] = [
  { title:'AI infrastructure enters a new capital spending cycle', source:'Illustrative research brief', date:'2026-11-27T20:20:00Z', summary:'A scenario examining how higher spending on compute, networking and cooling might flow through equipment suppliers.', tickers:['NVDA','VRT','ANET'] },
  { title:'Connected TV reshapes the programmatic advertising mix', source:'Illustrative sector brief', date:'2026-11-27T18:10:00Z', summary:'A scenario for comparing how buyers and supply platforms might capture spending as premium video inventory becomes more accessible.', tickers:['TTD','MGNI','PUBM'] },
  { title:'Custom accelerators challenge the GPU cost curve', source:'Illustrative research brief', date:'2026-11-27T16:30:00Z', summary:'A framework for comparing accelerator utilization, memory bandwidth and switching costs across workloads.', tickers:['AMD','AVGO','CBRS','NVDA'] },
  { title:'Commerce media shifts focus toward incremental outcomes', source:'Illustrative sector brief', date:'2026-11-25T18:00:00Z', summary:'How measurement changes could affect platform differentiation and the durability of take rates.', tickers:['CRTO','APP','PUBM'] },
];

export function demoStatements(ticker: string, kind: StatementKind): Statements {
  const { revenue, growth } = demoMetrics(ticker);
  const annual = (quarterly: boolean) => Array.from({length: quarterly ? 5 : 4}, (_, i) => {
    const scale = quarterly ? revenue / 4 / (1 + growth/400)**i : revenue / (1 + growth/100)**i;
    const values = kind === 'income' ? [scale,scale*.39,scale*.61,scale*.38,scale*.31] :
      kind === 'balance' ? [scale*2.7,scale*1.4,scale*.5,scale*.94,scale*1.76] : [scale*.36,scale*.08,scale*.28,-scale*.13,-scale*.1];
    const date = quarterly ? ['2026-09-30','2026-06-30','2026-03-31','2025-12-31','2025-09-30'][i] : `${2025-i}-12-31`;
    return {date,currency:'USD',values:Object.fromEntries(fields[kind].map(([key],j) => [key,Math.round(values[j])]))};
  });
  return { annual:annual(false), quarterly:annual(true) };
}

export const demoProvider: ResearchProvider = {
  async get<K extends Resource>(resource: K, ticker: string): Promise<DataResult<K>> {
    const data = resource === 'news' ? demoStories.filter(story => !companyByTicker(ticker) || story.tickers.includes(ticker)) :
      resource === 'history' ? demoHistory(ticker) : demoStatements(ticker, resource);
    return {source:'Synthetic demo',asOf:demoDate,data:data as DataResult<K>['data']};
  }
};

export function themeSeries(theme: string) {
  const constituents = companies.filter(company => theme === 'AdTech' ? company.theme === 'AdTech' : company.theme.startsWith('AI '));
  const histories = constituents.map(company => demoHistory(company.ticker));
  return histories[0].map((point,i) => ({
    date:point.date, volume:null,
    close:100 + histories.reduce((sum, history) => sum + move(history[i].close,history[0].close), 0) / histories.length,
  }));
}
