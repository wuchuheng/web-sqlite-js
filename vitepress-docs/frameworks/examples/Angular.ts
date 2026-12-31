import { Component, computed, ElementRef, inject, signal } from "@angular/core";
import { provideSql, Sql } from "web-sqlite-js/angular";
import {
  type Todo,
  type View,
  releases,
  all,
  count,
  insert,
  renameSQL,
  changeSQL,
  initial,
  filters,
  matching,
  taskActions,
} from "./todos";

@Component({
  selector: "app-root",
  standalone: true,
  providers: [provideSql("todos-angular", { releases })],
  template: `
    <main class="tasks">
      <header>
        <h1>My tasks</h1>
        @if (remaining.row(); as row) {
          <span>{{ row.count }} remaining</span>
        }
      </header>
      <form
        #addForm
        class="add"
        [hidden]="view().batch"
        (submit)="
          $event.preventDefault(); !locked() && actions.submit(addForm, 'add')
        "
      >
        <input
          name="title"
          aria-label="New task"
          placeholder="Add a task"
          required
          [readOnly]="locked()"
        />
        <button [disabled]="locked()">Add</button>
      </form>
      @if (view().batch) {
        <form
          #batchForm
          class="add batch"
          (submit)="
            $event.preventDefault();
            !blocked() && actions.submit(batchForm, 'batch')
          "
        >
          <textarea
            name="title"
            rows="3"
            aria-label="Task titles"
            placeholder="One task per line"
            required
            [readOnly]="busy()"
            (keydown.escape)="cancel()"
          ></textarea>
          <button [disabled]="blocked()">Add tasks</button>
          <button type="button" [disabled]="busy()" (click)="cancel()">
            Cancel
          </button>
        </form>
      }
      <nav aria-label="Filter tasks">
        @for (filter of filters; track filter) {
          <button
            type="button"
            [attr.aria-pressed]="view().filter === filter"
            [disabled]="locked()"
            (click)="patch({ filter: filter })"
          >
            {{ filter }} {{ matching(rows(), filter).length }}
          </button>
        }
      </nav>
      <output aria-live="polite">
        @if (sql.error()) {
          Could not open your tasks. Reload the page to try again.
        } @else if (readError()) {
          {{
            view().message || "Couldn't read tasks. Retry to refresh the list."
          }}
          <button type="button" [disabled]="busy()" (click)="actions.retry()">
            Retry
          </button>
        } @else {
          {{ busy() ? "Loading…" : view().message }}
        }
      </output>
      <ul>
        @for (task of visible(); track task.id) {
          <li [class.done]="task.done">
            @if (view().editing?.id === task.id) {
              <form
                #renameForm
                class="rename"
                (submit)="
                  $event.preventDefault();
                  !blocked() && actions.submit(renameForm, task)
                "
              >
                <input
                  name="title"
                  aria-label="Edit task"
                  [value]="task.title"
                  required
                  [readOnly]="busy()"
                  (keydown.escape)="cancel()"
                />
                <button [disabled]="blocked()">Save</button>
                <button type="button" [disabled]="busy()" (click)="cancel()">
                  Cancel
                </button>
              </form>
            } @else {
              <label>
                <input
                  #box
                  type="checkbox"
                  [checked]="!!task.done"
                  [disabled]="locked()"
                  (change)="box.checked = !!task.done; actions.toggle(task)"
                />
                <span>{{ task.title }}</span>
              </label>
              <button class="edit" [disabled]="locked()" (click)="edit(task)">
                Edit
              </button>
              <button
                class="delete"
                [disabled]="locked()"
                (click)="actions.remove([task])"
              >
                Delete
              </button>
            }
          </li>
        }
      </ul>
      @if (!visible().length && !blocked()) {
        <p class="empty">
          {{ rows().length ? "No tasks in this view." : "No tasks yet." }}
        </p>
      }
      <footer>
        @if (!view().batch) {
          <button [disabled]="locked()" (click)="edit(null)">Batch add</button>
        }
        @if (remaining.row()?.count) {
          <button
            [disabled]="locked()"
            (click)="actions.complete(matching(rows(), 'Active'))"
          >
            Complete all
          </button>
        }
        @if (matching(rows(), "Completed").length) {
          <button
            [disabled]="locked()"
            (click)="actions.remove(matching(rows(), 'Completed'))"
          >
            Clear completed
          </button>
        }
      </footer>
      @if (view().removed.length) {
        <div class="undo" role="status">
          {{ view().removed.length }}
          {{ view().removed.length === 1 ? "task" : "tasks" }} deleted
          <button [disabled]="locked()" (click)="actions.undo(view().removed)">
            Undo
          </button>
        </div>
      }
    </main>
  `,
})
export class App {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly sql = inject(Sql);
  readonly list = this.sql.query<Todo>(all);
  readonly remaining = this.sql.first<{ count: number }>(count);
  readonly view = signal(initial);
  readonly filters = filters;
  readonly matching = matching;
  readonly rows = computed(() => this.list.rows() ?? []);
  readonly visible = computed(() => matching(this.rows(), this.view().filter));
  readonly busy = computed(
    () =>
      this.sql.loading() ||
      this.list.loading() ||
      this.remaining.loading() ||
      this.view().saving,
  );
  readonly readError = computed(
    () => this.list.error() ?? this.remaining.error(),
  );
  readonly blocked = computed(
    () => this.busy() || !!this.sql.error() || !!this.readError(),
  );
  readonly locked = computed(
    () => this.blocked() || !!this.view().editing || this.view().batch,
  );

  readonly actions = taskActions((changes) => this.patch(changes), {
    add: (title) => this.sql.exec(insert, [title]),
    rename: (title, id, revision) =>
      this.sql.exec(renameSQL, [title, id, revision]),
    change: (task, action) => {
      const { sql, params } = changeSQL(task, action);
      return this.sql.exec(sql, params);
    },
    transaction: (fn) => this.sql.transaction(fn),
    refresh: () => Promise.all([this.list.refresh(), this.remaining.refresh()]),
  });

  patch(changes: Partial<View>) {
    this.view.update((current) => ({ ...current, ...changes }));
  }

  edit(task: Todo | null) {
    this.patch({ editing: task, batch: !task, message: "" });
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(".rename input, textarea")
        ?.focus(),
    );
  }

  cancel() {
    if (!this.busy()) this.patch({ editing: null, batch: false, message: "" });
  }
}
