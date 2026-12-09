import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Welcome from "./pages/Welcome";
import Index from "./pages/Index";
import Games from "./pages/Games";
import Gallery from "./pages/Gallery";
import Ricorda from "./pages/Ricorda";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "./features/auth/AuthProvider";
import { RequireAuth } from "./features/auth/RequireAuth";

const queryClient = new QueryClient();

// Determina il basename in base all'ambiente
const basename = import.meta.env.PROD ? '/romantic-anniversary-page' : '';

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter basename={basename}>
          {/* Tutte le route sono protette: senza login si vede solo la schermata di accesso. */}
          <RequireAuth>
            <Routes>
              <Route path="/" element={<Welcome />} />
              <Route path="/anniversary" element={<Index />} />
              <Route path="/games" element={<Games />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/ricorda" element={<Ricorda />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </RequireAuth>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
