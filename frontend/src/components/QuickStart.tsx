"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

const commands = [
  "git clone https://github.com/walidchy/DevBrain-AI.git",
  "cd DevBrain-AI",
  ".\\Setup-DevBrainAI.bat",
  ".\\Start-DevBrainAI.bat",
];
export default function QuickStart() {
  const [feedback, report] = useState("");
  return (
    <div className="quick-start">
      <pre tabIndex={0} aria-label="Commands to install and start DevBrain AI">
        {commands.map((command) => (
          <code key={command}>{command}</code>
        ))}
      </pre>
      <button
        className="button compact"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(commands.join("\n"));
            report("Copied");
          } catch {
            report("Select the text to copy it");
          }
        }}
      >
        {feedback === "Copied" ? <Check /> : <Copy />}
        <span aria-live="polite">{feedback || "Copy commands"}</span>
      </button>
    </div>
  );
}
