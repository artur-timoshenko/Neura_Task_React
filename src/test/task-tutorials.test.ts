import { describe, it, expect } from "vitest";
import { tutorialSteps } from "@/hooks/useTaskTypes";

describe("tutorialSteps", () => {
  it("splits lines, drops blanks and manual numbering", () => {
    expect(tutorialSteps("1. Бриф\n\n2) Референсы\n- Макет https://x.y/a\n  Сдать  ").map((s) => s.title)).toEqual([
      "Бриф", "Референсы", "Макет https://x.y/a", "Сдать",
    ]);
  });
  it("splits title and note on a spaced dash", () => {
    expect(tutorialSteps("Создать озвучку — Название валюты после суммы.\nОбработать звук - Добавить шум")).toEqual([
      { title: "Создать озвучку", note: "Название валюты после суммы." },
      { title: "Обработать звук", note: "Добавить шум" },
    ]);
  });
  it("keeps hyphenated words and notes with more dashes", () => {
    expect(tutorialSteps("Пост-обработка")).toEqual([{ title: "Пост-обработка", note: "" }]);
    expect(tutorialSteps("A — b — c")).toEqual([{ title: "A", note: "b — c" }]);
  });
  it("handles empty input", () => {
    expect(tutorialSteps(undefined)).toEqual([]);
    expect(tutorialSteps("  \n ")).toEqual([]);
  });
  it("keeps numbers that are part of the text", () => {
    expect(tutorialSteps("3 варианта")).toEqual([{ title: "3 варианта", note: "" }]);
  });
});
