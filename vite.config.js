import { readFileSync } from "node:fs";

// GitHub Pages serves index.html directly. Vite uses the JSX entry for dev and build.
export default {
  base: "./",
  plugins: [
    {
      name: "source-html",
      transformIndexHtml: {
        order: "pre",
        handler() {
          return readFileSync("source.html", "utf8");
        },
      },
    },
  ],
};
