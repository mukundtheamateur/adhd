import { useEffect, useState, useMemo } from "react";
import api from "../api";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip
} from "recharts";

type ActivityCategory = "Study" | "Distraction" | "Other";
function categorizeActivity(appName?: string, windowTitle?: string): ActivityCategory {
  const app = (appName ?? "").toLowerCase();
  const title = (windowTitle ?? "").toLowerCase();
  const combined = `${app} ${title}`;
  const studyApps = ["cursor", "code", "devenv", "idea", "eclipse", "visual studio", "vscode", "windows terminal", "wt"];
  const studyTitleTerms = ["stack overflow", "github.com", "docs.", "documentation", "mdn", "medium.com", " - medium", "w3schools", "baeldung", "spring.io", "learn ", "tutorial", "javadoc", "api reference"];
  const distractionTerms = ["youtube", "netflix", "twitch", "facebook", "instagram", "twitter", "tiktok", "x.com", "reddit.com", "9gag", "prime video", "disney+", "spotify", "game", "discord"];
  if (studyApps.some((a) => app.includes(a)) || studyTitleTerms.some((t) => title.includes(t))) return "Study";
  if (distractionTerms.some((t) => combined.includes(t))) return "Distraction";
  return "Other";
}

/** Infer app/site label from window title when app name is missing (e.g. "YouTube - ..." → "YouTube"). */
function inferAppLabel(appName?: string, windowTitle?: string): string {
  const app = (appName ?? "").trim();
  if (app && app.toLowerCase() !== "unknown") return app;
  const title = (windowTitle ?? "").trim();
  if (!title) return "Unknown";
  const lower = title.toLowerCase();
  const sitePatterns = [
    { pattern: /youtube/i, label: "YouTube" },
    { pattern: /stack overflow/i, label: "Stack Overflow" },
    { pattern: /github/i, label: "GitHub" },
    { pattern: /medium\.com| - medium/i, label: "Medium" },
    { pattern: /netflix/i, label: "Netflix" },
    { pattern: /reddit/i, label: "Reddit" },
    { pattern: /twitter|x\.com/i, label: "Twitter / X" },
    { pattern: /docs\.|documentation|mdn/i, label: "Docs" },
    { pattern: /cursor| - .*cursor/i, label: "Cursor" },
    { pattern: /visual studio code|vscode/i, label: "VS Code" }
  ];
  for (const { pattern, label } of sitePatterns) {
    if (pattern.test(title)) return label;
  }
  const beforeSeparator = title.split(/\s*[-–—|]\s*/)[0].trim();
  return beforeSeparator.slice(0, 32) || "Unknown";
}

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

type ActiveSession = {
  id: string;
  questId: string;
  startedAt: string;
  plannedMinutes: number | null;
};

