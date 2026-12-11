// Journal des erreurs serveur (décision de Pablo du 11/12/2026, option A du diagnostic Neon, SUIVI.md §4) : quand le
// pilote Neon rejette une requête avec l'ErrorEvent brut du WebSocket, Next n'affiche que « [Error: [object ErrorEvent]] ».
// Ce hook écrit le type, le message et la cause de l'erreur (et de ses causes imbriquées) pour décider du correctif sur
// preuve. Aucune donnée de connexion : ni en-têtes de requête, ni adresse ; toute URL ou tout hôte Neon est masqué.
import type { Instrumentation } from "next";

const MAX_DEPTH = 4;

/** Retire des textes journalisés les adresses (wss://…, postgresql://…) et les hôtes Neon. */
function mask(text: string): string {
  return text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, "[adresse masquée]")
    .replace(/\b[\w.-]+\.neon\.tech\b\S*/gi, "[hôte masqué]");
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? mask(value) : undefined;
}

type Described = {
  kind: string;
  type?: string;
  name?: string;
  message?: string;
  code?: string;
  cause?: Described;
  error?: Described;
};

/** Description sûre d'une valeur rejetée : Error, ErrorEvent (type, message, error) ou autre, causes comprises. */
function describe(value: unknown, depth = 0): Described {
  if (typeof value !== "object" || value === null) return { kind: typeof value, message: mask(String(value)) };
  const record = value as Record<string, unknown>;
  const described: Described = {
    kind: value.constructor?.name ?? "Object",
    type: readString(record.type),
    name: readString(record.name),
    message: readString(record.message),
    code: readString(record.code),
  };
  if (depth < MAX_DEPTH && record.cause !== undefined) described.cause = describe(record.cause, depth + 1);
  if (depth < MAX_DEPTH && record.error !== undefined) described.error = describe(record.error, depth + 1);
  return described;
}

function readDigest(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const digest: unknown = (error as Record<string, unknown>).digest;
  return typeof digest === "string" ? digest : undefined;
}

export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  console.error(
    "[observatoire] erreur serveur",
    JSON.stringify({
      digest: readDigest(error),
      path: mask(request.path),
      method: request.method,
      routePath: context.routePath,
      routeType: context.routeType,
      renderSource: context.renderSource,
      error: describe(error),
    }),
  );
};
