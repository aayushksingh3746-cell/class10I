import { onRequestPost } from "./functions/api/book.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/book") {
      if (request.method !== "POST") {
        return Response.json({
          message: "Method not allowed"
        }, { status: 405 });
      }

      try {
        return await onRequestPost({
          request,
          env,
          ctx
        });
      } catch (error) {
        return Response.json({
          message: "Backend connection error"
        }, { status: 500 });
      }
    }

    if (url.pathname === "/api/health") {
      try {
        if (!env.DB) {
          return Response.json({
            message: "Database not connected"
          }, { status: 503 });
        }

        const admin = await env.DB.prepare(
          "SELECT id FROM people WHERE id = 'admin' AND digest IS NOT NULL AND expires > unixepoch()"
        ).first();

        return Response.json({
          message: admin ? "Ready" : "Admin not active"
        }, {
          headers: { "Cache-Control": "no-store" }
        });

      } catch (error) {
        return Response.json({
          message: "Database setup error"
        }, { status: 503 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
