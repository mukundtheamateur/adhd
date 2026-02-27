import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

export function AgentLinkPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<"idle" | "linking" | "success" | "error">(
    "idle"
  );
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const port = searchParams.get("port");
    const token = localStorage.getItem("adhd_token");

    if (!token) {
      setStatus("error");
      setMessage("You are not logged in. Please log in first.");
      return;
    }
    if (!port) {
      setStatus("error");
      setMessage("Missing port information from desktop agent.");
      return;
    }

    const link = async () => {
      try {
        setStatus("linking");
        const res = await fetch(`http://localhost:${port}/token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ token })
        });
        if (!res.ok) {
          throw new Error("Non-OK response from agent");
        }
        setStatus("success");
        setMessage("Desktop agent linked successfully. You can close this tab.");
      } catch (err) {
        console.error(err);
        setStatus("error");
        setMessage(
          "Could not reach the desktop agent. Make sure it is running and try again."
        );
      }
    };

    void link();
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h1 className="text-xl font-semibold">Link desktop agent</h1>
        {status === "linking" && (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Connecting to the desktop agent on your machine...
          </p>
        )}
        {status === "success" && (
          <p className="text-sm text-emerald-600 dark:text-emerald-300">{message}</p>
        )}
        {status === "error" && (
          <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
        )}
        {status === "idle" && (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Preparing to link your desktop agent...
          </p>
        )}
      </div>
    </div>
  );
}

