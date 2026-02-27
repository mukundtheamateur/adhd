import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "./api";
import { AppLayout } from "./components/AppLayout";
import { Dashboard } from "./pages/Dashboard";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AgentLinkPage } from "./pages/AgentLinkPage";

type User = {
  id: string;
  email: string;
  name: string;
};

const THEME_KEY = "adhd_theme";
type Theme = "light" | "dark";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(THEME_KEY) as Theme | null;
    return stored === "light" || stored === "dark" ? stored : "dark";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const token = localStorage.getItem("adhd_token");
    const stored = localStorage.getItem("adhd_user");
    if (!token) {
      setChecking(false);
      return;
    }
    // Restore user from storage so we don't redirect to login while /me is in flight or on network errors
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem("adhd_user");
      }
    }
    api
      .get("/me")
      .then((res) => {
        const u = {
          id: res.data.id,
          email: res.data.email,
          name: res.data.name
        };
        setUser(u);
        localStorage.setItem("adhd_user", JSON.stringify(u));
      })
      .catch((err: any) => {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem("adhd_token");
          localStorage.removeItem("adhd_user");
          setUser(null);
        }
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="animate-pulse text-sm text-slate-500 dark:text-slate-400">
          Warming up your focus world...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Routes>
        <Route
          path="/login"
          element={<LoginPage theme={theme} onThemeChange={setTheme} onLoggedIn={setUser} />}
        />
        <Route
          path="/register"
          element={<RegisterPage theme={theme} onThemeChange={setTheme} onRegistered={setUser} />}
        />
        <Route
          path="/"
          element={
            user ? (
              <AppLayout
                user={user}
                theme={theme}
                onThemeChange={setTheme}
                onLogout={() => {
                  localStorage.removeItem("adhd_token");
                  localStorage.removeItem("adhd_user");
                  setUser(null);
                }}
              >
                <Dashboard user={user} />
              </AppLayout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="/agent-link" element={<AgentLinkPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

