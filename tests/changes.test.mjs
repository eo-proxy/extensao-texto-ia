import { test } from "node:test";
import assert from "node:assert/strict";
import { changes } from "../brave-text-assistant/changes.mjs";
test("Aceitar ou reverter todos os trechos preserva espaços, caracteres e emojis", () => {
  const examples = ["", "Olá 😁!", "👨‍👨‍👧‍👧", "um  dois", "a\nb\r\n", "e\u0301", "A B  C", "B C D", "a ".repeat(2000)];
  for (const original of examples) for (const revised of examples) {
    const result = changes(original,revised);
    for(const [key,value] of Object.entries({original,revised})) assert.equal(result.map(p=>p[key]).join(""),value);
  }
});
