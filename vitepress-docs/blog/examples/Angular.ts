import { Component, signal } from "@angular/core";
import { notes } from "./store";

@Component({
  selector: "app-root",
  standalone: true,
  template: `
    <main>
      <h1>Field notes</h1>
      <form #editor (submit)="$event.preventDefault(); run(editor)">
        <input name="body" aria-label="Note" placeholder="Note" />
        <button [disabled]="busy()">Save</button>
        <button [disabled]="busy()" type="button" (click)="run()">
          Read notes
        </button>
      </form>
      <output>{{ error() }}</output>
      <ol>
        @for (text of rows(); track $index) {
          <li>{{ text }}</li>
        }
      </ol>
    </main>
  `,
})
export class App {
  readonly rows = signal<string[]>([]);
  readonly busy = signal(false);
  readonly error = signal("");

  async run(form?: HTMLFormElement) {
    this.busy.set(true);
    this.error.set("");
    try {
      this.rows.set(await notes(form ? new FormData(form) : undefined));
    } catch (reason) {
      this.error.set(String(reason));
    } finally {
      this.busy.set(false);
    }
  }
}
