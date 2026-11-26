import { FOOD, OPCOES, SLOTS, TREINOS, PLANO_CORRIDA, RECEITAS } from "./data.js";

/* ---------------- utilidades ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (n, d = 0) => Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dow = s => (parseYmd(s).getDay() + 6) % 7; // 0 = segunda ... 6 = domingo
const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const dataBR = s => { const d = parseYmd(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : null; };
const frac = x => { const w = Math.floor(x + 1e-9), r = Math.round((x - w) * 2) / 2; const s = r === 0.5 ? "½" : ""; return (w ? String(w) : (s ? "" : "0")) + s; };
const icon = {
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
  left: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
};

/* ---------------- plano ---------------- */
const TREINO_DIA = ["Superior A", "Inferior A", null, "Superior B", "Inferior B", null, null];
const CORRIDA_DIA = { 0: "seg", 2: "qua", 5: "sab" };
const CORRIDA_NOME = { seg: "Corrida leve (depois da musculação)", qua: "Corrida intervalada", sab: "Corrida longa leve" };
const REFORCO_DIA = { 0: "R1", 2: "R2", 5: "R3" };
const REFORCO_KCAL = 250;
const OPC = Object.fromEntries(OPCOES.map(o => [o.code, o]));

function calcularPerfil(p) {
  const peso = num(p.peso), alt = num(p.altura), idade = num(p.idade);
  const tmb = 10 * peso + 6.25 * alt - 5 * idade + (p.sexo === "F" ? -161 : 5);
  const maint = Math.round(tmb * 1.42 / 10) * 10;                 // 4 treinos de musculação por semana
  const ajuste = { ganho: 250, recomp: 0, perder: -450 }[p.objetivo] ?? 250;
  const gkg = { ganho: 2.1, recomp: 2.2, perder: 2.3 }[p.objetivo] ?? 2.1;
  const metaKcal = p.metaManual && num(p.metaKcal) ? num(p.metaKcal) : maint + ajuste;
  const metaProt = p.metaManual && num(p.metaProt) ? num(p.metaProt) : Math.round(peso * gkg / 5) * 5;
  return { ...p, maint, metaKcal, metaProt, fator: metaKcal / 2700 };
}

// quantidade de cada alimento, já ajustada à meta do perfil
function itemTxt(code, g0, f) {
  const F = FOOD[code]; if (!F) return { txt: code, g: g0 };
  const [nome, , , , , tipo, w, sing, plur] = F;
  let g = g0 * f;
  if (tipo === "u") {
    let n = Math.max(0.5, Math.round(g / w * 2) / 2); g = n * w;
    const un = n <= 1 ? sing : plur;
    return { g, txt: un === "un" ? `${nome}: ${frac(n)} un (${nf(g)} g)` : `${nome}: ${frac(n)} ${un} (${nf(g)} g)` };
  }
  g = Math.max(5, Math.round(g / 5) * 5);
  if (tipo === "ml") { const n = g / w; return { g, txt: `${nome}: ${nf(g)} ml${n >= 0.5 ? ` (~${frac(n)} ${n <= 1 ? sing : plur})` : ""}` }; }
  if (tipo === "m") { const n = Math.max(0.5, Math.round(g / w * 2) / 2); return { g, txt: `${nome}: ${nf(g)} g (~${frac(n)} ${n <= 1 ? sing : plur})` }; }
  if (tipo === "cru") return { g, txt: `${nome}: ${nf(g)} g (≈ ${nf(Math.round(g / 2.5 / 10) * 10)} g cru)` };
  return { g, txt: `${nome}: ${nf(g)} g` };
}
function opcao(code, f = 1) {
  const o = OPC[code]; let k = 0, p = 0, c = 0, gd = 0;
  const linhas = o.itens.map(([fd, g0]) => {
    const it = itemTxt(fd, g0, f), F = FOOD[fd];
    k += F[1] * it.g / 100; p += F[2] * it.g / 100; c += F[3] * it.g / 100; gd += F[4] * it.g / 100;
    return it.txt;
  });
  if (o.cafe) linhas.push("Café: à vontade (sem açúcar ou com adoçante)");
  return { ...o, linhas, kcal: Math.round(k), prot: Math.round(p), carb: Math.round(c), gord: Math.round(gd) };
}
function slotsDoDia(d) {
  const w = dow(d), idx = w % 7;
  const out = ["C", "A", "L"].map(s => ({ slot: s, principal: `${s}${idx + 1}` }));
  if (REFORCO_DIA[w]) out.push({ slot: "R", principal: REFORCO_DIA[w] });
  out.push({ slot: "J", principal: `J${idx + 1}` });
  return out;
}
const metaDoDia = (d) => S.perfil.metaKcal + (CORRIDA_DIA[dow(d)] ? REFORCO_KCAL : 0);
function semanaCorrida(d) {
  const ini = S.perfil.inicio || d;
  const w = Math.floor(Math.max(0, daysBetween(ini, d)) / 7);
  return w < 8 ? w : 4 + ((w - 8) % 4);   // depois da 8ª, repete 5–8
}

/* ---------------- estado ---------------- */
const S = {
  store: null, user: null, perfil: null, perfilOk: false,
  refeicoes: [], series: [], corridas: [], corpo: [],
  pending: {}, view: "hoje", dia: today(), aberto: null, trocando: null,
  treinoSel: null, corridaSel: null, descanso: null, corrida: null, mais: null, msg: "", unsub: []
};
const pendente = () => Object.values(S.pending).some(Boolean);

