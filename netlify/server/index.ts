import type { Config } from "@netlify/server";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { scores } from "../../db/schema.ts";

const MAX_ENTRIES = 200;

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

const publicFields = {
  id: scores.id,
  name: scores.name,
  examTitle: scores.examTitle,
  score: scores.score,
  quote: scores.quote,
  createdAt: scores.createdAt,
};

export default async (req: Request) => {
  const url = new URL(req.url);

  if (url.pathname === "/api/scores") {
    if (req.method === "GET") {
      const rows = await db
        .select(publicFields)
        .from(scores)
        .orderBy(desc(scores.createdAt))
        .limit(MAX_ENTRIES);
      return json(rows);
    }

    if (req.method === "POST") {
      let body: Record<string, unknown>;
      try {
        body = await req.json();
      } catch {
        return json({ error: "Dữ liệu không hợp lệ" }, 400);
      }

      const name = clean(body.name, 60) || "Thí Sinh Xuất Sắc";
      const examTitle = clean(body.examTitle, 80) || "Đề Thi Thử";
      const quote = clean(body.quote, 160);
      const rawScore = Number(body.score);
      if (!Number.isFinite(rawScore)) return json({ error: "Điểm không hợp lệ" }, 400);
      const score = Math.round(Math.min(10, Math.max(0, rawScore)) * 100) / 100;
      const deleteToken = randomBytes(24).toString("hex");

      const [row] = await db
        .insert(scores)
        .values({ name, examTitle, quote, score, deleteToken })
        .returning(publicFields);
      return json({ ...row, deleteToken }, 201);
    }

    return json({ error: "Method not allowed" }, 405);
  }

  const match = url.pathname.match(/^\/api\/scores\/(\d+)$/);
  if (match && req.method === "DELETE") {
    const id = Number(match[1]);
    const token = req.headers.get("x-delete-token") || "";
    const [row] = await db.select({ deleteToken: scores.deleteToken }).from(scores).where(eq(scores.id, id));
    if (!row) return json({ error: "Không tìm thấy" }, 404);

    const a = Buffer.from(row.deleteToken);
    const b = Buffer.from(token);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return json({ error: "Bạn chỉ có thể xóa điểm do chính máy mình đăng" }, 403);
    }
    await db.delete(scores).where(eq(scores.id, id));
    return json({ ok: true });
  }

  return json({ error: "Not found" }, 404);
};

export const config: Config = {
  path: "/api/*",
};
