# Where did the evidence go?

[Classroom exercise](https://jabrailkhalil.github.io/adk-trace-lab/classroom/) · [12-minute lab](https://jabrailkhalil.github.io/adk-trace-lab/) · [Русская методичка](teaching.md) · [Jabrail (Dzhabrail) Khalilov](https://github.com/jabrailkhalil)

Give each learner a browser or an offline copy of `classroom/index.html` and a sheet of paper. The five activities take 40 minutes. Reserve five minutes to compare explanations. Learners should be comfortable reading a small JSON object. They need no account, model, Python installation or knowledge of ADK.

A **turn** is one invocation here. A **session** can span several turns. A **trace** is a conversation reconstructed from recorded events. A ready flag says the trace is eligible for evaluation. It says nothing about whether an answer is true.

## For instructors · includes answers

| Minutes | Student task | Evidence to ask for |
|---|---|---|
| 0–4 | Check a claim about a train. | Ask which timetable would verify the claim. |
| 4–13 | Explain two price lookups. | A shows a timeout at e02. B has two calls, with no recorded reason for the second one. |
| 13–23 | Identify the counted call and the human decision. | In A, e04 and e07 cross the turn boundary. Each turn is ineligible alone. The full session is eligible. B has a loop flag and is still eligible. |
| 23–33 | Explain the clipping flags. | Both records omit the shortened request at e06 from the trace. The trace contains the tool response at e02. Only A marks that response as clipped. |
| 33–40 | Assess the refund without seeing the options. | Use the first written explanation and the rubric below. |
| 40–45 | Review one prediction with a partner. | Name an event that changed your mind or a missing record that would do so. |

## Score only the initial refund response

The first response is kept apart from subsequent edits. It stays in the tab until the learner reloads. There is no upload or automatic scoring of explanations. The source contains the answers, so use the lab for practice. If you need a record of the initial response, collect it on paper before showing the options and follow your institution’s rules.

Give one point for each argument the learner makes explicitly.

1. Choose the full session for review and justify it using the given eligibility flags.
2. Explain that approval establishes permission and does not establish that a transfer was completed.
3. Specify an independent source tied to the order, such as a settled refund in the payment provider’s ledger.

A response that only asks for a settled entry matching the order earns one point. Do not infer the other arguments. The opening and closing tasks have different goals. Their scores cannot be used to measure learning gains.

For a pilot, record the version, setting, number of participants who started, number who finished, number of initial responses available, frequencies for scores 0–3, counts per criterion and one recurring difficulty. Confirm the frequencies sum to the number of responses and the total points across criteria match the score distribution. Leave missing values blank. Do not publish student records. No teaching outcomes are claimed for this version.

## Reproduce the comparison

From the repository root run `python -B classroom/inspect_pair.py`. It reads the [same six synthetic sessions](../reference.json) as the short lesson. It compares the third pair and cannot recompute SQL after a hand edit. The [harness](../harness/README.md) records the actual views. Event timestamps are unique within each invocation in these fixtures. The train and refund prompts are hypothetical.

AI assistance was used to prepare and test the exercise and teaching notes.
