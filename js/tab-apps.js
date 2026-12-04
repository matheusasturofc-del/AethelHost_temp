// Aba Apps: "packs" que deixam o servidor pronto para um estilo de jogo (.SMP Raiz ou Modificado; .GG em breve).
// Sem pack, a aba mostra a escolha. Com um pack ativo, ela vira o painel daquele pack (e o botão do menu ganha o nome dele).
// Usa as variáveis do painel: $, base, server.

let apState = null;
let apEditing = false;  // true: mostra a escolha mesmo com um pack ativo ("Trocar pack")
let apPick = { pack: "smp", mode: "modified", features: null };

const AP_PACKS = [
  { id: "smp", label: ".SMP", tag: "Sobrevivência com amigos", desc: "Para servidores SMP: escolha entre o Minecraft raiz ou o estilo Donut SMP, com tudo pronto.",
    points: ["Raiz ou Modificado", "Teleporte, casas e cargos", "Proteção de terreno e túmulos", "Painel próprio para administrar"] },
  { id: "gg", label: ".GG", tag: "Servidores grandes", desc: "Para servidores grandes, tipo Hypixel: lobby, minigames e rede de servidores.",
    points: ["Lobby e minigames", "Vários servidores juntos", "Feito para muitos jogadores"], soon: true },
];
const AP_MODES = [
  { id: "unmodified", label: "Raiz", sub: "Unmodified", desc: "Minecraft puro, como o jogo é. Para quem quer a sobrevivência de verdade.",
    yes: ["Mundo e regras do jogo original", "Atalhos para as regras da sobrevivência"], no: ["Sem /rtp, /tpa, /home, /spawn…"] },
  { id: "modified", label: "Modificado", sub: "Modified", desc: "Como o Donut SMP: tudo que um SMP grande tem, já instalado e configurado.",
    yes: ["/rtp, /tpa, /home, /spawn, /warp, /back", "Cargos, proteção de terreno e túmulos", "Lista de jogadores, chat de voz e mundo pré-gerado"], no: [] },
];
const AP_FEATURES = {
  teleport: { label: "Teleporte e casas", plugin: "HuskHomes", color: "#4ade80", letter: "T",
    desc: "Teleporte aleatório, pedidos de teleporte entre amigos, casas, spawn, warps e voltar ao último lugar.",
    cmds: ["/rtp", "/tpa <nick>", "/tpaccept", "/tpdeny", "/sethome", "/home", "/back", "/spawn", "/warp <nome>"],
    admin: ["No jogo, com OP: /setspawn no lugar do spawn e /setwarp <nome> para criar warps."] },
  ranks: { label: "Cargos e permissões", plugin: "LuckPerms", color: "#38bdf8", letter: "C",
    desc: "Crie cargos (VIP, Moderador, Admin) e decida o que cada um pode fazer, num editor no navegador.",
    cmds: [], admin: ["O editor abre um link no Console: é só abrir, arrumar e clicar em Salvar."] },
  claims: { label: "Proteção de terreno", plugin: "GriefPrevention", color: "#fbbf24", letter: "P",
    desc: "Cada jogador protege a própria base com uma pá de ouro: ninguém quebra nem rouba sem permissão.",
    cmds: ["Pá de ouro: marcar o terreno", "/trust <nick>", "/untrust <nick>", "/abandonclaim", "/claimslist"],
    admin: ["Jogadores ganham blocos de proteção jogando. Dê blocos extras com o botão abaixo."] },
  graves: { label: "Túmulos", plugin: "AxGraves", modsPlugin: "Universal Graves", color: "#a78bfa", letter: "G",
    desc: "Quem morre deixa os itens num túmulo no lugar da morte, em vez de espalhados no chão.",
    cmds: ["Volte ao lugar da morte e abra o túmulo"], admin: [] },
  tab: { label: "Lista de jogadores (TAB)", plugin: "TAB", color: "#f472b6", letter: "L",
    desc: "Deixa a lista do Tab bonita: cabeçalho, rodapé, ping e o cargo de cada jogador.",
    cmds: [], admin: ["Personalize em Arquivos → plugins/TAB/config.yml e use Recarregar."] },
  voice: { label: "Chat de voz", plugin: "Simple Voice Chat", color: "#fb923c", letter: "V",
    desc: "Os jogadores conversam por voz por proximidade, dentro do jogo.",
    cmds: ["Cada jogador instala o mod Simple Voice Chat", "Tecla V: configurações"],
    admin: ["Precisa da porta UDP 24454 liberada (na VPS ou no roteador). Não funciona pelo endereço do playit.gg."] },
  pregen: { label: "Mundo pré-gerado", plugin: "Chunky", color: "#94a3b8", letter: "M",
    desc: "Gera o mapa antes: o /rtp fica rápido e o servidor não trava quando alguém explora.",
    cmds: [], admin: ["Pode levar de minutos a horas. O servidor continua aberto enquanto gera."] },
};
// A 1.21.11 trocou os nomes das regras do jogo (keepInventory -> keep_inventory).
function apRule(oldName, newName) {
  const [a, b, c] = String(server.version).split(".").map((n) => parseInt(n, 10) || 0);
  return a >= 26 || (a === 1 && (b > 21 || (b === 21 && c >= 11))) ? newName : oldName;
}
const apPluginName = (f) => (f.modsPlugin && ["fabric", "quilt"].includes(server.software) ? f.modsPlugin : f.plugin);
const SW_LABEL = { paper: "Paper", purpur: "Purpur", fabric: "Fabric", quilt: "Quilt" };

