import { analyseWithConfiguredLlm } from "../providers/llmProvider.js";

export async function buildAnalysisRecord(event, profile, now) {
  const analysis = await analyseWithConfiguredLlm(event, profile);
  return {
    id: `analysis_${event.id}`,
    eventId: event.id,
    generatedAt: now.isoLocal,
    confidence: event.confidence,
    facts: analysis.facts,
    whatHappened: analysis.whatHappened,
    whyItHappened: analysis.whyItHappened,
    whyNow: analysis.whyNow,
    immediateImpact: analysis.immediateImpact,
    secondOrderEffect: analysis.secondOrderEffect,
    malaysiaImpact: analysis.malaysiaImpact,
    kerwinImpact: analysis.kerwinImpact,
    opportunity: analysis.opportunity,
    risk: analysis.risk,
    recommendedAction: analysis.recommendedAction,
    guardrailNotes: analysis.guardrailNotes,
    model: analysis.model
  };
}

export function mergeAnalysisIntoEvent(event, analysis) {
  return {
    ...event,
    whatHappened: analysis.whatHappened,
    whyItHappened: analysis.whyItHappened,
    whyNow: analysis.whyNow,
    immediateImpact: analysis.immediateImpact,
    secondOrderEffect: analysis.secondOrderEffect,
    malaysiaImpact: analysis.malaysiaImpact,
    kerwinImpact: analysis.kerwinImpact,
    opportunity: analysis.opportunity,
    risk: analysis.risk,
    recommendedAction: analysis.recommendedAction
  };
}
