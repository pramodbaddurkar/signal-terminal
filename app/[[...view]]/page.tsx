import { notFound } from 'next/navigation';
import Terminal from '../../components/terminal';
import { companyByTicker } from '../../lib/universe';

export default async function Page({params}:{params:Promise<{view?:string[]}>}) {
  const [view='market', ticker, extra] = (await params).view ?? [];
  if (extra || (view === 'company' ? !ticker || !companyByTicker(ticker) : ticker || !['market','sectors','watchlist','news','valuation','portfolio'].includes(view))) notFound();
  return <Terminal view={view} ticker={ticker} key={view + (ticker ?? '')}/>;
}
