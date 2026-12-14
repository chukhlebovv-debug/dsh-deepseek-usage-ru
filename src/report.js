/**
 * Страница отчёта «Токены и экономика»: локальная модель (Страта) + API DeepSeek.
 * Данные берутся теми же запросами, что и панель (/strata, /local, /pricing, /fx).
 */
export function strataReportHtml() {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Токены и экономика</title>
<style>
body{font-family:Georgia,serif;max-width:1100px;margin:24px auto;padding:0 16px;color:#333;background:#fff}
h1{font-size:26px;margin:0 0 4px} .sub{color:#666;font-size:13px;margin-bottom:20px}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:24px}
.card{background:#F4F1E6;border-radius:12px;padding:14px}
.card b{display:block;font-size:22px;color:#2E7D32;margin-top:4px}
.card span{font-size:12px;color:#666}
table{border-collapse:collapse;width:100%;font-size:13px;margin-bottom:24px}
th,td{padding:7px 9px;border-bottom:1px solid #E0E0E0;text-align:left}
th{background:#E8F5E9;font-weight:700}
td.n{text-align:right;font-variant-numeric:tabular-nums}
h2{font-size:18px;margin:18px 0 8px}
.bar{height:10px;background:#2E7D32;border-radius:4px}
.ok{color:#2E7D32}.bad{color:#c62828}
</style></head><body>
<h1>Токены и экономика</h1>
<div class="sub" id="sub">загрузка…</div>
<div class="cards" id="cards"></div>
<h2>API по дням</h2><table id="api"><tr><th>Дата</th><th>Токены</th><th>Стоимость</th></tr></table>
<h2>Локальные прогоны по задачам</h2><table id="runs"><tr><th>Когда</th><th>Задача</th><th>Шаги</th><th>Чтение</th><th>Ответ</th><th>Итог</th></tr></table>
<div class="sub" id="foot"></div>
<script>
var B = "/api/deepseek-usage";
function tok(n){ return Number(n||0).toLocaleString("ru-RU"); }
function money(n){ return (Math.round(n*100)/100).toFixed(2) + " ₽"; }
function get(p){ return fetch(B + p).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
(async function(){
  var tz = -new Date().getTimezoneOffset()*60;
  var r = await Promise.all([get("/strata"), get("/local?range=last30&scope=all&tz="+tz), get("/pricing"), get("/fx")]);
  var strata = r[0], local = r[1], pricing = r[2], fx = r[3];
  var usdRub = Number(fx && fx.usdRub) || 0;
  var price = (pricing.models && (pricing.models["deepseek-v4.1-flash"] || pricing.models["deepseek-flash"])) || { input: 0.3, output: 1.2 };
  var t = local.totals || {};
  var apiTok = Number(t.tokens||0), apiRub = Number(t.usd||0) * usdRub;
  var lt = (strata.totals) || { prompt:0, generated:0 };
  var equiv = (lt.prompt * price.input + lt.generated * price.output) / 1e6 * usdRub;
  document.getElementById("cards").innerHTML =
    '<div class="card"><span>API DeepSeek, токенов</span><b>'+tok(apiTok)+'</b></div>' +
    '<div class="card"><span>API DeepSeek, стоимость (30 дней)</span><b>'+money(apiRub)+'</b></div>' +
    '<div class="card"><span>Локальная модель, токенов</span><b>'+tok((lt.prompt||0)+(lt.generated||0))+'</b></div>' +
    '<div class="card"><span>Экономия (API-эквивалент)</span><b>'+money(equiv)+'</b></div>';
  var rows = (local.points || []).filter(function(p){ return p.tokens > 0; });
  document.getElementById("api").innerHTML += rows.map(function(p){
    return '<tr><td>'+p.date+'</td><td class="n">'+tok(p.tokens)+'</td><td class="n">'+money(Number(p.usd||0)*usdRub)+'</td></tr>';
  }).join("");
  document.getElementById("runs").innerHTML += (strata.runs || []).map(function(x){
    return '<tr><td>'+x.stamp+'</td><td>'+String(x.task).replace(/</g,"&lt;")+'</td><td class="n">'+x.steps+'</td><td class="n">'+tok(x.prompt)+'</td><td class="n">'+tok(x.generated)+'</td><td class="'+(x.ok?"ok":"bad")+'">'+(x.ok?"ок":"не ок")+'</td></tr>';
  }).join("");
  document.getElementById("foot").textContent = "Цены: deepseek-v4.1-flash — ввод " + price.input + " $/1M, вывод " + price.output + " $/1M; курс " + usdRub + " ₽ за $. Локальный эквивалент считается по этим ценам, фактическая цена локальной модели — 0.";
  document.getElementById("sub").textContent = "Локальная модель (Страта) и API DeepSeek · папка прогонов: " + (strata.dir || "—");
})().catch(function(e){ document.getElementById("sub").textContent = "Не удалось загрузить: " + e.message; });
</script></body></html>`;
}
