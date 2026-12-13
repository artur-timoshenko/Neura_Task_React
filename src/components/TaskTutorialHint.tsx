import { useState } from "react";
import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Lightbulb } from "lucide-react";
import { Linkify } from "@/components/Linkify";
import { useTaskTypes, tutorialSteps } from "@/hooks/useTaskTypes";

/**
 * Tab sticking out of the task dialog's right edge; hover shows the instruction for the task type.
 * Renders nothing when the type has no instruction. The parent must be `relative` and not clip overflow.
 */
export function TaskTutorialHint({ taskType }: { taskType: string | null | undefined }) {
  const { taskTypes } = useTaskTypes();
  const [open, setOpen] = useState(false);
  const steps = tutorialSteps(taskTypes.find((t) => t.name === taskType)?.steps);
  if (!taskType || !steps.length) return null;

  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={80} closeDelay={150}>
      <HoverCardTrigger asChild>
        {/* Click toggles too: touch screens have no hover. On phones the dialog is full width, so the icon sits next to the close button. */}
        <button
          type="button"
          aria-label={"Инструкция: " + taskType}
          onClick={() => setOpen((v) => !v)}
          // Radix opens a hover card on focus; the dialog auto-focuses on open, so ignore focus.
          onFocus={(e) => e.preventDefault()}
          className="absolute z-10 top-3 right-10 p-1 sm:top-4 sm:right-auto sm:left-full sm:p-2 sm:rounded-r-lg sm:border sm:border-l-0 sm:bg-background sm:shadow-sm text-muted-foreground hover:text-amber-500 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Lightbulb className="h-5 w-5" />
        </button>
      </HoverCardTrigger>
      {/* Portal: keeps the card above the dialog and out of its scroll area. */}
      <HoverCardPrimitive.Portal>
        <HoverCardContent side="right" align="start"
          className="w-[380px] max-w-[calc(100vw-24px)] max-h-[70vh] overflow-y-auto p-5 bg-white text-[#171717] rounded-xl leading-[1.5]">
          <div className="flex items-center gap-2 text-[16px] font-bold pb-4 mb-4 border-b border-[#E4E4E7]">
            <Lightbulb className="h-4 w-4 text-amber-500 shrink-0" /> Как делать: {taskType}
          </div>
          <ol className="space-y-3 break-words">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="shrink-0 h-6 min-w-[28px] px-1 rounded-md bg-[#F4F4F5] text-[#52525B] text-[12px] font-medium flex items-center justify-center tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[#171717]"><Linkify>{s.title}</Linkify></div>
                  {s.note && <div className="text-[13px] font-normal text-[#52525B]"><Linkify>{s.note}</Linkify></div>}
                </div>
              </li>
            ))}
          </ol>
        </HoverCardContent>
      </HoverCardPrimitive.Portal>
    </HoverCard>
  );
}
