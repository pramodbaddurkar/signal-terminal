export const themes = ['AI Silicon', 'AI Infrastructure', 'AI Software', 'AdTech', 'Cybersecurity', 'Financials', 'Energy', 'Healthcare', 'Industrials', 'Consumer'] as const;
export type Theme = typeof themes[number];
export type Company = { ticker: string; name: string; theme: Theme; segment: string; color: string };
export const companies: Company[] = [
  { ticker:'NVDA', name:'NVIDIA', theme:'AI Silicon', segment:'GPU accelerators', color:'#9ccb47' },
  { ticker:'AMD', name:'Advanced Micro Devices', theme:'AI Silicon', segment:'GPU & CPU design', color:'#ff777b' },
  { ticker:'AVGO', name:'Broadcom', theme:'AI Silicon', segment:'Custom silicon', color:'#f77380' },
  { ticker:'ARM', name:'Arm Holdings', theme:'AI Silicon', segment:'Processor IP', color:'#71c9fd' },
  { ticker:'CBRS', name:'Cerebras Systems', theme:'AI Silicon', segment:'Wafer-scale computing', color:'#eda9ff' },
  { ticker:'VRT', name:'Vertiv', theme:'AI Infrastructure', segment:'Power & cooling', color:'#ffae6a' },
  { ticker:'ANET', name:'Arista Networks', theme:'AI Infrastructure', segment:'Data-center networking', color:'#7ba8ff' },
  { ticker:'CRWV', name:'CoreWeave', theme:'AI Infrastructure', segment:'Accelerated cloud', color:'#93b3ff' },
  { ticker:'MSFT', name:'Microsoft', theme:'AI Software', segment:'Cloud & productivity', color:'#83b8ff' },
  { ticker:'PLTR', name:'Palantir', theme:'AI Software', segment:'Enterprise AI platforms', color:'#d2d7e4' },
  { ticker:'GOOGL', name:'Alphabet', theme:'AI Software', segment:'Search & cloud', color:'#ffd379' },
  { ticker:'TTD', name:'The Trade Desk', theme:'AdTech', segment:'Demand-side platform', color:'#67b1ff' },
  { ticker:'PUBM', name:'PubMatic', theme:'AdTech', segment:'Supply-side platform', color:'#fd9a67' },
  { ticker:'MGNI', name:'Magnite', theme:'AdTech', segment:'CTV & sell-side', color:'#b5a8ff' },
  { ticker:'APP', name:'AppLovin', theme:'AdTech', segment:'Performance advertising', color:'#77d9f5' },
  { ticker:'CRTO', name:'Criteo', theme:'AdTech', segment:'Commerce media', color:'#ffaf7d' },
  { ticker:'CRWD', name:'CrowdStrike', theme:'Cybersecurity', segment:'Endpoint security', color:'#83b8ff' },
  { ticker:'PANW', name:'Palo Alto Networks', theme:'Cybersecurity', segment:'Network and cloud security', color:'#9ccb47' },
  { ticker:'JPM', name:'JPMorgan Chase', theme:'Financials', segment:'Diversified banking', color:'#ffd379' },
  { ticker:'V', name:'Visa', theme:'Financials', segment:'Payment networks', color:'#eda9ff' },
  { ticker:'XOM', name:'Exxon Mobil', theme:'Energy', segment:'Integrated oil and gas', color:'#83b8ff' },
  { ticker:'CEG', name:'Constellation Energy', theme:'Energy', segment:'Electric power generation', color:'#9ccb47' },
  { ticker:'LLY', name:'Eli Lilly', theme:'Healthcare', segment:'Pharmaceuticals', color:'#ffd379' },
  { ticker:'UNH', name:'UnitedHealth Group', theme:'Healthcare', segment:'Health insurance and services', color:'#eda9ff' },
  { ticker:'CAT', name:'Caterpillar', theme:'Industrials', segment:'Heavy equipment', color:'#83b8ff' },
  { ticker:'GE', name:'GE Aerospace', theme:'Industrials', segment:'Aircraft propulsion', color:'#9ccb47' },
  { ticker:'COST', name:'Costco', theme:'Consumer', segment:'Warehouse retail', color:'#ffd379' },
  { ticker:'PG', name:'Procter & Gamble', theme:'Consumer', segment:'Consumer staples', color:'#eda9ff' },
];
export const companyByTicker = (ticker: string) => companies.find(company => company.ticker === ticker);
