import React, {
  useState,
  useEffect,
  useRef,
  createContext,
  useContext,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Sunrise,
  Sun,
  Moon,
  ChartNoAxesCombined,
  Crown,
  Feather,
  BookOpen,
  Dumbbell,
  Briefcase,
  Heart,
  Target,
  LayoutDashboard,
  ListChecks,
  ChartColumn,
  Settings2,
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  NotebookPen,
  Play,
  SquarePen,
  Clock3,
  Check,
  Pencil,
  X,
} from "lucide-react";
import { Compass, Fingerprint, RotateCcw, Sparkles, Link2 } from "lucide-react";
import "./style.css";
import { planOn } from "./model.mjs";
import {
  monday,
  causes,
  unit,
  report,
  forecast,
  validV2,
  themes,
} from "./insights.mjs";

import {
  VERSION,
  identityHints,
  standardAction,
  recoveryFor,
  makeCheckin,
  metrics,
  validateExtras,
} from "./model.mjs";
const icons = [
  ChartNoAxesCombined,
  Crown,
  Feather,
  BookOpen,
  Dumbbell,
  Briefcase,
  Heart,
  Target,
];
const Planner = createContext(null),
  usePlan = () => useContext(Planner);
const pad = (n) => String(n).padStart(2, "0"),
  date = (d) =>
    d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()),
  today = () => date(new Date()),
  dt = (k) => new Date(k + "T12:00:00"),
  shift = (k, n) => {
    let d = dt(k);
    d.setDate(d.getDate() + n);
    return date(d);
  },
  weekday = (k) => (dt(k).getDay() + 6) % 7,
  fmt = (k, long = false) =>
    dt(k).toLocaleDateString("en-US", {
      weekday: long ? "long" : "short",
      month: long ? "long" : "short",
      day: "numeric",
    }),
  key = "oneMorePlannerV1:" + location.pathname.replace(/index.html$/, "");
const periods = ["Morning", "Afternoon", "Evening"],
  pics = icons,
  days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  modes = ["Minimum", "Target", "One more"];
const prompts = [
  [
    "Explain the concept without notes.",
    "Change one input and predict the result.",
    "Check the timing of each cash flow.",
    "Rebuild the calculation in Excel.",
    "Write down one mistake and its cause.",
    "Create a practice question for tomorrow.",
    "Repeat a problem you got wrong this week.",
  ],
  [
    "Look for checks, captures and threats.",
    "Calculate the full line before moving.",
    "Find your opponent’s strongest reply.",
    "Revisit the first mistake from a recent game.",
    "Identify an undefended piece.",
    "Explain one tactical motif aloud.",
    "Retry the puzzles you missed this week.",
  ],
  [
    "Give the character a concrete goal.",
    "Introduce an unexpected obstacle.",
    "Show the emotion through physical detail.",
    "Give two speakers opposing intentions.",
    "Cut an explanatory sentence.",
    "End with a choice that costs something.",
    "Read the scene aloud and revise one line.",
  ],
];
const left = (t) =>
  t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : t.remaining;

