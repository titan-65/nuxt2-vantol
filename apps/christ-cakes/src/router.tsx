import { createRouter, intentPreload } from "@solidjs/router";
import { lazy } from "solid-js";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import About from "./pages/About";
import Checkout from "./pages/Checkout";
const Orders = lazy(() => import("./pages/Orders"));
import NotFound from "./pages/NotFound";

export const Router = createRouter({
  preloadLinks: intentPreload(),
  routes: [
    { path: "/", component: Home },
    { path: "/menu", component: Menu },
    { path: "/about", component: About },
    { path: "/order", component: Checkout },
    {
      path: "/orders",
      component: Orders,
      preload: async () => {
        const { getOrders } = await import("./lib/orders");
        void getOrders();
      },
    },
    { path: "*404", component: NotFound },
  ],
});

export const { paths } = Router;
