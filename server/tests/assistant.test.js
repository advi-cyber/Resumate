const { improveText, buildSummaryDrafts } = require('../services/writingAssistantService');

describe('Writing Assistant Service', () => {
  test('improves weak phrasing, spelling, tech casing, and removes first-person opener', async () => {
    const result = await improveText({
      text: 'I was responsible for working on a reactjs dashboard and fixed teh performace bugs.',
      sectionType: 'experience',
      mode: 'improve',
    });

    expect(result.engine).toBe('rule-based');
    expect(result.improved).not.toMatch(/^I was responsible for/i);
    expect(result.improved).toContain('React.js');
    expect(result.improved).toContain('the');
    expect(result.improved).toContain('performance');
    expect(result.improved).toContain('resolved');
    expect(result.changes.length).toBeGreaterThan(0);
    expect(result.suggestedActionVerbs.length).toBeGreaterThan(0);
  });

  test('tightens verbose wording in concise mode', async () => {
    const result = await improveText({
      text: 'worked closely with the team in order to deliver tasks in a timely manner on a daily basis',
      sectionType: 'experience',
      mode: 'concise',
    });

    expect(result.improved.length).toBeLessThan(result.original.length);
    expect(result.improved.toLowerCase()).toContain('partnered with');
    expect(result.improved.toLowerCase()).toContain('promptly');
    expect(result.improved.toLowerCase()).toContain('daily');
  });

  test('gracefully falls back to rule-based engine when Ollama is requested while disabled', async () => {
    const result = await improveText({
      text: 'worked on backend api using nodejs',
      sectionType: 'project',
      mode: 'improve',
      useOllama: true,
    });

    expect(result.engine).toBe('rule-based');
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.improved).toContain('Node.js');
  });

  test('generates summary drafts using only user-supplied details', async () => {
    const res = await buildSummaryDrafts({
      role: 'Backend Developer',
      level: 'graduate',
      skills: ['Node.js', 'Express.js', 'MongoDB'],
      highlight: 'building a tested REST API',
    });

    expect(res.engine).toBe('rule-based');
    expect(res.options).toHaveLength(3);
    expect(res.options[0]).toContain('Backend Developer');
    expect(res.options[0]).toContain('Node.js, Express.js, MongoDB');
    // Must not invent fake metrics or years of experience
    expect(res.options.join(' ')).not.toMatch(/\d+\+?\s+years/i);
  });
});
