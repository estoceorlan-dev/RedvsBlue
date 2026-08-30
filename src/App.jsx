import { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import "./App.css";

const voteChoiceKey = "redvsblue.voteChoice";

function getInitialView() {
  return window.location.pathname === "/results" ? "results" : "vote";
}

function App() {
  const [user, setUser] = useState(null);
  const [selected, setSelected] = useState(
    () => window.localStorage.getItem(voteChoiceKey) || "",
  );
  const [status, setStatus] = useState("connecting");
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const [view, setView] = useState(getInitialView);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        try {
          await signInAnonymously(auth);
        } catch (err) {
          setStatus("auth-error");
          setError("Anonymous voting is not enabled yet.");
          console.error(err);
        }
        return;
      }

      setUser(currentUser);

      try {
        const voteSnapshot = await getDoc(doc(db, "votes", currentUser.uid));
        if (voteSnapshot.exists()) {
          const choice = voteSnapshot.data().choice;
          if (choice === "Red" || choice === "Blue") {
            setSelected(choice);
            window.localStorage.setItem(voteChoiceKey, choice);
            setStatus("submitted");
            return;
          }
        }

        setStatus("idle");
      } catch (err) {
        setStatus("idle");
        console.error(err);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleRouteChange = () => setView(getInitialView());
    window.addEventListener("popstate", handleRouteChange);
    return () => window.removeEventListener("popstate", handleRouteChange);
  }, []);

  const fetchResults = useCallback(async () => {
    setError("");
    setStatus((currentStatus) =>
      currentStatus === "submitted" ? "loading-results" : currentStatus,
    );

    try {
      const votesRef = collection(db, "votes");
      const [redSnapshot, blueSnapshot] = await Promise.all([
        getCountFromServer(query(votesRef, where("choice", "==", "Red"))),
        getCountFromServer(query(votesRef, where("choice", "==", "Blue"))),
      ]);

      const redVotes = redSnapshot.data().count;
      const blueVotes = blueSnapshot.data().count;
      const total = redVotes + blueVotes;
      const bluePercent = total ? Math.round((blueVotes / total) * 100) : 0;

      setResults({
        bluePercent,
        redPercent: total ? 100 - bluePercent : 0,
      });
      setStatus("submitted");
    } catch (err) {
      setStatus("submitted");
      setError("Results are not available right now. Please try again.");
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (view === "results" && !results && selected) {
      const timeoutId = window.setTimeout(() => {
        fetchResults();
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [fetchResults, results, selected, view]);

  async function vote(choice) {
    if (!user) {
      setError("Connecting your anonymous voter ID. Please try again in a moment.");
      return;
    }

    setError("");
    setResults(null);
    setSelected(choice);
    setStatus("submitting");

    try {
      await setDoc(doc(db, "votes", user.uid), {
        choice,
        createdAt: serverTimestamp(),
        voterId: user.uid,
      });
      window.localStorage.setItem(voteChoiceKey, choice);
      setStatus("submitted");
    } catch (err) {
      setStatus(selected ? "submitted" : "idle");
      setError("This device has already voted, or voting is not available right now.");
      console.error(err);
    }
  }

  async function showResults() {
    await fetchResults();
    window.history.pushState({}, "", "/results");
    setView("results");
  }

  const hasVoted = status === "submitted" || status === "loading-results";
  const isBusy = status === "connecting" || status === "submitting";

  if (view === "results") {
    return (
      <ResultPage
        selected={selected}
        results={results}
        error={error}
        isLoading={status === "loading-results"}
      />
    );
  }

  return (
    <div className="live-stage relative flex min-h-svh items-center justify-center px-5 py-10 text-center sm:px-8">
      <main className="glass-panel w-full max-w-4xl rounded-[2rem] px-5 py-8 sm:px-10 sm:py-12 lg:px-14">
        <div className="mx-auto max-w-3xl">
          <p className="mb-3 text-sm font-semibold uppercase text-slate-300">
            Red vs Blue
          </p>

          <h1 className="mx-auto text-balance text-4xl font-black leading-tight text-white sm:text-6xl">
            Which button would you press?
          </h1>

          <div className="mx-auto mt-6 max-w-2xl border-t border-white/10 pt-5 text-pretty text-base leading-7 text-slate-200 sm:text-lg">
            <p>
              Everyone in the world must privately choose Red or{" "}
              <span className="font-black text-blue-300">Blue</span>.
            </p>
            <p>
              If more than 50% choose{" "}
              <span className="font-black text-blue-300">Blue</span>,{" "}
              <span className="font-black text-blue-300">everyone survives</span>.
            </p>
            <p className="mt-3">
              If 50% or higher choose{" "}
              <span className="font-black text-red-300">Red</span>, only the
              people who pressed{" "}
              <span className="font-black text-red-300">Red survives</span>.
            </p>
          </div>
        </div>

        <div className="mt-9 flex flex-col items-center justify-center gap-7 sm:flex-row sm:gap-10">
          <button
            className={`choice-button choice-red ${selected === "Red" ? "is-pressed" : ""} ${
              hasVoted && selected !== "Red" ? "is-muted" : ""
            }`}
            type="button"
            onClick={() => vote("Red")}
            disabled={isBusy || hasVoted}
            aria-pressed={selected === "Red"}
          >
            Red
          </button>

          <button
            className={`choice-button choice-blue ${selected === "Blue" ? "is-pressed" : ""} ${
              hasVoted && selected !== "Blue" ? "is-muted" : ""
            }`}
            type="button"
            onClick={() => vote("Blue")}
            disabled={isBusy || hasVoted}
            aria-pressed={selected === "Blue"}
          >
            Blue
          </button>
        </div>

        <div className="mt-8 min-h-12">
          {status === "connecting" && (
            <p className="text-sm font-semibold uppercase text-slate-300">
              Preparing your private vote...
            </p>
          )}

          {status === "submitting" && (
            <p className="text-sm font-semibold uppercase text-slate-300">
              Locking in your vote...
            </p>
          )}

          {hasVoted && (
            <div className="flex flex-col items-center gap-4">
              <p className="text-lg font-bold text-white">
                You pressed {selected}.
              </p>

              <button
                className="rounded-full border border-white/20 bg-white px-7 py-3 text-sm font-black uppercase text-slate-950 shadow-2xl shadow-black/30 transition hover:-translate-y-1 hover:bg-slate-100 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-70"
                type="button"
                onClick={showResults}
                disabled={status === "loading-results"}
              >
                {status === "loading-results" ? "Loading..." : "See Result"}
              </button>
            </div>
          )}

          {error && <p className="mt-4 text-sm font-semibold text-red-200">{error}</p>}
        </div>
      </main>
    </div>
  );
}

function ResultPage({ selected, results, error, isLoading }) {
  const blueWins = results ? results.bluePercent > 50 : false;

  const resultText = useMemo(() => {
    if (!results) return "Loading result...";
    return blueWins ? "Blue wins" : "Blue fails";
  }, [blueWins, results]);

  const personalText = useMemo(() => {
    if (!selected) return "Vote first to see your result.";
    if (selected === "Red") {
      return blueWins ? "still, you survived." : "You save yourself";
    }
    return blueWins ? "Everyone survives 🫂" : "still, you tried";
  }, [blueWins, selected]);

  const personalTextColor = useMemo(() => {
    if (selected === "Blue" || personalText === "still, you survived.") {
      return "text-blue-300";
    }
    return "text-red-300";
  }, [personalText, selected]);

  return (
    <div className="live-stage relative flex min-h-svh items-center justify-center px-5 py-10 text-center sm:px-8">
      <main className="w-full max-w-3xl px-4">
        <h1
          className={`text-balance text-5xl font-black leading-none sm:text-7xl ${
            results ? "text-blue-300" : "text-white"
          }`}
        >
          {isLoading ? "Loading result..." : resultText}
        </h1>

        <p className="mt-7 text-2xl font-black text-slate-100 sm:text-4xl">
          <span className={personalTextColor}>{personalText}</span>
        </p>

        {results && (
          <div className="mx-auto mt-9 grid max-w-xl grid-cols-2 gap-3 text-lg font-black text-white sm:text-2xl">
            <div className="rounded-3xl bg-red-500/20 px-5 py-5">
              <span className="text-red-300">Red</span> {results.redPercent}%
            </div>
            <div className="rounded-3xl bg-blue-500/20 px-5 py-5">
              <span className="text-blue-300">Blue</span> {results.bluePercent}%
            </div>
          </div>
        )}

        {error && <p className="mt-6 text-sm font-semibold text-red-200">{error}</p>}
      </main>
    </div>
  );
}

export default App;
