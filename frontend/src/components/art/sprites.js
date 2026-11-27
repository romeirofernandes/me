// ASCII sprites for the side gutters. Strings are kept verbatim (no trimming),
// so every row of a sprite lines up in a monospace font.

const MIRROR = { "/": "\\", "\\": "/", "(": ")", ")": "(", "<": ">", ">": "<", "{": "}", "}": "{", "[": "]", "]": "[", "`": "´", "´": "`" };

/** Flips an ASCII drawing horizontally. */
export function mirror(lines) {
  const width = Math.max(...lines.map((line) => line.length));
  return lines.map((line) =>
    [...line.padEnd(width)].reverse().map((char) => MIRROR[char] ?? char).join(""),
  );
}

export const FISH_LEFT = [
  "      /`·.¸",
  "     /¸...¸`:·",
  " ¸.·´  ¸   `·.¸.·´)",
  ": © ):´;      ¸  {",
  " `·.¸ `·  ¸.·´\\`·¸)",
  "     `\\\\´´\\¸.·´",
];
export const FISH_RIGHT = mirror(FISH_LEFT);

export const CAT = {
  sleeping: [
    "      |\\      _,,,---,,_",
    "      /,`.-'`'    -.  ;-;;,_",
    "     |,4-  ) )-,_. ,\\ (  `'-'",
    "    '---''(_/--'  `-'\\_)",
  ],
  awake: [
    "      |\\      _,,,---,,_",
    "      /,`.-'`'    -.  ;-;;,_",
    "     |,o-  ) )-,_. ,\\ (  `'-'",
    "    '---''(_/--'  `-'\\_)",
  ],
};

// Each flower has a still and a swaying frame.
export const FLOWERS = {
  still: [
    "   _          _        ",
    " _(_)_      _(_)_  wWw ",
    "(_)@(_)    (_)@(_) (_) ",
    "  (_)        (_)    |  ",
    "   |          |     |  ",
    "  \\|/        \\|/   \\|/ ",
    "^^^^^^^^^^^^^^^^^^^^^^^",
  ],
  sway: [
    "    _          _       ",
    "  _(_)_      _(_)_ wWw ",
    " (_)@(_)    (_)@(_)(_) ",
    "   (_)        (_)   \\  ",
    "   /          /     |  ",
    "  \\|/        \\|/   \\|/ ",
    "^^^^^^^^^^^^^^^^^^^^^^^",
  ],
};

export const BONSAI = [
  "         &&& &&  & &&",
  "      && &\\/&\\|& ()|/ @, &&",
  "      &\\/(/&/&||/& /_/)_&/_&",
  "   &() &\\/&|()|/&\\/ '%\" & ()",
  "  &_\\_&&_\\ |& |&&/&__%_/_& &&",
  "&&   && & &| &| /& & % ()& /&&",
  " ()&_---()&\\&\\|&&-&&--%---()~",
  "     &&     \\|||",
  "             |||",
  "             |||",
  "             |||",
  "       , -=-~  .-^- _",
];

export const BUTTERFLY = ["ƸӜƷ", "}Ӝ{"];
