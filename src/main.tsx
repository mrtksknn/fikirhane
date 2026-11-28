import "@fontsource-variable/bricolage-grotesque/opsz.css"; // başlıklar
import "@fontsource-variable/instrument-sans"; // metin ve arayüz
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ThemeProvider, AuthProvider } from "./context";
import "@/styles/index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("HTML içinde '#root' id'sine sahip kapsayıcı div bulunamadı.");
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="system">
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>
);
