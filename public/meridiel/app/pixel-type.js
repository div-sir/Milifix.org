// Meridiel lettering, drawn once for the SVG heading and canvas share card.
// Each rectangle is [left, top, width, height] on a nine-pixel-high grid.
const letters = {
  M: [[0,0,2,9],[8,0,2,9],[2,1,1,3],[7,1,1,3],[3,2,1,3],[6,2,1,3],[4,3,2,4]],
  E: [[0,0,2,9],[2,0,5,2],[2,4,4,1],[2,7,5,2]],
  R: [[0,0,2,9],[2,0,5,2],[6,1,2,4],[2,4,5,2],[4,6,2,1],[5,7,2,1],[6,8,2,1]],
  I: [[0,0,6,2],[2,2,2,5],[0,7,6,2]],
  D: [[0,0,2,9],[2,0,4,2],[6,1,1,1],[6,2,2,5],[6,7,1,1],[2,7,4,2]],
  L: [[0,0,2,9],[2,7,5,2]],
};
export const wordmark = Array.from("MERIDIEL", (letter) => {
  const blocks = letters[letter];
  return { letter, blocks, width: Math.max(...blocks.map(([x,,w]) => x + w)) };
});
