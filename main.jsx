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
  let current = today(),
    db = JSON.parse(localStorage.getItem(key) || "null") || {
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

  function complete(t, mode, evidence = "", recover = false) {
    change((d) => {
      if (mode === null) delete d.logs[view][t.id];
      else
        (d.logs[view] ??= {})[t.id] = makeCheckin(
          d,
          view,
          t,
          mode,
          evidence,
          recover || !!recoveryFor(d, view, t),
        );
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
            {[LayoutDashboard, ListChecks, Compass, ChartColumn].map(
              (Icon, i) => (
                <button
                  key={i}
                  className={page === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {["Today", "Routines", "Purpose", "Progress"][i]}
                </button>
              ),
            )}
          </nav>
          <button
            aria-label="Settings"
            onClick={() => show({ type: "settings" })}
          >
            <Settings2 />
          </button>
        </div>
      </header>
      <main className="wrap">
        {error && (
          <p role="alert">
            Storage unavailable. Export a backup before closing.
          </p>
        )}
        {page === 2 ? (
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
            aria-label={(l ? "Undo " : "Complete target ") + t.name}
            onClick={() => complete(t, l ? null : 1)}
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
      active ? timer.mode : (log(view, t)?.mode ?? (recover ? 0 : 1)),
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
        onClick={() => complete(t, mode, evidence, recover)}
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
      if (!validateExtras(x)) throw Error("Invalid new fields");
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
        Progress stays in this browser. Export before clearing storage or
        changing devices.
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
