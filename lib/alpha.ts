import { DataResult, fields, ResearchProvider, Resource, Statement, StatementKind, Story } from './data';

const functions: Record<Resource, string> = {
  history:'TIME_SERIES_DAILY', news:'NEWS_SENTIMENT', income:'INCOME_STATEMENT',
  balance:'BALANCE_SHEET', cashflow:'CASH_FLOW',
};
type Row = Record<string, unknown>;
const record = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
const number = (value: unknown) => (typeof value === 'number' || typeof value === 'string' && value.trim()) && Number.isFinite(Number(value)) ? Number(value) : null;
const text = (value: unknown) => typeof value === 'string' ? value : '';
const isoDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));
const safeUrl = (value: unknown) => {
  try { const url = new URL(text(value)); return ['http:','https:'].includes(url.protocol) ? url.href : undefined; } catch { return undefined; }
};
export class ProviderError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export function normalize<K extends Resource>(resource: K, body: Row): DataResult<K> {
  const notice = [text(body.Note), text(body.Information)].filter(Boolean).join(' ');
  if (notice) {
    // Match provider notices without echoing upstream text, which may contain credentials.
    if (/rate limit|requests? per (?:day|minute)|call frequency|quota/i.test(notice)) {
      throw new ProviderError('Alpha Vantage request limit reached. Narrow your selection and try again after the quota resets.', 429);
    }
    if (/demo (?:api )?key|api key[^.]*invalid|invalid[^.]*api key|missing[^.]*api key/i.test(notice)) {
      throw new ProviderError('Alpha Vantage did not accept the API key. Check ALPHA_VANTAGE_API_KEY in .env.local and restart SIGNAL.', 403);
    }
    if (/premium|entitlement|subscription/i.test(notice)) {
      throw new ProviderError('Alpha Vantage requires a different plan or data entitlement for this request.', 403);
    }
    throw new ProviderError('Alpha Vantage returned an access notice without data. Check the key and endpoint access in your Alpha Vantage account.', 502);
  }
  if (body['Error Message']) throw new ProviderError('The provider does not offer this dataset for the selected symbol.', 404);
  let data: unknown;
  let asOf: string | null = null;
  if (resource === 'history') {
    const history = Object.entries(record(body['Time Series (Daily)'])).flatMap(([date, raw]) => {
      const row = record(raw);
      const close = number(row['4. close']);
      return isoDay(date) && close !== null && close > 0 ? [{date,close,volume:number(row['5. volume'])}] : [];
    }).sort((a,b) => a.date.localeCompare(b.date));
    data = history;
    asOf = history.at(-1)?.date ?? null;
  } else if (resource === 'news') {
    const stories = (Array.isArray(body.feed) ? body.feed : []).flatMap(raw => {
      const row = record(raw);
      const date = text(row.time_published).replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/, '$1-$2-$3T$4:$5:$6Z');
      if (!Number.isFinite(Date.parse(date)) || !text(row.title)) return [];
      const tickers = (Array.isArray(row.ticker_sentiment) ? row.ticker_sentiment : []).map(item => text(record(item).ticker)).filter(Boolean);
      return [{date,title:text(row.title),source:text(row.source),summary:text(row.summary),tickers,url:safeUrl(row.url)} satisfies Story];
    }).sort((a,b) => b.date.localeCompare(a.date));
    data = stories;
    asOf = stories[0]?.date ?? null;
    if (!Array.isArray(body.feed) && !('items' in body)) throw new ProviderError('The provider did not return a news feed.', 502);
  } else {
    const mapReports = (reports: unknown): Statement[] => (Array.isArray(reports) ? reports : []).flatMap(raw => {
      const row = record(raw);
      const date = text(row.fiscalDateEnding);
      if (!isoDay(date)) return [];
      const values = Object.fromEntries(Object.entries(row).filter(([key]) => !['fiscalDateEnding','reportedCurrency'].includes(key)).map(([key,value]) => [key,number(value)]));
      for (const [key] of fields[resource as StatementKind]) values[key] ??= null;
      if (resource === 'cashflow') {
        const {operatingCashflow,capitalExpenditures} = values;
        values.freeCashFlow = operatingCashflow === null || capitalExpenditures === null ? null : operatingCashflow - Math.abs(capitalExpenditures);
      }
      return [{date,currency:text(row.reportedCurrency),values}];
    }).sort((a,b) => b.date.localeCompare(a.date));
    const annual = mapReports(body.annualReports);
    const quarterly = mapReports(body.quarterlyReports);
    data = {annual,quarterly};
    asOf = [annual[0]?.date,quarterly[0]?.date].filter(Boolean).sort().at(-1) ?? null;
  }
  if (!asOf && resource !== 'news') throw new ProviderError('No observations were returned for this dataset.', 404);
  return {source:'Alpha Vantage',asOf,data:data as DataResult<K>['data']};
}

export const alphaProvider: ResearchProvider = {
  async get(resource, ticker) {
    const apiKey = process.env.ALPHA_VANTAGE_API_KEY?.trim();
    if (!apiKey) throw new ProviderError('Add ALPHA_VANTAGE_API_KEY to .env.local and restart SIGNAL.',503);
    const query = new URLSearchParams({function:functions[resource],apikey:apiKey});
    if (resource === 'news') {
      query.set('sort','LATEST');
      query.set('limit','40');
      if (ticker !== 'MARKET') query.set('tickers',ticker);
    } else query.set('symbol',ticker);
    let response: Response;
    try {
      response = await fetch('https://www.alphavantage.co/query?' + query, {signal:AbortSignal.timeout(10000),cache:'no-store'});
    } catch { throw new ProviderError('The provider could not be reached. Try again shortly.',502); }
    if (response.status === 429) throw new ProviderError('Alpha Vantage request limit reached. Narrow your selection and try again after the quota resets.', 429);
    if (!response.ok) throw new ProviderError('The provider returned an error. Try again shortly.',502);
    return normalize(resource,record(await response.json()));
  }
};
