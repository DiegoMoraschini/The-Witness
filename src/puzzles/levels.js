export const levels = [
{
    title: 'Begin',
    hint: '',
    config: {
        cols: 3,
        rows: 3,
        start: [0, 3],
        end: [3, 0],
    },
},

{
    title: 'A longer path',
    hint: '',
    config: {
        cols: 4,
        rows: 4,
        start: [0, 4],
        end: [4, 0],
    },
},

{
    title: 'Broken edges',
    hint: '',
    config: {
        cols: 4,
        rows: 4,
        start: [0, 4],
        end: [4, 0],
        broken: [
            [[0, 3], [1, 3]],
            [[1, 2], [2, 2]],
            [[3, 1], [3, 0]],
        ],
    },
},

{
    title: 'Big dots',
    hint: '',
    config: {
        cols: 4,
        rows: 4,
        start: [0, 4],
        end: [4,  0],
        dots: [[2, 2]],
        edgeDots: [[[0, 1], [1, 1]]],
    },
},

{
  title: 'Two colors',
  hint: '',
  config: {
    cols: 4,
    rows: 4,
    starts: [[2, 4], [1, 4]],
    ends: [[2, 0], [1, 0]],
    squares: [
      { at: [0, 0], color: 'black' },
      { at: [1, 1], color: 'black' },
      { at: [0, 3], color: 'black' },
      { at: [3, 0], color: 'white' },
      { at: [3, 2], color: 'white' },
      { at: [2, 3], color: 'white' },
    ],
  },
}
];