async function openApps() {
  try {
    apState = await api("GET", `${base}/apps`);
    $("apLoadErr").textContent = "";
  } catch (e) {
    $("apLoadErr").textContent = e.message;
    return;
  }
  if (!apPick.features) apPick.features = apState.features.length ? apState.features.slice() : apState.defaults.slice();
  if (apState.pack) apPick = { pack: apState.pack, mode: apState.mode, features: apState.features.length ? apState.features.slice() : apState.defaults.slice() };
  renderApps();
}

function apSideLabel() {
  const btn = document.querySelector(".side button[data-tab=apps]");
  if (!btn) return;
  const active = server.app && server.app.pack === "smp";
  btn.querySelector("span").textContent = active ? ".SMP" : "Apps";
  btn.querySelector("span").setAttribute("translate", active ? "no" : "yes");
  btn.classList.toggle("app-active", !!active);
}

function renderApps() {
  const active = apState && apState.pack === "smp";
  $("apChooser").hidden = active && !apEditing;
  $("apDash").hidden = !active || apEditing;
  if (active && !apEditing) renderAppsDash(); else renderAppsChooser();
}

// Aplica o pack e volta para o painel dele. Devolve true se deu certo.
async function apApply(pick, msgEl, errEl, btn) {
  msgEl.textContent = errEl.textContent = "";
  const label = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.textContent = "Aplicando…"; }
  try {
    const r = await api("POST", `${base}/apps`, pick);
    apState = r.state;
    server.app = pick.pack === "none" ? null : { pack: pick.pack, mode: pick.mode, features: apState.features };
    apSideLabel();
    const lines = [];
    if (r.installed.length) lines.push("Instalado: " + r.installed.join(", ") + ".");
    if (r.removed.length) lines.push("Removido: " + r.removed.join(", ") + ".");
    lines.push(pick.pack === "none" ? "Pack removido." : r.installed.length || r.removed.length ? "Pronto! Ligue o servidor para usar." : "Pack aplicado. Nada precisou mudar.");
    apEditing = false;
    renderApps();
    const box = pick.pack === "none" ? $("apChooser") : $("apDash");
    box.prepend(h("div", { class: "ok-msg app-flash" }, lines.join(" ")), ...(r.warnings.length ? [h("div", { class: "error app-flash" }, r.warnings.join(" "))] : []));
    return true;
  } catch (e) {
    errEl.textContent = e.message;
    return false;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = label; }
  }
}