function initial() {
  let stored;
  try {
    stored = localStorage.getItem(key);
  } catch {
    stored = null;
  }
  let current = today(),
    db = JSON.parse(stored || "null") || {
      first: current,
      plans: {},
      logs: {},
      notes: {},
      timer: null,
    };
  if (!Object.keys(db.plans).length)
    db.plans[current] = [
      "Finance studies",
      "Chess practice",
      "Book writing",
    ].map((name, i) => ({
      id: String(i),
      name,
      p: i,
      pic: i,
      task: [
        "Solve one time value of money problem",
        "Solve five tactics and review mistakes",
        "Draft a scene with a clear conflict",
      ][i],
      mins: [
        [10, 45, 55],
        [5, 20, 25],
        [10, 30, 40],
      ][i],
      days: [0, 1, 2, 3, 4, 5, 6],
    }));
  return db;
}
function App() {
  const [current, setCurrent] = useState(today),
    [view, setView] = useState(current),
    [page, setPage] = useState(0),
    [modal, show] = useState(null),
    [db, setDb] = useState(initial),
    [error, setError] = useState(false);
  useEffect(() => {
    document.body.dataset.theme = db.theme || themes[0];
    document.body.classList.toggle("compact", !!db.compact);
    document.body.classList.toggle("still", !!db.motion);
  }, [db.theme, db.compact, db.motion]);
  function change(fn) {
    setDb((old) => {
      const draft = structuredClone(old);
      fn(draft);
      return draft;
    });
  }
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(db));
      setError(false);
    } catch {
      setError(true);
    }
  }, [db]);
  useEffect(() => {
    const h = setInterval(() => {
      if (current !== today()) {
        setCurrent(today());
        setView(today());
        setPage(0);
        show(null);
      }
    }, 1000);
    return () => clearInterval(h);
  }, [current]);
  function go(i, k = current) {
    setPage(i);
    setView(k);
    scrollTo(0, 0);
  }
  const plan = (k) =>
      db.plans[
        Object.keys(db.plans)
          .sort()
          .filter((x) => x <= k)
          .pop()
      ] || [],
    list = (k) => plan(k).filter((t) => t.days.includes(weekday(k))),
    log = (k, t) => db.logs[k]?.[t.id],
    count = (k) => list(k).filter((t) => log(k, t)).length;
  function streak() {
    let n = 0,
      k = current;
    if (!count(k)) k = shift(k, -1);
    while (k >= db.first) {
      if (list(k).length) {
        if (!count(k)) break;
        n++;
      }
      k = shift(k, -1);
    }
    return n;
  }

  function complete(t, mode, evidence = "", recover = false, extra = {}) {
    change((d) => {
      if (mode === null) delete d.logs[view][t.id];
      else
        (d.logs[view] ??= {})[t.id] = {
          ...makeCheckin(
            d,
            view,
            t,
            mode,
            evidence,
            recover || !!recoveryFor(d, view, t),
          ),
          ...extra,
        };
      if (d.timer?.id === t.id && d.timer.date === view) d.timer = null;
    });
    show(null);
  }
  const ctx = {
    db,
    change,
    view,
    current,
    page,
    go,
    show,
    plan,
    list,
    log,
    count,
    streak,
    complete,
  };
  const add = (
    <button className="primary" onClick={() => show({ type: "editor" })}>
      <Plus />
      Add routine
    </button>
  );
  return (
    <Planner.Provider value={ctx}>
      <header>
        <div className="wrap row">
          <strong>
            <img src="./192.png" alt="" width="34" />
            One More
          </strong>
          <nav>
            {[
              LayoutDashboard,
              ListChecks,
              Compass,
              ChartColumn,
              NotebookPen,
            ].map((Icon, i) => (
              <button
                key={i}
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {["Today", "Routines", "Purpose", "Progress", "Journal"][i]}
              </button>
            ))}
          </nav>
          <button
            aria-label="Settings"
            onClick={() => show({ type: "settings" })}
          >
            <Settings2 />
          </button>
        </div>
      </header>
      <main key={page} className="wrap">
        {error && (
          <p role="alert">
            Storage unavailable. Export a backup before closing.
          </p>
        )}
        {page === 4 ? (
          <Journal />
        ) : page === 2 ? (
          <Purpose />
        ) : page === 1 ? (
          <>
            <div className="row top">
              <h2>Routines</h2>
              {add}
            </div>
            <p>
              Changes apply from today onward. Select a routine to adjust its
              days and three effort levels.
            </p>
            {plan(current).map((t) => (
              <Task t={t} key={t.id} edit />
            ))}
          </>
        ) : (
          <>
            {page === 0 && <Hero />}
            <div className="grid">
              <section>
                <div className="row top">
                  <h2>
                    {page === 3
                      ? "Progress"
                      : view === current
                        ? "Today’s plan"
                        : "Past plan"}
                  </h2>
                  {view !== current ? (
                    <button className="soft" onClick={() => go(page)}>
                      Back to today
                    </button>
                  ) : (
                    page === 0 && add
                  )}
                </div>
                {page === 3 ? (
                  <Progress />
                ) : (
                  <>
                    <NextStep />
                    <Recovery />{" "}
                    {periods.map((p, i) => {
                      const Icon = [Sunrise, Sun, Moon][i],
                        tasks = list(view).filter((t) => t.p === i);
                      return (
                        <React.Fragment key={p}>
                          <div className="tag period">
                            <Icon />
                            {p}
                            <small>
                              · {["Before noon", "12 – 6 pm", "After 6 pm"][i]}
                            </small>
                            <span className="period-count">
                              {tasks.filter((t) => log(view, t)).length}/
                              {tasks.length}
                            </span>
                          </div>
                          <Block p={p} i={i} />
                          {tasks.length ? (
                            tasks.map((t) => <Task key={t.id} t={t} />)
                          ) : (
                            <small>No routines planned</small>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </>
                )}
              </section>
              <aside>
                <Week />
                {page === 0 && (
                  <>
                    <Mood />
                    <Followups />
                    <section className="card">
                      <Interruptions key={view} />
                    </section>
                  </>
                )}
                <section className="card">
                  <h3 className="tag">
                    <NotebookPen />
                    Daily reflection
                  </h3>
                  <p className="muted">
                    What worked? What’s one thing to try next?
                  </p>
                  <textarea
                    aria-label="Daily reflection"
                    rows={4}
                    maxLength={4000}
                    placeholder="Write a few lines…"
                    value={db.notes[view] || ""}
                    onChange={(e) => {
                      let value = e.target.value;
                      change((d) => (d.notes[view] = value));
                    }}
                  />
                  {db.notes[view] && !error && (
                    <small>Saved on this device</small>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
      {modal && <Modal {...modal} />}
    </Planner.Provider>
  );
}
function Hero() {
  const { view, current, list, count } = usePlan(),
    n = count(view),
    total = list(view).length,
    pct = total ? Math.round((n * 100) / total) : 0,
    h = new Date().getHours();
  return (
    <section className="hero">
      <div className="tag">
        <CalendarDays />
        {fmt(view, true)}
      </div>
      <h1>
        {view !== current
          ? "Daily review"
          : pct === 100
            ? "Day complete!"
            : h < 12
              ? "Good morning."
              : h < 18
                ? "Good afternoon."
                : "Good evening."}
      </h1>
      <div className="meter">
        <div className="row">
          <span>
            {n} of {total} routines complete
          </span>
          {pct}%
        </div>
        <div className="track">
          <div style={{ width: pct + "%" }} />
        </div>
      </div>
    </section>
  );
}
function Task({ t, edit }) {
  const { view, log, db, show, complete } = usePlan(),
    l = log(view, t),
    Icon = icons[t.pic],
    open = () => show({ type: edit ? "editor" : "focus", t });
  return (
    <article className={"card row task"}>
      <div className={"tile c" + t.pic}>
        <Icon />
      </div>
      <button className="copy" onClick={open}>
        <h3>{t.name}</h3>
        <small>{t.task}</small>
        {t.cue && (
          <small className="cue">
            <Link2 /> After {t.cue}
          </small>
        )}
        {l?.mode === 2 && (
          <span className="mini-badge">One more completed</span>
        )}
        {l?.recoveredFrom && !db.logs[l.recoveredFrom]?.[t.id] && (
          <span className="mini-badge recovery-tag">Restart logged</span>
        )}
        <div className="tag meta">
          <Clock3 />
          {edit
            ? periods[t.p] +
              " · " +
              (t.days.length === 7
                ? "Every day"
                : t.days.map((i) => days[i]).join(", "))
            : l
              ? modes[l.mode] + " · " + l.min + " min"
              : t.mins[1] + " min · " + t.mins[0] + " min minimum"}
        </div>
      </button>
      {edit ? (
        <button aria-label="Edit routine" onClick={open}>
          <Pencil />
        </button>
      ) : (
        <>
          <button className="start" aria-label="Focus session" onClick={open}>
            {l ? <SquarePen /> : <Play />}
            <span>
              {l
                ? "Edit"
                : db.timer?.id === t.id && db.timer.date === view
                  ? "Resume"
                  : "Focus"}
            </span>
          </button>
          <button
            className={"check " + (l ? "done" : "")}
            aria-label={
              (l
                ? "Undo "
                : db.journal?.[view]?.gentle
                  ? "Complete minimum "
                  : "Complete target ") + t.name
            }
            onClick={() => {
              if (
                !l ||
                (!l.evidence && l.actual == null && l.output == null) ||
                confirm("Remove this check-in and its session details?")
              )
                complete(t, l ? null : db.journal?.[view]?.gentle ? 0 : 1);
            }}
          >
            {l && <Check />}
          </button>
        </>
      )}
    </article>
  );
}
function Week() {
  const { view, current, db, go, page, count, list, streak } = usePlan();
  let a = Array.from({ length: 7 }, (_, i) => shift(view, i - weekday(view))),
    elapsed = a.filter((k) => k <= current);

  const n = streak();
  return (
    <section className="card">
      <div className="row">
        <h3>{a.includes(current) ? "This week" : "Week of " + fmt(a[0])}</h3>
        <div className="tag">
          <button
            aria-label="Previous week"
            disabled={a[0] <= db.first}
            onClick={() => go(page, shift(a[0], -1))}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next week"
            disabled={a[6] >= current}
            onClick={() => go(page, shift(a[0], 7))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="week">
        {a.map((k, i) => (
          <button
            key={k}
            className={
              "day " +
              (k === view ? "selected " : "") +
              (count(k) ? (count(k) === list(k).length ? "full" : "hit") : "")
            }
            disabled={k > current || k < db.first}
            onClick={() => go(page, k)}
          >
            <small>{days[i][0]}</small>
            <b>{dt(k).getDate()}</b>
          </button>
        ))}
      </div>
      <div className="stats">
        <div>
          <small>Current streak</small>
          <b>
            {n} day{n !== 1 ? "s" : ""}
          </b>
        </div>
        <div>
          <small>Week check-ins</small>
          <b>{elapsed.reduce((v, k) => v + count(k), 0)}</b>
        </div>
      </div>
    </section>
  );
}
function useDay() {
  const { db, view, change } = usePlan();
  return [
    db.journal?.[view] || {},
    (f, v) =>
      change((d) => {
        const j = ((d.journal ??= {})[view] ??= {});
        if (v === undefined) delete j[f];
        else j[f] = v;
      }),
  ];
}
function Fields({ fields, data, set }) {
  return Object.entries(fields).map(([f, label]) => (
    <label key={f}>
      {label}
      <textarea
        rows={2}
        maxLength={2000}
        value={data[f] || ""}
        onChange={(e) => set(f, e.target.value)}
      />
    </label>
  ));
}
function Mood({ full = false }) {
  const [j, set] = useDay(),
    { go, view } = usePlan();
  return (
    <section className="card">
      <h3 className="tag">
        <Heart />
        Daily check-in
      </h3>
      <p className="muted">1 is low · 5 is high. Tap again to clear.</p>
      {Object.entries({
        mood: "Mood",
        energy: "Energy",
        drive: "Motivation",
      }).map(([key, label]) => (
        <div className="scale" key={key}>
          <b>{label}</b>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              aria-label={label + " " + n}
              aria-pressed={j[key] === n}
              onClick={() => set(key, j[key] === n ? undefined : n)}
            >
              {n}
            </button>
          ))}
        </div>
      ))}
      <label className="toggle">
        <input
          type="checkbox"
          checked={!!j.gentle}
          onChange={(e) => set("gentle", e.target.checked)}
        />
        Start with minimums
      </label>
      {j.gentle ? (
        <small>New focus sessions and quick checks start at the minimum.</small>
      ) : j.drive <= 2 || j.energy <= 2 ? (
        <small>Try a minimum if a full session feels like too much.</small>
      ) : null}
      {!full && (
        <button className="wide soft" onClick={() => go(4, view)}>
          Open journal
        </button>
      )}
    </section>
  );
}
function Block({ i, p }) {
  const [j, set] = useDay();
  return (
    <details className="block">
      <summary>
        {j["goal" + i] || "Set an objective"}{" "}
        {j["close" + i] ? " · Reviewed" : ""}
      </summary>
      <Fields
        data={j}
        set={set}
        fields={{
          ["goal" + i]: p + " objective",
          ["close" + i]: p + " review and next step",
        }}
      />
    </details>
  );
}
function Interruptions({ task }) {
  const [j, set] = useDay(),
    { list, view } = usePlan(),
    items = j.breaks || [],
    tasks = list(view);
  return (
    <details className="block">
      <summary>
        Distractions · {items.filter((b) => !task || b.id === task.id).length}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          set("breaks", [
            ...items,
            {
              cause: f.get("cause"),
              detail: f.get("detail"),
              min: +f.get("minutes"),
              id: task?.id || f.get("link"),
            },
          ]);
          e.target.reset();
        }}
      >
        {!task && (
          <label>
            Related routine
            <select name="link">
              <option value="">General</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="row">
          <label>
            Distraction
            <select name="cause">
              {causes.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Minutes lost
            <input
              type="number"
              name="minutes"
              required
              min="1"
              max="1440"
              defaultValue="5"
            />
          </label>
        </div>
        <label>
          What interrupted you?
          <input name="detail" maxLength={180} />
        </label>
        <button className="soft">Log distraction</button>
      </form>
      {items.map(
        (b, i) =>
          (!task || b.id === task.id) && (
            <div className="row log" key={i}>
              <span>
                {b.cause} · {b.min} min {tasks.find((t) => t.id === b.id)?.name}{" "}
                {b.detail}
              </span>
              <button
                aria-label="Remove distraction"
                onClick={() =>
                  set(
                    "breaks",
                    items.filter((_, n) => n !== i),
                  )
                }
              >
                <X />
              </button>
            </div>
          ),
      )}
    </details>
  );
}
function Followups() {
  const { db, current, change } = usePlan();
  const items = Object.entries(db.journal || {})
    .flatMap(([date, j]) => (j.people || []).map((p, i) => ({ ...p, date, i })))
    .filter((p) => p.due && !p.done)
    .sort((a, b) => a.due.localeCompare(b.due));
  if (!items.length) return null;
  return (
    <section className="card">
      <h3>Follow-ups</h3>
      {items.map((p) => (
        <div className="row log" key={p.date + p.i}>
          <span>
            <b>{p.name}</b> · {p.action}
            <br />
            <small>
              {p.due < current ? "Overdue · " : ""}
              {p.due}
            </small>
          </span>
          <button
            className="soft"
            aria-label={"Finish follow-up with " + p.name}
            onClick={() =>
              change((d) => (d.journal[p.date].people[p.i].done = true))
            }
          >
            <Check />
          </button>
        </div>
      ))}
    </section>
  );
}
function People() {
  const [j, set] = useDay(),
    { view } = usePlan(),
    people = j.people || [];
  return (
    <section className="card">
      <h3 className="tag">
        <Heart />
        Relationships & service
      </h3>
      <p className="muted">
        Record a conversation or a way you helped. Follow-ups appear here and on
        Today.
      </p>
      <form
        key={view}
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.target));
          if (!f.name.trim() || !f.action.trim())
            return alert("Enter a person and an action.");
          set("people", [...people, { ...f, done: false }]);
          e.target.reset();
        }}
      >
        <div className="row">
          <label>
            Person or group
            <input name="name" required maxLength={100} />
          </label>
          <label>
            Kind
            <select name="kind">
              <option>Connection</option>
              <option>Service</option>
            </select>
          </label>
        </div>
        <label>
          What did you do?
          <input name="action" maxLength={400} required />
        </label>
        <label>
          Follow up on (optional)
          <input name="due" type="date" min={view} max="9999-12-31" />
        </label>
        <button className="soft">Save interaction</button>
      </form>
      {people.map((p, i) => (
        <div className="log" key={i}>
          <div className="row">
            <b>
              {p.name} · {p.kind}
            </b>
            <button
              aria-label="Remove interaction"
              onClick={() => {
                if (confirm("Remove this interaction?"))
                  set(
                    "people",
                    people.filter((_, n) => n !== i),
                  );
              }}
            >
              <X />
            </button>
          </div>
          {p.action}
          {p.due && (
            <label className="toggle">
              <input
                type="checkbox"
                checked={p.done}
                onChange={() =>
                  set(
                    "people",
                    people.map((q, n) =>
                      n === i ? { ...q, done: !p.done } : q,
                    ),
                  )
                }
              />
              Follow-up complete · {p.due}
            </label>
          )}
        </div>
      ))}
    </section>
  );
}
function Journal() {
  const { db, view, current, go, change } = usePlan(),
    [j, set] = useDay(),
    wk = monday(view),
    end = [shift(wk, 6), current].sort()[0],
    [tab, select] = useState(0),
    r = tab === 1 ? report(db, end, weekday(end) + 1) : null;
  const challenges = [
    "Ask for feedback on one small piece of work.",
    "Retry a problem you avoided.",
    "Share an idea with someone you trust.",
    "Study a mistake without judging yourself.",
    "Ask a question you usually hold back.",
    "Try a new approach for five minutes.",
    "Write the first line of a difficult task.",
  ];
  return (
    <>
      <div className="row top">
        <h2>Journal</h2>
        <input
          className="datepick"
          aria-label="Journal date"
          type="date"
          value={view}
          min={db.first}
          max={current}
          onChange={(e) => {
            let k = e.target.value;
            if (k >= db.first && k <= current) go(4, k);
          }}
        />
      </div>
      <div className="grid">
        <section>
          <div className="tabs">
            {["Daily", "Weekly", "People"].map((s, i) => (
              <button
                key={s}
                aria-pressed={tab === i}
                onClick={() => select(i)}
              >
                {s}
              </button>
            ))}
          </div>
          {tab === 0 ? (
            <>
              <section className="card">
                <h3>{fmt(view, true)}</h3>
                <Fields
                  fields={{
                    trigger: "What triggered a strong reaction?",
                    belief: "What belief held you back?",
                    reframe: "What else could be true?",
                  }}
                  data={j}
                  set={set}
                />
                <div className="challenge">
                  <h3>Daily courage challenge</h3>
                  <p>{challenges[weekday(view)]}</p>
                  <label>
                    My next step
                    <input
                      maxLength={300}
                      value={j.courage || ""}
                      onChange={(e) => set("courage", e.target.value)}
                    />
                  </label>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={!!j.brave}
                      onChange={(e) => set("brave", e.target.checked)}
                    />
                    I took a step today
                  </label>
                </div>
              </section>
              <section className="card">
                <h3>Daily review</h3>
                {periods.map((p, i) => (
                  <Block key={p} p={p} i={i} />
                ))}
                <Interruptions key={view} />
                <Fields
                  fields={{
                    win: "What went well?",
                    next: "First action tomorrow",
                  }}
                  data={j}
                  set={set}
                />
                <label>
                  Daily reflection
                  <textarea
                    maxLength={4000}
                    value={db.notes[view] || ""}
                    onChange={(e) => {
                      const s = e.target.value;
                      change((d) => (d.notes[view] = s));
                    }}
                  />
                </label>
              </section>
            </>
          ) : tab === 1 ? (
            <section className="card">
              <h3>
                {fmt(wk)} – {fmt(end)}
              </h3>
              <p>
                {r.done} of {r.total} commitments met · {r.time} recorded focus
                minutes · {r.lost} minutes lost
              </p>
              <p>
                {r.contacts} connections · {r.services} acts of service ·{" "}
                {r.rows.filter((d) => db.journal?.[d.k]?.brave).length} courage
                challenges completed
              </p>
              {r.rows.map(
                ({ k, done, total }) =>
                  k >= db.first && (
                    <div key={k} className="log">
                      <button
                        className="row wide"
                        onClick={() => {
                          go(4, k);
                          select(0);
                        }}
                      >
                        {fmt(k)}
                        <span>
                          {done} / {total} ›
                        </span>
                      </button>
                      {db.journal?.[k]?.win || db.notes[k]}
                    </div>
                  ),
              )}
              <Fields
                fields={{
                  keep: "What should stay?",
                  adjust: "What will you change?",
                  priority: "Next week’s priority",
                }}
                data={db.reviews?.[wk] || {}}
                set={(f, v) =>
                  change((d) => (((d.reviews ??= {})[wk] ??= {})[f] = v))
                }
              />
            </section>
          ) : (
            <People />
          )}
          <small>Entries save locally and are included in JSON backups.</small>
        </section>
        <aside>
          <Week />
          <Mood full />
          <Followups />
        </aside>
      </div>
    </>
  );
}
function Trends() {
  const { db, view, go } = usePlan(),
    [n, range] = useState(28),
    [id, filter] = useState(""),
    [selected, pick] = useState(view);
  const countDays = n || dt(view).getDate();
  const r = React.useMemo(
      () => report(db, view, countDays, id),
      [db, view, countDays, id],
    ),
    day = r.rows.find((d) => d.k === selected) || r.rows.at(-1),
    pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "—");
  const groups = [],
    size = n === 7 ? 1 : 7;
  for (let i = 0; i < countDays; i += size) {
    const rows = r.rows.slice(i, i + size);
    groups.push({
      k: rows[0].k,
      done: rows.reduce((v, d) => v + d.done, 0),
      total: rows.reduce((v, d) => v + d.total, 0),
    });
  }
  const tip = r.causes.length
    ? "Your biggest interruption was " +
      r.causes[0][0].toLowerCase() +
      " (" +
      r.causes[0][1] +
      " min). " +
      [
        "Move the phone out of reach.",
        "Close social tabs before starting.",
        "Try a quieter place.",
        "Agree on a protected focus window.",
        "Write one next step before you begin.",
        "Review the interruption notes in your journal.",
      ][causes.indexOf(r.causes[0][0])]
    : r.total < 3
      ? "Log a few sessions to see your patterns."
      : r.done / r.total < 0.6
        ? "Try a smaller minimum or fewer scheduled days."
        : r.modes[0] > r.done / 2
          ? "Minimums are keeping you active. Check whether your targets fit your time."
          : "Keep your current schedule and review one completed exercise this week.";
  return (
    <section className="card trends">
      <h3>Consistency</h3>
      <div className="row">
        <label>
          Activity
          <select value={id} onChange={(e) => filter(e.target.value)}>
            <option value="">All routines</option>
            {[...r.tasks].map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Period
          <select
            value={n}
            onChange={(e) => {
              range(+e.target.value);
              filter("");
              pick(view);
            }}
          >
            <option value={0}>Month to date</option>
            {[7, 28, 84].map((v) => (
              <option value={v} key={v}>
                {v} days
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="impact-stats">
        <div>
          <b>{pct(r.done, r.total)}</b>Completed
        </div>
        <div>
          <b>{r.time}m</b>Recorded focus
        </div>
        <div>
          <b>{r.plan}m</b>Planned
        </div>
      </div>
      <p className="muted">
        {r.done} of {r.total} check-ins · {r.measured} with actual time. Plans
        use target minutes.
      </p>
      <div className="bars">
        {groups.map((g) => (
          <div key={g.k} title={fmt(g.k)}>
            <small>{pct(g.done, g.total)}</small>
            <div>
              <i style={{ height: g.total ? pct(g.done, g.total) : "0%" }} />
            </div>
            <small>
              {dt(g.k).getDate()}/{dt(g.k).getMonth() + 1}
            </small>
          </div>
        ))}
      </div>
      <p className="muted">
        {size === 1 ? "Daily" : "Weekly"} completion · {fmt(r.rows[0].k)} –{" "}
        {fmt(view)}
      </p>
      <div className="heat">
        {r.rows.map((d) => (
          <button
            key={d.k}
            disabled={d.k < db.first}
            aria-pressed={day.k === d.k}
            title={fmt(d.k)}
            aria-label={d.k + " " + d.done + " of " + d.total}
            className={
              !d.total
                ? "rest"
                : d.done === d.total
                  ? "all"
                  : d.done
                    ? "some"
                    : "none"
            }
            onClick={() => pick(d.k)}
          >
            {dt(d.k).getDate()}
          </button>
        ))}
      </div>
      <p className="muted">
        Grey · rest / Peach · pending / Mint · partial / Green · complete
      </p>
      <button className="wide soft" onClick={() => go(0, day.k)}>
        {fmt(day.k)} · {day.done}/{day.total} · {day.time}m recorded ›
      </button>
      <div className="log">
        {modes.map((m, i) => (
          <div key={m} className="row measure">
            <span>{m}</span>
            <div>
              <i style={{ width: r.done ? pct(r.modes[i], r.done) : "0%" }} />
            </div>
            <b>{r.modes[i]}</b>
          </div>
        ))}
      </div>
      <p>
        Best streak · {r.best} scheduled days
        <br />
        Recovery ·{" "}
        {r.attempts
          ? pct(r.restarts, r.attempts) +
            " (" +
            r.restarts +
            "/" +
            r.attempts +
            ")"
          : "No missed sessions with a follow-up"}
      </p>
      <small>
        Recovery counts check-ins immediately after a missed scheduled session
        within this period.
      </small>
      <div className="log">
        <h3>Practice output</h3>
        {r.outputs.size ? (
          [...r.outputs].map(([u, v]) => (
            <p key={u}>
              {v} {u}
            </p>
          ))
        ) : (
          <p className="muted">Add a quantity when logging a focus session.</p>
        )}
        {scheduledGoals(db, view, id).map((t) => (
          <p key={t.id}>
            {t.name} · {forecast(db, t, view)}
          </p>
        ))}
      </div>
      <div className="log">
        <h3>Interruptions</h3>
        <p>
          {r.events} logged · {r.lost} minutes lost
        </p>
        {r.causes.map(([c, m]) => (
          <div className="row" key={c}>
            {c}
            <b>{m}m</b>
          </div>
        ))}
      </div>
      <div className="log">
        <h3>Mood & completion</h3>
        <p>
          {r.r == null
            ? "Requires five rated scheduled days with variation in both measures."
            : "Pearson r = " +
              r.r.toFixed(2) +
              " · " +
              (Math.abs(r.r) < 0.2
                ? "Little linear association"
                : r.r > 0
                  ? "Higher mood tended to accompany more completion"
                  : "Higher mood tended to accompany less completion")}
        </p>
        <small>
          {r.samples} paired days · Association alone cannot establish cause.
        </small>
      </div>
      <p className="challenge">{tip}</p>
    </section>
  );
}
function scheduledGoals(db, k, id) {
  return planOn(db, k).filter((t) => (!id || id === t.id) && t.goal && unit(t));
}
function Appearance() {
  const { db, change } = usePlan();
  return (
    <>
      <label>
        Theme
        <select
          value={db.theme || themes[0]}
          onChange={(e) => {
            let v = e.target.value;
            change((d) => (d.theme = v));
          }}
        >
          {themes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      {Object.entries({
        compact: "Compact layout",
        motion: "Reduce motion",
      }).map(([k, v]) => (
        <label className="toggle" key={k}>
          <input
            type="checkbox"
            checked={!!db[k]}
            onChange={() => change((d) => (d[k] = !d[k]))}
          />
          {v}
        </label>
      ))}
    </>
  );
}
function NextStep() {
  const { db, view } = usePlan(),
    next = db.journal?.[shift(view, -1)]?.next,
    priority = db.reviews?.[shift(monday(view), -7)]?.priority;
  return next || priority ? (
    <section className="card">
      {priority && <p>Weekly priority · {priority}</p>}
      {next && <p>First action · {next}</p>}
    </section>
  ) : null;
}

function Progress() {
  const { db, view, list, log, count, go } = usePlan();
  let a = Array.from({ length: 30 }, (_, i) => shift(view, -i)).filter(
      (k) => k >= db.first,
    ),
    map = new Map();
  for (let k of a)
    for (let t of list(k)) {
      let x = map.get(t.id) || { name: t.name, n: 0, done: 0, extra: 0 };
      x.n++;
      if (log(k, t)) {
        x.done++;
        if (log(k, t).mode === 2) x.extra++;
      }
      map.set(t.id, x);
    }

  return (
    <>
      <Trends key={view} />
      <section className="card">
        <h3>
          {a.length === 1
            ? fmt(view)
            : "Last " + a.length + " days through " + fmt(view)}
        </h3>
        <p className="muted">
          One check-in per scheduled day keeps your streak. All three levels
          count.
        </p>
        {[...map].map(([id, x]) => (
          <div className="log" key={id}>
            <div className="row">
              <b>{x.name}</b>
              {x.done} / {x.n}
            </div>
            <div className="track" style={{ background: "#eee" }}>
              <div
                style={{
                  background: "#368260",
                  width: (100 * x.done) / x.n + "%",
                }}
              />
            </div>
            <small>{x.extra} extra efforts</small>
          </div>
        ))}
      </section>
      <Impact />
      <section className="card">
        <h3>Daily history</h3>
        {a.map((k) => (
          <React.Fragment key={k}>
            <button className="wide row" onClick={() => go(0, k)}>
              {fmt(k)}
              <span>
                {count(k)} / {list(k).length} completed ›
              </span>
            </button>
            {db.notes[k] && <p className="log">{db.notes[k]}</p>}
          </React.Fragment>
        ))}
      </section>
    </>
  );
}
function Purpose() {
  const { db, change, current, plan, show } = usePlan();
  const routines = plan(current);
  return (
    <>
      <div className="row top">
        <div>
          <h2>Identity & purpose</h2>
          <p className="muted">
            Connect your daily commitments to who you want to become.
          </p>
        </div>
      </div>
      <section className="card vision-card">
        <h3 className="tag">
          <Compass /> Personal vision
        </h3>
        <label>
          What do you want your life to stand for?
          <textarea
            rows={3}
            maxLength={2000}
            value={db.vision || ""}
            placeholder="What matters most to me, and why?"
            onChange={(e) => {
              const value = e.target.value;
              change((d) => (d.vision = value));
            }}
          />
        </label>
        <small>Private to this device · included in backups</small>
      </section>
      <div className="purpose-grid">
        {routines.map((t) => {
          const Icon = icons[t.pic],
            m = metrics(db, current, t.id);
          return (
            <section className="card purpose-card" key={t.id}>
              <div className="row">
                <div className="tile-name">
                  <div className={"tile c" + t.pic}>
                    <Icon />
                  </div>
                  <h3>{t.name}</h3>
                </div>
                <button
                  aria-label={"Edit identity for " + t.name}
                  onClick={() => show({ type: "editor", t })}
                >
                  <Pencil />
                </button>
              </div>
              <p className={t.identity ? "identity-title" : "muted"}>
                {t.identity || "Define who you want to become."}
              </p>
              <p className="muted">
                {t.purpose || "Add your personal reason for practicing."}
              </p>
              <div className="purpose-evidence">
                <div className="row">
                  <b>
                    {m.done} of {m.planned}
                  </b>
                  <small>{m.rate}%</small>
                </div>
                <div className="track">
                  <div style={{ width: m.rate + "%" }} />
                </div>
                <small>Scheduled commitments met · last 30 days</small>
              </div>
              <p className="muted">Evidence from your actions</p>
              <Evidence id={t.id} />
              <button
                className="wide soft"
                onClick={() => show({ type: "editor", t })}
              >
                Edit purpose & standards
              </button>
            </section>
          );
        })}
        {!routines.length && (
          <p>No routines yet. Add one on the Routines page.</p>
        )}
      </div>
    </>
  );
}
function Evidence({ id }) {
  const { db, current } = usePlan();
  const items = Object.keys(db.logs)
    .filter((k) => k <= current && db.logs[k][id])
    .sort()
    .reverse()
    .slice(0, 3);
  return items.length ? (
    <div className="evidence-list">
      {items.map((k) => (
        <div key={k}>
          <small>
            {fmt(k)} · {modes[db.logs[k][id].mode]}
          </small>
          <p>{db.logs[k][id].evidence || "Commitment logged"}</p>
        </div>
      ))}
    </div>
  ) : (
    <p className="muted">Your completed check-ins will appear here.</p>
  );
}
function Recovery() {
  const { db, current, view, list, show } = usePlan();
  if (view !== current) return null;
  const missed = list(view)
    .map((t) => ({ t, previous: recoveryFor(db, view, t) }))
    .filter((x) => x.previous);
  if (!missed.length) return null;
  return (
    <section className="card recovery-card">
      <h3 className="tag">
        <RotateCcw /> Fresh start
      </h3>
      <p className="muted">
        A missed commitment is a chance to restart. Try your minimum today; no
        extra work is owed.
      </p>
      {missed.map(({ t, previous }) => (
        <div className="restart-row" key={t.id}>
          <div>
            <b>{t.name}</b>
            <small>
              Last missed: {fmt(previous)} · {t.mins[0]} min minimum
            </small>
          </div>
          <button
            className="soft"
            onClick={() => show({ type: "focus", t, recover: true })}
          >
            Restart
          </button>
        </div>
      ))}
    </section>
  );
}
function Impact() {
  const { db, view } = usePlan(),
    v = metrics(db, view);
  const [extra, setExtra] = useState(10),
    [perWeek, setPerWeek] = useState(5);
  return (
    <section className="card impact-card">
      <h3 className="tag">
        <Sparkles /> One More impact
      </h3>
      <div className="impact-stats">
        <div>
          <b>{v.extra}</b>
          <small>Extra actions</small>
        </div>
        <div>
          <b>{v.extraMinutes}m</b>
          <small>Logged extra time</small>
        </div>
        <div>
          <b>{v.recovered}</b>
          <small>Restarts</small>
        </div>
      </div>
      <small>
        Last 30 days · extra time is logged time above the target, not measured
        focus time.
      </small>
      <details className="editor-section">
        <summary>Explore accumulated practice time</summary>
        <label>
          Additional minutes per session{" "}
          <input
            type="number"
            min={1}
            max={60}
            value={extra}
            onChange={(e) =>
              setExtra(Math.max(1, Math.min(60, Number(e.target.value) || 1)))
            }
          />
        </label>
        <label>
          Practice days per week{" "}
          <select value={perWeek} onChange={(e) => setPerWeek(+e.target.value)}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <div className="impact-stats">
          {[1, 13, 52].map((w, i) => (
            <div key={w}>
              <b>{((extra * perWeek * w) / 60).toFixed(1)}h</b>
              <small>{["Week", "Quarter", "Year"][i]}</small>
            </div>
          ))}
        </div>
        <small>
          Illustrative time accumulation. Extra effort is optional and does not
          guarantee skill gains.
        </small>
      </details>
    </section>
  );
}

function Modal({ type, t, recover }) {
  const ref = useRef(),
    { show } = usePlan();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={() => show(null)}>
      <div className="row top">
        <h2>
          {type === "settings"
            ? "Settings"
            : type === "focus"
              ? t.name
              : t
                ? "Edit routine"
                : "Add routine"}
        </h2>
        <button aria-label="Close" onClick={() => show(null)}>
          <X />
        </button>
      </div>
      {type === "settings" ? (
        <Settings />
      ) : type === "editor" ? (
        <Editor routine={t} />
      ) : (
        <Focus t={t} recover={recover} />
      )}
    </dialog>
  );
}

function Editor({ routine }) {
  const { db, log, plan, show, current, change } = usePlan(),
    id = routine?.id;
  let t = routine || {
    name: "",
    task: "",
    pic: 3,
    p: 0,
    mins: [5, 20, 25],
    days: [0, 1, 2, 3, 4, 5, 6],
  };
  function commit(v) {
    if (
      id &&
      log(current, t) &&
      (!v || !v.days.includes(weekday(current))) &&
      !confirm("This will also remove today’s check-in. Continue?")
    )
      return;
    change((db) => {
      db.plans[current] = id
        ? plan(current).flatMap((x) => (x.id === id ? (v ? [v] : []) : [x]))
        : [...plan(current), v];
      if (
        id &&
        db.timer?.id === id &&
        (!v ||
          !v.days.includes(weekday(current)) ||
          JSON.stringify(v.mins) !== JSON.stringify(t.mins))
      )
        db.timer = null;
      if (id && (!v || !v.days.includes(weekday(current))) && db.logs[current])
        delete db.logs[current][id];
    });
    show(null);
  }
  function submit(e) {
    e.preventDefault();
    let f = new FormData(e.target),
      mins = f.getAll("min").map(Number),
      days = f.getAll("days").map(Number),
      name = f.get("activity").trim(),
      task = f.get("task").trim();
    if (
      !name ||
      !task ||
      !days.length ||
      mins[0] > mins[1] ||
      mins[1] >= mins[2]
    )
      return alert(
        "Enter an activity and action, choose days and set minimum ≤ target < one more.",
      );
    commit({
      id: id || crypto.randomUUID(),
      name,
      task,
      unit: f.get("unit").trim(),
      goal: Number(f.get("goal")),
      identity: f.get("identity").trim(),
      purpose: f.get("purpose").trim(),
      cue: f.get("cue").trim(),
      actions: f.getAll("action").map((v) => v.trim()),
      days,
      mins,
      p: +f.get("p"),
      pic: +f.get("pic"),
    });
  }

  return (
    <form onSubmit={submit}>
      <label>
        Activity
        <input name="activity" required maxLength={60} defaultValue={t.name} />
      </label>
      <label>
        What will you do?
        <input name="task" required maxLength={130} defaultValue={t.task} />
      </label>
      <div className="row">
        {[
          periods,
          [
            "Finance",
            "Chess",
            "Writing",
            "Study",
            "Exercise",
            "Work",
            "Personal",
            "Goal",
          ],
        ].map((items, j) => (
          <label key={j}>
            {j ? "Icon" : "Window"}
            <select name={j ? "pic" : "p"} defaultValue={j ? t.pic : t.p}>
              {items.map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="row">
        <label>
          Output unit
          <input
            name="unit"
            maxLength={32}
            placeholder="lessons, words…"
            defaultValue={unit(t)}
          />
        </label>
        <label>
          Total goal (optional)
          <input
            type="number"
            name="goal"
            min="0"
            max="1000000000"
            defaultValue={t.goal || ""}
          />
        </label>
      </div>
      <small>
        Progress uses matching units across all days. Set a course goal in
        lessons for a completion estimate.
      </small>
      <details className="editor-section" open>
        <summary>Your identity & purpose</summary>
        <label>
          Who are you becoming?
          <input
            name="identity"
            maxLength={240}
            defaultValue={t.identity || ""}
            placeholder={identityHints[t.pic]?.[0] || "I am becoming..."}
          />
        </label>
        <label>
          Why does this matter?
          <textarea
            rows={2}
            name="purpose"
            maxLength={400}
            defaultValue={t.purpose || ""}
            placeholder={identityHints[t.pic]?.[1] || "A meaningful reason"}
          />
        </label>
      </details>
      <details className="editor-section" open>
        <summary>Habit cue & action standards</summary>
        <label>
          Start after this existing habit
          <input
            name="cue"
            maxLength={180}
            defaultValue={t.cue || ""}
            placeholder={
              identityHints[t.pic]?.[2]?.replace("After ", "") ||
              "e.g. brushing my teeth"
            }
          />
        </label>
        {modes.map((m, i) => (
          <label key={m}>
            {m} action
            <input
              name="action"
              maxLength={180}
              defaultValue={t.actions?.[i] || ""}
              placeholder={
                identityHints[t.pic]?.[i + 3] || standardAction(t, i)
              }
            />
          </label>
        ))}
        <small>
          Leave action fields blank to use the main activity. The extra effort
          is optional.
        </small>
      </details>
      Repeat
      <div className="days">
        {days.map((x, i) => (
          <label key={x}>
            {x}
            <input
              type="checkbox"
              name="days"
              value={i}
              defaultChecked={t.days.includes(i)}
            />
          </label>
        ))}
      </div>
      Session length in minutes
      <div className="row">
        {modes.map((x, i) => (
          <label key={x}>
            {x}
            <input
              type="number"
              min={1}
              max={480}
              required
              name="min"
              defaultValue={t.mins[i]}
            />
          </label>
        ))}
      </div>
      <button className="primary wide">Save routine</button>
      {id && (
        <button
          type="button"
          className="wide accent"
          onClick={() =>
            confirm("Remove this routine from today onward?") && commit(null)
          }
        >
          Remove routine
        </button>
      )}
    </form>
  );
}
function Focus({ t, recover = false }) {
  const { db, change, log, view, current, complete } = usePlan(),
    timer = db.timer,
    active = timer?.id === t.id && timer.date === view;
  const [mode, choose] = useState(
      active
        ? timer.mode
        : (log(view, t)?.mode ??
            (recover || db.journal?.[view]?.gentle ? 0 : 1)),
    ),
    [, refresh] = useState(0);
  const [evidence, setEvidence] = useState(log(view, t)?.evidence || "");
  useEffect(() => {
    if (active && timer.end) {
      let h = setInterval(() => refresh((n) => n + 1), 500);
      return () => clearInterval(h);
    }
  }, [active, timer?.end]);
  const seconds = active ? left(timer) : t.mins[mode] * 60;
  const old = log(view, t),
    [actual, setActual] = useState(old?.actual ?? ""),
    [output, setOutput] = useState(old?.output ?? ""),
    u = old?.unit || unit(t) || "units";
  const elapsed = active
    ? Math.max(0, Math.floor((t.mins[mode] * 60 - seconds) / 60))
    : 0;
  function reset() {
    change((d) => (d.timer = null));
  }
  function select(i) {
    if (active && i !== mode) {
      if (!confirm("Reset this timer to switch levels?")) return;
      reset();
    }
    choose(i);
  }
  function toggle() {
    if (timer && !active && !confirm("Replace the other session timer?"))
      return;
    let end = active && timer.end ? 0 : Date.now() + seconds * 1000;
    change(
      (d) =>
        (d.timer = { id: t.id, date: view, mode, remaining: seconds, end }),
    );
  }
  return (
    <>
      {t.identity && (
        <p className="identity-line">
          <Fingerprint />
          {t.identity}
        </p>
      )}
      {t.cue && <p className="muted">After {t.cue}, begin this routine.</p>}
      {recover && (
        <p className="hint recovery-hint">
          Restart with the minimum. There is no catch-up debt.
        </p>
      )}
      <p>
        <b>{modes[mode]} action</b>
        <br />
        {standardAction(t, mode)}
      </p>
      {prompts[t.pic] && (
        <p className="hint">
          <b>Practice tip</b> · {prompts[t.pic][weekday(view)]}
        </p>
      )}
      <div className="row">
        {modes.map((x, i) => (
          <button
            key={x}
            className={"choice " + (mode === i ? "soft" : "")}
            onClick={() => select(i)}
          >
            {x}
            <small>{t.mins[i]} min</small>
          </button>
        ))}
      </div>
      <p className="muted">
        The minimum keeps your streak. One more is optional.
      </p>
      {current === view && (
        <>
          <div className="clock">
            {seconds
              ? pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60)
              : "Finished"}
          </div>
          <div className="row">
            <button
              id="pause"
              className="wide soft"
              disabled={!seconds}
              onClick={toggle}
            >
              {active ? (timer.end ? "Pause" : "Resume") : "Start timer"}
            </button>
            {active && (
              <button className="wide" onClick={reset}>
                Reset
              </button>
            )}
          </div>
        </>
      )}
      <div className="row">
        <label>
          Actual focus (min)
          <input
            type="number"
            min="0"
            max="1440"
            placeholder="Optional"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
          />
        </label>
        <label>
          Output ({u})
          <input
            type="number"
            min="0"
            max="1000000000"
            value={output}
            placeholder="Optional"
            onChange={(e) => setOutput(e.target.value)}
          />
        </label>
      </div>
      {active && (
        <button className="soft" onClick={() => setActual(elapsed)}>
          Use timer · {elapsed} whole minutes
        </button>
      )}
      <Interruptions task={t} />
      {mode === 2 && (
        <p className="hint">
          <Sparkles size={16} /> Use the extra time only if you have capacity.
          Completing the target is enough.
        </p>
      )}
      <label>
        What did you achieve? (optional)
        <textarea
          rows={2}
          aria-label="Session evidence"
          maxLength={500}
          value={evidence}
          onChange={(e) => setEvidence(e.target.value)}
          placeholder="A solved problem, analysed position or revised paragraph…"
        />
      </label>
      <button
        className="primary wide"
        onClick={() => {
          if (
            ![actual, output].every(
              (v, i) =>
                v === "" ||
                (Number.isInteger(+v) && +v >= 0 && +v <= (i ? 1e9 : 1440)),
            )
          )
            return alert(
              "Enter whole quantities and up to 1440 focus minutes.",
            );
          complete(t, mode, evidence, recover, {
            ...(actual !== "" ? { actual: +actual } : {}),
            ...(output !== "" ? { output: +output, unit: u } : {}),
          });
        }}
      >
        Log {modes[mode].toLowerCase()} · {t.mins[mode]} min
      </button>
    </>
  );
}
let install;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});

function Settings() {
  const { current, db, show } = usePlan();
  function download() {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...db, timer: null })], {
        type: "application/json",
      }),
    );
    a.download = "one-more-" + current + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function restore(e) {
    try {
      let x = JSON.parse(await e.target.files[0].text()),
        valid = (k) =>
          /^\d{4}-\d\d-\d\d$/.test(k) &&
          date(dt(k)) === k &&
          k >= x.first &&
          k <= today(),
        obj = (v) => v && v.constructor === Object,
        okid = (id) => typeof id === "string" && /^[a-f0-9-]{1,40}$/.test(id),
        num = (n) => Number.isInteger(n) && n >= 1 && n <= 480;
      if (
        !valid(x.first) ||
        ![x.plans, x.logs, x.notes].every(
          (o) => obj(o) && Object.keys(o).every(valid),
        ) ||
        !Array.isArray(x.plans[x.first]) ||
        !Object.values(x.notes).every((n) => typeof n === "string") ||
        !Object.values(x.plans).every(
          (a) =>
            Array.isArray(a) &&
            new Set(a.map((t) => t.id)).size === a.length &&
            a.every(
              (t) =>
                okid(t.id) &&
                typeof t.name === "string" &&
                typeof t.task === "string" &&
                Number.isInteger(t.p) &&
                periods[t.p] &&
                Number.isInteger(t.pic) &&
                pics[t.pic] &&
                Array.isArray(t.mins) &&
                t.mins.length === 3 &&
                t.mins.every(num) &&
                Array.isArray(t.days) &&
                t.days.every((d) => Number.isInteger(d) && days[d]),
            ),
        ) ||
        !Object.values(x.logs).every(
          (o) =>
            obj(o) &&
            Object.entries(o).every(
              ([id, l]) => okid(id) && [0, 1, 2].includes(l.mode) && num(l.min),
            ),
        )
      )
        throw Error();
      if (!validateExtras(x) || !validV2(x, today()))
        throw Error("Invalid new fields");
      if (confirm("Replace local history and routines with this backup?")) {
        x.timer = null;
        localStorage.setItem(key, JSON.stringify(x));
        location.reload();
      }
    } catch {
      alert("Backup could not be restored. Check the file and storage space.");
    }
  }
  return (
    <>
      <Appearance />
      <h3>Install One More</h3>
      <p>
        On Android or desktop, use Install app in your browser menu. On iPhone,
        choose Share and Add to Home Screen in Safari.
      </p>
      {install && (
        <button
          className="primary wide"
          onClick={() => {
            install.prompt();
            install = null;
            show(null);
          }}
        >
          Install app
        </button>
      )}
      <h3>Local data</h3>
      <p>
        Backups include journal entries and people in plain text. Keep them
        private. Progress stays in this browser. Export before clearing storage
        or changing devices.
      </p>
      <button className="wide soft" id="export" onClick={download}>
        Export backup
      </button>
      <label>
        Restore a backup
        <input type="file" accept=".json" id="restore" onChange={restore} />
      </label>
      <small>
        One More v{VERSION} · Independent planner inspired by Ed Mylett’s book.
      </small>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
