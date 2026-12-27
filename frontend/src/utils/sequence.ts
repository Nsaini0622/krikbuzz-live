export type SequenceResult =
  | "next"
  | "duplicate"
  | "gap"
  | "invalid";

export function checkSequence(
  lastSeq: number,
  incomingSeq: number
): SequenceResult {
  if (
    !Number.isSafeInteger(incomingSeq) ||
    incomingSeq <= 0
  ) {
    return "invalid";
  }

  if (incomingSeq <= lastSeq) {
    return "duplicate";
  }

  if (incomingSeq === lastSeq + 1) {
    return "next";
  }

  return "gap";
}