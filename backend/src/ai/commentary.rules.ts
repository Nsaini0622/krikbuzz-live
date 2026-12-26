export interface CommentaryFacts {
  batter: string;
  bowler: string;
  batterRuns: number;
  extraRuns: number;
  totalRuns: number;
  extraType: string;
  isWicket: boolean;
  wicketType: string | null;
  scoreAfter: number;
  wicketsAfter: number;
}

export function getCommentaryOptions(
  ball: CommentaryFacts
): string[] {
  const batter = ball.batter;
  const bowler = ball.bowler;

  const score =
    `Score: ${ball.scoreAfter}/${ball.wicketsAfter}.`;

  if (ball.isWicket) {
    const dismissal = ball.wicketType
      ? ` (${ball.wicketType})`
      : "";

    return [
      `WICKET! ${batter} is dismissed${dismissal}. ${score}`,
      `${bowler} gets a wicket! ${batter} is out${dismissal}. ${score}`,
      `A wicket falls. ${batter} is dismissed${dismissal}. ${score}`,
    ];
  }

  if (ball.extraType === "WIDE") {
    return [
      `Wide ball from ${bowler}. ${ball.extraRuns} extra run(s). ${score}`,
      `${bowler} concedes a wide. ${score}`,
    ];
  }

  if (ball.extraType === "NO_BALL") {
    return [
      `No-ball from ${bowler}. ${ball.totalRuns} run(s) added. ${score}`,
      `A no-ball is called. ${score}`,
    ];
  }

  if (ball.extraType === "BYE") {
    return [
      `${ball.extraRuns} bye(s) added. ${score}`,
      `The batting side collects ${ball.extraRuns} bye(s). ${score}`,
    ];
  }

  if (ball.extraType === "LEG_BYE") {
    return [
      `${ball.extraRuns} leg-bye(s) added. ${score}`,
      `The batting side collects ${ball.extraRuns} leg-bye(s). ${score}`,
    ];
  }

  switch (ball.batterRuns) {
    case 0:
      return [
        `Dot ball. ${batter} scores no runs. ${score}`,
        `${bowler} delivers a dot ball. ${score}`,
        `No run from this delivery. ${score}`,
      ];

    case 1:
      return [
        `${batter} takes a single. ${score}`,
        `One run added by ${batter}. ${score}`,
      ];

    case 2:
      return [
        `${batter} collects two runs. ${score}`,
        `Two more runs for ${batter}. ${score}`,
      ];

    case 3:
      return [
        `${batter} adds three runs. ${score}`,
        `Three runs from the delivery. ${score}`,
      ];

    case 4:
      return [
        `FOUR! ${batter} scores a boundary. ${score}`,
        `Four runs for ${batter}! ${score}`,
        `A boundary adds four to the total. ${score}`,
      ];

    case 6:
      return [
        `SIX! ${batter} adds six runs. ${score}`,
        `Six runs from ${batter}! ${score}`,
        `A maximum! Six more runs on the board. ${score}`,
      ];

    default:
      return [
        `${ball.totalRuns} run(s) added. ${score}`,
      ];
  }
}

export function createFallbackCommentary(
  ball: CommentaryFacts
): string {
  return getCommentaryOptions(ball)[0];
}

export function selectCommentary(
  options: string[],
  response: unknown
): string | null {
  if (
    typeof response !== "object" ||
    response === null ||
    !("option" in response)
  ) {
    return null;
  }

  const index = response.option;

  if (
    typeof index !== "number" ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= options.length
  ) {
    return null;
  }

  return options[index];
}