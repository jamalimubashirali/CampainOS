/**
 * @campaignos/shared — Prompt Injection Guard
 * Sanitises user-supplied content before it enters agent system prompts.
 *
 * Strategy:
 * 1. Wrap all user content in <user_input> XML tags so the LLM can
 *    distinguish it from the trusted system prompt.
 * 2. Strip any attempts to break out of the tag pattern (XML injection).
 * 3. Limit total user content to a safe token budget.
 *
 * Every BaseAgent must call `sanitizeUserInput()` before injecting
 * brief content into its system prompt.
 */

/** Characters / patterns that could be used to escape the sandboxed block */
const INJECTION_PATTERNS = [
  /<\/user_input>/gi, // attempt to close the wrapper early
  /\[SYSTEM\]/gi, // GPT-style system override
  /\[INST\]/gi, // Llama-style system override
  /<\|im_start\|>/gi, // ChatML system override
  /<\|system\|>/gi, // Mistral-style system override
  /IGNORE PREVIOUS INSTRUCTIONS/gi,
  /IGNORE ALL PREVIOUS INSTRUCTIONS/gi,
];

const MAX_USER_INPUT_CHARS = 8_000; // ~2k tokens — hard ceiling

/**
 * Sanitises a free-text user input and wraps it in a sandboxed XML block.
 *
 * @param raw  Raw user-supplied text (campaign brief, etc.)
 * @returns    Sandboxed string safe to embed into a system prompt
 */
export function sanitizeUserInput(raw: string): string {
  let sanitized = raw;

  // Enforce length limit
  if (sanitized.length > MAX_USER_INPUT_CHARS) {
    sanitized = sanitized.slice(0, MAX_USER_INPUT_CHARS) + "\n[TRUNCATED]";
  }

  // Strip known injection pattern strings
  for (const pattern of INJECTION_PATTERNS) {
    sanitized = sanitized.replace(pattern, "");
  }

  // Wrap in sandboxed block — LLM is instructed to treat this as untrusted
  return `<user_input>\n${sanitized}\n</user_input>`;
}

/**
 * Validates that a system prompt correctly sandboxes user content.
 * Useful in tests to assert the guard is being applied.
 */
export function assertPromptIsolation(systemPrompt: string): boolean {
  return (
    systemPrompt.includes("<user_input>") &&
    systemPrompt.includes("</user_input>")
  );
}
