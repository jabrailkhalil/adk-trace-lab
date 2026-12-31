# Trace Lab · ADK Go

[Open the lab](https://jabrailkhalil.github.io/adk-trace-lab/) · [Русская версия](https://jabrailkhalil.github.io/adk-trace-lab/?lang=ru) · [Jupyter notebook](https://github.com/jabrailkhalil/adk-trace-lab/blob/main/docs/Trace-Lab.ipynb) · [Offline ZIP](https://jabrailkhalil.github.io/adk-trace-lab/Trace-Lab.zip)

**Would you score this conversation?** A hands-on lab by [Jabrail (Dzhabrail) Khalilov](https://github.com/jabrailkhalil).

For a course handout or bibliography, cite the [version you used](https://github.com/jabrailkhalil/adk-trace-lab/releases). The offline ZIP includes [CITATION.cff](CITATION.cff).

**[Try the 45-minute classroom pilot](https://jabrailkhalil.github.io/adk-trace-lab/classroom/)** · [Instructor notes](classroom/README.md) · [План занятия](classroom/teaching.md)

The pilot starts with a train departure and ends with a refund. You write down what you can verify before seeing the final choices. In between, you compare three pairs of event logs. Everything runs in your browser. The exercises use fictional examples, and the pilot has no classroom outcome data yet.

A price lookup times out. The second call succeeds. If I keep only the successful response, can I still tell why the agent called the same tool twice?

I built this independent workshop around three changes I contributed to the [ADK Go evaluation views](https://github.com/google/adk-go/issues/2385). Read the log, make a prediction and follow an event into the trace. Compare the turn and session results, then try the paired example. The shop, agent and event logs are synthetic.

## Run the lab

Start with the [retry](https://jabrailkhalil.github.io/adk-trace-lab/), [human approval](https://jabrailkhalil.github.io/adk-trace-lab/?case=approval) or [truncation](https://jabrailkhalil.github.io/adk-trace-lab/?case=truncated) exercise. Choose **EN** or **RU**. The page keeps your answers in memory for this visit. Download them from the progress screen before reloading.

To work offline, unzip the workshop and open `index.html` in Chrome or Edge. All six examples work without a model, API key or network connection.

Prefer Python? Open `Trace-Lab.ipynb` in Jupyter with Python 3.10 or newer. The results are embedded as compressed JSON. Run the setup cells, fill in your predictions and rerun each check. The Python code uses only the standard library.

To teach the lab, use the [facilitator notes](FACILITATOR.md). They contain the answers.

## A 12-minute walkthrough

| Time | Prompt | Try next |
|---|---|---|
| 0–3 min | A price lookup timed out. Was the second call justified? | Remove the recorded error. Then toggle the allowlist and compare what the validator actually rejects. |
| 3–7 min | Human approval spans two invocations. Can you evaluate either half? | Compare the whole session with each turn, then inspect three consecutive order checks. |
| 7–10 min | Two events have a truncation flag. Which one makes the session ineligible? | Keep only the shortened history. Follow each event into the reconstructed trace. |
| 10–12 min | Which metrics would you use to choose sessions for review? | Export your answers. Give one example where eligibility alone would mislead you. |

Each main case unlocks a separate control. After you answer both, choose **Compare both cases**. In the event mapping, times are unique within each synthetic invocation. The mapping uses that property only for these examples.

## Evidence and limits

I captured the selected columns from the real `v_eval_turn` and `v_eval_session` definitions at [ca97e7d9](https://github.com/google/adk-go/tree/ca97e7d96849d76ee5459cce69d433e7a9f75e51/plugin/agentanalytics) on the development branch. The [remote run](https://github.com/jabrailkhalil/adk-go/actions/runs/52928007054) uses the repository’s SQLite test adapter, runs the upstream semantic execution tests and checks two exports for byte equality. The result comprises six session rows, nine turn rows and two Go configuration checks. I did not run BigQuery or a live agent. The browser and notebook replay the captured output. They cannot evaluate arbitrary logs.

- [#3185](https://github.com/google/adk-go/pull/3185) preserves a failed tool response in the conversation.
- [#3231](https://github.com/google/adk-go/pull/3231) separates human requests from tool calls and loops.
- [#3042](https://github.com/google/adk-go/pull/3042) distinguishes clipping inside the trace from clipped request history.
- [Haiyuan’s notes](https://github.com/google/adk-go/issues/2385#issuecomment-8240395069) informed the controls and turn/session comparison.

## Reproduction

1. [Regenerate the reference](harness/README.md) on a disposable Linux runner. Compare it with `reference.json`. The pinned export's SHA-256 is `d11fbfb05a81457373d0e84b4683116dc837ce35847320636c7df11657c5a80c`.
2. With Python 3.10+, run `python harness/verify.py reference.json`, `python build.py`, `python notebook.py` and `python package_lab.py`. The HTML, classroom pilot, notebook and archive appear in `dist/`. You can serve the folder with `python -m http.server 8000 --bind 127.0.0.1 --directory dist`. In the ZIP, open `classroom/index.html` for the extended exercise.
3. For optional browser QA, use Node 22+ and Chrome. Run `npm install --ignore-scripts --no-save playwright-core@1.56.1` and `node check.cjs`. The tests open the freshly built file offline.

The [Go test](harness/lab_test.go) carries the [Apache 2.0 license](harness/Apache-2.0.txt). The Onest and JetBrains Mono fonts include their SIL Open Font License files in `assets/`.
