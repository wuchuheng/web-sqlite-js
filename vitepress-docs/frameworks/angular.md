---
description: Build an Angular todo app with provideSql from web-sqlite-js/angular. Save tasks, refresh queries and verify a transaction in the browser.
---

# Angular

One click on **Add** saves a task and updates two parts of the screen. In Angular, inject `Sql` from `web-sqlite-js/angular` and read the results as signals.

## Try the todo app {#todos}

Add one unused title, such as `Pack water`. Wait for **Add** to become available again. Find your title in the list and beside **Latest**.

<LiveExample src="/demos/angular-todos.html" name="Angular todo list">

::: code-group

<<< ./examples/Angular.ts [app.ts]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

On a fast device the disabled state can be over in a blink. Look for `[disabled]="busy() || !!readError()"` in **app.ts**. What has to finish before you can submit again?

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

[Configure the Angular CLI headers](/getting-started?setup=angular#setup-http-headers) and put both files in `src/app/`. Keep `main.ts` bootstrapping `App` and the `<app-root>` host in `index.html`.

## provideSql and inject(Sql) · Share one connection {#provider}

In `src/app/app.ts`, register the provider on the component that owns the form. Pass the database name and the migrations from `todos.ts`. The first migration creates `todos` with an integer `id` and a unique `title`.

```ts
import { Component, inject } from "@angular/core";
import { provideSql, Sql } from "web-sqlite-js/angular";
import { releases } from "./todos";

@Component({
  selector: "app-root",
  standalone: true,
  providers: [provideSql("todos-angular", { releases })],
  template: "<h1>Todo list</h1>",
})
export class App {
  readonly sql = inject(Sql);
}
```

The first injection starts opening the file in the browser. The service applies the migrations before executing a query. Read `sql.loading()` while opening, `sql.error()` on failure and `sql.sqlite()` for the open database. If opening fails, each attempted write rejects with that same error. Angular closes the shared connection when it destroys the provider. To keep the connection across routes, register the provider in the application configuration instead.

The snippets below show the relevant parts of the [full component](#todos) with the SQL written out. In `todos.ts`, `Todo` describes one row, `{ id: number; title: string }`. Import it with `import type { Todo } from "./todos"`.

## When can you submit again? {#share-the-result}

The form waits for two reads and any pending save. Declare the reads in component field initializers. Angular needs that injection context to track the signals and clean up when the component goes away.

### sql.query · Read the task list {#query}

Give `sql.query` one read-only SQL statement and optional bound values. Put this field below the injected service in `App`.

```ts
readonly list = this.sql.query<Todo>(
  "SELECT id, title FROM todos ORDER BY id",
);
```

The first read starts automatically. Angular signals are values you read by calling them. In a template, `list.rows()` reads the current result without rerunning the SQL.

<!-- prettier-ignore -->
```html
@if (list.loading()) {
  <p>Loading…</p>
} @else if (list.error(); as reason) {
  <p role="alert">{{ reason.message }}</p>
} @else {
  @for (task of list.rows(); track task.id) {
    <p>{{ task.title }}</p>
  } @empty {
    <p>No tasks yet.</p>
  }
}
```

`rows()` starts as `undefined`. An empty array means a successful read found no tasks. A failed refresh sets `error()` and can leave the previous rows in place.

Want only tasks added after a particular ID? Replace the list field with this version and import `signal` from `@angular/core`.

```ts
readonly afterId = signal(0);
readonly list = this.sql.query<Todo>(
  "SELECT id, title FROM todos WHERE id > ? ORDER BY id",
  () => [this.afterId()],
);
```

Call `this.afterId.set(1)` from a handler. Angular tracks the signal in the second argument. A changed value binds to `?` and triggers a fresh read. For a fixed cutoff, pass `[1]` directly. To read again with the same cutoff, call `await this.list.refresh()`.

### sql.first · Show the latest task {#first}

```ts
readonly latest = this.sql.first<Todo>(
  "SELECT id, title FROM todos ORDER BY id DESC LIMIT 1",
);
```

This read also runs automatically. `ORDER BY` decides which task comes first. After checking `latest.loading()` and `latest.error()`, display the result in the template.

```html
<p>Latest: {{ latest.row()?.title ?? "—" }}</p>
```

`row()` starts as `undefined`. After a successful read it holds one `Todo` or `null` if the table is empty. Call `await this.latest.refresh()` to update only the label.

### sql.exec · Three ways to save a task {#exec}

Angular exposes writes on the injected `Sql` service. Give the component methods typed arguments and call them from your event handlers.

#### 1. One value · Add a task

The component can give the single insert a typed method. Call it from the submit handler with `await this.add("Pack water")`.

```ts
add(title: string) {
  return this.sql.exec("INSERT INTO todos(title) VALUES (?)", [title]);
}
```

The call binds the title to `?` and runs the write once. Its promise resolves with [write metadata](/api/exec), including `changes` for this insert. A duplicate title rejects the promise.

The write leaves both query results as they were. Here is a single-title version of the submit handler. Import `signal` from `@angular/core` and call `save(title)` from your form.

```ts
readonly saving = signal(false);
readonly error = signal("");

async save(title: string) {
  this.saving.set(true);
  this.error.set("");
  try {
    await this.add(title);
    await Promise.all([this.list.refresh(), this.latest.refresh()]);
  } catch (reason) {
    this.error.set(String(reason));
  } finally {
    this.saving.set(false);
  }
}
```

Display `error()` near your form. Each `refresh()` returns a promise and updates its own signals. If a read fails after the insert commits, choose **Refresh** in the demo. It calls `run()` without a form, so only the reads run again.

![The submit handler writes through the shared service. The two refreshed queries supply rows to the Angular template.](/diagrams/framework-todos.svg)

#### 2. Two values · Rename a task

Bind the new title and the selected ID in the order of the two placeholders.

```ts
rename(title: string, id: number) {
  return this.sql.exec(
    "UPDATE todos SET title = ? WHERE id = ?",
    [title, id],
  );
}
```

Call `await this.rename("Trail map", 7)` in the handler. Refresh both reads to show the change.

#### 3. Dynamic SQL · Add or edit in one form

Keep `add(title)` for new tasks. Use the existing ID when the user edits a row. Named bindings let the caller pass the values in either order.

```ts
async saveTask(title: string, id?: number) {
  const result = id === undefined
    ? await this.add(title)
    : await this.sql.exec(
        "UPDATE todos SET title = $title WHERE id = $id",
        { $id: id, $title: title },
      );
  await Promise.all([this.list.refresh(), this.latest.refresh()]);
  return result;
}
```

For positional bindings, the same update takes `[title, id]` with `SET title = ? WHERE id = ?`. A fixed command with no placeholders takes only its SQL string. If the update matches no task, `result.changes` is zero.

### sql.transaction · Save a batch together {#transaction}

Enter two fresh titles, `Map, Camera`. The form splits them at the comma. In a component method, pass the array to one transaction.

```ts
addBatch(tasks: string[]) {
  return this.sql.transaction(async (tx) => {
    for (const title of tasks) {
      await tx.exec("INSERT INTO todos(title) VALUES (?)", [title]);
    }
  });
}
```

`await this.addBatch(["Map", "Camera"])` resolves after commit with the callback’s return value, here `undefined`. Use `tx` inside the callback and let errors reach the caller so the whole batch rolls back.

The [full form](#todos) uses one `run` method for both writes. It refreshes both queries after either commit. The component owns the `saving` signal and combines it with the connection and both query states using `computed` from `@angular/core`.

```ts
readonly busy = computed(
  () => this.sql.loading() || this.list.loading() ||
    this.latest.loading() || this.saving(),
);
readonly readError = computed(
  () => this.sql.error() ?? this.list.error() ?? this.latest.error(),
);
```

**Add** stays disabled while `busy()` is true or a read error remains. Once the calls finish, **Refresh** is available even if a query failed.

## Verify a rollback {#clean-up-and-verify}

Enter `Boots, Map`. Use an unused first title and repeat one from the previous batch. The duplicate error leaves the callback, undoing the first insert. Choose **Refresh**. `Camera` should still be latest, with no `Boots` in the list.

Verify the rows under **todos-angular → Tables → todos** in [Web SQLite DevTools](/devtools). Choose **Reload** to see a new service instance read the same file.

## Continue

[Save a notebook and its first note together](/blog/angular-relational). If your Angular version falls outside the [supported range](/frameworks/#adapters), use the [core API](/api/open-db).
