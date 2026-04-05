import {
  getHeatmapData,
  getNetflowEntries,
  getConvergenceSignals,
  getAIAnalyses,
  getAlphaSignals,
  getSyndicateReport,
  getSyndicateGraphData,
  getDivergenceData,
  getSignalHistory,
  calculateAccuracyReport,
} from './mock-data';

// Data access layer - currently backed by mock data.
// In production, these would fetch from the running agent's API endpoint.

export const api = {
  heatmap: getHeatmapData,
  netflows: getNetflowEntries,
  convergenceSignals: getConvergenceSignals,
  aiAnalyses: getAIAnalyses,
  alphaSignals: getAlphaSignals,
  syndicateReport: getSyndicateReport,
  syndicateGraph: getSyndicateGraphData,
  divergence: getDivergenceData,
  signalHistory: getSignalHistory,
  accuracyReport: () => calculateAccuracyReport(getSignalHistory()),
};
