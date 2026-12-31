# Would you score this conversation?

For a full lesson with a first-response rubric, see the [45-minute pilot](classroom/README.md). The original walkthrough below takes 12 minutes.

Give each person the browser lab or one copy of the notebook. Ask for predictions before showing results. On the web, the URL selects the main exercise and language. It never carries anyone’s answers. In the offline file, use the three tabs.

## 0–3 min · Why did the tool run twice?

Open the first log. Ask someone to point to the event that justifies a second price lookup. Would they discard this session if their dashboard showed an error?

After the vote, inspect the timeout in the session trace. The named tool error becomes a user-role function response before the retry. Two calls, one error and a usable session can coexist. A filter that rejects every session with an error loses this recovery.

**Control.** Remove the recorded error. The counts change and the reason for the retry disappears. Separately, try an allowlist missing `TOOL_ERROR`. With evaluation views enabled, validation rejects this configuration. It cannot produce the missing-row example.

## 3–7 min · Can two incomplete turns make one complete session?

Open `?case=approval`. Ask one person to judge the paused invocation and another to judge the continuation. Then have them judge the whole session together.

The two turn rows both report `eval_ready = false`. The session pairs the request and response and reports `true`. The confirmation stays visible in the trace. Only the business tool counts. Ask what would happen if a dataset builder removed every incomplete turn before grouping sessions.

**Control.** Compare that confirmation with three identical order checks in a row. The latter trigger the loop flag. Use that flag to locate sessions for review. You still need to check the quality of the answer separately.

## 7–10 min · Which clipped event matters?

Open `?case=truncated`. Have learners find two truncation flags. Follow each event into the trace before naming the one that prevents scoring.

The clipped tool result contributes content. The first turn and the session are ineligible. The second turn remains eligible. A later clean turn cannot repair the missing part of the earlier result.

**Control.** Keep the shortened model history and clear only the flag on the tool result. Both turns and the session become eligible. A truncated request history alone does not add a clipped event to this trace.

## 10–12 min · Choose a dataset

Ask the group to choose rows for two tasks. For a single-turn evaluator, the clean second turn of the clipped example is still useful. For a whole-session evaluator, the paired approval belongs in the dataset even though both of its turns failed the individual check. Ask for one reason why a session marked ready could still be a bad answer.

**Scope.** The outputs are snapshots from a pinned revision of ADK Go using its SQL test adapter. The examples illustrate evaluation eligibility. They do not measure model quality or call a cloud service.
