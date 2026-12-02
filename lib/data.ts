export type PricePoint = { date: string; close: number; volume: number | null };
export type Story = { title: string; source: string; date: string; summary: string; tickers: string[]; url?: string };
export type Statement = { date: string; currency: string; values: Record<string, number | null> };
export type StatementKind = 'income' | 'balance' | 'cashflow';
export type Statements = { annual: Statement[]; quarterly: Statement[] };
export type Research = { history: PricePoint[]; news: Story[]; income: Statements; balance: Statements; cashflow: Statements };
export type Resource = keyof Research;
export type DataResult<K extends Resource> = { source: string; asOf: string | null; data: Research[K] };
export interface ResearchProvider {
  get<K extends Resource>(resource: K, ticker: string): Promise<DataResult<K>>;
}
export const fields: Record<StatementKind, [string, string][]> = {
  income: [['totalRevenue','Revenue'],['costOfRevenue','Cost of revenue'],['grossProfit','Gross profit'],['operatingIncome','Operating income'],['netIncome','Net income']],
  balance: [['totalAssets','Total assets'],['totalCurrentAssets','Current assets'],['cashAndCashEquivalentsAtCarryingValue','Cash and equivalents'],['totalLiabilities','Total liabilities'],['totalShareholderEquity','Shareholders’ equity']],
  cashflow: [['operatingCashflow','Operating cash flow'],['capitalExpenditures','Capital expenditure'],['freeCashFlow','Free cash flow'],['cashflowFromInvestment','Investing cash flow'],['cashflowFromFinancing','Financing cash flow']],
};

export const money = (value: number, decimals = 2) => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:decimals, maximumFractionDigits:decimals}).format(value);
export const compact = (value: number) => new Intl.NumberFormat('en-US', { notation:'compact', maximumFractionDigits:2 }).format(value);
export const percent = (value: number) => new Intl.NumberFormat('en-US', {signDisplay:'exceptZero', minimumFractionDigits:2, maximumFractionDigits:2}).format(value) + '%';
export const dateLabel = (date: string, withYear = false) => new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric', ...(withYear && {year:'numeric'}), timeZone:'UTC'}).format(new Date(date));
export const move = (last: number, first: number) => (last / first - 1) * 100;
