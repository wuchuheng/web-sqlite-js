# Give the reader a reason to read the next paragraph

In [Field notes](../vitepress-docs/tutorials/steps.md#L10), save “Pack the map” in step 2. In step 3, check it off. Now go back one step.

The note is still there. The checkbox is gone.

**Did you just lose the checkmark?**

The tutorial already lets you find out. Go forward again. The checkmark comes back, even after a page reload. Now it’s worth looking at one line of JavaScript.

```js
box.checked = row.done === 1;
```

Both versions [read the saved flag](../vitepress-docs/public/steps/2.html). Only [the third version](../vitepress-docs/public/steps/3.html) draws a checkbox for it. The reader can leave with a useful debugging habit. When something disappears from a screen, check what the view actually displays before changing the data.

That’s the change I’d make across Web SQLite. **Let a result create the need for the next explanation.** We already have the running examples, the source, and much of the right prose. Too often we interrupt a good question to present everything we know about the subject.

[Read the React draft](DOCUMENTATION_REACT_PILOT.md) · [Find a particular page](DOCUMENTATION_PAGE_NOTES.md) · [Use the editing brief](#a-brief-for-the-next-editor)

## Where the reader loses the thread

The blog links now open the combined articles. To inspect the two original articles per framework, use the [reviewed tree](#evidence-and-limits). For example, run `git show aa54f7c84f35ae724196f55331da9b9916f09081:vitepress-docs/blog/react-relational.md` in a checkout that retains the tree.

### A good question gets a different answer

[How to Use SQLite in React](../vitepress-docs/blog/react-sqlite.md#L9) asks whether rendering twice can save a note twice. The final exercise asks readers to reload the page and read the list. This is a useful persistence test. It tells us very little about which code can issue an insert during a render.

I would stay with the keystroke and the submit event for another paragraph.

> Type a new phrase, such as “High tide at noon”. Choose **Read notes**. The words are still in the field. Where are they in the list?
>
> Now choose **Save** once. The list gains a row. React has to render again to show it. Which line could possibly save a second copy?

Show these [two lines](../vitepress-docs/blog/examples/React.tsx#L24) here, with the full component available alongside.

```ts
if (entry) await add.exec([String(entry.get("body") ?? "")]);
await list.refresh();
```

Only the submit handler passes the form data. **Read notes** calls `run()` without it. Rendering the new row calls neither handler. A second submission can still produce a duplicate. Now reload to answer the separate question of what survives when the component goes away.

This distinction matters across the series. [SolidJS](../vitepress-docs/blog/solid-sqlite.md "Reviewed file: solid-relational.md#L9") opens with the same note title in two notebooks. Its exercise uses two different titles in one notebook. Either story could work. Pick one and keep its data through the diagram and the final check.

### The explanation arrives after the decision

In [the original React notebook article](../vitepress-docs/blog/react-sqlite.md "Reviewed file: react-relational.md#L45"), a failed save should leave no notebook named Ghost. At the point where readers are asked to check, two questions are still open. Is the list fresh? Could the query show an empty notebook at all?

The [draft](DOCUMENTATION_REACT_PILOT.md) answers those questions when the list first looks suspicious. It gives readers something precise to look for, `Ghost · (empty)`, before they request a fresh read. They can now judge the result themselves. The short transaction explains what just happened. The complete store comes later, when they want to build it.

All eight relational articles use the same three section headings in the same order. Seven repeat the same paragraph about the join after the test. Reusing SQL is helpful. Reusing the whole sequence buries the part that matters to a particular audience. A Vue developer can follow how `text.body` still renders after a join. A Next.js developer can follow a saved row out of a route and back. The embedded React form alone cannot demonstrate that route change.

### A picture quietly changes the problem

The [debugging example](../vitepress-docs/debugging.md#L26) asks the reader to find a bound ID and “Buy milk”. The [console picture](../vitepress-docs/assets/debug.png) shows a named parameter, “Hello from CDN” and `SELECT *`. The caption explains the different run. A beginner still has to translate between two examples while learning to read a log.

The [DevTools guide](../vitepress-docs/devtools.md#L25) shows [Sam](../vitepress-docs/public/web-sqlite-devtools.png) before the reader inserts Sam. Move the picture after the write. Tell returning visitors to choose a fresh name and follow that name. For a first visit, the [seed rows](../vitepress-docs/.vitepress/theme/components/home-demo/database-work.ts#L9) are foo and bar.

Use a screenshot to help someone recognize a state. Use a diagram when they need to see a relationship the interface hides. In the draft, the reader meets the two Coast rows first. The diagram gives the eye a single job, following the same ID into both notes. [Google’s illustration guidance](https://developers.google.com/tech-writing/two/illustrations) is particularly useful for deciding what to call out before an image.

## How much belongs here?

Ask what a reader could get wrong if the next paragraph disappeared.

**They could lose data or start in the wrong place.** Say it before the action. A migration can change which files are visible. A rollback can delete newer development copies. A download can contain private rows the current filter hides. Leave those warnings visible. A missing server header matters before running a local app. It can wait while the reader tries an already configured demo. [Google’s guidance on notices](https://developers.google.com/style/notices) is useful for keeping essential instructions in the main path.

**They could click the wrong thing.** Give the actual label and one visible consequence. “Choose **Read notes**. Your draft stays in the field.” If the next action happens in a terminal, say which directory to open. If an exercise starts a new database, name it at the handoff.

**They can see a change but can’t explain it.** Introduce the term now. Save Alice at `localhost:5173`. Why can’t the same app find her at `localhost:4173`? Point to the port. Give that boundary its name, _origin_. Explain that the browser keeps a separate private file area for each origin. Now _OPFS_ has a job in the paragraph. A directory tree can wait until someone needs to locate a file.

**They want to adapt the example.** Show the changed lines first. Put the whole file, alternate bindings and hosting variants within reach, with labels that tell readers what they will get. [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) helps here. Hiding a prerequisite or the expected result would make the task harder.

**They want to check one fact.** Give it immediately. Someone looking up [`db.query`](../vitepress-docs/api/query.md#L17) should learn that no matching rows gives `[]` before reading an example. A story would slow this reader down.

## Give each section of the site its own pace

**README, home and Quick Start.** Keep one promise alive across the handoffs. Save a row you can identify, reload without inserting it again, find it. When the file or origin changes, make that explicit. The [reload article](../vitepress-docs/blog/sqlite-after-reload.md#L9) has the strongest opening on the site. Its three lines of SQL show how startup code could recreate the very evidence we are relying on. Borrow that reasoning. A phrase the program could never guess works for a first run. An independent SQLite reader can come later.

**Tutorials.** Give readers a useful stopping point after each change. [Field notes in three steps](../vitepress-docs/tutorials/steps.md) actually changes the running program. The other three [keep the finished app mounted](../vitepress-docs/.vitepress/theme/components/TutorialSteps.vue#L14) as the instructions change. Call those guided experiments. Keeping the app alive is valuable for temporary download links. In [Snapshot lab](../vitepress-docs/tutorials/backup.md#L11), put the comparison of the two downloaded files beside the two links. Reading the open database alone cannot tell you what’s inside yesterday’s file.

**Frameworks.** Start with the framework’s own provider or service. Follow one click through the framework. In [React](../vitepress-docs/frameworks/react.md#L61), a single Add updates both the list and Latest because the handler refreshes two reads. Explain that before comma-separated batches. In [Vue](../vitepress-docs/frameworks/vue.md#L51), put `.value` next to the loop that reads the nested ref. In [Angular](../vitepress-docs/frameworks/angular.md#L53), follow the disabled button through the saving signal and back to the new row. Keep the copyable examples on the released adapter. The [typed action proposal](../vitepress-docs/frameworks/index.md#L78) belongs outside the 2.7.0 walkthrough.

**Blog.** Let a reader predict something and see whether their prediction holds. Use the next paragraph to deal with the most plausible alternative explanation. [React’s State as a Snapshot](https://react.dev/learn/state-as-a-snapshot) does this well. A reader can make a prediction before learning the mechanism. One well-chosen question is usually enough. A page full of quiz questions creates work of its own.

**API and troubleshooting.** Keep predictable headings, parameter tables and stable anchors. Give a timed-out write its own path. Retrying might repeat a committed write. Missing rows call for checking the origin and preserving the original files. [Diátaxis on tutorials](https://diataxis.fr/tutorials/) and [reference](https://diataxis.fr/reference/) explain why early visible results help one reader while a predictable structure helps another.

## A brief for the next editor

Two public skills informed this review. [Anthropic’s doc-coauthoring](https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md) asks the author to establish context, refine the structure and test the draft with a reader who lacks that context. [Corey Haines’s copy-editing](https://github.com/coreyhaines31/marketingskills/blob/main/skills/copy-editing/SKILL.md) separates the work into focused passes. For this library, I would borrow its checks for clarity, reader benefit, evidence and specificity. Keep the voice of a developer sitting beside a colleague.

Use this brief with an editor or a writing assistant.

> Read the page, its rendered example and the source behind it. Name the reader, what they already know and what they came to do. For a lookup, put the answer where they will look first. For a lesson, write down the question raised by the opening and the exact observation that will settle it.
>
> First edit the order. Keep the same example data. Move each explanation to the first place where the reader needs it. Keep setup dependencies and consequences of risky actions visible. Give a runnable result before asking the reader to study a whole file.
>
> Then check the evidence. Could the claimed result appear even if the feature were broken? Follow each button into the code. Match names, inputs, labels and screenshots to the same run. If a read fails, say what is safe to try again.
>
> Finally read the transitions aloud. If two neighboring paragraphs could trade places without changing anything, find the missing connection or move the independent detail into reference. Cut headings that only announce a topic change. Stop when the opening question has an answer and offer one useful next action.

Give the draft alone to a fresh reader. Ask them to point to the evidence, explain what could have fooled them and choose the safe next action. Watch where they have to scroll back. A puzzled reader has found a place to edit. [Google’s audience guide](https://developers.google.com/tech-writing/one/audience) is a useful check on what the author took for granted.

## What to change first

1. **Correct evidence that can mislead.** Match the two screenshots above, fix the [HTML field order](../vitepress-docs/blog/cdn-sqlite.md "Reviewed file: cdn-relational.md#L34") against the [actual form](../vitepress-docs/public/labs/cdn-books.html#L118), and align the SolidJS exercise with its opening.
2. **Compare three short experiences.** Try the React notebook draft, the disappearing checkmark and the two-file check with unfamiliar developers. Ask them to predict the result and explain what would disprove it. Keep the original and revised experiences on separate browser origins or profiles so earlier writes cannot supply the answer.
3. **Apply what works by page type.** Carry the successful changes into the other frameworks. Keep each framework’s distinctive step. The [page notes](DOCUMENTATION_PAGE_NOTES.md) suggest a specific edit or preservation decision for each route.

## Evidence and limits

This review covers the package README and all 62 public sitemap pages in the local documentation build on 29 December 2026. The reviewed index was Git tree `aa54f7c84f35ae724196f55331da9b9916f09081`, with documentation subtree `785cd7e53e0b0217520f9a55c69819825ee3d384`. The source included staged changes beyond HEAD. Internal engineering records and the two excluded VitePress templates are outside the public reading path.

Chromium 143 loaded each local route at 390 × 844 and 1440 × 900. All 124 page loads returned HTTP 200 with no uncaught page errors. These checks sampled rendered headings, code, images and examples. The CDN import used the installed 2.7.0 module. External network delivery was outside the test.

At 390 pixels wide, the original React notebook demo began about 804 CSS pixels from the top. The paragraph explaining what the join could expose began around 4,635. In the isolated draft the corresponding positions were about 546 and 1,605. More importantly, the explanation now precedes the fresh read and the full store follows the experiment. Layout measurements describe placement only.

In fresh profiles at both widths, the draft saved Coast, rejected the blank note, reread the list and confirmed the absence of Ghost directly in `notebooks`. Two Coast notes shared one notebook ID after a second successful save and survived a page reload. A separate control inserted an empty Ghost notebook directly into the disposable database. An inner join missed it. **Read notes** displayed `Ghost · (empty)`. The three-step tutorial also kept its checkmark through steps 3 → 2 → 3 and a full reload.

An independent AI reader saw only the draft. Its feedback led to checking for reused names and explaining what to do if the follow-up read also fails. Reading effort, comprehension and task times still need observation with real readers under the [existing usability plan](DOCUMENTATION_EXPERIENCE_CHARTER.md#what-success-looks-like). No production pages were changed.
