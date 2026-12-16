import { sanitizeText } from './sanitize.js';

export const STAGE_LABELS = {
  story: 'Story',
  learn: 'Learn',
  practice: 'Practice',
  challenge: 'Challenge',
  lab: 'Lab',
  review: 'Review'
};

export const STAGE_TAGLINES = {
  story: 'Client, problem, mission',
  learn: 'Concepts, interaction, comparison',
  practice: 'Guided work with feedback',
  challenge: 'Independent transfer task',
  lab: 'Local code run + native boundary',
  review: 'Consolidate, update, space'
};

export function taskForStage(chapter, stage) {
  if (stage === 'practice') return chapter.practice;
  if (stage === 'challenge') return chapter.challenge;
  if (stage === 'lab') return chapter.lab;
  return null;
}

function ensureFour(items, fallback) {
  const out = (items || []).filter((item) => typeof item === 'string' && item.trim());
  for (const extra of fallback) {
    if (out.length >= 4) break;
    if (!out.includes(extra)) out.push(extra);
  }
  while (out.length < 4) out.push('Re-read the brief and name the constraint you are testing.');
  return out.slice(0, 4);
}

export function hintsForStage(chapter, stage) {
  const task = taskForStage(chapter, stage);
  if (task && Array.isArray(task.hints)) return ensureFour(task.hints, []);
  if (stage === 'lab') {
    const lab = chapter.lab;
    const fallback = [
      'Start in Simulation Mode and press Run with the default parameters. The JSON is from the local Python script, not a model.',
      lab.validation?.[0] || 'Check that the output includes simulated: true before you trust any result.',
      lab.commonErrors?.[0]?.fix || 'If a check fails, read the failing field name before changing another parameter.',
      lab.expectedOutput?.[0] || 'Compare the output with the expected-output section.'
    ];
    return ensureFour(fallback, []);
  }
  if (stage === 'learn') {
    return ensureFour([
      'Start with the simplest definition. Say it in your own words before reading the example.',
      'Use the bad/good comparison to find the exact boundary that changed.',
      'In the interactive, predict what will happen before you click.',
      'A technical term is only understood when you can explain what it does and what it does not guarantee.'
    ], chapter.learn.keyTakeaways || []);
  }
  if (stage === 'story') {
    return ensureFour([
      'Look for the concrete failure the client describes, not the feature they wish for.',
      'Notice what the client needs at the end of the story.',
      'The aside lines explain the technical terms in the dialogue.',
      'The mission brief states the deliverable for the whole chapter.'
    ], []);
  }
  if (stage === 'review') {
    return ensureFour([
      'Answer from the evidence in your own run, not only from the term.',
      'Explain the why, then give one concrete example.',
      'If you used hints, say which part you could not justify on your own.',
      'A correct answer you cannot explain is a cue for more practice, not mastery.'
    ], []);
  }
  return [];
}

export function labSolutionText(lab) {
  const validation = (lab.validation || []).join(' ');
  const expected = (lab.expectedOutput || []).join(' ');
  return [validation, expected].filter(Boolean).join(' ') || 'Use the validation list and the expected output to verify the run.';
}

export function buildStageMeta(chapter, stage) {
  const labels = STAGE_LABELS;
  const task = taskForStage(chapter, stage);
  const base = {
    stage,
    stageLabel: labels[stage],
    difficulty: task?.difficulty || chapter.difficulty || 'Undefined',
    minutes: Math.max(3, Math.round((chapter.minutes || 25) * ({ story: 0.10, learn: 0.25, practice: 0.20, challenge: 0.20, lab: 0.15, review: 0.10 }[stage] || 0.15)))
  };
  if (stage === 'story') {
    return {
      ...base,
      objective: "Understand the client's problem and the mission before touching the system.",
      why: chapter.story.premise,
      whatToDo: ['Read each comic panel.', 'Note the client constraint and the failing behavior.', 'Accept the mission to open Learn.'],
      completion: 'Reach the mission brief panel and accept the mission.',
      hints: hintsForStage(chapter, stage),
      solution: null
    };
  }
  if (stage === 'learn') {
    return {
      ...base,
      objective: chapter.learnOutcomes.join(' · '),
      why: chapter.learn.bridge,
      whatToDo: ['Open each concept card in the deck.', 'Complete the interactive demonstration.', 'Compare the wrong and right examples.', 'Finish Learn to unlock Practice.'],
      completion: 'View all concept cards and complete the interactive demonstration.',
      hints: hintsForStage(chapter, stage),
      solution: null
    };
  }
  if (stage === 'lab') {
    const lab = chapter.lab;
    return {
      ...base,
      objective: lab.objective,
      why: 'A simulation can verify your design reasoning locally; the original Anthropic experiment is listed separately with its real requirements.',
      whatToDo: ['Read the official reference and requirements.', 'Adjust parameters and press Run in Simulation Mode.', 'Read the local JSON output and validation checks.', 'Complete when the simulation returns ok: true.'],
      completion: 'Run the lab with the local server and reach ok: true in the simulated result.',
      hints: hintsForStage(chapter, stage),
      solution: labSolutionText(lab)
    };
  }
  if (stage === 'review') {
    return {
      ...base,
      objective: 'Consolidate this shift: name what you can do, spot a blind spot, and schedule spaced review.',
      why: 'Levels are earned by evidence over time. A single correct answer does not make an engineer.',
      whatToDo: ['Answer the knowledge check one question at a time.', 'Update your skill map.', 'Read the review schedule and weakest areas.', 'Continue to the next chapter when ready.'],
      completion: 'Submit the review check and update your skill map.',
      hints: hintsForStage(chapter, stage),
      solution: null
    };
  }
  if (stage === 'practice' || stage === 'challenge') {
    return {
      ...base,
      objective: task.objective,
      why: task.why,
      whatToDo: task.steps || ['Read the brief.', 'Complete the work.', 'Check your result.'],
      completion: task.completion,
      hints: ensureFour(task.hints || [], []),
      solution: task.solution || null
    };
  }
  return {
    ...base,
    objective: chapter.objectives?.[0] || '',
    why: chapter.story?.premise || '',
    whatToDo: [],
    completion: '',
    hints: [],
    solution: null
  };
}

export function stageCompleteBanner(chapter, stage) {
  return `${STAGE_LABELS[stage]} complete — ${sanitizeText(chapter.title)}`;
}
