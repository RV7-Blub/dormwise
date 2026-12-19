import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Font dibundel (tidak dari Google Fonts) supaya tampilan tetap sama saat offline / di aplikasi desktop.
import "@fontsource/urbanist/latin-400.css";
import "@fontsource/urbanist/latin-500.css";
import "@fontsource/urbanist/latin-600.css";
import "@fontsource/urbanist/latin-700.css";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
