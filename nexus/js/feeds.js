const coins = [
  ['BTC','Bitcoin','bitcoin'],['ETH','Ethereum','ethereum'],['SOL','Solana','solana'],
  ['BNB','BNB','binancecoin'],['XRP','XRP','ripple']
];
async function json(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('Market feed unavailable (' + r.status + ')');
  return r.json();
}
export async function quotes() {
  const ids = coins.map(c=>c[2]).join(',');
  let data;
  try { data = await json('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=' + ids + '&sparkline=true'); } catch {
    const rows = await json('https://data-api.binance.vision/api/v3/ticker/24hr?symbols='+encodeURIComponent(JSON.stringify(coins.map(c=>c[0]+'USDT'))));
    return rows.filter(r=>Number.isFinite(+r.lastPrice)).map(r=>({sym:r.symbol,code:r.symbol.replace('USDT',''),name:coins.find(c=>c[0]+'USDT'===r.symbol)?.[1]||r.symbol,cat:'crypto',price:+r.lastPrice,chg:+r.priceChangePercent||0,vol:+r.quoteVolume||0,mcap:null,spark:[]}));
  }
  return data.filter(x=>Number.isFinite(x.current_price)).map(x=>({
    sym: coins.find(c=>c[2]===x.id)[0]+'USDT', code: coins.find(c=>c[2]===x.id)[0],
    name:x.name, cat:'crypto', price:x.current_price, chg:x.price_change_percentage_24h || 0,
    vol:x.total_volume || 0, mcap:x.market_cap || 0, spark:x.sparkline_in_7d?.price || []
  }));
}
export async function candles(symbol, interval) {
  const rows=await json('https://data-api.binance.vision/api/v3/klines?symbol='+encodeURIComponent(symbol)+'&interval='+encodeURIComponent(interval)+'&limit=200');
  return rows.map(r=>({t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4],v:+r[5]}))
    .filter(r=>[r.t,r.o,r.h,r.l,r.c,r.v].every(Number.isFinite));
}
export async function fx() {
  const d=await json('https://open.er-api.com/v6/latest/USD');
  return Object.fromEntries(['USD','ZAR','EUR','GBP'].filter(k=>Number.isFinite(d.rates?.[k])).map(k=>[k,d.rates[k]]));
}
