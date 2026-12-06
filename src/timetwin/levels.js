// Time Twin levels, drawn as text.
//   #  wall          .  floor           S  where you start      E  the exit
//   a b c  a plate (a door of the same letter opens while ALL its plates
//          have someone standing on them)
//   A B C  a door
// `par` is the fewest ghosts the level needs; `solution` is one way to win it:
// the first runs become ghosts, the last run reaches the exit. U D L R move,
// W waits one step. The tests play every solution to prove each level works.
export const LEVELS = [
  {
    // A ghost holds the plate so you can pass the door.
    rows: ['#######', '#SaAE.#', '#######'],
    par: 1,
    solution: ['R', 'RRR'],
  },
  {
    rows: ['#######', '#S.A.E#', '#.#####', '#a#####', '#######'],
    par: 1,
    solution: ['DD', 'RRRR'],
  },
  {
    // Two plates open one door: it needs two ghosts.
    rows: ['#########', '#...E...#', '#####A###', '#..aSa..#', '#########'],
    par: 2,
    solution: ['L', 'R', 'RUUL'],
  },
  {
    // The second ghost walks through the first door and holds the second plate.
    rows: ['#########', '#SaA.bBE#', '#########'],
    par: 2,
    solution: ['R', 'RRRR', 'RRRRRR'],
  },
  {
    // A ghost can wait, so the door stays open one more step.
    rows: ['#########', '#SaA.B.E#', '#.b######', '#########'],
    par: 1,
    solution: ['RWD', 'RRRRRR'],
  },
  {
    rows: ['#########', '#S.A.b..#', '#a#####B#', '#.#####E#', '#########'],
    par: 2,
    solution: ['D', 'RRRR', 'RRRRRRDD'],
  },
  {
    // Both ghosts must be on their plates at the same moment: wait for them.
    rows: [
      '#########',
      '#a..S..a#',
      '####.####',
      '####A####',
      '####E####',
      '#########',
    ],
    par: 2,
    solution: ['LLL', 'RRR', 'DWDD'],
  },
  {
    // A chain of three doors, snaking around the room.
    rows: ['#########', '#SaA...b#', '#######B#', '#E.C.c..#', '#########'],
    par: 3,
    solution: ['R', 'RRRRRR', 'RRRRRRDDLL', 'RRRRRRDDLLLLLL'],
  },
  {
    // Ghost one leaves its plate while ghost two and you slip through.
    rows: ['###########', '#SaA.B.C.E#', '##b#c######', '###########'],
    par: 2,
    solution: ['RWD', 'RRRD', 'RRRRRRRR'],
  },
  {
    rows: [
      '#########',
      '#a..S..a#',
      '####.####',
      '####A####',
      '###b.B.E#',
      '#########',
    ],
    par: 3,
    solution: ['LLL', 'RRR', 'DWDDL', 'DWDDRRR'],
  },
];
