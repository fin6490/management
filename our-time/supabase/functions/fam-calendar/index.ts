// Reads each linked calendar's private .ics address and stores the busy times for the household.
// The family code is the credential, so deploy with JWT verification off.
import ICAL from "npm:ical.js@2.1.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { parseIcs } from "./ics.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Only real calendar providers, so this can't be used to fetch arbitrary addresses.
const HOSTS = [/^calendar\.google\.com$/, /^outlook\.(office365|office|live)\.com$/, /^p\d+-caldav\.icloud\.com$/];
const allowed = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && HOSTS.some((h) => h.test(u.hostname));
  } catch { return false; }
};

async function sync(db: any, feed: any) {
  const now = Date.now();
  const res = await fetch(feed.url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("calendar address did not work");
  const text = await res.text();
  if (text.length > 8_000_000) throw new Error("calendar is too large");
  const blocks = parseIcs(ICAL, text, new Date(now - 14 * 864e5), new Date(now + 180 * 864e5), feed.show_titles);
  const { error } = await db.from("fam_items").upsert({
    household_id: feed.household_id, id: `busy-${feed.id}`, kind: "busy",
    data: { who: feed.who, syncedAt: now, blocks }, updated: now, deleted: false,
  });
  if (error) throw error;
  await db.from("fam_feeds").update({ synced_at: new Date(now).toISOString() }).eq("id", feed.id);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { key, action, who, url, showTitles, feedId } = await req.json();
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: household, error } = await db.rpc("fam_household", { p_key: String(key) });
    if (error || !household) return reply({ error: "unknown family code" }, 401);

    if (action === "add") {
      const address = String(url).trim().replace(/^webcal:/, "https:");
      if (!allowed(address)) return reply({ error: "Use a Google, Outlook or iCloud calendar address" }, 400);
      const { count } = await db.from("fam_feeds").select("id", { count: "exact", head: true }).eq("household_id", household);
      if ((count ?? 0) >= 8) return reply({ error: "That's the most calendars you can link" }, 400);
      const { data: feed, error: e } = await db.from("fam_feeds")
        .insert({ household_id: household, who, url: address, show_titles: !!showTitles }).select().single();
      if (e) throw e;
      try { await sync(db, feed); }
      catch (err) { await db.from("fam_feeds").delete().eq("id", feed.id); return reply({ error: (err as Error).message }, 400); }
      return reply({ ok: true });
    }

    if (action === "remove") {
      const id = String(feedId);
      await db.from("fam_feeds").delete().eq("household_id", household).eq("id", id);
      await db.from("fam_items").update({ data: { blocks: [] }, deleted: true, updated: Date.now() })
        .eq("household_id", household).eq("id", `busy-${id}`);
      return reply({ ok: true });
    }

    const { data: feeds } = await db.from("fam_feeds").select().eq("household_id", household);
    let failed = 0;
    for (const feed of feeds ?? []) {
      if (action !== "force" && feed.synced_at && Date.now() - Date.parse(feed.synced_at) < 10 * 60e3) continue;
      try { await sync(db, feed); } catch { failed++; }
    }
    return reply({ ok: true, failed });
  } catch {
    return reply({ error: "something went wrong" }, 500);
  }
});
