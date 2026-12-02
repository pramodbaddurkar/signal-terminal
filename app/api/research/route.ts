import { NextRequest, NextResponse } from 'next/server';
import { alphaProvider, ProviderError } from '../../../lib/alpha';
import { demoProvider } from '../../../lib/demo';
import { DataResult, Resource } from '../../../lib/data';
import { companyByTicker } from '../../../lib/universe';

const resources = new Set(['history','news','income','balance','cashflow']);
const cache = new Map<string,{expires:number; result:Promise<DataResult<Resource>>}>();

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  if (query.get('status') === '1') return NextResponse.json({configured:!!process.env.ALPHA_VANTAGE_API_KEY?.trim()});
  const ticker = (query.get('ticker') ?? '').toUpperCase();
  const resource = query.get('resource') as Resource;
  const mode = query.get('mode') ?? 'provider';
  if (!resources.has(resource) || (!companyByTicker(ticker) && !(resource === 'news' && ticker === 'MARKET')) || !['demo','provider'].includes(mode)) {
    return NextResponse.json({error:'Choose a supported symbol and dataset.'},{status:400});
  }
  try {
    if (mode === 'demo') return NextResponse.json(await demoProvider.get(resource,ticker));
    const key = ticker + ':' + resource;
    let entry = cache.get(key);
    if (!entry || entry.expires <= Date.now()) {
      const result = alphaProvider.get(resource,ticker).catch(error => {
        if (cache.get(key)?.result === result) cache.delete(key);
        throw error;
      });
      entry = {expires:Date.now() + (resource === 'news' ? 10 : 60) * 60000,result};
      cache.set(key,entry);
    }
    return NextResponse.json(await entry.result);
  } catch (error) {
    return NextResponse.json({error:error instanceof ProviderError ? error.message : 'The provider returned an unreadable response.'},{status:error instanceof ProviderError ? error.status : 502});
  }
}
