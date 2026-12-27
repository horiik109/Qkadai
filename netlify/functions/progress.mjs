import { getStore } from "@netlify/blobs";

// 閲覧は誰でも可。書き込みは合言葉(環境変数 WRITE_KEY)を知っている人だけ。
export default async (req) => {
  const headers = { "cache-control": "no-store" };
  const store = getStore({ name: "progress", consistency: "strong" });

  if (req.method === "GET")
    return Response.json(await store.get("state", { type: "json" }), { headers });

  if (req.method === "PUT") {
    const key = process.env.WRITE_KEY;
    if (!key) return new Response("WRITE_KEY is not set", { status: 500 });
    if (req.headers.get("x-write-key") !== encodeURIComponent(key))
      return new Response("wrong key", { status: 401 });
    const text = await req.text();
    if (text.length > 100000) return new Response("too large", { status: 413 });
    let data;
    try { data = JSON.parse(text); } catch { return new Response("bad json", { status: 400 }); }
    if (!data || typeof data.items !== "object") return new Response("bad data", { status: 400 });
    await store.setJSON("state", data);
    return new Response(null, { status: 204 });
  }
  return new Response("method not allowed", { status: 405 });
};

export const config = { path: "/api/progress" };
