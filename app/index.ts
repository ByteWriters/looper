import { serve } from "bun";

import index from "./index.html";

const server = serve({
  routes: {
    "/*": index,
    "/processor.js": new Response(
      await Bun.file("./app/audio/processor.js").text(),
      {
        headers: { "Content-Type": "application/javascript" },
      },
    ),
  },

  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);
