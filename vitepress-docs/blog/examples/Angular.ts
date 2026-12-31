import { Component, computed, inject, signal } from "@angular/core";
import { Sql, provideSql } from "web-sqlite-js/angular";
import { database, releases, select, insert, createBook } from "./store";

@Component({
  selector: "app-root",
  standalone: true,
  providers: [provideSql(database, { releases })],
  template: `
    <main>
      <h1>Field notes</h1>
      <form #editor (submit)="$event.preventDefault(); run(editor)">
        <input name="book" aria-label="Notebook" placeholder="Notebook" />
        <input name="body" aria-label="Note" placeholder="Note" />
        <button [disabled]="busy() || !!list.error()">Save</button>
        <button [disabled]="busy()" type="button" (click)="run()">
          Read notes
        </button>
      </form>
      <output>{{
        sql.error()?.message ?? list.error()?.message ?? error()
      }}</output>
      <ol>
        @for (text of list.rows() ?? []; track $index) {
          <li>{{ text.body }}</li>
        }
      </ol>
    </main>
  `,
})
export class App {
  readonly sql = inject(Sql);
  readonly list = this.sql.query<{ body: string }>(select);
  readonly saving = signal(false);
  readonly busy = computed(
    () =>
      this.sql.loading() ||
      !!this.sql.error() ||
      this.saving() ||
      this.list.loading(),
  );
  readonly error = signal("");

  async run(form?: HTMLFormElement) {
    this.error.set("");
    this.saving.set(true);
    try {
      const entry = form && new FormData(form);
      if (entry) {
        const name = String(entry.get("book") ?? "").trim();
        const body = String(entry.get("body") ?? "");
        await this.sql.transaction(async (tx) => {
          await tx.exec(createBook, [name]);
          await tx.exec(insert, [body, name]);
        });
      }
      await this.list.refresh();
    } catch (reason) {
      this.error.set(String(reason));
    } finally {
      this.saving.set(false);
    }
  }
}