// ---------------------------------------------------------------- escolher um pack

function renderAppsChooser() {
  const active = apState.pack === "smp";
  const step = apPick.pack !== "smp" ? 1 : apPick.mode === "modified" ? 3 : 2;
  const steps = h("div", { class: "app-steps" }, ...["Pack", "Estilo", "Recursos"].map((s, i) =>
    h("span", { class: "app-step" + (i + 1 <= step ? " on" : "") }, h("b", {}, String(i + 1)), s)));

  const packs = h("div", { class: "app-packs" }, ...AP_PACKS.map((p) => h("label", { class: "app-pack" + (p.soon ? " soon" : "") + (apPick.pack === p.id ? " picked" : "") },
    h("input", { type: "radio", name: "apPack", value: p.id, checked: apPick.pack === p.id, disabled: !!p.soon, onchange: () => { apPick.pack = p.id; renderApps(); } }),
    p.soon ? h("span", { class: "app-ribbon" }, "Em breve") : null,
    h("div", { class: "app-brand", translate: "no" }, p.label),
    h("div", { class: "app-tag" }, p.tag),
    h("p", { class: "muted small" }, p.desc),
    h("ul", { class: "app-points" }, ...p.points.map((t) => h("li", {}, t))))));

  const parts = [h("div", { class: "card" },
    h("div", { class: "card-head" }, h("h3", { style: "margin:0" }, active ? "Trocar pack" : "Escolha um pack"), steps),
    h("p", { class: "muted small" }, "Um pack deixa o servidor pronto para um estilo de jogo com um clique: o AethelHost instala os plugins certos e esta aba vira o painel para você administrar tudo."),
    packs)];

  if (apPick.pack === "smp") {
    parts.push(h("div", { class: "card", style: "margin-top:16px" }, h("h3", { style: "margin-top:0" }, "Estilo do .SMP"),
      h("div", { class: "app-modes" }, ...AP_MODES.map((m) => h("label", { class: "app-mode" + (apPick.mode === m.id ? " picked" : "") },
        h("input", { type: "radio", name: "apMode", value: m.id, checked: apPick.mode === m.id, onchange: () => { apPick.mode = m.id; renderApps(); } }),
        h("div", { class: "app-mode-title" }, h("b", {}, m.label), h("span", { class: "muted small", translate: "no" }, m.sub)),
        h("p", { class: "muted small" }, m.desc),
        h("ul", { class: "app-points" }, ...m.yes.map((t) => h("li", {}, t)), ...m.no.map((t) => h("li", { class: "no" }, t))))))));
  }

  if (apPick.pack === "smp" && apPick.mode === "modified") {
    const avail = new Set(apState.available);
    const sw = SW_LABEL[apState.software] || apState.software;
    const grid = h("div", { class: "app-feats" }, ...Object.entries(AP_FEATURES).map(([id, f]) => {
      const ok = avail.has(id);
      return h("label", { class: "app-feat" + (ok ? "" : " off") },
        h("input", { type: "checkbox", checked: ok && apPick.features.includes(id), disabled: !ok, onchange: (ev) => {
          apPick.features = ev.target.checked ? [...apPick.features, id] : apPick.features.filter((x) => x !== id);
        } }),
        h("span", { class: "app-ico", style: `background:${f.color}` }, f.letter),
        h("span", { class: "app-feat-body" }, h("b", {}, f.label), h("span", { class: "muted small", translate: "no" }, apPluginName(f)),
          h("span", { class: "muted small" }, ok ? f.desc : `Ainda não disponível em ${sw}.`)));
    }));
    parts.push(h("div", { class: "card", style: "margin-top:16px" }, h("h3", { style: "margin-top:0" }, "O que o pack instala"),
      apState.supported ? null : h("div", { class: "notice" }, "O .SMP Modificado precisa de Paper, Purpur ou Fabric. ",
        h("button", { class: "linkbtn", type: "button", onclick: () => document.querySelector("[data-tab=software]").click() }, "Trocar na aba Software")),
      grid));
  }

  if (apPick.pack === "smp") {
    const err = h("div", { class: "error" });
    const msg = h("div", { class: "ok-msg" });
    const go = h("button", { class: "btn btn-primary needs-offline", type: "button" }, active ? "Aplicar a troca" : "Aplicar pack");
    go.addEventListener("click", () => apApply({ pack: "smp", mode: apPick.mode, features: apPick.features }, msg, err, go));
    parts.push(h("div", { class: "card", style: "margin-top:16px" },
      apState.error ? h("div", { class: "notice" }, "Não consegui ver os plugins agora: " + apState.error) : null,
      h("div", { class: "btn-row" }, go, active ? h("button", { class: "btn", type: "button", onclick: () => { apEditing = false; renderApps(); } }, "Cancelar") : null),
      h("p", { class: "muted small" }, "Desligue o servidor para aplicar. Trocar de pack só mexe nos plugins que o próprio pack instala: o que você instalou continua lá."),
      err, msg));
  }
  $("apChooser").replaceChildren(...parts);
}

