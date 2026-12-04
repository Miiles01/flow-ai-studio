/*
  Entrada SOLO para la plantilla UGC V26 (Laura) publicada en wearemiiles.com/ugc-v26/.
  No toca miiles.app: se compila aparte con `vite.ugc26.config.ts`.
  Tema siempre claro y en español; solo la página de Laura (Landing).
*/
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import i18n from "./i18n";
import "./index.css";
import { ThemeContext } from "@/contexts/ThemeContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import Landing from "./pages/Landing";
import LandingCursor from "@/components/LandingCursor";

void i18n.changeLanguage("es");
document.documentElement.classList.remove("dark");
document.documentElement.lang = "es";

const temaClaro = { theme: "light" as const, setTheme: () => {}, toggleTheme: () => {}, isDark: false };

createRoot(document.getElementById("root")!).render(
  <ThemeContext.Provider value={temaClaro}>
    <TooltipProvider>
      <BrowserRouter basename="/ugc-v26">
        <LandingCursor />
        <Routes>
          <Route path="*" element={<Landing />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </ThemeContext.Provider>,
);
