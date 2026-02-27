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

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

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
        if (status === 401) {
          localStorage.removeItem("adhd_token");
          localStorage.removeItem("adhd_user");
          setUser(null);
        }
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100">
        <div className="animate-pulse text-sm text-slate-400">
          Warming up your focus world...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Routes>
        <Route
          path="/login"
          element={<LoginPage onLoggedIn={setUser} />}
        />
        <Route
          path="/register"
          element={<RegisterPage onRegistered={setUser} />}
        />
        <Route
          path="/"
          element={
            user ? (
              <AppLayout
                user={user}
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

