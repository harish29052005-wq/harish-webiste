type Vars = gsap.TweenVars
/** How a project's picture puts itself together: its cuts, where the pieces start, and the order they arrive in. */
export interface Assembly { cols: number; rows: number; from: Vars; stagger: Vars['stagger'] }

const even = (i: number) => i % 2 === 0

export const ASSEMBLIES: Record<string, Assembly> = {
  // Book spines turning to face the reader.
  'digital-shelf': { cols: 9, rows: 1, from: { rotateY: -100, z: 160, yPercent: (i: number) => (even(i) ? -28 : 28), opacity: 0 }, stagger: { each: 0.06 } },
  // Lots flipping over as the bids come in.
  tradelink: { cols: 4, rows: 3, from: { rotateX: 110, z: 260, opacity: 0 }, stagger: { each: 0.05, from: 'end' } },
  // Lanes of traffic pulling in from both sides.
  'bus-tracking-system': { cols: 1, rows: 6, from: { xPercent: (i: number) => (even(i) ? -70 : 70), skewX: (i: number) => (even(i) ? 24 : -24), opacity: 0 }, stagger: { each: 0.06 } },
  // Two devices meeting in the middle.
  'file-sharing-hub': { cols: 2, rows: 1, from: { xPercent: (i: number) => (even(i) ? -60 : 60), rotateY: (i: number) => (even(i) ? 75 : -75), z: -200, opacity: 0 }, stagger: 0 },
  // Chunks landing out of order, several at a time.
  velocity: { cols: 8, rows: 4, from: { y: -320, scale: 0.5, opacity: 0 }, stagger: { amount: 0.7, from: 'random' } },
  // Opinions gathering from the middle outwards.
  'sentiment-pro': { cols: 6, rows: 4, from: { scale: 0, z: 400, rotation: 50, opacity: 0 }, stagger: { amount: 0.6, from: 'center', grid: [4, 6] } },
}
