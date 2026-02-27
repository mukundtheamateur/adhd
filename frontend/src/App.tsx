import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "./api";
import { Dashboard } from "./pages/Dashboard";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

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
    if (!token) {
      setChecking(false);
      return;
    }
    api
      .get("/me")
      .then((res) => {
        setUser({
          id: res.data.id,
          email: res.data.email,
          name: res.data.name
        });
      })
      .catch(() => {
        localStorage.removeItem("adhd_token");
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
            user ? <Dashboard user={user} /> : <Navigate to="/login" replace />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

