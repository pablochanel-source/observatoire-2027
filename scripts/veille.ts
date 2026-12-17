// Veille automatique (cahier-des-charges/etude-veille.md ; décisions de Pablo du 14/12/2026 et du 17/12/2026) :
// relève les nouveautés des sources validées et les affiche, sans rien écrire en base. Claude, dans le projet,
// lance ce script toutes les 2-3 h (tâche planifiée créée à la mise en ligne de l'app, décision 6B), notifie Pablo,
// et n'ajoute aux fichiers de données (scripts/data/) que ce que Pablo confirme.
// - Sondages : liste des notices de la Commission des sondages, thème « 2027 - Présidentielle ».
// - Actualité : flux RSS des sources validées, filtrés sur la présidentielle et sur un événement (candidature,
//   ralliement, retrait…). Seuls les flux vérifiés sont listés ; les autres sources validées s'ajoutent une fois
//   leur flux relevé et testé (sites à autoriser dans l'environnement : voir SUIVI.md §4).
// État : fichier JSON des éléments déjà signalés (par défaut /mnt/project-files/veille/vus.json, hors dépôt).
// Usage :
//   npx tsx scripts/veille.ts                  affiche les nouveautés (JSON), sans modifier l'état
//   npx tsx scripts/veille.ts --marquer        affiche les nouveautés puis les enregistre comme vues
//   VEILLE_ETAT=chemin npx tsx scripts/veille.ts   autre fichier d'état
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const STATE_PATH = process.env.VEILLE_ETAT ?? "/mnt/project-files/veille/vus.json";

const POLL_LIST_URL = "https://commission-des-sondages.fr/notices/tag/14/2027-Presidentielle";
const NOTICE_URL = (id: number) => `https://commission-des-sondages.fr/notices/add/${id}`;
/** Dernière notice lue dans le lot validé par Pablo le 16/12/2026 (scripts/data/sondages-2027.json). */
const LAST_NOTICE_OF_BATCH = 2462;

/** Flux RSS vérifiés (source validée ; adresse testée le 17/12/2026). */
const FEEDS = [{ source: "LCP", url: "https://lcp.fr/rss-actualites.xml" }] as const;

/** Un article est retenu s'il parle de la présidentielle et d'un des événements suivis. */
const TOPIC = /pr[ée]sidentielle|[ée]lys[ée]e/i;
const EVENTS =
  /candidat|candidature|se d[ée]clare|rallie|ralliement|soutien|soutient|retire|retrait|d[ée]siste|d[ée]sistement|accord|alliance|coalition|investi|parrainage|convocation|d[ée]cret|conseil constitutionnel/i;

type State = { sondages: number[]; actualite: string[] };
type NewPoll = { id: number; title: string; month: string; url: string; votingIntention: boolean };
type NewArticle = { source: string; title: string; url: string; publishedAt: string | null };

function readState(): State {
  if (!existsSync(STATE_PATH)) {
    const ids = Array.from({ length: LAST_NOTICE_OF_BATCH }, (_, i) => i + 1);
    return { sondages: ids, actualite: [] };
  }
  return JSON.parse(readFileSync(STATE_PATH, "utf8")) as State;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) throw new Error(`${url} : HTTP ${response.status}`);
  return response.text();
}

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

async function newPolls(seen: Set<number>): Promise<NewPoll[]> {
  const html = await fetchText(POLL_LIST_URL);
  const pattern = /href="\/notices\/add\/(\d+)"[^>]*>([^<]*)<\/a>\s*-\s*([^<]*)</g;
  const found: NewPoll[] = [];
  for (const [, id, title, month] of html.matchAll(pattern)) {
    const notice = Number(id);
    if (seen.has(notice)) continue;
    const cleanTitle = decodeEntities(title);
    found.push({
      id: notice,
      title: cleanTitle,
      month: decodeEntities(month),
      url: NOTICE_URL(notice),
      // Les instituts nomment « IV » leurs notices d'intentions de vote ; les autres sont signalées aussi.
      votingIntention: /\bIV\b|intentions? de vote/i.test(cleanTitle),
    });
  }
  if (!html.includes("/notices/add/")) throw new Error("Liste des notices : format inattendu.");
  return found;
}

async function newArticles(seen: Set<string>): Promise<NewArticle[]> {
  const found: NewArticle[] = [];
  for (const feed of FEEDS) {
    const xml = await fetchText(feed.url);
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => item);
    if (items.length === 0) throw new Error(`${feed.source} : aucun article dans le flux.`);
    for (const item of items) {
      const field = (name: string) => {
        const match = item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
        return match ? decodeEntities(match[1]) : null;
      };
      const url = field("link");
      const title = field("title");
      if (!url || !title || seen.has(url)) continue;
      const text = `${title} ${(field("description") ?? "").replace(/<[^>]+>/g, " ")}`;
      if (!TOPIC.test(text) || !EVENTS.test(text)) continue;
      found.push({ source: feed.source, title, url, publishedAt: field("pubDate") });
    }
  }
  return found;
}

async function main() {
  const state = readState();
  const polls = await newPolls(new Set(state.sondages));
  const articles = await newArticles(new Set(state.actualite));
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), polls, articles }, null, 2));

  if (process.argv.includes("--marquer")) {
    const next: State = {
      sondages: [...new Set([...state.sondages, ...polls.map((p) => p.id)])].sort((a, b) => a - b),
      actualite: [...new Set([...state.actualite, ...articles.map((a) => a.url)])],
    };
    mkdirSync(dirname(STATE_PATH), { recursive: true });
    writeFileSync(STATE_PATH, `${JSON.stringify(next)}\n`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
