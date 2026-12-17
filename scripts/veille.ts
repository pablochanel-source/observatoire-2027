// Veille automatique (cahier-des-charges/etude-veille.md ; décisions de Pablo du 14/12/2026 et du 17/12/2026) :
// relève les nouveautés des sources validées et les affiche, sans rien écrire en base. Claude, dans le projet,
// lance ce script toutes les 2-3 h (tâche planifiée créée à la mise en ligne de l'app, décision 6B), notifie Pablo,
// et n'ajoute aux fichiers de données (scripts/data/) que ce que Pablo confirme.
// - Sondages : liste des notices de la Commission des sondages, thème « 2027 - Présidentielle ».
// - Actualité : flux RSS des sources validées, filtrés sur la présidentielle et sur un événement (candidature,
//   ralliement, retrait…) ; Conseil constitutionnel : tout article qui parle de la présidentielle.
// - Journal officiel : fichiers quotidiens des données ouvertes DILA « JORF » parus depuis le dernier passage (au
//   premier passage, le plus récent) ; textes publiés depuis 30 jours dont le titre parle d'élection, d'électeurs, de
//   scrutin ou de sondage.
// Une source injoignable n'arrête pas le passage : elle figure dans « errors », à signaler à Pablo.
// État : fichier JSON des éléments déjà signalés (par défaut /mnt/project-files/veille/vus.json, hors dépôt).
// Dans l'environnement cloud, Node ne passe par le proxy que avec NODE_USE_ENV_PROXY=1 (sinon HTTP 403 sur certains sites).
// Usage :
//   npx tsx scripts/veille.ts                  affiche les nouveautés (JSON), sans modifier l'état
//   npx tsx scripts/veille.ts --marquer        affiche les nouveautés puis les enregistre comme vues
//   VEILLE_ETAT=chemin npx tsx scripts/veille.ts   autre fichier d'état
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const STATE_PATH = process.env.VEILLE_ETAT ?? "/mnt/project-files/veille/vus.json";

const POLL_LIST_URL = "https://commission-des-sondages.fr/notices/tag/14/2027-Presidentielle";
const NOTICE_URL = (id: number) => `https://commission-des-sondages.fr/notices/add/${id}`;
/** Dernière notice lue dans le lot validé par Pablo le 16/12/2026 (scripts/data/sondages-2027.json). */
const LAST_NOTICE_OF_BATCH = 2462;

/** Flux RSS des sources validées (adresses testées le 17/12/2026). `topicOnly` : tout article sur la présidentielle. */
const FEEDS = [
  { source: "LCP", url: "https://lcp.fr/rss-actualites.xml", topicOnly: false },
  { source: "Public Sénat", url: "https://www.publicsenat.fr/feed", topicOnly: false },
  { source: "Le Monde", url: "https://www.lemonde.fr/politique/rss_full.xml", topicOnly: false },
  { source: "Le Figaro", url: "https://www.lefigaro.fr/rss/figaro_politique.xml", topicOnly: false },
  {
    source: "Libération",
    url: "https://www.liberation.fr/arc/outboundfeeds/rss-all/category/politique/?outputType=xml",
    topicOnly: false,
  },
  { source: "Conseil constitutionnel", url: "https://www.conseil-constitutionnel.fr/flux/rss.xml", topicOnly: true },
] as const;

const JORF_INDEX_URL = "https://echanges.dila.gouv.fr/OPENDATA/JORF/";
/** Textes du Journal officiel retenus : titre sur une élection, les électeurs, un scrutin ou les sondages. */
const JORF_TOPIC = /(?<!\p{L})(?:[ée]lection|[ée]lecteur|[ée]lectora)|scrutin|sondage|Pr[ée]sident de la R[ée]publique/iu;
const JORF_MAX_AGE_DAYS = 30;
const JORF_FILE = /JORF_\d{8}-\d{6}\.tar\.gz/g;

/** Certains sites refusent les requêtes sans en-tête User-Agent. */
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; ObservatoireElectoral-Veille/1.0)" };

/**
 * Un article est retenu si son titre ou son chapeau parle de la présidentielle et si son titre annonce un des
 * événements suivis (le chapeau seul ramenait la moitié du flux, budget compris).
 */
const TOPIC = /pr[ée]sidentielle|[ée]lys[ée]e/i;
const EVENTS =
  /candidat|se d[ée]clare|se pr[ée]sente|renonce|rallie|ralliement|rejoint|soutien|soutenir|soutient|retire(?!\p{L})|retraits?(?!\p{L})|d[ée]siste|accord|alliance|coalition|investi|primaire|parrainage|convocation|d[ée]cret|dates? de l'[ée]lection|scrutin|Conseil constitutionnel/iu;

