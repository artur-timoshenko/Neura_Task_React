import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Lightbulb, Plus, Trash2 } from "lucide-react";
import { useTaskTypes, type TaskType } from "@/hooks/useTaskTypes";

/** Settings card: task types (Дип, Озвучка, Аватар...) and the instruction for each. */
export function TaskTutorialsManager() {
  const { taskTypes, save } = useTaskTypes();
  const [items, setItems] = useState<TaskType[]>(taskTypes);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { setItems(taskTypes); }, [taskTypes]);

  const hasChanges = JSON.stringify(items) !== JSON.stringify(taskTypes);

  const handleAdd = () => {
    const name = newName.trim();
    if (!name) return;
    if (items.some((t) => t.name === name)) { toast.error("Такой тип уже есть"); return; }
    setItems([...items, { name, steps: "" }]);
    setNewName("");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await save(items);
      toast.success("Типы задач сохранены");
    } catch (e: any) {
      toast.error("Не удалось сохранить: " + (e?.message || e));
    }
    setSaving(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Lightbulb className="h-5 w-5" /> Типы задач и инструкции</CardTitle>
        <CardDescription>Тип выбирается при создании задачи. Инструкция — один шаг на строку в виде «Название — пояснение» (пояснение можно не писать). Исполнитель видит её в задаче под лампочкой.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.map((item, i) => (
          <div key={item.name} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={"task-type-" + i}>{item.name}</Label>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" aria-label={"Удалить тип " + item.name}
                onClick={() => setItems(items.filter((_, j) => j !== i))}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Textarea
              id={"task-type-" + i}
              value={item.steps}
              onChange={(e) => setItems(items.map((t, j) => (j === i ? { ...t, steps: e.target.value } : t)))}
              placeholder={"Создать озвучку — Название валюты после суммы. Исключить повторения.\nОбработать звук — Добавить фоновый шум.\nСогласовать визуал — Получить апрув перед генерацией."}
              rows={4}
            />
          </div>
        ))}
        <div className="flex gap-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Новый тип задачи..." className="flex-1"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }} />
          <Button variant="outline" size="sm" onClick={handleAdd} disabled={!newName.trim()} aria-label="Добавить тип">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {hasChanges && (
          <Button onClick={handleSave} disabled={saving} size="sm" className="w-full">
            {saving ? "..." : "Сохранить типы задач"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
