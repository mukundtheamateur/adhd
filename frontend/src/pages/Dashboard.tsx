import { useEffect, useState } from "react";
import api from "../api";

type User = {
  id: string;
  email: string;
  name: string;
};

type Goal = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
};

type Quest = {
  id: string;
  goalId: string;
  title: string;
  description: string | null;
  estimatedMinutes: number | null;
  difficulty: number | null;
  status: string;
  baseXp: number;
};

type SessionStats = {
  currentWeekActiveDays: number;
  lastActiveDate: string | null;
  totalXpLast30Days: number;
  comebackCountLast30Days: number;
};

type ReflectionStats = {
  averageMoodLast30Days: number | null;
  averageFocusLast30Days: number | null;
  reflectionCountLast30Days: number;
};

type Props = {
  user: User;
};

export function Dashboard({ user }: Props) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [sessionStats, setSessionStats] = useState<SessionStats | null>(null);
  const [reflectionStats, setReflectionStats] = useState<ReflectionStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [goalsRes, questsRes, sesRes, refRes] = await Promise.all([
          api.get("/goals"),
          api.get("/quests"),
          api.get("/sessions/stats/me"),
          api.get("/reflections/stats/me")
        ]);
        setGoals(goalsRes.data);
        setQuests(questsRes.data);
        setSessionStats(sesRes.data);
        setReflectionStats(refRes.data);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const todayQuests = quests.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">
            Hey {user.name || "friend"},
          </h1>
          <p className="text-xs text-slate-400">
            This is your small corner to move 1–2 steps today. Not everything.
          </p>
        </div>
      </header>

      {loading ? (
        <div className="text-sm text-slate-400">Loading your world...</div>
      ) : (
        <>
          <section className="grid md:grid-cols-3 gap-4">
            <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4">
              <h2 className="text-sm font-medium text-slate-100 mb-3">
                Today&apos;s quests
              </h2>
              {todayQuests.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No quests yet. Start by defining one tiny goal like
                  &quot;Read about HTTP methods for 20 minutes&quot;.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {todayQuests.map((q) => (
                    <li
                      key={q.id}
                      className="flex items-start justify-between gap-3 rounded-md border border-slate-800 bg-slate-950/40 px-3 py-2"
                    >
                      <div>
                        <div className="font-medium text-slate-100">
                          {q.title}
                        </div>
                        {q.description && (
                          <div className="text-xs text-slate-400">
                            {q.description}
                          </div>
                        )}
                        <div className="mt-1 text-[11px] text-slate-500">
                          {q.estimatedMinutes
                            ? `${q.estimatedMinutes} min • `
                            : ""}
                          XP {q.baseXp}
                        </div>
                      </div>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">
                        {q.status.toLowerCase()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs space-y-3">
              <h2 className="text-sm font-medium text-slate-100 mb-1">
                Consistency (forgiving)
              </h2>
              {sessionStats && (
                <div className="space-y-1">
                  <p className="text-slate-300">
                    You showed up on{" "}
                    <span className="font-semibold">
                      {sessionStats.currentWeekActiveDays}
                    </span>{" "}
                    day(s) this week.
                  </p>
                  <p className="text-slate-400">
                    XP gained last 30 days:{" "}
                    <span className="text-sky-400 font-semibold">
                      {sessionStats.totalXpLast30Days}
                    </span>
                  </p>
                  <p className="text-slate-400">
                    Comebacks after gaps:{" "}
                    <span className="text-emerald-400 font-semibold">
                      {sessionStats.comebackCountLast30Days}
                    </span>
                  </p>
                </div>
              )}
              {reflectionStats && (
                <div className="pt-2 border-t border-slate-800 space-y-1">
                  <p className="text-slate-300">
                    Avg mood last 30d:{" "}
                    <span className="font-semibold">
                      {reflectionStats.averageMoodLast30Days
                        ? reflectionStats.averageMoodLast30Days.toFixed(1)
                        : "–"}
                    </span>
                  </p>
                  <p className="text-slate-300">
                    Avg focus last 30d:{" "}
                    <span className="font-semibold">
                      {reflectionStats.averageFocusLast30Days
                        ? reflectionStats.averageFocusLast30Days.toFixed(1)
                        : "–"}
                    </span>
                  </p>
                  <p className="text-slate-400">
                    Reflections:{" "}
                    <span className="font-semibold">
                      {reflectionStats.reflectionCountLast30Days}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm">
              <h2 className="text-sm font-medium text-slate-100 mb-2">
                Your goals
              </h2>
              {goals.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No goals yet. In the next iteration we can add a UI to create
                  them here, for now you can hit the API or use Postman.
                </p>
              ) : (
                <ul className="space-y-1">
                  {goals.map((g) => (
                    <li key={g.id} className="flex justify-between text-xs">
                      <span className="text-slate-200">{g.title}</span>
                      <span className="text-slate-500">
                        {g.category.toLowerCase()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm">
              <h2 className="text-sm font-medium text-slate-100 mb-2">
                Backend learning map (preview)
              </h2>
              <p className="text-xs text-slate-400 mb-2">
                The backend topics you seeded (HTTP, Spring Boot, JPA, etc.)
                are available via the API. Next we can show them here as a
                clickable learning path.
              </p>
              <p className="text-[11px] text-slate-500">
                Endpoint: <code className="text-sky-300">GET /api/content/topics/tree</code>
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

