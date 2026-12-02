import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../lib/alpha';
import { demoDate, demoProvider, demoHistory, themeSeries } from '../lib/demo';
import { companies } from '../lib/universe';
import { dcf, portfolioRisk } from '../lib/models';

test('demo tape is deterministic, ordered and labeled synthetic',async()=>{
  const result=await demoProvider.get('history','NVDA');
  assert.equal(result.source,'Synthetic demo');
  assert.equal(result.data.length,261);
  assert.equal(result.data.at(-1)?.date,demoDate);
  assert.deepEqual(result.data,demoHistory('NVDA'));
  assert.equal(themeSeries('AdTech')[0].close,100);
  for (const company of companies) {
    const prices = demoHistory(company.ticker);
    assert.equal(prices.length,261);
    assert.ok(prices.every(point=>Number.isFinite(point.close) && point.close>0),company.ticker);
  }
});

test('provider orders the tape, preserves null volume and rejects throttling',()=>{
  const data=normalize('history',{'Time Series (Daily)':{
    '2026-11-27':{'4. close':'111.04'},'2026-11-25':{'4. close':'107.19','5. volume':'313000'},'2026-11-26':{'4. close':'None'},
  }});
  assert.deepEqual(data.data,[{date:'2026-11-25',close:107.19,volume:313000},{date:'2026-11-27',close:111.04,volume:null}]);
  assert.equal(data.asOf,'2026-11-27');
  assert.throws(()=>normalize('history',{Information:'Rate limit'}),/request limit reached/);
  assert.throws(()=>normalize('history',{Information:'A premium subscription is required.'}),/different plan or data entitlement/);
  assert.throws(()=>normalize('history',{Information:'The demo API key is for demo purposes only.'}),/did not accept the API key/);
});

test('statement normalization preserves missing fields and computes FCF',()=>{
  const {data}=normalize('cashflow',{annualReports:[{fiscalDateEnding:'2025-12-31',reportedCurrency:'USD',operatingCashflow:'100',capitalExpenditures:'-20'}]});
  assert.equal(data.annual[0].values.freeCashFlow,80);
  assert.equal(data.annual[0].values.cashflowFromFinancing,null);
  assert.deepEqual(data.quarterly,[]);
});

test('news normalization drops unsafe links',()=>{
  const {data}=normalize('news',{feed:[{title:'Headline',time_published:'20261127T103000',url:'javascript:alert(1)'}]});
  assert.equal(data[0].url,undefined);
  assert.equal(data[0].date,'2026-11-27T10:30:00Z');
});

test('DCF values a simple perpetuity and rejects invalid terminal assumptions',()=>{
  const values={fcf:100,shares:100,growth:0,discount:10,terminal:0,years:5,netDebt:50};
  assert.ok(Math.abs(dcf(values)!.perShare-9.5)<1e-9);
  assert.equal(dcf({...values,terminal:10}),null);
});

test('portfolio refuses aggregate values with mismatched marks',()=>{
  const positions=[{ticker:'NVDA',shares:2,cost:100},{ticker:'AMD',shares:4,cost:110}];
  const nvda=demoHistory('NVDA'),amd=demoHistory('AMD');
  const aligned=portfolioRisk(positions,{NVDA:nvda,AMD:amd});
  assert.equal(aligned.complete,true);
  assert.equal(aligned.series.length,64);
  assert.ok(aligned.volatility!>0);
  const mismatch=portfolioRisk(positions,{NVDA:nvda,AMD:amd.slice(0,-1)});
  assert.equal(mismatch.complete,false);
  assert.equal(mismatch.volatility,null);
});
