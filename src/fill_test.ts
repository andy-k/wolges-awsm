import init, {
  analyze,
  endgame_free,
  endgame_new,
  endgame_step,
} from "../pkg-web/wolges_wasm.js";
import { ANALYZE_FILL, ENDGAME_FILL, filled } from "./fill.ts";
import { makeLexicons } from "./lexicons.ts";

await init();

const check = (ok: boolean, what: string) => {
  if (!ok) throw new Error(what);
};
const lexicons = makeLexicons(Infinity);
const solved = (position: string) => {
  const handle = endgame_new(position);
  try {
    return endgame_step(
      handle,
      JSON.stringify({
        ms: null,
        priority: null,
        first_moves_ms: null,
        draws_of: null,
        draws_range: null,
        drawn_range: null,
        candidates_range: null,
        brief: false,
      }),
    );
  } finally {
    endgame_free(handle);
  }
};

Deno.test("a request that leaves fields out is answered as one giving them", async () => {
  const sent = await Deno.readTextFile("sample-analyze.json");
  const given = JSON.parse(sent);
  check(!("exchanges" in given), "the sample leaves exchanges out");
  const analyzed = await lexicons.withRequested(
    sent,
    (req) => analyze(filled(sent, req, ANALYZE_FILL)),
  );
  check(
    analyzed === analyze(JSON.stringify({ ...given, ...ANALYZE_FILL })),
    "analyze",
  );

  const position = await Deno.readTextFile("sample-endgame.json");
  const held = JSON.parse(position);
  for (const field of Object.keys(ENDGAME_FILL)) {
    check(!(field in held), `the sample leaves ${field} out`);
  }
  const endgame = await lexicons.withRequested(
    position,
    (req) => solved(filled(position, req, ENDGAME_FILL)),
  );
  check(
    endgame === solved(JSON.stringify({ ...held, ...ENDGAME_FILL })),
    "endgame",
  );
});

Deno.test("a body that is no JSON object goes as it is", () => {
  for (const body of ["", "[]", "null", "7", '"x"', "{"]) {
    let req: unknown;
    try {
      req = JSON.parse(body);
    } catch {
      req = undefined;
    }
    check(filled(body, req, ANALYZE_FILL) === body, JSON.stringify(body));
  }
});

Deno.test("each field is added after the last one given, the rest as sent", () => {
  check(
    filled('{ "count": 15.0 }\n', { count: 15 }, ANALYZE_FILL) ===
      '{ "count": 15.0,"exchanges":0 }\n',
    "after the last field",
  );
  check(
    filled("{ }", {}, ANALYZE_FILL) === '{"exchanges":0 }',
    "an empty object",
  );
  check(
    filled('{"exchanges":3}', { exchanges: 3 }, ANALYZE_FILL) ===
      '{"exchanges":3}',
    "a field given stays as given",
  );
});
