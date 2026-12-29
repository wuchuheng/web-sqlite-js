import "@angular/compiler";
import { Component, inject, signal, input } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideSql, Sql } from "web-sqlite-js/angular";
import {
  connect,
  child,
  probe,
  missing,
  exercise,
  type Note,
  list,
  detail,
  insert,
  name,
  releases,
  unsafe,
} from "./notes.js";

const selected = signal(1);
const show = signal(true);
@Component({ selector: "probe-child", template: "" })
class Child {
  constructor() {
    child(inject(Sql).query(probe).refresh, () => show.set(false));
  }
}
@Component({
  selector: "editor",
  template: "{{ notes.rows()?.length }}",
})
class Editor {
  noteId = input.required<number>();
  sql = inject(Sql);
  notes = this.sql.query<Note>(list);
  selected = this.sql.first<Note>(detail, () => ({ ":id": this.noteId() }));
  denied = this.sql.query(unsafe);
  constructor() {
    connect(() => ({
      sqlite: this.sql.sqlite(),
      dbLoading: this.sql.loading(),
      dbError: this.sql.error(),
      selectedId: this.noteId(),
      rows: this.notes.rows(),
      row: this.selected.row(),
      rowError: this.selected.error(),
      loading: this.notes.loading(),
      error: this.notes.error(),
      refresh: this.notes.refresh,
      select: selected.set,
      denied: this.denied.error(),
      unsafeRefresh: this.denied.refresh,
      add: (title) => this.sql.exec(insert, [title]),
      addDraft: (values) => this.sql.exec(insert, values),
      save: (fn) => this.sql.transaction(fn),
    }));
  }
}
@Component({
  selector: "main",
  imports: [Editor, Child],
  template: '<editor [noteId]="id()" /> @if(show()){<probe-child/>}',
})
class App {
  id = selected;
  show = show;
}
exercise(async () => {
  if (!document.querySelector("main"))
    document.body.append(document.createElement("main"));
  const app = await bootstrapApplication(App, {
    providers: missing ? [] : [provideSql(name, { releases })],
  });
  return () => app.destroy();
});
