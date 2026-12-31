import { analyze, type Snapshot } from "./insights.ts";
// No network, storage or UI access. The caller owns the snapshot lifetime.
self.onmessage = ({ data }: MessageEvent<Snapshot>) =>
  self.postMessage(analyze(data));
