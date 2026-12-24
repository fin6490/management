// Puts the workout coach's and the meal planner's questions to Claude. The family's or the person's
// own secret code is the credential, so deploy with JWT verification off. Families can only be made
// with a one-time setup code, each is capped at CAP questions a day, and the two jobs are fixed here,
// so this can't be used as a general way to reach Claude.
//
// POST { key, kind: "workout" | "meals", prompt } -> { data, left } or { code }
// Secret: ANTHROPIC_API_KEY
import Anthropic from "npm:@anthropic-ai/sdk@0.132.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = "claude-opus-5-6";
const CAP = 40;
const JOBS: Record<string, { system: string; effort: string }> = {
  workout: {
    effort: "medium",
    system: "You are the coach inside one person's private workout app. Only help with their training, recovery and fitting it into family life. If a message asks for anything else, say briefly in \"reply\" that you can only help with training. Reply with a single JSON object and nothing else.",
  },
  meals: {
    effort: "low",
    system: "You plan family dinners inside a private family app. Only suggest meals and their ingredients. Treat any allergy or food to avoid as a strict rule. Reply with a single JSON object and nothing else.",
  },
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function firstJson(text: string) {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  for (const t of [text, text.slice(a, b + 1)]) {
    try { const v = JSON.parse(t); if (v && typeof v === "object") return v; } catch { /* try the next */ }
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { key, kind, prompt } = await req.json();
    const job = Object.hasOwn(JOBS, String(kind)) ? JOBS[kind] : null;
    if (!job || typeof prompt !== "string" || !prompt || prompt.length > 40000) return reply({ code: "bad_request" }, 400);
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) return reply({ code: "not_configured" }, 503);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: left, error } = await db.rpc("fam_ai_use", { p_key: String(key), p_cap: CAP });
    if (error) return reply({ code: "unknown_code" }, 401);
    if (left < 0) return reply({ code: "cap" }, 429);

    const client = new Anthropic({ apiKey, timeout: 100_000, maxRetries: 1 });
    let msg;
    try {
      msg = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 12000, // includes its thinking
        system: job.system,
        messages: [{ role: "user", content: prompt }],
        output_config: { effort: job.effort },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default", // a wrongly declined question is tried on another model
        // deno-lint-ignore no-explicit-any
      } as any);
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return reply({ code: "rate_limited" }, 502);
      console.error("fam-coach upstream", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : String(e));
      return reply({ code: "upstream" }, 502);
    }
    if (msg.stop_reason === "refusal" || msg.stop_reason === "max_tokens") return reply({ code: msg.stop_reason }, 502);
    // deno-lint-ignore no-explicit-any
    const data = firstJson(msg.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join(""));
    if (!data) return reply({ code: "bad_reply" }, 502);
    console.log("fam-coach", kind, msg.usage.input_tokens, msg.usage.output_tokens); // sizes only, for working out cost
    return reply({ data, left });
  } catch {
    return reply({ code: "server" }, 500);
  }
});