type TopicNode = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  difficulty: number | null;
  children: TopicNode[];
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
  const [creatingGoal, setCreatingGoal] = useState(false);
  const [creatingQuest, setCreatingQuest] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("BACKEND");
  const [goalDescription, setGoalDescription] = useState("");
  const [questGoalId, setQuestGoalId] = useState<string>("");
  const [questTitle, setQuestTitle] = useState("");
  const [questDescription, setQuestDescription] = useState("");
  const [questMinutes, setQuestMinutes] = useState("");
  const [questDifficulty, setQuestDifficulty] = useState("");
  const [questBaseXp, setQuestBaseXp] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(
    null
  );
  const [sessionMinutes, setSessionMinutes] = useState("");
  const [moodScore, setMoodScore] = useState("");
  const [focusScore, setFocusScore] = useState("");
  const [reflectionNotes, setReflectionNotes] = useState("");
  const [topics, setTopics] = useState<TopicNode[]>([]);
  const [topicsError, setTopicsError] = useState<string | null>(null);
  const [planItems, setPlanItems] = useState<
    {
      id: string;
      questId: string;
      questTitle: string;
      goalTitle: string;
      plannedStartAt: string | null;
      plannedEndAt: string | null;
      status: "PLANNED" | "DONE" | "SKIPPED";
      estimatedMinutes: number | null;
      baseXp: number | null;
    }[]
  >([]);
  const [activityEvents, setActivityEvents] = useState<
    { id: string; occurredAt: string; appName?: string; windowTitle?: string; eventType: string }[]
  >([]);
  const [activityLoadError, setActivityLoadError] = useState<string | null>(null);

  const ACTIVITY_POLL_MS = 30_000;

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [totalSeconds, setTotalSeconds] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);

  const avgMood = reflectionStats?.averageMoodLast30Days ?? null;
  const moodEmoji =
    avgMood == null
      ? "🙂"
      : avgMood >= 4.5
      ? "🤩"
      : avgMood >= 3.5
      ? "😊"
      : avgMood >= 2.5
      ? "😐"
      : avgMood >= 1.5
      ? "😔"
      : "😣";

  const formattedTimer =
    remainingSeconds != null
      ? `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(
          remainingSeconds % 60
        ).padStart(2, "0")}`
      : "--:--";

  useEffect(() => {
    if (!activeSession || remainingSeconds === null || !timerRunning) {
      return;
    }
    if (remainingSeconds <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) =>
        prev == null ? prev : Math.max(prev - 1, 0)
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeSession, remainingSeconds, timerRunning]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [goalsRes, questsRes, sesRes, refRes, topicsRes, planRes, activityRes] =
          await Promise.all([
          api.get("/goals"),
          api.get("/quests"),
          api.get("/sessions/stats/me"),
          api.get("/reflections/stats/me"),
            api.get("/content/topics/tree"),
            api.get("/plan/today"),
            api.get("/analytics/activity").catch((err: unknown) => {
              setActivityLoadError(err instanceof Error ? err.message : "Failed to load activity");
              return null;
            })
          ]);
        setGoals(goalsRes.data);
        setQuests(questsRes.data);
        setSessionStats(sesRes.data);
        setReflectionStats(refRes.data);
        setTopics(topicsRes.data);
        setTopicsError(null);
        setPlanItems(planRes.data);
        if (activityRes != null) {
          setActivityLoadError(null);
          const raw = activityRes.data;
          setActivityEvents(Array.isArray(raw) ? raw : []);
        } else {
          setActivityEvents([]);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await api.get("/analytics/activity");
        setActivityLoadError(null);
        const raw = res?.data;
        setActivityEvents(Array.isArray(raw) ? raw : []);
      } catch {
        setActivityLoadError("Activity refresh failed");
      }
    }, ACTIVITY_POLL_MS);
    return () => clearInterval(interval);
  }, []);

  const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const tooltipBg = isDark ? "rgb(15 23 42)" : "rgb(241 245 249)";
  const tooltipBorder = isDark ? "rgb(51 65 85)" : "rgb(203 213 225)";
  const tooltipText = isDark ? "#e2e8f0" : "#0f172a";

  const { byCategory, byApp } = useMemo(() => {
    const events = Array.isArray(activityEvents) ? activityEvents : [];
    const category: Record<ActivityCategory, number> = { Study: 0, Distraction: 0, Other: 0 };
    const appCount: Record<string, number> = {};
    for (const e of events) {
      const cat = categorizeActivity(e.appName, e.windowTitle);
      category[cat] += 1;
      const name = inferAppLabel(e.appName, e.windowTitle);
      appCount[name] = (appCount[name] ?? 0) + 1;
    }
    const byApp = Object.entries(appCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    return {
      byCategory: [
        { name: "Study", value: category.Study, fill: "#34d399" },
        { name: "Distraction", value: category.Distraction, fill: "#f59e0b" },
        { name: "Other", value: category.Other, fill: "#64748b" }
      ],
      byApp
    };
  }, [activityEvents]);

  const todayQuests = quests.slice(0, 3);

  async function handleCreateGoal() {
    setSaveError(null);
    try {
      const res = await api.post("/goals", {
        title: goalTitle,
        description: goalDescription || null,
        category: goalCategory
      });
      setGoals((prev) => [...prev, res.data]);
      setGoalTitle("");
      setGoalDescription("");
      setGoalCategory("BACKEND");
      setCreatingGoal(false);
    } catch (e) {
      setSaveError("Could not create goal. Please try again.");
    }
  }

  async function handleCreateQuest() {
    setSaveError(null);
    if (!questGoalId) {
      setSaveError("Pick a goal for this quest.");
      return;
    }
    try {
      const res = await api.post("/quests", {
        goalId: questGoalId,
        title: questTitle,
        description: questDescription || null,
        estimatedMinutes: questMinutes ? Number(questMinutes) : null,
        difficulty: questDifficulty ? Number(questDifficulty) : null,
        baseXp: questBaseXp ? Number(questBaseXp) : null
      });
      setQuests((prev) => [...prev, res.data]);
      setQuestTitle("");
      setQuestDescription("");
      setQuestMinutes("");
      setQuestDifficulty("");
      setQuestBaseXp("");
      setQuestGoalId("");
      setCreatingQuest(false);
    } catch (e) {
      setSaveError("Could not create quest. Please try again.");
    }
  }

  async function handleStartSession(questId: string) {
    setSaveError(null);
    try {
      const quest = quests.find((q) => q.id === questId);
      const minutes =
        sessionMinutes && Number(sessionMinutes) > 0
          ? Number(sessionMinutes)
          : quest?.estimatedMinutes && quest.estimatedMinutes > 0
          ? quest.estimatedMinutes
          : 25;

      const res = await api.post("/sessions/start", {
        questId,
        plannedMinutes: minutes
      });
      setActiveSession({
        id: res.data.id,
        questId: res.data.questId,
        startedAt: res.data.startedAt,
        plannedMinutes: res.data.plannedMinutes ?? null
      });
      setTotalSeconds(minutes * 60);
      setRemainingSeconds(minutes * 60);
      setTimerRunning(true);
    } catch {
      setSaveError("Could not start session. Please try again.");
    }
  }

  async function handleCompleteSession(outcome: "COMPLETED" | "PARTIAL" | "INTERRUPTED") {
    if (!activeSession) return;
    setSaveError(null);
    try {
      const completeRes = await api.post(
        `/sessions/${activeSession.id}/complete`,
        {
          outcome,
          actualMinutes: sessionMinutes ? Number(sessionMinutes) : undefined
        }
      );

      // Optional reflection in the same flow if user filled anything
      if (moodScore || focusScore || reflectionNotes.trim()) {
        await api.post(`/reflections/sessions/${activeSession.id}`, {
          moodScore: moodScore ? Number(moodScore) : undefined,
          focusScore: focusScore ? Number(focusScore) : undefined,
          notes: reflectionNotes || undefined
        });
      }

      // Refresh stats after session completion
      const [sesRes, refRes] = await Promise.all([
        api.get("/sessions/stats/me"),
        api.get("/reflections/stats/me")
      ]);
      setSessionStats(sesRes.data);
      setReflectionStats(refRes.data);

      setActiveSession(null);
      setSessionMinutes("");
      setMoodScore("");
      setFocusScore("");
      setReflectionNotes("");
      setTimerRunning(false);
      setRemainingSeconds(null);
      setTotalSeconds(null);

      // Also refresh quests in case status or XP changes later
      setQuests((prev) =>
        prev.map((q) =>
          q.id === completeRes.data.questId ? { ...q, status: completeRes.data.outcome === "COMPLETED" ? "COMPLETED" : q.status } : q
        )
      );
    } catch {
      setSaveError("Could not finish session. Please try again.");
    }
  }

  async function handleCreateQuestFromTopic(topic: TopicNode) {
    setSaveError(null);
    if (!questGoalId) {
      setSaveError("Pick a goal in the quest section before using the learning map.");
      return;
    }
    try {
      const res = await api.post("/quests", {
        goalId: questGoalId,
        title: topic.title,
        description: topic.description || `Learn: ${topic.slug}`,
        estimatedMinutes: 30,
        difficulty: topic.difficulty ?? 2,
        baseXp: 15
      });
      setQuests((prev) => [...prev, res.data]);
    } catch {
      setSaveError("Could not create quest from topic. Please try again.");
    }
  }

  function renderTopicNode(node: TopicNode, depth = 0): JSX.Element {
    return (
      <div key={node.id} className="mb-1">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[11px] text-slate-800 dark:text-slate-200" style={{ paddingLeft: depth * 10 }}>
            <span className="font-semibold">{node.title}</span>
            {node.difficulty != null && (
              <span className="ml-1 text-slate-500">· diff {node.difficulty}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleCreateQuestFromTopic(node)}
            disabled={!questGoalId}
            className="text-[10px] px-2 py-0.5 rounded-md border border-sky-500 text-sky-300 hover:bg-sky-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add quest
          </button>
        </div>
        {node.children && node.children.length > 0 && (
          <div className="mt-0.5">
            {node.children.map((child) => renderTopicNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  async function handlePlanStatusChange(
    itemId: string,
    status: "PLANNED" | "DONE" | "SKIPPED"
  ) {
    try {
      const res = await api.patch(`/plan/items/${itemId}`, { status });
      setPlanItems((prev) =>
        prev.map((i) =>
          i.id === itemId
            ? {
                ...i,
                status: res.data.status
              }
            : i
        )
      );
    } catch {
      setSaveError("Could not update today plan item. Please try again.");
    }
  }

  async function handleDownloadCalendar() {
    setSaveError(null);
    try {
      const res = await api.get("/calendar/ics", { responseType: "blob" });
      const blob = new Blob([res.data], { type: "text/calendar" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "adhd-plan.ics";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setSaveError("Could not download calendar file. Please try again.");
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <header>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
          Hey {user.name || "friend"},
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-500 dark:text-slate-400">
          This is your small corner to move 1–2 steps today. Not everything.
        </p>
      </header>

      {loading ? (
        <div className="text-sm text-slate-500 dark:text-slate-500 dark:text-slate-400">Loading your world...</div>
      ) : (
        <>
          <section className="grid md:grid-cols-3 gap-4">
            <div className="col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-3">
                Today&apos;s quests
              </h2>
              {todayQuests.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-500 dark:text-slate-400">
                  No quests yet. Start by defining one tiny goal like
                  &quot;Read about HTTP methods for 20 minutes&quot;.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {todayQuests.map((q) => (
                    <li
                      key={q.id}
                      className="flex items-start justify-between gap-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-3 py-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {q.title}
                        </div>
                        {q.description && (
                          <div className="text-xs text-slate-500 dark:text-slate-500 dark:text-slate-400">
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
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                          {q.status.toLowerCase()}
                        </span>
                        <button
                          type="button"
                          className="text-[11px] px-2 py-0.5 rounded-md border border-emerald-500 text-emerald-300 hover:bg-emerald-500/10 transition-colors"
                          onClick={() => handleStartSession(q.id)}
                          disabled={
                            !!activeSession && activeSession.questId !== q.id
                          }
                        >
                          {activeSession?.questId === q.id
                            ? "Session running"
                            : "Start focus session"}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-xs space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-1">
                  Consistency (forgiving)
                </h2>
                <div className="mood-emoji" aria-label="recent mood">
                  {moodEmoji}
                </div>
              </div>
              {sessionStats && (
                <div className="space-y-1">
                  <p className="text-slate-600 dark:text-slate-300">
                    You showed up on{" "}
                    <span className="font-semibold">
                      {sessionStats.currentWeekActiveDays}
                    </span>{" "}
                    day(s) this week.
                  </p>
                  <p className="text-slate-500 dark:text-slate-500 dark:text-slate-400">
                    XP gained last 30 days:{" "}
                    <span className="text-sky-400 font-semibold">
                      {sessionStats.totalXpLast30Days}
                    </span>
                  </p>
                  <p className="text-slate-500 dark:text-slate-500 dark:text-slate-400">
                    Comebacks after gaps:{" "}
                    <span className="text-emerald-400 font-semibold">
                      {sessionStats.comebackCountLast30Days}
                    </span>
                  </p>
                </div>
              )}
              {reflectionStats && (
                <div className="pt-2 border-t border-slate-800 space-y-1">
                  <p className="text-slate-600 dark:text-slate-300 flex items-center justify-between">
                    <span>Avg mood last 30d:</span>
                    <span className="font-semibold">
                      {reflectionStats.averageMoodLast30Days
                        ? reflectionStats.averageMoodLast30Days.toFixed(1)
                        : "–"}
                    </span>
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 flex items-center justify-between">
                    <span>Avg focus last 30d:</span>
                    <span className="font-semibold">
                      {reflectionStats.averageFocusLast30Days
                        ? reflectionStats.averageFocusLast30Days.toFixed(1)
                        : "–"}
                    </span>
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>Reflections logged:</span>
                    <span className="font-semibold">
                      {reflectionStats.reflectionCountLast30Days}
                    </span>
                  </p>
                </div>
              )}
              {activeSession && (
                <div className="mt-3 border border-emerald-500/40 rounded-xl p-3 space-y-2 bg-gradient-to-br from-emerald-500/10 via-sky-500/5 to-violet-500/10 shadow-[0_0_25px_rgba(56,189,248,0.4)]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Current focus session
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Be kind to yourself. Even a partial attempt counts.
                      </p>
                    </div>
                    <div className="flex flex-col items-center justify-center w-24 h-24 rounded-full border border-emerald-400/60 bg-slate-100 dark:bg-slate-950/60 shadow-[0_0_30px_rgba(52,211,153,0.45)]">
                      <span className="text-[0.6rem] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Focus
                      </span>
                      <span className="text-xl font-semibold text-emerald-300 tabular-nums">
                        {formattedTimer}
                      </span>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={5}
                    placeholder="Minutes you aimed for / actually spent"
                    value={sessionMinutes}
                    onChange={(e) => setSessionMinutes(e.target.value)}
                    className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={5}
                      placeholder="Mood 1–5"
                      value={moodScore}
                      onChange={(e) => setMoodScore(e.target.value)}
                      className="w-1/3 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                    <input
                      type="number"
                      min={1}
                      max={5}
                      placeholder="Focus 1–5"
                      value={focusScore}
                      onChange={(e) => setFocusScore(e.target.value)}
                      className="w-1/3 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <textarea
                    placeholder="Optional notes (what helped / what got in the way)"
                    value={reflectionNotes}
                    onChange={(e) => setReflectionNotes(e.target.value)}
                    className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleCompleteSession("COMPLETED")}
                      className="flex-1 rounded-md bg-emerald-500 text-slate-950 text-[11px] font-medium py-1.5 hover:bg-emerald-400 transition-colors"
                    >
                      Mark as completed
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompleteSession("PARTIAL")}
                      className="flex-1 rounded-md bg-sky-500 text-slate-950 text-[11px] font-medium py-1.5 hover:bg-sky-400 transition-colors"
                    >
                      Mark as partial
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompleteSession("INTERRUPTED")}
                      className="flex-1 rounded-md bg-slate-600 dark:bg-slate-700 text-white dark:text-slate-50 text-[11px] font-medium py-1.5 hover:bg-slate-600 transition-colors"
                    >
                      Got interrupted
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="mt-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-1">
              Real-time activity
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Study vs distraction vs other (last 100 events). Refreshes every 30s.
            </p>
            {activityLoadError ? (
              <div className="text-sm text-amber-600 dark:text-amber-400">
                <p>{activityLoadError}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Check that the backend is running and you’re logged in. Activity will retry every 30s.
                </p>
              </div>
            ) : activityEvents.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-500">
                No activity yet. Link the desktop agent and keep it running.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                <div className="min-h-[260px]">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Study vs distraction</p>
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={byCategory}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={90}
                        paddingAngle={2}
                        isAnimationActive
                        animationDuration={800}
                        animationEasing="ease-out"
                        label={({ name, value }: { name: string; value: number }) => `${name}: ${value}`}
                      >
                        {byCategory.map((entry, i) => (
                          <Cell key={entry.name} fill={entry.fill} stroke="rgba(0,0,0,0.2)" strokeWidth={1} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          border: `1px solid ${tooltipBorder}`,
                          borderRadius: "8px",
                          color: tooltipText
                        }}
                        labelStyle={{ color: tooltipText }}
                        itemStyle={{ color: tooltipText }}
                        formatter={(value: number) => [`${value} samples`, ""]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="min-h-[260px]">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Top apps (by activity count)</p>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={byApp} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
                      <XAxis type="number" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="name" width={80} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          border: `1px solid ${tooltipBorder}`,
                          borderRadius: "8px",
                          color: tooltipText
                        }}
                        labelStyle={{ color: tooltipText }}
                        itemStyle={{ color: tooltipText }}
                        formatter={(value: number) => [`${value} samples`, "Count"]}
                        labelFormatter={(label: string) => `App: ${label}`}
                      />
                      <Bar dataKey="count" fill="#38bdf8" radius={[0, 4, 4, 0]} isAnimationActive animationDuration={800} animationEasing="ease-out" name="Samples" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </section>

          <section className="mt-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-sm space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Today&apos;s assisted plan
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-500 dark:text-slate-400">
                  We pick up to three quests so you don&apos;t have to decide
                  everything from scratch.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCalendar}
                className="text-[11px] rounded-md border border-slate-700 px-2 py-1 text-slate-800 dark:text-slate-200 hover:border-sky-500 hover:text-sky-300 transition-colors"
              >
                Download calendar file
              </button>
            </div>
            {planItems.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-500">
                No plan for today yet. Add at least one quest and refresh, or
                we&apos;ll generate one automatically next time.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {planItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-3 py-2"
                  >
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {item.questTitle}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Goal: {item.goalTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {item.plannedStartAt
                          ? new Date(item.plannedStartAt).toLocaleTimeString(
                              [],
                              { hour: "2-digit", minute: "2-digit" }
                            )
                          : "Any time today"}
                        {item.estimatedMinutes
                          ? ` • ${item.estimatedMinutes} min`
                          : ""}
                        {item.baseXp ? ` • XP ${item.baseXp}` : ""}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                        {item.status.toLowerCase()}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handlePlanStatusChange(item.id, "DONE")}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors"
                        >
                          Done
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handlePlanStatusChange(item.id, "SKIPPED")
                          }
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-600 dark:bg-slate-700 text-white dark:text-slate-50 hover:bg-slate-600 transition-colors"
                        >
                          Skip
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="grid md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-sm">
              <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
                Your goals
              </h2>
              <div className="space-y-3">
                {goals.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-500 dark:text-slate-400">
                    No goals yet. Start with one small, kind intention.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {goals.map((g) => (
                      <li key={g.id} className="flex justify-between text-xs">
                        <span className="text-slate-800 dark:text-slate-200">{g.title}</span>
                        <span className="text-slate-500">
                          {g.category.toLowerCase()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => setCreatingGoal((v) => !v)}
                  className="mt-1 inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] text-slate-800 dark:text-slate-100 hover:border-sky-500 hover:text-sky-300 transition-colors"
                >
                  {creatingGoal ? "Cancel" : "Add a tiny goal"}
                </button>

                {creatingGoal && (
                  <div className="mt-2 space-y-2 border border-slate-200 dark:border-slate-800 rounded-md p-2 bg-slate-100 dark:bg-slate-950/60">
                    <input
                      type="text"
                      placeholder="Goal title (e.g. Finish Spring Boot basics)"
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                    <textarea
                      placeholder="Optional description"
                      value={goalDescription}
                      onChange={(e) => setGoalDescription(e.target.value)}
                      className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                      rows={2}
                    />
                    <select
                      value={goalCategory}
                      onChange={(e) => setGoalCategory(e.target.value)}
                      className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      <option value="BACKEND">Backend</option>
                      <option value="DSA">DSA</option>
                      <option value="LIFE">Life admin</option>
                      <option value="SELF_CARE">Self-care</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleCreateGoal}
                      disabled={!goalTitle.trim()}
                      className="w-full rounded-md bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 text-xs font-medium py-1.5 hover:bg-sky-400 transition-colors"
                    >
                      Save goal
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-sm">
              <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
                Quick quest creator
              </h2>
              <div className="space-y-2 text-xs">
                <p className="text-slate-500 dark:text-slate-500 dark:text-slate-400">
                  Turn a goal into one tiny quest you can attempt today.
                </p>
                <select
                  value={questGoalId}
                  onChange={(e) => setQuestGoalId(e.target.value)}
                  className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value="">Pick a goal</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Quest title (e.g. Watch REST controller video)"
                  value={questTitle}
                  onChange={(e) => setQuestTitle(e.target.value)}
                  className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <textarea
                  placeholder="Optional details or link"
                  value={questDescription}
                  onChange={(e) => setQuestDescription(e.target.value)}
                  className="w-full rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  rows={2}
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={5}
                    placeholder="Minutes"
                    value={questMinutes}
                    onChange={(e) => setQuestMinutes(e.target.value)}
                    className="w-1/3 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <input
                    type="number"
                    min={1}
                    max={5}
                    placeholder="Difficulty 1–5"
                    value={questDifficulty}
                    onChange={(e) => setQuestDifficulty(e.target.value)}
                    className="w-1/3 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="XP"
                    value={questBaseXp}
                    onChange={(e) => setQuestBaseXp(e.target.value)}
                    className="w-1/3 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                {saveError && (
                  <div className="text-[11px] text-red-400 bg-red-950/40 border border-red-800 rounded px-2 py-1">
                    {saveError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleCreateQuest}
                  disabled={!questTitle.trim() || !questGoalId}
                  className="w-full rounded-md bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 text-xs font-medium py-1.5 hover:bg-emerald-400 transition-colors"
                >
                  Save quest
                </button>
              </div>
            </div>
          </section>

          <section className="mt-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-sm">
            <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
              Backend learning map
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              These topics mirror a real backend learning journey. Pick a goal above, then
              tap &quot;Add quest&quot; next to a topic to drop a tiny step into your queue.
            </p>
            {topicsError && (
              <p className="text-[11px] text-red-400 mb-2">
                Could not load topics. You can still create quests manually.
              </p>
            )}
            {topics.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-500">Loading topics or none configured yet.</p>
            ) : (
              <div className="max-h-64 overflow-y-auto pr-1">
                {topics.map((t) => renderTopicNode(t))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

