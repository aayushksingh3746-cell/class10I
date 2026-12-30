import { onRequestPost } from './functions/api/book.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/book") {
      if (request.method === "POST") {
        try {
          return await onRequestPost({
            request,
            env,
            ctx
          });
        } catch (error) {
          return Response.json({
            message: "Backend error. Check D1 database."
          }, { status: 500 });
        }
      }

      return Response.json({
        message: "Method not allowed"
      }, { status: 405 });
    }

    if (url.pathname === "/api/health") {
      try {
        if (!env.DB) {
          return Response.json({
            message: "Database not connected"
          });
        }

        const admin = await env.DB.prepare(
          "SELECT id FROM people WHERE id = 'admin'"
        ).first();

        return Response.json({
          message: admin ? "Ready" : "Admin not found"
        });

      } catch (error) {
        return Response.json({
          message: "Database setup error"
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