/* ---------------- render ---------------- */
let rendering = false;
function render() {
  if (rendering) return; rendering = true;
  requestAnimationFrame(() => {
    rendering = false;
    const keep = {}; let foco = null, sel = null;
    document.querySelectorAll("#app input[id], #app select[id], #app textarea[id]").forEach(el => { keep[el.id] = el.value; });
    const a = document.activeElement; if (a && a.id) { foco = a.id; try { sel = [a.selectionStart, a.selectionEnd]; } catch {} }
    $("#app").innerHTML = tela();
    for (const [id, v] of Object.entries(keep)) { const el = document.getElementById(id); if (el && el.dataset.fresh === undefined) el.value = v; }
    if (foco) { const el = document.getElementById(foco); if (el) { el.focus(); try { if (sel) el.setSelectionRange(...sel); } catch {} } }
  });
}
function tela() {
  if (!S.store) return `<div class="center"><div class="logo">Blindão</div><p class="muted">Carregando…</p></div>`;
  if (!S.user) return telaLogin();
  if (!S.perfilOk) return `<div class="center"><p class="muted">Carregando seu perfil…</p></div>`;
  if (!S.perfil || !S.perfil.peso) return telaPerfil(true);
  const v = S.mais ? telaMais() : ({ hoje: telaHoje, treino: telaTreino, corrida: telaCorrida, corpo: telaCorpo, resultados: telaResultados }[S.view])();
  return `<main class="view">${v}</main>${S.view === "treino" && !S.mais ? barraDescanso() : ""}${nav()}`;
}
function topo(sub, titulo) {
  const on = navigator.onLine, p = pendente();
  const st = !on ? `<span class="sync off">Offline · salvo no celular</span>` : p ? `<span class="sync wait">Sincronizando…</span>` : `<span class="sync ok">Sincronizado</span>`;
  return `<header class="top"><div><div class="sub">${sub}</div><h1>${titulo}</h1>${S.store.kind === "demo" ? '<span class="sync off">Modo demonstração</span>' : st}</div>
  <button class="round" data-a="mais" aria-label="Perfil e ajustes">${icon.user}</button></header>`;
}
function nav() {
  const t = [["hoje", "Hoje", '<path d="M4 11l8-7 8 7v9H4z"/>'], ["treino", "Treino", '<path d="M3 9v6M7 6v12M17 6v12M21 9v6M7 12h10"/>'],
  ["corrida", "Corrida", '<circle cx="14" cy="4" r="2"/><path d="M6 20l3-6 3 2 2-5 4 3M9 9l4-2 2 4"/>'], ["corpo", "Corpo", '<path d="M12 3v18M6 8h12M8 21h8"/>'],
  ["resultados", "Resultados", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>']];
  return `<nav class="tabs" aria-label="Navegação">${t.map(([k, l, p]) => `<button data-a="tab" data-v="${k}" class="${S.view === k && !S.mais ? "on" : ""}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${p}</svg>${l}</button>`).join("")}</nav>`;
}

/* ---------------- login e perfil ---------------- */
function telaLogin() {
  return `<div class="login"><div class="brand"><img src="icons/icon-192.png" alt="" width="88" height="88"><div class="logo">Blindão</div><p class="muted">Treino, dieta e corrida no seu bolso.</p></div>
  <label>E-mail<input id="l-email" type="email" autocomplete="email" inputmode="email"></label>
  <label>Senha<input id="l-senha" type="password" autocomplete="current-password"></label>
  ${S.msg ? `<p class="msg">${esc(S.msg)}</p>` : ""}
  <button class="btn" data-a="entrar">Entrar</button>
  <button class="btn ghost" data-a="criar">Criar conta</button>
  <button class="link" data-a="esqueci">Esqueci a senha</button>
  <p class="muted small">O primeiro acesso precisa de internet. Depois o app funciona offline.</p></div>`;
}
function telaPerfil(novo) {
  const p = S.perfil || {};
  const o = (v, l, cur) => `<option value="${v}" ${cur === v ? "selected" : ""}>${l}</option>`;
  const calc = p.peso ? calcularPerfil(p) : null;
  return `${novo ? `<header class="top"><div><div class="sub">Bem-vindo ao Blindão</div><h1>Seu perfil</h1></div></header>` : ""}
  <section class="card">
  <label>Nome<input id="p-nome" value="${esc(p.nome || "")}"></label>
  <div class="grid2"><label>Sexo<select id="p-sexo">${o("M", "Masculino", p.sexo || "M")}${o("F", "Feminino", p.sexo)}</select></label>
  <label>Idade<input id="p-idade" inputmode="numeric" value="${esc(p.idade || "")}"></label>
  <label>Altura (cm)<input id="p-altura" inputmode="numeric" value="${esc(p.altura || "")}"></label>
  <label>Peso (kg)<input id="p-peso" inputmode="decimal" value="${esc(p.peso || "")}"></label></div>
  <label>Objetivo<select id="p-obj">${o("ganho", "Ganhar massa (superávit leve)", p.objetivo || "ganho")}${o("recomp", "Recomposição (perder gordura e ganhar músculo devagar)", p.objetivo)}${o("perder", "Perder gordura", p.objetivo)}</select></label>
  <label>Início do plano<input id="p-inicio" type="date" value="${esc(p.inicio || today())}"></label>
  <label class="row"><input id="p-manual" type="checkbox" ${p.metaManual ? "checked" : ""}> Definir metas manualmente</label>
  <div class="grid2"><label>Meta kcal/dia<input id="p-mkcal" inputmode="numeric" value="${esc(p.metaManual ? p.metaKcal : "")}" placeholder="${calc ? calc.metaKcal : "auto"}"></label>
  <label>Meta proteína (g)<input id="p-mprot" inputmode="numeric" value="${esc(p.metaManual ? p.metaProt : "")}" placeholder="${calc ? calc.metaProt : "auto"}"></label></div>
  ${calc ? `<p class="muted small">Calculado: manutenção ~${nf(calc.maint)} kcal · meta ${nf(calc.metaKcal)} kcal (+${REFORCO_KCAL} nos dias de corrida) · ${calc.metaProt} g de proteína.</p>` : ""}
  ${S.msg ? `<p class="msg">${esc(S.msg)}</p>` : ""}
  <button class="btn" data-a="salvarPerfil">Salvar perfil</button></section>`;
}

/* ---------------- HOJE ---------------- */
function regRef(d, slot) { return S.refeicoes.find(r => r.id === `${d}_${slot}`); }
function telaHoje() {
  const d = S.dia, w = dow(d), f = S.perfil.fator;
  const slots = slotsDoDia(d);
  let kcal = 0, prot = 0;
  const cards = slots.map(({ slot, principal }) => {
    const r = regRef(d, slot), code = r?.code || principal, op = opcao(code, f);
    const comeu = r && r.pct != null;
    if (comeu) { kcal += r.kcal; prot += r.prot; }
    const aberto = S.aberto === slot;
    const status = comeu ? (r.pct === 0 ? `<span class="dot no">✕</span>` : `<span class="dot yes">${icon.check}</span>`) : `<span class="dot"></span>`;
    let html = `<article class="meal ${aberto ? "open" : ""}"><button class="meal-h" data-a="abrir" data-v="${slot}">${status}
      <span class="grow"><span class="lbl">${SLOTS[slot]}${comeu && r.pct > 0 && r.pct < 1 ? ` · ${r.pct * 100}%` : ""}${comeu && r.pct === 0 ? " · não comi" : ""}</span><span class="nm">${esc(op.nome)}</span></span>
      <span class="mac">${nf(op.kcal)} kcal<br>${op.prot} g P</span></button>`;
    if (aberto) {
      if (S.trocando === slot) {
        const alts = OPCOES.filter(o => o.slot === slot).map(o => opcao(o.code, f));
        html += `<div class="body"><p class="muted small">Escolha a troca (todas têm calorias e proteína parecidas):</p>${alts.map(o =>
          `<button class="alt ${o.code === code ? "sel" : ""}" data-a="trocar" data-v="${slot}" data-c="${o.code}"><span>${o.code} · ${esc(o.nome)}</span><span class="muted">${nf(o.kcal)} kcal · ${o.prot} g</span></button>`).join("")}
          <button class="btn ghost" data-a="cancelTroca">Voltar</button></div>`;
      } else {
        const rec = RECEITAS.find(x => x.nome === op.receita);
        html += `<div class="body"><ul class="itens">${op.linhas.map(l => `<li>${esc(l)}</li>`).join("")}</ul>
          ${rec ? `<button class="link" data-a="receita" data-v="${esc(rec.nome)}">Ver receita: ${esc(rec.nome)}</button>` : ""}
          <div class="btns"><button class="btn" data-a="comi" data-v="${slot}" data-c="${code}" data-p="1">Comi tudo</button>
          <button class="btn ghost sm" data-a="comi" data-v="${slot}" data-c="${code}" data-p="0.75">75%</button>
          <button class="btn ghost sm" data-a="comi" data-v="${slot}" data-c="${code}" data-p="0.5">50%</button></div>
          <div class="btns"><button class="btn ghost sm" data-a="troca" data-v="${slot}">Trocar</button>
          <button class="btn ghost sm" data-a="comi" data-v="${slot}" data-c="${code}" data-p="0">Não comi</button>
          ${comeu ? `<button class="btn ghost sm" data-a="desfazer" data-v="${slot}">Desfazer</button>` : ""}</div></div>`;
      }
    }
    return html + `</article>`;
  }).join("");
  const meta = metaDoDia(d), pk = Math.min(100, kcal / meta * 100), pp = Math.min(100, prot / S.perfil.metaProt * 100);
  const tipo = [TREINO_DIA[w], CORRIDA_DIA[w] ? "corrida" : null].filter(Boolean).join(" + ") || "descanso";
  return `${topo(`${DIAS[w]}${d === today() ? "" : " · " + dataBR(d)} · ${tipo}`, d === today() ? `Olá, ${esc((S.perfil.nome || "").split(" ")[0] || "atleta")}` : "Registro do dia")}
  <div class="daynav"><button class="round" data-a="dia" data-v="-1" aria-label="Dia anterior">${icon.left}</button>
  <span>${d === today() ? "Hoje" : `${DIAS[w]}, ${dataBR(d)}`}</span>
  <button class="round" data-a="dia" data-v="1" aria-label="Próximo dia" ${d >= today() ? "disabled" : ""}>${icon.right}</button></div>
  <section class="card"><div class="between"><span class="muted">Calorias do dia</span>${CORRIDA_DIA[w] ? `<span class="pill">+${REFORCO_KCAL} corrida</span>` : ""}</div>
  <div class="big">${nf(kcal)} <small>/ ${nf(meta)} kcal</small></div><div class="bar"><i style="width:${pk}%"></i></div>
  <div class="between small mt"><span class="muted">Proteína</span><b>${nf(prot)} / ${S.perfil.metaProt} g</b></div><div class="bar thin blue"><i style="width:${pp}%"></i></div>
  ${d === today() && kcal < meta ? `<p class="muted small mt">Faltam ${nf(meta - kcal)} kcal hoje.</p>` : ""}</section>
  <h2 class="sec">Refeições</h2>${cards}
  <p class="muted small center-t">Toque numa refeição para ver as quantidades, marcar ou trocar.</p>`;
}

/* ---------------- TREINO ---------------- */
const descSeg = t => { const m = String(t || "").match(/\d+/); return m ? Number(m[0]) * 60 : 90; };
const exKey = n => n.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
function ultimaVez(ex, antesDe) {
  const regs = S.series.filter(s => s.exercicio === ex && s.data < antesDe);
  if (!regs.length) return null;
  const d = regs.map(s => s.data).sort().pop();
  return regs.filter(s => s.data === d).sort((a, b) => a.serie - b.serie);
}
function telaTreino() {
  const d = today(), w = dow(d);
  const sel = S.treinoSel || TREINO_DIA[w];
  const chips = Object.keys(TREINOS).map(t => `<button class="chip ${t === sel ? "on" : ""}" data-a="treinoSel" data-v="${t}">${t}</button>`).join("");
  if (!sel) return `${topo(DIAS[w], "Treino")}<div class="chips">${chips}</div>
    <section class="card"><b>Hoje não tem musculação.</b><p class="muted">${CORRIDA_DIA[w] ? `Dia de ${CORRIDA_NOME[CORRIDA_DIA[w]].toLowerCase()} — veja a aba Corrida.` : "Dia de descanso: recuperar também faz crescer."}</p>
    <p class="muted small">Se quiser treinar mesmo assim, escolha um treino acima.</p></section>`;
  const lista = TREINOS[sel];
  const hoje = S.series.filter(s => s.data === d && s.treino === sel);
  const feitos = lista.filter(e => hoje.filter(s => s.exercicio === e.nome).length >= e.series).length;
  const cards = lista.map((e, i) => {
    const ult = ultimaVez(e.nome, d), k = exKey(e.nome);
    const hojeEx = hoje.filter(s => s.exercicio === e.nome).sort((a, b) => a.serie - b.serie);
    const sugest = hojeEx.length ? hojeEx[hojeEx.length - 1].carga : ult ? Math.max(...ult.map(s => s.carga || 0)) : "";
    const rows = Array.from({ length: e.series }, (_, j) => {
      const n = j + 1, reg = hoje.find(s => s.exercicio === e.nome && s.serie === n);
      const prev = ult?.find(s => s.serie === n);
      return `<div class="set ${reg ? "done" : ""}"><span class="sn">${n}</span>
        <input id="c-${k}-${n}" inputmode="decimal" aria-label="Carga série ${n} (kg)" placeholder="${prev ? nf(prev.carga, prev.carga % 1 ? 1 : 0) : "kg"}" value="${reg ? nf(reg.carga, reg.carga % 1 ? 1 : 0) : (sugest !== "" ? nf(sugest, sugest % 1 ? 1 : 0) : "")}" ${reg ? 'data-fresh="1"' : ""}>
        <input id="r-${k}-${n}" inputmode="numeric" aria-label="Repetições série ${n}" placeholder="${prev ? prev.reps : "reps"}" value="${reg ? reg.reps : ""}" ${reg ? 'data-fresh="1"' : ""}>
        <button class="ok ${reg ? "on" : ""}" data-a="serie" data-v="${i}" data-n="${n}" aria-label="${reg ? "Desmarcar" : "Concluir"} série ${n}">${icon.check}</button></div>`;
    }).join("");
    return `<article class="card ex"><div class="between"><div><div class="lbl">${e.series} séries · ${esc(e.reps)} reps · descanso ${esc(e.descanso)}</div><div class="nm">${esc(e.nome)}</div></div>
      <a class="vid" href="${e.video}" target="_blank" rel="noopener">${icon.play} Vídeo</a></div>
      <p class="muted small">${ult ? `Última vez (${dataBR(ult[0].data)}): ${ult.map(s => `${nf(s.carga, s.carga % 1 ? 1 : 0)} kg × ${s.reps}`).join(", ")}` : "Primeira vez: escolha uma carga que deixe 2–3 repetições sobrando."}</p>
      <p class="muted small">${esc(e.dica)}</p>
      <div class="sets"><div class="set head"><span>Série</span><span>Carga (kg)</span><span>Reps</span><span></span></div>${rows}</div></article>`;
  }).join("");
  return `${topo(`${DIAS[w]} · ${feitos} de ${lista.length} exercícios feitos`, sel)}<div class="chips">${chips}</div>
  <div class="bar"><i style="width:${feitos / lista.length * 100}%"></i></div>
  ${CORRIDA_DIA[w] === "seg" && sel === TREINO_DIA[w] ? `<p class="note">Hoje tem corrida leve depois da musculação (aba Corrida).</p>` : ""}
  <p class="muted small">Termine cada série com 1–2 repetições sobrando. Bateu o topo das repetições em todas as séries? Suba a carga na próxima.</p>${cards}`;
}
function barraDescanso() {
  if (!S.descanso) return "";
  const rest = Math.max(0, Math.ceil((S.descanso.fim - Date.now()) / 1000));
  return `<div class="rest ${rest === 0 ? "end" : ""}"><span>${rest === 0 ? "Descanso acabou — próxima série!" : "Descanso"}</span><b>${Math.floor(rest / 60)}:${pad(rest % 60)}</b>
  <button data-a="desc" data-v="30">+30 s</button><button data-a="desc" data-v="0">${rest === 0 ? "Fechar" : "Pular"}</button></div>`;
}

/* ---------------- CORRIDA ---------------- */
function telaCorrida() {
  const d = today(), w = dow(d), sem = semanaCorrida(d), P = PLANO_CORRIDA[sem];
  const tipo = tipoCorrida();
  const ses = P[tipo], C = S.corrida;
  let timer = "";
  const total = ses.blocos.reduce((a, b) => a + b[1], 0);
  if (C && C.tipo === tipo) {
    const el = C.rodando ? C.acum + (Date.now() - C.ini) / 1000 : C.acum;
    let t = el, i = 0; while (i < ses.blocos.length && t >= ses.blocos[i][1]) { t -= ses.blocos[i][1]; i++; }
    const fim = i >= ses.blocos.length;
    const b = fim ? null : ses.blocos[i], rest = fim ? 0 : Math.ceil(b[1] - t);
    timer = `<section class="card timer"><div class="muted">${fim ? "Sessão concluída!" : `Bloco ${i + 1} de ${ses.blocos.length}`}</div>
      <div class="phase">${fim ? "MUITO BEM" : esc(b[0]).toUpperCase()}</div><div class="clock">${Math.floor(rest / 60)}:${pad(rest % 60)}</div>
      <div class="muted small">${!fim && ses.blocos[i + 1] ? `depois: ${esc(ses.blocos[i + 1][0].toLowerCase())}` : `tempo total ${Math.round(el / 60)} min`}</div>
      <div class="bar"><i style="width:${Math.min(100, el / total * 100)}%"></i></div>
      <div class="btns">${fim ? `<button class="btn" data-a="corrFim">Registrar</button>` : `<button class="btn ghost" data-a="corrPausa">${C.rodando ? "Pausar" : "Continuar"}</button><button class="btn" data-a="corrFim">Finalizar</button>`}</div></section>`;
  } else {
    timer = `<section class="card"><button class="btn" data-a="corrIni">${icon.play} Iniciar cronômetro guiado (${Math.round(total / 60)} min)</button>
      <p class="muted small mt">O cronômetro avisa com som cada troca de bloco. Deixe a tela ligada.</p></section>`;
  }
  const hist = [...S.corridas].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
  const chips = ["seg", "qua", "sab"].map(t => `<button class="chip ${t === tipo ? "on" : ""}" data-a="corrSel" data-v="${t}">${{ seg: "Seg · leve", qua: "Qua · intervalado", sab: "Sáb · longa" }[t]}</button>`).join("");
  const sug = S.corridaReg || {};
  return `${topo(`Plano de corrida · semana ${sem + 1} de 8`, CORRIDA_NOME[tipo].replace(" (depois da musculação)", ""))}
  <div class="chips">${chips}</div><p class="lead">${esc(ses.texto)}</p>${P.obs ? `<p class="muted small">${esc(P.obs)}</p>` : ""}
  ${timer}
  <section class="card"><h3>Registrar corrida</h3>
  <div class="grid3"><label>Distância (km)<input id="cr-km" inputmode="decimal" value="${esc(sug.km ?? "")}"></label><label>Tempo (min)<input id="cr-min" inputmode="numeric" value="${esc(sug.min ?? "")}"></label>
  <label>Data<input id="cr-data" type="date" value="${today()}"></label></div>
  <div class="muted small mt">Esforço (1 a 10)</div><div class="effort">${[3, 4, 5, 6, 7, 8, 9].map(n => `<button class="${(S.esforco || 5) === n ? "on" : ""}" data-a="esforco" data-v="${n}">${n}</button>`).join("")}</div>
  <p class="muted small">Leve = consegue conversar (5–6). Tiros fortes = 8.</p>
  <button class="btn" data-a="salvarCorrida">Salvar corrida</button></section>
  ${hist.length ? `<h2 class="sec">Últimas corridas</h2>${hist.map(c => `<div class="row-item"><div><b>${dataBR(c.data)}</b> · ${esc(CORRIDA_NOME[c.tipo]?.split(" (")[0] || c.tipo)}<div class="muted small">${c.km ? nf(c.km, 1) + " km · " : ""}${c.min} min${c.km ? ` · ${ritmo(c.min, c.km)}/km` : ""} · esforço ${c.esforco}</div></div><button class="round sm" data-a="delCorrida" data-v="${c.id}" aria-label="Apagar">${icon.trash}</button></div>`).join("")}` : ""}`;
}
function tipoCorrida() { const w = dow(today()); return S.corridaSel || CORRIDA_DIA[w] || ["seg", "qua", "sab"].find(t => ({ seg: 0, qua: 2, sab: 5 }[t] > w)) || "seg"; }
const ritmo = (min, km) => { const s = Math.round(min * 60 / km); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

/* ---------------- CORPO ---------------- */
function grafico(pontos, proj) {
  if (pontos.length < 2 && !proj) return `<p class="muted small">O gráfico aparece a partir da 2ª pesagem.</p>`;
  const W = 330, H = 120, xs = pontos.map(p => p.x), ys = pontos.map(p => p.y).concat(proj ? [proj.y] : []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs.concat(proj ? [proj.x] : [])) || x0 + 1;
  const y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5;
  const X = x => 10 + (x - x0) / Math.max(1, x1 - x0) * (W - 20), Y = y => H - 12 - (y - y0) / (y1 - y0) * (H - 28);
  const line = pontos.map(p => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" "), last = pontos[pontos.length - 1];
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Gráfico do peso">
    <line x1="0" y1="${H - 4}" x2="${W}" y2="${H - 4}" stroke="#2A2D34"/>
    <polyline points="${line}" fill="none" stroke="#D4FF3A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${proj ? `<polyline points="${X(last.x)},${Y(last.y)} ${X(proj.x)},${Y(proj.y)}" fill="none" stroke="#D4FF3A" stroke-width="2" stroke-dasharray="5 5" opacity=".6"/><text x="${W - 4}" y="12" fill="#9BA1AC" font-size="11" text-anchor="end">6 meses ≈ ${nf(proj.y, 1)} kg</text>` : ""}
    ${pontos.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.5" fill="#D4FF3A"/>`).join("")}</svg>`;
}
function pontosPeso() {
  const ini = S.perfil.inicio || today();
  const m = new Map([[0, { x: 0, y: num(S.perfil.peso), data: ini }]]);
  [...S.corpo].filter(c => c.peso).sort((a, b) => a.data.localeCompare(b.data)).forEach(c => { const x = Math.max(0, daysBetween(ini, c.data)); m.set(x, { x, y: c.peso, data: c.data }); });
  return [...m.values()].sort((a, b) => a.x - b.x);
}
function telaCorpo() {
  const lista = [...S.corpo].sort((a, b) => b.data.localeCompare(a.data));
  return `${topo("Pese 1 vez por semana, em jejum", "Corpo")}
  <section class="card"><h3>Novo registro</h3><div class="grid3"><label>Peso (kg)<input id="co-peso" inputmode="decimal"></label><label>Cintura (cm)<input id="co-cint" inputmode="decimal"></label><label>Data<input id="co-data" type="date" value="${today()}"></label></div>
  <p class="muted small">Cintura na altura do umbigo. Se o peso sobe e a cintura quase não muda, o ganho é de músculo.</p>
  <button class="btn" data-a="salvarCorpo">Salvar</button></section>
  <section class="card"><div class="between"><span class="muted">Peso</span><span class="muted small">início ${nf(S.perfil.peso, 1)} kg</span></div>${grafico(pontosPeso())}</section>
  ${lista.map(c => `<div class="row-item"><div><b>${dataBR(c.data)}</b><div class="muted small">${c.peso ? nf(c.peso, 1) + " kg" : ""}${c.cintura ? ` · cintura ${nf(c.cintura, 1)} cm` : ""}</div></div><button class="round sm" data-a="delCorpo" data-v="${c.id}" aria-label="Apagar">${icon.trash}</button></div>`).join("")}`;
}

/* ---------------- RESULTADOS ---------------- */
function resultados() {
  const P = S.perfil, hoje = today();
  const comidas = S.refeicoes.filter(r => r.pct != null);
  const passados = comidas.filter(r => r.data < hoje);
  const dias = new Set(passados.map(r => r.data)).size;
  const mediaK = dias ? passados.reduce((a, r) => a + r.kcal, 0) / dias : 0;
  const mediaP = dias ? passados.reduce((a, r) => a + r.prot, 0) / dias : 0;
  const pct100 = comidas.length ? comidas.filter(r => r.pct === 1).length / comidas.length : 0;
  const maint = P.maint + 3 * REFORCO_KCAL / 7;
  const metaMedia = P.metaKcal + 3 * REFORCO_KCAL / 7;
  const sup = dias ? mediaK - maint : 0, mes = sup * 30 / 7700;
  const pts = pontosPeso(), ini = pts[0].y, atual = pts[pts.length - 1].y;
  const span = pts[pts.length - 1].x - pts[0].x;
  const real = span >= 14 ? (atual - ini) / (span / 30) : null;
  const ritmoUso = real != null && span >= 21 ? real : mes;
  let msg;
  if (!dias) msg = "Registre suas refeições na aba Hoje. A projeção começa a partir de amanhã (conta só dias completos).";
  else if (mediaP < P.metaProt * 0.9) msg = "Proteína abaixo da meta: prefira opções com mais proteína (J7, J1, A3) ou use whey no lanche.";
  else if (P.objetivo === "ganho" && ritmoUso > 1.1) msg = "Ganhando rápido demais: risco de acumular gordura. Tire ~150 kcal por dia.";
  else if (P.objetivo === "ganho" && ritmoUso < 0.4) msg = "Abaixo do ritmo ideal: complete todas as refeições ou some ~150 kcal (1 banana ou 1 pão).";
  else msg = "No ritmo certo: continue assim!";
  // cargas
  const porEx = {};
  S.series.forEach(s => { (porEx[s.exercicio] = porEx[s.exercicio] || {})[s.data] = Math.max((porEx[s.exercicio] || {})[s.data] || 0, s.carga || 0); });
  const cargas = Object.entries(porEx).map(([ex, m]) => { const ds = Object.keys(m).sort(); return { ex, de: m[ds[0]], para: m[ds[ds.length - 1]], ganho: (m[ds[ds.length - 1]] - m[ds[0]]) / (m[ds[0]] || 1) }; })
    .filter(c => c.para > c.de).sort((a, b) => b.ganho - a.ganho).slice(0, 4);
  const maisLonga = S.corridas.reduce((a, c) => Math.max(a, c.min || 0), 0), kmTot = S.corridas.reduce((a, c) => a + (c.km || 0), 0);
  return { dias, mediaK, mediaP, pct100, sup, mes, ini, atual, real, ritmoUso, msg, cargas, maisLonga, kmTot, metaMedia, pts, n: comidas.length };
}
function telaResultados() {
  const R = resultados(), P = S.perfil;
  const p6 = R.atual + R.ritmoUso * 6, p3 = R.atual + R.ritmoUso * 3;
  const ok = R.msg.startsWith("No ritmo");
  const last = R.pts[R.pts.length - 1];
  return `${topo(`${R.dias} dia(s) completo(s) registrados`, "Resultados")}
  <div class="banner ${ok ? "good" : ""}">${esc(R.msg)}</div>
  <section class="card"><div class="between"><span class="muted">Peso</span><span class="muted small">início ${nf(R.ini, 1)} kg</span></div>
  <div class="big">${nf(R.atual, 1)} kg <small class="${R.atual >= R.ini ? "up" : ""}">${R.atual >= R.ini ? "+" : ""}${nf(R.atual - R.ini, 1)}</small></div>
  ${grafico(R.pts, R.dias || R.real != null ? { x: last.x + 180, y: p6 } : null)}</section>
  <div class="grid2">
  <div class="stat"><span>Média de calorias</span><b>${R.dias ? nf(R.mediaK) : "—"}</b><em>meta ${nf(R.metaMedia)}</em></div>
  <div class="stat"><span>Média de proteína</span><b>${R.dias ? nf(R.mediaP) + " g" : "—"}</b><em>meta ${P.metaProt} g</em></div>
  <div class="stat"><span>Refeições 100%</span><b>${R.n ? nf(R.pct100 * 100) + "%" : "—"}</b><em>${R.n} registradas</em></div>
  <div class="stat"><span>Ganho previsto/mês</span><b>${R.dias || R.real != null ? (R.ritmoUso >= 0 ? "+" : "") + nf(R.ritmoUso, 1) + " kg" : "—"}</b><em>${R.real != null && R.dias ? `balança: ${nf(R.real, 1)} kg/mês` : "pela dieta registrada"}</em></div>
  <div class="stat"><span>Em 3 meses</span><b>${R.dias || R.real != null ? nf(p3, 1) + " kg" : "—"}</b><em>se continuar assim</em></div>
  <div class="stat"><span>Em 6 meses</span><b>${R.dias || R.real != null ? nf(p6, 1) + " kg" : "—"}</b><em>se continuar assim</em></div></div>
  <section class="card"><h3>Cargas que mais subiram</h3>${R.cargas.length ? R.cargas.map(c => `<div class="between line"><span>${esc(c.ex.split(" (")[0])}</span><span><span class="muted">${nf(c.de, 1)} →</span> <b>${nf(c.para, 1)} kg</b></span></div>`).join("") : `<p class="muted small">Aparece depois de 2 treinos do mesmo exercício.</p>`}
  <div class="between line"><span>Corrida mais longa</span><b>${R.maisLonga ? R.maisLonga + " min" : "—"}</b></div>
  <div class="between line"><span>Total corrido</span><b>${nf(R.kmTot, 1)} km</b></div></section>
  <p class="muted small">Estimativa: ~7.700 kcal a mais ≈ 1 kg. Depois de 3 semanas de pesagens, a projeção passa a usar o ritmo real da balança.</p>`;
}

/* ---------------- MAIS ---------------- */
function telaMais() {
  if (S.mais === "perfil") return `${topo("Ajustes", "Perfil e metas")}<button class="link" data-a="voltarMais">‹ Voltar</button>${telaPerfil(false)}`;
  if (S.mais === "receitas") return `${topo("23 receitas", "Receitas")}<button class="link" data-a="voltarMais">‹ Voltar</button>${RECEITAS.map(r =>
    `<details class="card rec" ${S.recAberta === r.nome ? "open" : ""}><summary><b>${esc(r.nome)}</b><span class="muted small">${esc(r.usada)}</span></summary>
    <h4>Ingredientes</h4><p>${esc(r.ingredientes)}</p><h4>Modo de preparo</h4><p class="pre">${esc(r.preparo)}</p><h4>Dica</h4><p>${esc(r.dica)}</p></details>`).join("")}`;
  const P = S.perfil;
  return `${topo(esc(S.user.email), esc(P.nome || "Perfil"))}<button class="link" data-a="fecharMais">‹ Voltar</button>
  <section class="card"><div class="between line"><span>Meta de calorias</span><b>${nf(P.metaKcal)} kcal</b></div><div class="between line"><span>Dias de corrida</span><b>+${REFORCO_KCAL} kcal</b></div>
  <div class="between line"><span>Proteína</span><b>${P.metaProt} g</b></div><div class="between line"><span>Manutenção estimada</span><b>${nf(P.maint)} kcal</b></div></section>
  <button class="menu" data-a="maisV" data-v="perfil">Editar perfil e metas</button>
  <button class="menu" data-a="maisV" data-v="receitas">Receitas</button>
  <button class="menu" data-a="exportar">Exportar meus registros (planilha CSV)</button>
  <button class="menu danger" data-a="sair">Sair da conta</button>
  <p class="muted small">Seus registros ficam salvos no celular e sobem para a nuvem quando houver internet. Instale pelo Safari: Compartilhar › Adicionar à Tela de Início.</p>
  <p class="muted small">Blindão v1.0</p>`;
}

/* ---------------- ações ---------------- */
const authErro = e => ({ "auth/invalid-credential": "E-mail ou senha incorretos.", "auth/wrong-password": "E-mail ou senha incorretos.", "auth/user-not-found": "E-mail ou senha incorretos.",
  "auth/email-already-in-use": "Esse e-mail já tem conta. Use Entrar.", "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.", "auth/invalid-email": "E-mail inválido.",
  "auth/network-request-failed": "Sem internet. O primeiro acesso precisa de conexão.", "auth/too-many-requests": "Muitas tentativas. Espere alguns minutos." }[e?.code] || "Não deu certo: " + (e?.message || e));
const val = id => (document.getElementById(id)?.value ?? "").trim();
let audio;
function bip(alto) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = alto ? 1046 : 784; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(0.25, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35);
    o.start(); o.stop(audio.currentTime + 0.36);
  } catch {}
}
let wake;
async function telaLigada(on) { try { if (on && "wakeLock" in navigator) wake = await navigator.wakeLock.request("screen"); else if (!on && wake) { await wake.release(); wake = null; } } catch {} }
function csv(nome, linhas) {
  const t = linhas.map(l => l.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
  return `### ${nome}\n${t}\n`;
}

const A = {
  async entrar() { S.msg = ""; try { await S.store.signIn(val("l-email"), val("l-senha")); } catch (e) { S.msg = authErro(e); render(); } },
  async criar() { S.msg = ""; try { await S.store.signUp(val("l-email"), val("l-senha")); } catch (e) { S.msg = authErro(e); render(); } },
  async esqueci() { const e = val("l-email"); if (!e) { S.msg = "Digite seu e-mail acima e toque de novo."; return render(); }
    try { await S.store.resetPw(e); S.msg = "Enviamos um e-mail para redefinir a senha."; } catch (er) { S.msg = authErro(er); } render(); },
  async sair() { if (confirm("Sair da conta? Seus dados continuam salvos na nuvem.")) { S.mais = null; await S.store.signOut(); } },
  async salvarPerfil() {
    const p = { nome: val("p-nome"), sexo: val("p-sexo"), idade: num(val("p-idade")), altura: num(val("p-altura")), peso: num(val("p-peso")),
      objetivo: val("p-obj"), inicio: val("p-inicio") || today(), metaManual: document.getElementById("p-manual")?.checked || false,
      metaKcal: num(val("p-mkcal")), metaProt: num(val("p-mprot")) };
    if (!p.idade || !p.altura || !p.peso || p.altura < 100 || p.peso < 30) { S.msg = "Preencha idade, altura (em cm) e peso (em kg)."; return render(); }
    S.msg = ""; const c = calcularPerfil(p);
    S.perfil = c; S.store.saveProfile(S.user.uid, c); S.mais = S.mais ? null : S.mais; render();
  },
  tab(v) { S.view = v; S.mais = null; S.aberto = null; window.scrollTo(0, 0); render(); },
  mais() { S.mais = S.mais ? null : "menu"; window.scrollTo(0, 0); render(); },
  maisV(v) { S.mais = v; window.scrollTo(0, 0); render(); }, voltarMais() { S.mais = "menu"; render(); }, fecharMais() { S.mais = null; render(); },
  receita(v) { S.mais = "receitas"; S.recAberta = v; window.scrollTo(0, 0); render(); },
  dia(v) { const n = addDays(S.dia, Number(v)); if (n <= today()) { S.dia = n; S.aberto = null; render(); } },
  abrir(v) { S.aberto = S.aberto === v ? null : v; S.trocando = null; render(); },
  troca(v) { S.trocando = v; render(); }, cancelTroca() { S.trocando = null; render(); },
  trocar(slot, el) {
    const code = el.dataset.c, r = regRef(S.dia, slot), id = `${S.dia}_${slot}`;
    if (r && r.pct != null) { const o = opcao(code, S.perfil.fator); S.store.put(S.user.uid, "refeicoes", id, { ...r, code, kcal: Math.round(o.kcal * r.pct), prot: Math.round(o.prot * r.pct) }); }
    else S.store.put(S.user.uid, "refeicoes", id, { data: S.dia, slot, code, pct: null, kcal: 0, prot: 0 });
    S.trocando = null; render();
  },
  comi(slot, el) {
    const code = el.dataset.c, pct = Number(el.dataset.p), o = opcao(code, S.perfil.fator);
    S.store.put(S.user.uid, "refeicoes", `${S.dia}_${slot}`, { data: S.dia, slot, code, pct, kcal: Math.round(o.kcal * pct), prot: Math.round(o.prot * pct), ts: Date.now() });
    const prox = slotsDoDia(S.dia).map(s => s.slot).find(s => s !== slot && !(regRef(S.dia, s)?.pct != null));
    S.aberto = prox || null; render();
  },
  desfazer(slot) { const r = regRef(S.dia, slot); S.store.put(S.user.uid, "refeicoes", `${S.dia}_${slot}`, { data: S.dia, slot, code: r?.code, pct: null, kcal: 0, prot: 0 }); render(); },
  treinoSel(v) { S.treinoSel = v; render(); },
  serie(i, el) {
    const sel = S.treinoSel || TREINO_DIA[dow(today())], e = TREINOS[sel][Number(i)], n = Number(el.dataset.n), k = exKey(e.nome), d = today();
    const id = `${d}_${k}_${n}`, reg = S.series.find(s => s.id === id);
    if (reg) { S.store.del(S.user.uid, "series", id); return render(); }
    const carga = num(val(`c-${k}-${n}`)) ?? num(document.getElementById(`c-${k}-${n}`)?.placeholder);
    const reps = num(val(`r-${k}-${n}`)) ?? num(document.getElementById(`r-${k}-${n}`)?.placeholder);
    if (carga == null || reps == null) { alert("Preencha a carga e as repetições da série."); return; }
    S.store.put(S.user.uid, "series", id, { data: d, treino: sel, exercicio: e.nome, serie: n, carga, reps, ts: Date.now() });
    S.descanso = { fim: Date.now() + descSeg(e.descanso) * 1000, avisou: false }; bip(false); render();
  },
  desc(v) { if (Number(v) === 0) S.descanso = null; else S.descanso.fim += 30000; render(); },
  corrSel(v) { S.corridaSel = v; render(); },
  corrIni() { const t = tipoCorrida(); S.corridaSel = t; S.corrida = { tipo: t, ini: Date.now(), acum: 0, rodando: true, bloco: 0 }; bip(true); telaLigada(true); render(); },
  corrPausa() { const C = S.corrida; if (C.rodando) { C.acum += (Date.now() - C.ini) / 1000; C.rodando = false; telaLigada(false); } else { C.ini = Date.now(); C.rodando = true; telaLigada(true); } render(); },
  corrFim() { const C = S.corrida; const el = C.rodando ? C.acum + (Date.now() - C.ini) / 1000 : C.acum; S.corridaReg = { min: Math.max(1, Math.round(el / 60)) }; S.corrida = null; telaLigada(false); render(); setTimeout(() => document.getElementById("cr-km")?.focus(), 100); },
  esforco(v) { S.esforco = Number(v); render(); },
  salvarCorrida() {
    const km = num(val("cr-km")), min = num(val("cr-min")), data = val("cr-data") || today();
    if (!min) { alert("Informe pelo menos o tempo em minutos."); return; }
    const tipo = tipoCorrida();
    S.store.put(S.user.uid, "corridas", `${data}_${tipo}`, { data, tipo, km, min, esforco: S.esforco || 5, ts: Date.now() });
    S.corridaReg = null; ["cr-km", "cr-min"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; }); render();
  },
  delCorrida(v) { if (confirm("Apagar esta corrida?")) S.store.del(S.user.uid, "corridas", v); },
  salvarCorpo() {
    const peso = num(val("co-peso")), cintura = num(val("co-cint")), data = val("co-data") || today();
    if (!peso && !cintura) { alert("Informe o peso ou a cintura."); return; }
    S.store.put(S.user.uid, "corpo", data, { data, peso, cintura, ts: Date.now() });
    ["co-peso", "co-cint"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; }); render();
  },
  delCorpo(v) { if (confirm("Apagar este registro?")) S.store.del(S.user.uid, "corpo", v); },
  exportar() {
    let t = csv("Refeições", [["data", "refeição", "opção", "quanto comi", "kcal", "proteína"], ...S.refeicoes.filter(r => r.pct != null).sort((a, b) => a.id.localeCompare(b.id)).map(r => [r.data, SLOTS[r.slot], `${r.code} ${OPC[r.code]?.nome || ""}`, `${r.pct * 100}%`, r.kcal, r.prot])]);
    t += csv("Séries", [["data", "treino", "exercício", "série", "carga (kg)", "reps"], ...S.series.sort((a, b) => a.id.localeCompare(b.id)).map(s => [s.data, s.treino, s.exercicio, s.serie, String(s.carga).replace(".", ","), s.reps])]);
    t += csv("Corridas", [["data", "tipo", "km", "min", "esforço"], ...S.corridas.map(c => [c.data, CORRIDA_NOME[c.tipo], String(c.km ?? "").replace(".", ","), c.min, c.esforco])]);
    t += csv("Corpo", [["data", "peso", "cintura"], ...S.corpo.map(c => [c.data, String(c.peso ?? "").replace(".", ","), String(c.cintura ?? "").replace(".", ",")])]);
    const blob = new Blob(["﻿" + t], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `blindao-${today()}.csv`; document.body.appendChild(a); a.click(); a.remove();
  }
};

document.addEventListener("click", e => {
  const b = e.target.closest("[data-a]"); if (!b) return;
  const f = A[b.dataset.a]; if (f) { e.preventDefault(); f.call(A, b.dataset.v, b); }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id?.startsWith("l-")) A.entrar(); });
window.addEventListener("online", render); window.addEventListener("offline", render);

// relógio para descanso e corrida
setInterval(() => {
  let mudou = false;
  if (S.descanso) { const r = S.descanso.fim - Date.now(); if (r <= 0 && !S.descanso.avisou) { S.descanso.avisou = true; bip(true); setTimeout(() => bip(true), 400); } mudou = true; }
  if (S.corrida?.rodando) {
    const P = PLANO_CORRIDA[semanaCorrida(today())][S.corrida.tipo], el = S.corrida.acum + (Date.now() - S.corrida.ini) / 1000;
    let t = el, i = 0; while (i < P.blocos.length && t >= P.blocos[i][1]) { t -= P.blocos[i][1]; i++; }
    if (i !== S.corrida.bloco) { S.corrida.bloco = i; bip(true); setTimeout(() => bip(i >= P.blocos.length), 300); if (i >= P.blocos.length) { S.corrida.acum = el; S.corrida.rodando = false; telaLigada(false); } }
    mudou = true;
  }
  if (mudou && !document.activeElement?.matches?.("input")) render();
  else if (mudou) { const rb = document.querySelector(".rest b"); if (rb && S.descanso) { const r = Math.max(0, Math.ceil((S.descanso.fim - Date.now()) / 1000)); rb.textContent = `${Math.floor(r / 60)}:${pad(r % 60)}`; } }
}, 1000);

/* ---------------- início ---------------- */
async function iniciar() {
  const demo = new URLSearchParams(location.search).has("demo");
  try { S.store = (await import(demo ? "./store-local.js" : "./store-firebase.js")).store; }
  catch (e) { $("#app").innerHTML = `<div class="center"><div class="logo">Blindão</div><p class="msg">Não consegui carregar. Abra o app uma vez com internet para ele ser instalado no celular.</p></div>`; return; }
  render();
  S.store.onAuth(u => {
    S.unsub.forEach(f => { try { f(); } catch {} }); S.unsub = [];
    S.user = u; S.perfil = null; S.perfilOk = false; S.refeicoes = []; S.series = []; S.corridas = []; S.corpo = [];
    if (u) {
      S.unsub.push(S.store.watchProfile(u.uid, (p, pend) => { S.perfil = p ? calcularPerfil(p) : null; S.perfilOk = true; S.pending.perfil = pend; render(); }));
      for (const c of ["refeicoes", "series", "corridas", "corpo"]) S.unsub.push(S.store.watchCol(u.uid, c, (docs, pend) => { S[c] = docs; S.pending[c] = pend; render(); }));
    }
    render();
  });
}
iniciar();
if ("serviceWorker" in navigator && !new URLSearchParams(location.search).has("nosw")) navigator.serviceWorker.register("./sw.js").catch(() => {});
