import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { toast } from "sonner";
import { CalendarDays } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// designer_days_off is not in the generated Supabase types.
const db = supabase as any;
const toKey = (d: Date) => format(d, "yyyy-MM-dd");

/**
 * Work schedule: admins/teamleads mark designers' days off by clicking dates;
 * a designer sees only their own calendar (enforced by RLS, not just the UI).
 */
export default function SchedulePage() {
  const { user, role } = useAuth();
  const canManage = role === "admin" || role === "teamlead";
  const [designers, setDesigners] = useState<{ id: string; name: string }[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [daysOff, setDaysOff] = useState<Date[]>([]);
  const [loading, setLoading] = useState(false);
  const targetId = canManage ? selectedUser : user?.id;

  useEffect(() => {
    if (!canManage) return;
    (async () => {
      // RLS limits teamleads to their own members.
      const { data: roles } = await supabase.from("user_roles").select("user_id")
        .in("role", role === "admin" ? ["user", "teamlead"] : ["user"]);
      const ids = (roles ?? []).map((r) => r.user_id);
      if (!ids.length) return;
      const { data: profs } = await supabase.from("profiles").select("id,name,email,banned").in("id", ids).order("name");
      setDesigners((profs ?? []).filter((p) => !p.banned).map((p) => ({ id: p.id, name: p.name || p.email || p.id.slice(0, 8) })));
    })();
  }, [canManage, role]);

  useEffect(() => {
    if (!targetId) { setDaysOff([]); return; }
    let cancelled = false;
    setLoading(true);
    // shortcut: loads every day off of one person; add a date range filter if that grows to thousands of rows.
    db.from("designer_days_off").select("day").eq("user_id", targetId).then(({ data, error }: any) => {
      if (cancelled) return;
      setLoading(false);
      if (error) { toast.error("Не удалось загрузить график: " + error.message); return; }
      setDaysOff((data ?? []).map((r: { day: string }) => parseISO(r.day)));
    });
    return () => { cancelled = true; };
  }, [targetId]);

  const toggleDay = async (day: Date, modifiers: { selected?: boolean; disabled?: boolean }) => {
    if (!canManage || !targetId || modifiers.disabled) return;
    const key = toKey(day);
    const wasOff = !!modifiers.selected;
    const previous = daysOff;
    setDaysOff(wasOff ? daysOff.filter((d) => toKey(d) !== key) : [...daysOff, day]);
    const { error } = wasOff
      ? await db.from("designer_days_off").delete().eq("user_id", targetId).eq("day", key)
      : await db.from("designer_days_off").insert({ user_id: targetId, day: key });
    if (error) {
      setDaysOff(previous);
      toast.error("Не удалось сохранить: " + error.message);
    }
  };

  const upcoming = daysOff
    .filter((d) => toKey(d) >= toKey(new Date()))
    .sort((a, b) => a.getTime() - b.getTime());

  return (
    <AppShell>
      <div className="p-3 md:p-6 max-w-5xl mx-auto space-y-4">
        <h1 className="font-pixel text-[13px] md:text-[14px] flex items-center gap-2">
          <CalendarDays className="h-5 w-5" /> {canManage ? "График дизайнеров" : "Мой график"}
        </h1>

        {canManage && (
          <div className="max-w-xs space-y-1.5">
            <Label>Дизайнер</Label>
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger><SelectValue placeholder="Выберите дизайнера" /></SelectTrigger>
              <SelectContent>
                {designers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        {targetId && (
          <div className="retro-outset bg-card p-3 md:p-4 space-y-3">
            <p className="text-xs text-muted-foreground">
              {canManage ? "Нажмите на день, чтобы сделать его выходным; нажмите ещё раз, чтобы вернуть рабочим." : "Выделенные дни — ваши выходные."}
              {loading && " Загрузка..."}
            </p>
            <Calendar
              mode="multiple"
              selected={daysOff}
              onDayClick={toggleDay}
              locale={ru}
              weekStartsOn={1}
              numberOfMonths={2}
              className={canManage ? undefined : "[&_button]:cursor-default"}
            />
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-block h-3 w-3 rounded-sm bg-primary" /> выходной
            </div>
            {upcoming.length > 0 && (
              <div className="text-xs">
                <span className="font-medium">Ближайшие выходные: </span>
                {upcoming.slice(0, 15).map((d) => format(d, "d MMM, EEEEEE", { locale: ru })).join(" · ")}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
