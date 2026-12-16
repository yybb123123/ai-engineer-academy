/** Dispatcher for data-driven practice and challenge activities. */
import { renderRequestComposer, renderCodePuzzle, renderCardBuilder, renderResourceSelect, renderNodeBuilder, renderTriage, renderSimulator } from './activities-core.js';
import { renderDatasetAudit, renderEvalWorkbench, renderArchCompare, renderSecurityInvestigation } from './activities-eval.js';
import { renderInterview, renderProjectStudio, renderCapstone } from './activities-capstone.js';
import { escapeHtml } from './dom.js';

export function renderActivity(container, chapter, task, ctx) {
  container.innerHTML = '';
  switch (task.type) {
    case 'requestComposer': return renderRequestComposer(container, task, ctx);
    case 'codePuzzle': return renderCodePuzzle(container, task, ctx);
    case 'cardBuilder': return renderCardBuilder(container, chapter, task, ctx);
    case 'resourceSelect': return renderResourceSelect(container, task, ctx);
    case 'nodeBuilder': return renderNodeBuilder(container, task, ctx);
    case 'triage': return renderTriage(container, task, ctx);
    case 'simulator': return renderSimulator(container, task, ctx);
    case 'datasetAudit': return renderDatasetAudit(container, task, ctx);
    case 'evalWorkbench': return renderEvalWorkbench(container, task, ctx);
    case 'archCompare': return renderArchCompare(container, task, ctx);
    case 'securityInvestigation': return renderSecurityInvestigation(container, task, ctx);
    case 'interview': return renderInterview(container, task, ctx);
    case 'projectStudio': return renderProjectStudio(container, task, ctx);
    case 'capstone': return renderCapstone(container, chapter, task, ctx);
    default:
      container.innerHTML = `<div class="callout">Unknown activity type: ${escapeHtml(task.type)}</div>`;
  }
}
