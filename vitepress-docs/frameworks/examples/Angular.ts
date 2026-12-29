import { Component, computed, inject, signal } from "@angular/core";
import { provideSql, Sql } from "web-sqlite-js/angular";
import {
  type Todo,
  releases,
  all,
  newest,
  insert,
  titles,
  explain,
} from "./todos";

@Component({
  selector: "app-root",
  standalone: true,
  providers: [provideSql("todos-angular", { releases })],
  template: `
    <main>
      <h1>Todo list</h1>
      <form #editor (submit)="$event.preventDefault(); run(editor)">
        <input
          name="title"
          aria-label="Tasks"
          placeholder="Pack, Find map"
          required
          [disabled]="busy()"
        />
        <button [disabled]="busy() || !!readError()">Add</button>
        <button type="button" [disabled]="busy()" (click)="run()">
          Refresh
        </button>
      </form>
      <output>{{
        busy() ? "Loading…" : (readError()?.message ?? error())
      }}</output>
      <p>Latest: {{ latest.row()?.title ?? "—" }}</p>
      <ol>
        @for (task of list.rows(); track task.id) {
          <li>{{ task.title }}</li>
        }
      </ol>
    </main>
  `,
})
export class App {
  private readonly sql = inject(Sql);
  readonly list = this.sql.query<Todo>(all);
  readonly latest = this.sql.first<Todo>(newest);
  readonly saving = signal(false);
  readonly error = signal("");
  readonly busy = computed(
    () =>
      this.sql.loading() ||
      this.list.loading() ||
      this.latest.loading() ||
      this.saving(),
  );
  readonly readError = computed(
    () => this.sql.error() ?? this.list.error() ?? this.latest.error(),
  );

  add(title: string) {
    return this.sql.exec(insert, [title]);
  }

  async run(form?: HTMLFormElement) {
    this.error.set("");
    try {
      if (form) {
        const tasks = titles(form);
        this.saving.set(true);
        if (tasks.length === 1) await this.add(tasks[0]);
        else {
          await this.sql.transaction(async (tx) => {
            for (const task of tasks) await tx.exec(insert, [task]);
          });
        }
        form.reset();
      }
      await Promise.all([this.list.refresh(), this.latest.refresh()]);
    } catch (reason) {
      this.error.set(explain(reason));
    } finally {
      this.saving.set(false);
    }
  }
}
