"use client";

import { useState } from "react";
import { saveFaqs } from "@/app/admin/actions";
import type { Faq } from "@/lib/settings/types";
import { areaCls, Card, Field, inputCls, move, RowControls, SaveBar, smallBtn, useSave } from "./ui";

export function QuestionsEditor({ initial }: { initial: Faq[] }) {
  const [list, setList] = useState<Faq[]>(initial);
  const save = useSave();
  return (
    <div className="space-y-4">
      {list.map((f, i) => (
        <Card
          key={i}
          title={`Question ${i + 1}`}
          actions={<RowControls index={i} count={list.length} label={`question ${i + 1}`} onMove={(to) => setList(move(list, i, to))} onRemove={() => setList(list.filter((_, j) => j !== i))} />}
        >
          <div className="space-y-4">
            <Field label="Question">
              <input className={inputCls} value={f.q} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
            </Field>
            <Field label="Answer">
              <textarea className={areaCls} value={f.a} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
            </Field>
          </div>
        </Card>
      ))}
      <button type="button" className={smallBtn} onClick={() => setList([...list, { q: "", a: "" }])}>
        Add a question
      </button>
      <SaveBar state={save.state} onSave={() => save.run(() => saveFaqs(list))} />
    </div>
  );
}
