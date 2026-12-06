// The fields of the wasm's requests that a client may leave out, each at the
// value that leaving it out stands for.
export const ANALYZE_FILL = { exchanges: 0 };
export const ENDGAME_FILL = {
  shortlist: null,
  root_ids: null,
  known: [],
  max_memory_mb: null,
  root_moves: null,
  reserve_mb: null,
  pruned: false,
  model: null,
  exchanges: null,
  warm_from: null,
  part: null,
  estimates: false,
  cuts: null,
};

// The body as the client sent it, with each field of fill that req (the body
// parsed) lacks added after its last field, so the wasm reads the rest as the
// client wrote it. A body that is no JSON object goes as it is.
export const filled = (
  body: string,
  req: unknown,
  fill: Record<string, unknown>,
): string => {
  if (typeof req !== "object" || req === null || Array.isArray(req)) {
    return body;
  }
  let added = "";
  for (const [field, value] of Object.entries(fill)) {
    if (!Object.hasOwn(req, field)) {
      added += `,${JSON.stringify(field)}:${JSON.stringify(value)}`;
    }
  }
  if (added === "") return body;
  const last = body.slice(0, body.lastIndexOf("}")).trimEnd();
  const rest = body.slice(last.length);
  return last.endsWith("{")
    ? last + added.slice(1) + rest
    : last + added + rest;
};
