export interface TokenEstimator {
  readonly name: string;
  readonly description: string;
  estimate(text: string): number;
}
