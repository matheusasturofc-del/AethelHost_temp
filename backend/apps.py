"""Aba Apps: "packs" que deixam o servidor pronto para um estilo de jogo com um clique, instalando plugins/mods do Modrinth.

- .SMP: servidores de sobrevivência com amigos. "Raiz" (unmodified) é o Minecraft puro, sem /rtp, /tpa, /home…;
  "Modificado" (modified) é como o Donut SMP: teleporte, casas, cargos, proteção de terreno, túmulos e mais.
- .GG: servidores grandes, tipo Hypixel (ainda não disponível).

Trocar de pack só mexe nos projetos que o próprio pack instala (as dependências e o que a pessoa instalou ficam).
"""
import content
from content import ContentError

MODES = ("unmodified", "modified")
SUPPORTED = ("paper", "purpur", "fabric", "quilt")  # onde o .SMP Modificado funciona
MODS_OK = ("fabric", "quilt")  # mods que o pack conhece (Forge/NeoForge ficam de fora)

# O que o .SMP Modificado pode instalar: o id fixo do projeto no Modrinth para servidores de plugins (Paper/Purpur) e de
# mods (Fabric/Quilt). None = não existe uma opção boa para aquele tipo de servidor.
FEATURES = {
    "teleport": {"title": "HuskHomes", "plugins": "J6U9o3JG", "mods": "J6U9o3JG"},  # /rtp /tpa /home /spawn /warp /back
    "ranks": {"title": "LuckPerms", "plugins": "Vebnzrzj", "mods": "Vebnzrzj"},     # cargos e permissões
    "claims": {"title": "GriefPrevention", "plugins": "O4o4mKaq", "mods": None},    # proteção de terreno (pá de ouro)
    "graves": {"title": "Túmulos", "plugins": "Cz6msz34", "mods": "yn9u3ypm"},      # AxGraves / Universal Graves
    "tab": {"title": "TAB", "plugins": "gG7VFbG0", "mods": "gG7VFbG0"},             # lista de jogadores e cabeçalho
    "voice": {"title": "Simple Voice Chat", "plugins": "9eGKb6K1", "mods": "9eGKb6K1"},  # chat de voz por proximidade
    "pregen": {"title": "Chunky", "plugins": "fALzjamp", "mods": "fALzjamp"},       # pré-gera o mundo (o /rtp não trava)
}
DEFAULT = ["teleport", "ranks", "claims", "graves", "tab", "pregen"]  # o chat de voz pede porta UDP e mod nos jogadores


def _kind(server):
    """'plugins' ou 'mods' se o pack funciona neste software; senão None."""
    sw = server.get("software")
    if sw not in SUPPORTED:
        return None
    return "mods" if sw in MODS_OK else "plugins"


def _project(server, key):
    kind = _kind(server)
    return FEATURES[key][kind] if kind else None


def state(server):
    """O pack escolhido, o que dele está instalado de verdade agora e o que existe para este software."""
    app = server.get("app") or {}
    installed, error = [], ""
    if content.kind_of(server):
        try:
            present = content.installed_projects(server)
            ids = {f[k] for f in FEATURES.values() for k in ("plugins", "mods") if f[k]}
            installed = [k for k, f in FEATURES.items() if {f["plugins"], f["mods"]} & present & ids]
        except (RuntimeError, ContentError) as e:  # VPS fora do ar: o resto da aba continua
            error = str(e)
    return {"pack": app.get("pack"), "mode": app.get("mode"), "features": app.get("features", []),
            "installed": installed, "error": error, "software": server.get("software"),
            "supported": bool(_kind(server)), "available": [k for k in FEATURES if _project(server, k)],
            "defaults": DEFAULT, "contentKind": content.kind_of(server)}


def apply(server, pack, mode, features):
    """Aplica o pack (com o servidor desligado). pack "none" tira o pack. Devolve {app, installed, removed, skipped, warnings}."""
    if pack == "gg":
        raise ContentError(400, "O pack .GG (servidores grandes) ainda está chegando. Por enquanto use o .SMP.")
    if pack not in ("smp", "none"):
        raise ContentError(400, "Pack inválido.")
    if pack == "smp" and mode not in MODES:
        raise ContentError(400, "Escolha Raiz ou Modificado.")
    wanted = []
    if pack == "smp" and mode == "modified":
        if not _kind(server):
            raise ContentError(400, "O .SMP Modificado precisa de Paper, Purpur ou Fabric. Troque na aba Software e volte aqui.")
        if not isinstance(features, list) or any(f not in FEATURES for f in features):
            raise ContentError(400, "Recurso inválido.")
        wanted = [k for k in FEATURES if k in features and _project(server, k)]  # sem repetir, na ordem da lista
        if not wanted:
            raise ContentError(400, "Escolha pelo menos um recurso do pack.")
    result = {"installed": [], "removed": [], "skipped": [], "warnings": []}
    if content.kind_of(server):
        present = content.installed_projects(server)
        for key, f in FEATURES.items():
            if key in wanted:
                continue
            for pid in {f["plugins"], f["mods"]} - {None}:
                if pid in present:
                    content.remove_project(server, pid)
                    result["removed"].append(f["title"])
    for key in wanted:
        r = content.install(server, _project(server, key))
        for k in ("installed", "skipped", "warnings"):
            result[k] += r[k]
    result["app"] = {"pack": pack, "mode": mode, "features": wanted} if pack == "smp" else None
    return result
