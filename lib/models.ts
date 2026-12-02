import { PricePoint } from './data';

export type Assumptions = { fcf:number; shares:number; growth:number; discount:number; terminal:number; years:number; netDebt:number };
export function dcf(input: Assumptions) {
  const {fcf,shares,growth,discount,terminal,years,netDebt} = input;
  if (Object.values(input).some(value => !Number.isFinite(value)) || fcf <= 0 || shares <= 0 || discount <= 0 || discount <= terminal || terminal <= -100 || growth <= -100 || years < 1 || years > 30 || !Number.isInteger(years)) return null;
  const rows = Array.from({length:years}, (_,i) => {
    const cash = fcf * (1 + growth/100)**(i+1);
    return {year:i+1,cash,present:cash/(1+discount/100)**(i+1)};
  });
  const terminalValue = rows.at(-1)!.cash * (1+terminal/100) / ((discount-terminal)/100) / (1+discount/100)**years;
  const enterprise = rows.reduce((total,row) => total+row.present,terminalValue);
  const equity = enterprise-netDebt;
  return Number.isFinite(equity) ? {rows,terminalValue,enterprise,equity,perShare:equity/shares} : null;
}

export type Position = {ticker:string; shares:number; cost:number};
export function portfolioRisk(positions: Position[], prices: Record<string,PricePoint[]>) {
  const rows = positions.flatMap(position => {
    const history = prices[position.ticker];
    if (!history?.length) return [];
    const value = history.at(-1)!.close*position.shares;
    return [{...position,history,value,basis:position.cost*position.shares}];
  });
  const total = rows.reduce((sum,row) => sum+row.value,0);
  const basis = rows.reduce((sum,row) => sum+row.basis,0);
  const complete = rows.length === positions.length && rows.length > 0 && rows.every(row => row.history.at(-1)?.date === rows[0].history.at(-1)?.date);
  const lookup = rows.map(row => new Map(row.history.map(point => [point.date,point.close])));
  const common = complete ? rows[0].history.filter(point => lookup.every(map => map.has(point.date))).slice(-64) : [];
  const series = common.map(point => ({date:point.date,close:rows.reduce((sum,row,i) => sum+lookup[i].get(point.date)!*row.shares,0),volume:null}));
  const returns = series.slice(1).map((point,i) => point.close/series[i].close-1);
  const mean = returns.length ? returns.reduce((sum,value) => sum+value,0)/returns.length : 0;
  const volatility = returns.length > 1 ? Math.sqrt(returns.reduce((sum,value) => sum+(value-mean)**2,0)/(returns.length-1)*252)*100 : null;
  let peak = 0;
  let drawdown = 0;
  for (const point of series) {
    peak = Math.max(peak,point.close);
    drawdown = Math.min(drawdown,(point.close/peak-1)*100);
  }
  return {rows,total,basis,complete,series,volatility,drawdown:series.length>1?drawdown:null};
}
