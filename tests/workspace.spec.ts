import { expect, test } from '@playwright/test';

test('market chart, company drill-down, financials and persistent watchlist',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Market Overview'})).toBeVisible();
  if (process.env.SIGNAL_SCREENSHOT) await page.screenshot({path:process.env.SIGNAL_SCREENSHOT,fullPage:true});
  await page.getByRole('button',{name:'1M',exact:true}).click();
  await expect(page.getByRole('button',{name:'1M',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByLabel('Chart symbol').selectOption('AMD');
  await expect(page.getByText('AMD · Advanced Micro Devices')).toBeVisible();
  await page.getByRole('button',{name:'Search companies'}).click();
  await page.getByPlaceholder('Search ticker, company or sector').fill('Cerebras');
  await page.getByPlaceholder('Search ticker, company or sector').press('Enter');
  await expect(page).toHaveURL('/company/CBRS');
  await page.getByRole('button',{name:'Add to watchlist'}).click();
  await page.getByRole('button',{name:'Financials',exact:true}).click();
  await page.getByRole('button',{name:'Quarterly',exact:true}).click();
  await page.getByRole('button',{name:'Cash flow',exact:true}).click();
  await expect(page.getByRole('rowheader',{name:'Free cash flow'})).toBeVisible();
  await page.getByRole('link',{name:/^Watchlist/}).click();
  await expect(page.getByRole('link',{name:/CBRS Cerebras/})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button',{name:'Remove CBRS',exact:true})).toBeVisible();
});

test('sector navigation, news filters, DCF and portfolio',async({page})=>{
  await page.goto('/');
  await page.getByRole('link',{name:/AdTech Programmatic/}).click();
  await expect(page.getByRole('button',{name:'AdTech',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('link',{name:/PUBM PubMatic/})).toBeVisible();
  await page.getByRole('link',{name:'News Desk',exact:true}).click();
  await page.getByLabel('Filter news by ticker').selectOption('PUBM');
  await expect(page.getByRole('heading',{name:/Connected TV/})).toBeVisible();
  await expect(page.getByRole('heading',{name:/capital spending cycle/})).toHaveCount(0);
  await page.getByRole('link',{name:'Valuation Lab'}).click();
  const base=await page.locator('.model-result strong').innerText();
  await page.getByRole('button',{name:'Bear',exact:true}).click();
  await expect(page.locator('.model-result strong')).not.toHaveText(base);
  await page.getByLabel('Terminal growth (%)',{exact:true}).fill('50');
  await expect(page.locator('.model-result strong')).toHaveText('—');
  await page.getByRole('link',{name:'Portfolio & Risk',exact:true}).click();
  await page.getByRole('button',{name:'Load sample holdings'}).click();
  await expect(page.getByRole('heading',{name:'Portfolio value history'})).toBeVisible();
  await page.getByRole('button',{name:'Remove PUBM position'}).click();
  await expect(page.getByRole('button',{name:'Remove PUBM position'})).toHaveCount(0);
});

test('provider failure shows a real empty state with no demo fallback',async({page})=>{
  await page.route('**/api/research?**',route=>route.fulfill({status:503,json:{error:'Provider connection unavailable'}}));
  await page.goto('/');
  await page.getByRole('button',{name:'Data settings',exact:true}).last().click();
  await page.getByRole('button',{name:/Alpha Vantage Key/}).click();
  await expect(page.getByText('Provider connection unavailable').first()).toBeVisible();
  await expect(page.getByText('$177.85',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('heading',{name:/AI infrastructure enters/})).toHaveCount(0);
});

test('mobile menu and document-level overflow',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Market Overview'})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button',{name:'Open navigation'}).click();
  await page.getByRole('link',{name:'Sector Research',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Sector Research'})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});
