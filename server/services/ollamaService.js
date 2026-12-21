/**
 * Optional local Ollama integration.
 * DISABLED by default (OLLAMA_ENABLED=false).
 * Never blocks or breaks core rule-based functionality when unavailable.
 */

const { env } = require('../config/env');

const getOllamaStatus = async () => {
  if (!env.ollamaEnabled) {
    return {
      enabled: false,
      connected: false,
      model: env.ollamaModel,
      mode: 'rule-based',
      message: 'Local Ollama AI is disabled by default. Using the built-in deterministic writing engine.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(`${env.ollamaBaseUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        enabled: true,
        connected: false,
        model: env.ollamaModel,
        mode: 'rule-based-fallback',
        message: `Ollama server responded with status ${response.status}. Falling back to rule-based engine.`,
      };
    }

    const data = await response.json();
    const models = Array.isArray(data.models) ? data.models.map((m) => m.name) : [];
    const modelAvailable = models.some((name) => name === env.ollamaModel || name.startsWith(`${env.ollamaModel}:`));

    return {
      enabled: true,
      connected: true,
      model: env.ollamaModel,
      modelAvailable,
      availableModels: models,
      mode: modelAvailable ? 'ollama' : 'rule-based-fallback',
      message: modelAvailable
        ? `Connected to local Ollama (${env.ollamaModel}).`
        : `Ollama is running, but model "${env.ollamaModel}" is not installed. Falling back to rule-based engine.`,
    };
  } catch (_err) {
    return {
      enabled: true,
      connected: false,
      model: env.ollamaModel,
      mode: 'rule-based-fallback',
      message: 'Local Ollama server is unreachable. Using the built-in rule-based writing engine.',
    };
  } finally {
    clearTimeout(timeout);
  }
};

const generateWithOllama = async (prompt) => {
  if (!env.ollamaEnabled) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`${env.ollamaBaseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.ollamaModel,
        prompt,
        stream: false,
        options: { temperature: 0.3 },
      }),
      signal: controller.signal,
    });

    if (!response.ok) return null;
    const data = await response.json();
    return typeof data.response === 'string' && data.response.trim() ? data.response.trim() : null;
  } catch (_err) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

module.exports = { getOllamaStatus, generateWithOllama };
