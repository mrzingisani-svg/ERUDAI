export function usageSettingsMarkup(){
 return '<section class="dashboard-panel stack study-gap"><h2>AI and research usage</h2><p>Limits reset at midnight UTC. Usage is measured per network connection and may be shared by people on the same network.</p><p id="usage-status" role="status">Loading usage…</p></section>';
}
export async function bindUsageSettings(view) {
 const el=view.querySelector('#usage-status');if(!el)return;
 try {
  const r=await fetch('https://eactzitcqdpthhzyzyec.supabase.co/functions/v1/tutor-web?usage=1',{signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error();const d=await r.json();
  el.textContent='Gemini today '+d.geminiToday+' / '+d.geminiDailyLimit+' · Maximum '+d.geminiPerMinuteLimit+' per minute. Treg today '+d.tregToday+' / '+d.tregDailyLimit+' · Team this month '+d.tregMonth+' / '+d.tregMonthlyLimit+'.';
 }catch{el.textContent='Usage is temporarily unavailable.';}
}