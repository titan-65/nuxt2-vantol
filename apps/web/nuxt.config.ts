// https://nuxt.com/docs/api/configuration/nuxt-config

declare const process: {
  env: Record<string, string | undefined>;
  version: string;
  versions: { modules: string };
};

export default defineNuxtConfig({
  // The whole /learn platform lives in this layer. See packages/learn-layer.
  extends: ["@vvantol2000/learn-layer"],
  modules: [
    "@nuxt/content",
    "@nuxtjs/tailwindcss",
    "@nuxt/image",
    "shadcn-nuxt",
    "nuxt-presence",
    "nuxt-assistant",
    "@vvantol2000/nuxt-eve",
  ],
  presence: {
    mark: { handle: "vantolbennett" },
    wall: {
      enabled: true,
      server: true,
      autoMount: true,
      bodyLimit: 240,
      pinCap: 5,
      policy: {
        filter: {
          extraHardBlocklist: [],
          extraSoftBlocklist: [],
          extraDenyRegex: [],
        },
        rateLimit: { perIpHour: 5, perUserTenMin: 1 },
      },
    },
  },
  assistant: {
    enabled: true,
    autoMount: true,
    shortcut: ["Cmd+K", "Ctrl+K", "Meta+K"],
    position: "bottom-left",
    persona: {
      name: "Nox",
      avatar: "/nox-dot.svg",
      title: "Portfolio & Developer Assistant",
      greeting:
        "Hi! I am Nox, Vantol's assistant. Ask me anything about projects, articles, tutorials, or site navigation!",
    },
  },
  app: {
    viewTransition: true,
    pageTransition: { name: "page", mode: "out-in" },
    layoutTransition: { name: "layout", mode: "out-in" },
    head: {
      title: "VantolBennett",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        {
          name: "description",
          content:
            "Fullstack Developer- Vantol Bennett. Over 10 years of experience in Web and Mobile development. Vue.js, Nuxtjs, React, Javascript, Node.js and Django (Python) Framework.",
        },
        { name: "format-detection", content: "telephone=no" },
      ],
      link: [
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossorigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&display=swap",
        },
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
        { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
        { rel: "manifest", href: "/site.webmanifest" },
        {
          rel: "alternate",
          type: "application/rss+xml",
          title: "VantolBennett RSS Feed",
          href: "/rss.xml",
        },
      ],
    },
  },
  content: {
    build: {
      markdown: {
        highlight: {
          theme: {
            default: "github-light",
            dark: "github-dark",
          },
          langs: [
            "json",
            "js",
            "ts",
            "html",
            "css",
            "vue",
            "shell",
            "mdc",
            "md",
            "yaml",
            "python",
            "bash",
          ],
        },
        toc: {
          depth: 3,
          searchDepth: 3,
        },
      },
    },
    renderer: {
      anchorLinks: {
        h2: true,
        h3: true,
        h4: true,
      },
    },
  },
  nitro: {
    // Agent folders are read from Nitro server assets, so instructions ship
    // with the server bundle instead of relying on the source tree at runtime.
    serverAssets: [{ baseName: "agents", dir: "./server/agents" }],
    prerender: {
      routes: ["/"],
      crawlLinks: true,
      ignore: ["/_nuxt", "/_studio", "/api"],
    },
    routeRules: {
      "/**": {
        headers: {
          "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
          "Cross-Origin-Embedder-Policy": "unsafe-none",
        },
      },
    },
  },
  image: {
    provider: "ipx",
    domains: ["ui-avatars.com", "lh3.googleusercontent.com"],
    cloudinary: {
      baseURL: "https://res.cloudinary.com/ddszyeplg/image/upload",
    },
  },
  shadcn: {
    prefix: "",
    componentDir: "@/components/ui",
  },
  css: ["~/assets/css/tailwind.css"],
  runtimeConfig: {
    spotifyClientId: "",
    spotifyClientSecret: "",
    spotifyRefreshToken: "",
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || "https://vantolbennett.vercel.app",
      jumbleUrl:
        process.env.NUXT_PUBLIC_JUMBLE_URL ||
        (process.env.NODE_ENV === "development"
          ? "http://localhost:5173"
          : "https://jumble.educreon.workers.dev"),
      supabaseUrl: "",
      supabaseKey: "",
      adminEmails: process.env.NUXT_PUBLIC_ADMIN_EMAILS || "",
      firebase: {
        apiKey: process.env.NUXT_PUBLIC_FIREBASE_API_KEY || "",
        authDomain: process.env.NUXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
        projectId: process.env.NUXT_PUBLIC_FIREBASE_PROJECT_ID || "",
        appId: process.env.NUXT_PUBLIC_FIREBASE_APP_ID || "",
        storageBucket: process.env.NUXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
        messagingSenderId: process.env.NUXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
        databaseURL: process.env.NUXT_PUBLIC_FIREBASE_DATABASE_URL || "",
      },
    },
  },
  devtools: { enabled: true },
  compatibilityDate: "2024-04-03",
});
