---
description: Build an Angular todo app with provideSql from web-sqlite-js/angular. Track saved tasks and their remaining count with Angular signals.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: Angular · Build a notes app
  link: /blog/angular-sqlite
---

# Angular

Check off a task and watch the remaining count change. In Angular, inject `Sql` from `web-sqlite-js/angular` and read the task list and remaining count as signals.

## Try the todo app {#todos}

Add `Pack water` and check it off. The remaining count drops by one. Choose **Reload** to verify that the task is still checked under **Completed**. Uncheck it and look under **Active**.

The **app.ts** and **todos.ts** tabs below the live app contain the complete files. If the code is cut off, choose **Show full source**.

<LiveExample src="/demos/angular-todos.html" name="Angular todo list">

::: code-group

<<< ./examples/Angular.ts [app.ts]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

After SQLite commits the change, the app refreshes both queries. Angular tracks the signals the template reads and updates the list and count when the results arrive.

![Checking Pack water saves done = 1. After commit, the app refreshes the list and the number of tasks left.](/diagrams/framework-todos.svg)

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

[Configure the Angular CLI headers](/deployment#angular) and copy both complete files from [the example](#todos) to `src/app/`. Keep `main.ts` bootstrapping `App` and the `<app-root>` host in `index.html`. Start the app with `npx ng serve`.

For the same layout, save <a href="/labs/todos.css" download="todos.css">todos.css</a> in `src/` and add `@import "./todos.css";` at the top of your global stylesheet.

## provideSql and inject(Sql) · Share one connection {#provider}

**Source walkthrough.** Keep the complete form in `src/app/app.ts`. The following excerpts explain the service and its signals.

In the `@Component` options, `provideSql` gives the form a database name and the migrations from `todos.ts`. Each task has its own ID, title, completion flag and revision.

```ts
providers: [provideSql("todos-angular", { releases })],
```

Inside `App`, the component asks Angular for that service.

```ts
readonly sql = inject(Sql);
```

Use `sql.loading()` while the file opens and `sql.sqlite()` for the open connection. If opening fails, `sql.error()` holds the error. Angular closes the connection when it destroys the provider.

## How does the template follow a task? {#share-the-result}

Declare the two reads as component fields. Angular uses that injection context to track their signals and clean up when the component goes away.

### sql.query · Read the task list {#query}

Here’s `this.sql.query<Todo>(all)` with the SQL from `todos.ts` written out.

```ts
readonly list = this.sql.query<Todo>(
  "SELECT id, title, done, revision FROM todos ORDER BY id",
);
```

`list.rows()` reads the signal’s current value. Check `list.loading()` and `list.error()` first. The result starts as `undefined`. An empty array means the query succeeded and returned no tasks.

The component uses `computed` to select the rows for **All**, **Active** or **Completed**. The template tracks each task by ID. You can add two tasks with the same title and check them off independently.

<!-- prettier-ignore -->
```html
@for (task of visible(); track task.id) {
  <p>{{ task.title }}</p>
}
```

::: details Filter in SQL instead
Pass a getter for the bindings. Changing the signal with `this.done.set(1)` reruns the query. Call `await this.filtered.refresh()` to repeat it with the same value.

```ts
readonly done = signal(0);
readonly filtered = this.sql.query<Todo>(
  `SELECT id, title, done, revision
   FROM todos WHERE done = ? ORDER BY id`,
  () => [this.done()],
);
```

:::

### sql.first · Count the tasks left {#first}

The second read supplies the count for the entire list, even if you’re looking at completed tasks.

```ts
readonly remaining = this.sql.first<{ count: number }>(
  "SELECT COUNT(*) AS count FROM todos WHERE done = 0",
);
```

Check `remaining.loading()` and `remaining.error()`. Read `remaining.row()` in the template.

```html
<span>{{ remaining.row()?.count ?? "…" }} remaining</span>
```

`row()` starts as `undefined` and a successful query with no rows returns `null`. This aggregate always yields a row, even for a count of zero.

### sql.exec · Three ways to save a task {#exec}

The component passes three write functions to `taskActions`. The following methods show how to use `this.sql.exec` directly in your own component.

#### 1. One value · Add a task {#exec-single}

Enter `Sam's map, folded` and choose **Add**. The apostrophe and comma stay in one title because the form binds the entire string to a single placeholder.

```ts
add(title: string) {
  return this.sql.exec(
    "INSERT INTO todos(title) VALUES (?)",
    [title],
  );
}
```

In an async handler, call `await this.add(title)`, then `await this.refresh()` to repeat both reads after the insert commits.

```ts
refresh() {
  return Promise.all([
    this.list.refresh(),
    this.remaining.refresh(),
  ]);
}
```

#### 2. Several values · Rename a task {#exec-tuple}

A title alone can match several rows. Bind the new text, the selected task’s ID and the revision shown in the list, in placeholder order.

```ts
rename(task: Todo, title: string) {
  return this.sql.exec(
    `UPDATE todos SET title = ?, revision = revision + 1
     WHERE id = ? AND revision = ?`,
    [title, task.id, task.revision],
  );
}
```

If another tab changed or removed the row, the [write result](/api/exec) reports zero changes. The example closes the editor and refreshes both queries so the user can review the current list.

#### 3. Dynamic SQL · Check or delete a task {#exec-dynamic}

A checkbox updates the task. **Delete** removes it. Let `changeSQL` from `todos.ts` select the statement and bindings when the event arrives.

```ts
async change(task: Todo, action: "toggle" | "delete") {
  const { sql, params } = changeSQL(task, action);
  const result = await this.sql.exec(sql, params);
  await this.refresh();
  if (Number(result.changes) === 0) {
    throw new Error("Task changed or was removed. Check the list.");
  }
}
```

For a checkbox, await `this.change(task, "toggle")` and catch any error in the handler.

If the example shows **Could not save**, the form keeps your draft so you can submit it again. If the write committed but a read failed, **Retry** refreshes both queries without repeating the write.

### sql.transaction · Save several tasks together {#transaction}

Choose **Batch add**, put `Map` and `Camera` on separate lines and choose **Add tasks**. Both should appear together.

```ts
async saveBatch(titles: string[]) {
  await this.sql.transaction(async (tx) => {
    for (const title of titles) {
      await tx.exec("INSERT INTO todos(title) VALUES (?)", [title]);
    }
  });
  await this.refresh();
}
```

Use `tx` for each insert. If an error escapes the callback, SQLite rolls back the whole batch. Refresh after commit so the new rows and the remaining count agree.

<!--@include: ./_rollback.txt-->

Inspect the rows under **todos-angular → Tables → todos** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>.

<span id="continue"></span>