// ---------------------------------------------------------------- painel do pack ativo

function renderAppsDash() {
  const modified = apState.mode === "modified";
  const installed = new Set(apState.installed);
  const missing = apState.features.filter((f) => !installed.has(f) && apState.available.includes(f));
  const rt = server.runtime || { state: "offline", players: [] };
  const online = () => server.runtime && server.runtime.state === "online";
  const msg = h("div", { class: "ok-msg" });
  const err = h("div", { class: "error" });

  async function send(commands, done) {
    msg.textContent = err.textContent = "";
    if (!online()) { err.textContent = "Ligue o servidor para usar as ações rápidas."; return; }
    try {
      for (const command of commands) await api("POST", `${base}/command`, { command });
      msg.textContent = done;
    } catch (e) { err.textContent = e.message; }
  }
  const action = (label, commands, done, primary) => h("button", { class: "btn" + (primary ? " btn-primary" : ""), type: "button", onclick: () => send(commands, done) }, label);
  const nickField = (placeholder) => h("input", { type: "text", maxlength: 16, placeholder: placeholder || "Nick do jogador", autocomplete: "off", spellcheck: false });
  const nickOk = (input) => {
    const n = input.value.trim();
    if (/^[A-Za-z0-9_]{3,16}$/.test(n)) return n;
    msg.textContent = "";
    err.textContent = "Digite um nick válido (3 a 16 letras, números ou _).";
    return null;
  };

  // Cabeçalho do pack
  const hero = h("div", { class: "app-hero" + (modified ? " modified" : " raiz") },
    h("div", {},
      h("div", { class: "app-brand big", translate: "no" }, ".SMP"),
      h("div", { class: "app-hero-sub" }, modified ? "Modificado · estilo Donut SMP" : "Raiz · Minecraft puro"),
      h("div", { class: "app-chips" },
        h("span", { class: "app-chip" + (rt.state === "online" ? " ok" : "") }, rt.state === "online" ? `Ligado · ${rt.players.length} jogando` : "Desligado"),
        modified ? h("span", { class: "app-chip" }, `${installed.size} recursos ativos`) : h("span", { class: "app-chip" }, "Sem plugins do pack"),
        h("span", { class: "app-chip", translate: "no" }, `${server.softwareLabel} ${server.version}`))),
    h("div", { class: "app-hero-actions" },
      h("button", { class: "btn", type: "button", onclick: () => { apEditing = true; renderApps(); } }, "Trocar pack"),
      h("button", { class: "btn btn-danger needs-offline", type: "button", onclick: async (ev) => {
        if (!confirm("Remover o pack? Os plugins que ele instalou saem do servidor (o mundo e o resto continuam).")) return;
        await apApply({ pack: "none" }, msg, err, ev.target);
      } }, "Remover pack")));

  const parts = [hero, err, msg];
  if (apState.error) parts.push(h("div", { class: "notice" }, "Não consegui ver os plugins agora: " + apState.error));
  if (modified && missing.length) {
    const fix = h("button", { class: "btn btn-primary needs-offline", type: "button" }, "Reinstalar o que falta");
    fix.addEventListener("click", () => apApply({ pack: "smp", mode: "modified", features: apState.features }, msg, err, fix));
    parts.push(h("div", { class: "notice" }, `Faltam ${missing.map((m) => AP_FEATURES[m].label).join(", ")} (o software pode ter mudado). `, fix));
  }

  // Avisar todos os jogadores (vale nos dois estilos)
  const say = h("input", { type: "text", maxlength: 200, placeholder: "Mensagem para todos no servidor", autocomplete: "off" });
  parts.push(h("div", { class: "card app-card" },
    h("h3", {}, "Avisar todos os jogadores"),
    h("form", { class: "cmd-row", onsubmit: (ev) => {
      ev.preventDefault();
      const text = say.value.replace(/[\r\n]+/g, " ").trim();
      if (!text) return;
      send([`say ${text}`], "Aviso enviado.").then(() => { if (!err.textContent) say.value = ""; });
    } }, say, h("button", { class: "btn btn-primary", type: "submit" }, "Enviar"))));

  if (!modified) {
    parts.push(h("div", { class: "app-grid" },
      h("div", { class: "card app-card" },
        h("h3", {}, "Regras da sobrevivência"),
        h("p", { class: "muted small" }, "Ajuste rápido das regras do jogo. Vale na hora, com o servidor ligado."),
        h("div", { class: "app-label" }, "Dificuldade"),
        h("div", { class: "btn-row" }, action("Fácil", ["difficulty easy"], "Dificuldade: Fácil."), action("Normal", ["difficulty normal"], "Dificuldade: Normal."), action("Difícil", ["difficulty hard"], "Dificuldade: Difícil.", true)),
        h("div", { class: "app-label" }, "Ao morrer"),
        h("div", { class: "btn-row" }, action("Perde os itens (raiz)", [`gamerule ${apRule("keepInventory", "keep_inventory")} false`], "Quem morrer perde os itens.", true), action("Mantém os itens", [`gamerule ${apRule("keepInventory", "keep_inventory")} true`], "Quem morrer mantém os itens.")),
        h("div", { class: "app-label" }, "Mobs quebram blocos (creeper, enderman)"),
        h("div", { class: "btn-row" }, action("Sim (raiz)", [`gamerule ${apRule("mobGriefing", "mob_griefing")} true`], "Mobs voltam a quebrar blocos.", true), action("Não", [`gamerule ${apRule("mobGriefing", "mob_griefing")} false`], "Mobs não quebram mais blocos."))),
      h("div", { class: "card app-card" },
        h("h3", {}, "Por que raiz?"),
        h("p", { class: "muted small" }, "Sem teleporte, sem casas e sem atalhos: cada viagem conta, e construir perto dos amigos vira estratégia. É o Minecraft como ele foi feito."),
        h("p", { class: "muted small" }, "Quer /rtp, /tpa, /home e proteção de terreno?"),
        h("button", { class: "btn", type: "button", onclick: () => { apPick = { pack: "smp", mode: "modified", features: apState.defaults.slice() }; apEditing = true; renderApps(); } }, "Mudar para Modificado"))));
  } else {
    const cards = [];
    const card = (id, ...extra) => {
      const f = AP_FEATURES[id];
      return h("div", { class: "card app-card" },
        h("div", { class: "app-card-head" }, h("span", { class: "app-ico", style: `background:${f.color}` }, f.letter),
          h("div", {}, h("h3", {}, f.label), h("span", { class: "muted small", translate: "no" }, apPluginName(f))),
          h("span", { class: "badge on" }, "Ativo")),
        h("p", { class: "muted small" }, f.desc),
        f.cmds.length ? h("div", {}, h("div", { class: "app-label" }, "Para os jogadores"), h("div", { class: "app-cmds", translate: "no" }, ...f.cmds.map((c) => h("code", {}, c)))) : null,
        f.admin.length ? h("div", {}, h("div", { class: "app-label" }, "Para você"), ...f.admin.map((t) => h("p", { class: "muted small" }, t))) : null,
        ...extra);
    };
    if (installed.has("teleport")) cards.push(card("teleport"));
    if (installed.has("ranks")) {
      const nick = nickField();
      const vip = nickField();
      cards.push(card("ranks",
        h("div", { class: "btn-row" }, action("Abrir o editor de cargos", ["lp editor"], "Pronto! Abra o link que apareceu no Console.", true)),
        h("div", { class: "app-label" }, "Tornar administrador (todas as permissões)"),
        h("div", { class: "cmd-row" }, nick, h("button", { class: "btn", type: "button", onclick: () => {
          const n = nickOk(nick); if (n) send(["lp creategroup admin", "lp group admin permission set * true", `lp user ${n} parent add admin`], `Pedido enviado: ${n} vira administrador. Confira no Console.`);
        } }, "Tornar admin")),
        h("div", { class: "app-label" }, "Dar o cargo VIP"),
        h("div", { class: "cmd-row" }, vip, h("button", { class: "btn", type: "button", onclick: () => {
          const n = nickOk(vip); if (n) send(["lp creategroup vip", `lp user ${n} parent add vip`], `Pedido enviado: ${n} vira VIP. Escolha o que o VIP pode fazer no editor de cargos.`);
        } }, "Dar VIP")),
        h("p", { class: "muted small" }, "O jogador precisa ter entrado no servidor pelo menos uma vez. Confira o resultado no Console.")));
    }
    if (installed.has("claims")) {
      const nick = nickField();
      const amount = h("select", {}, ...[500, 1000, 5000, 10000].map((n) => h("option", { value: n }, `${n} blocos`)));
      cards.push(card("claims",
        h("div", { class: "app-label" }, "Dar blocos de proteção extras"),
        h("div", { class: "cmd-row" }, nick, amount),
        h("div", { class: "btn-row", style: "margin-top:8px" }, h("button", { class: "btn", type: "button", onclick: () => {
          const n = nickOk(nick); if (n) send([`acb ${n} ${amount.value}`], `Pedido enviado: ${amount.value} blocos de proteção para ${n}. Confira no Console.`);
        } }, "Dar")),
        h("p", { class: "muted small" }, "O jogador precisa ter entrado no servidor recentemente.")));
    }
    if (installed.has("graves")) cards.push(card("graves"));
    if (installed.has("tab")) cards.push(card("tab", h("div", { class: "btn-row" }, action("Recarregar TAB", ["tab reload"], "TAB recarregado."))));
    if (installed.has("voice")) cards.push(card("voice"));
    if (installed.has("pregen")) {
      cards.push(card("pregen", h("div", { class: "btn-row" },
        action("Gerar 2.000 blocos", ["chunky radius 2000", "chunky start"], "Pré-geração iniciada. Veja o andamento no Console.", true),
        action("Gerar 5.000 blocos", ["chunky radius 5000", "chunky start"], "Pré-geração iniciada. Veja o andamento no Console."),
        action("Pausar", ["chunky pause"], "Pré-geração pausada."),
        action("Continuar", ["chunky continue"], "Pré-geração retomada."))));
    }
    if (!cards.length) cards.push(h("div", { class: "card app-card" }, h("p", { class: "muted" }, "Nenhum recurso do pack está instalado agora.")));
    parts.push(h("div", { class: "app-grid" }, ...cards));
  }
  $("apDash").replaceChildren(...parts);
}