type State = { sondages: number[]; actualite: string[]; jorf?: string[] };
type NewPoll = { id: number; title: string; month: string; url: string; votingIntention: boolean };
type NewArticle = { source: string; title: string; url: string; publishedAt: string | null };
type NewText = { id: string; nature: string; nor: string | null; title: string; publishedAt: string; url: string };

function readState(): State {
  if (!existsSync(STATE_PATH)) {
    const ids = Array.from({ length: LAST_NOTICE_OF_BATCH }, (_, i) => i + 1);
    return { sondages: ids, actualite: [] };
  }
  return JSON.parse(readFileSync(STATE_PATH, "utf8")) as State;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { redirect: "follow", headers: HEADERS });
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

async function newArticles(seen: Set<string>, errors: string[]): Promise<NewArticle[]> {
  const found: NewArticle[] = [];
  for (const feed of FEEDS) {
    let xml: string;
    try {
      xml = await fetchText(feed.url);
    } catch (error) {
      errors.push(`${feed.source} : ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => item);
    if (items.length === 0) {
      errors.push(`${feed.source} : aucun article dans le flux (format à revoir).`);
      continue;
    }
    for (const item of items) {
      const field = (name: string) => {
        const match = item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
        return match ? decodeEntities(match[1]) : null;
      };
      const url = field("link");
      const title = field("title");
      if (!url || !title || seen.has(url)) continue;
      const text = `${title} ${(field("description") ?? "").replace(/<[^>]+>/g, " ")}`;
      if (!TOPIC.test(text) || (!feed.topicOnly && !EVENTS.test(title))) continue;
      found.push({ source: feed.source, title, url, publishedAt: field("pubDate") });
    }
  }
  return found;
}

/** Textes du Journal officiel des fichiers parus depuis le dernier passage. */
async function newOfficialTexts(seenFiles: string[]): Promise<{ files: string[]; texts: NewText[] }> {
  const index = await fetchText(JORF_INDEX_URL);
  const all = [...new Set(index.match(JORF_FILE) ?? [])].sort();
  if (all.length === 0) throw new Error("Journal officiel : aucun fichier dans l'index.");
  const last = seenFiles.at(-1);
  const files = last === undefined ? all.slice(-1) : all.filter((file) => file > last);
  const minDate = new Date(Date.now() - JORF_MAX_AGE_DAYS * 86_400_000).toISOString().slice(0, 10);
  const texts = new Map<string, NewText>();
  for (const file of files) {
    const dir = mkdtempSync(join(tmpdir(), "jorf-"));
    try {
      const response = await fetch(`${JORF_INDEX_URL}${file}`, { headers: HEADERS });
      if (!response.ok) throw new Error(`${file} : HTTP ${response.status}`);
      writeFileSync(join(dir, file), Buffer.from(await response.arrayBuffer()));
      execFileSync("tar", ["-xzf", file], { cwd: dir });
      const paths = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter(
        (path) => path.includes("texte/version") && path.endsWith(".xml"),
      );
      for (const path of paths) {
        const xml = readFileSync(join(dir, path), "utf8");
        const tag = (name: string) => xml.match(new RegExp(`<${name}[^>]*>([^<]*)</${name}>`))?.[1].trim() ?? null;
        const id = tag("ID");
        const title = tag("TITREFULL");
        const publishedAt = tag("DATE_PUBLI");
        if (!id || !title || !publishedAt || publishedAt < minDate || !JORF_TOPIC.test(title)) continue;
        texts.set(id, {
          id,
          nature: tag("NATURE") ?? "",
          nor: tag("NOR"),
          title: decodeEntities(title),
          publishedAt,
          url: `https://www.legifrance.gouv.fr/jorf/id/${id}`,
        });
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return { files, texts: [...texts.values()] };
}

async function main() {
  const state = readState();
  const errors: string[] = [];
  const polls = await newPolls(new Set(state.sondages));
  const articles = await newArticles(new Set(state.actualite), errors);
  const official = await newOfficialTexts(state.jorf ?? []);
  const report = { checkedAt: new Date().toISOString(), polls, articles, officialTexts: official.texts, errors };
  console.log(JSON.stringify(report, null, 2));

  if (process.argv.includes("--marquer")) {
    const next: State = {
      sondages: [...new Set([...state.sondages, ...polls.map((p) => p.id)])].sort((a, b) => a - b),
      actualite: [...new Set([...state.actualite, ...articles.map((a) => a.url)])],
      jorf: [...(state.jorf ?? []), ...official.files].slice(-60),
    };
    mkdirSync(dirname(STATE_PATH), { recursive: true });
    writeFileSync(STATE_PATH, `${JSON.stringify(next)}\n`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
