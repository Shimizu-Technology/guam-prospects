/** The front of their Army Drive store, from their own photo: the stone ends, nine windows over nine bays, the slatted balcony, the white fence and the sign. The cars and the power pole are left out. */
import { SHADE } from "./loaf";
import { rnd, type Ctx } from "./solid";

const BLUE = "#3f58a6";
/** The building is this wide and tall. Everything below is measured in it, from the top left corner. */
const WIDE = 892, FOOT = 250;
const FIRST = 78, PITCH = 85, OPEN = 62;
const bays = Array.from({ length: 9 }, (_, i) => FIRST + i * PITCH);
const STONE = ["#6b3c1c", "#7a4722", "#87522a", "#5d3317", "#94602f"];

export function paintStore(mark: CanvasImageSource | null) {
  return (c: Ctx, w: number, h: number) => {
    const box = (x: number, y: number, a: number, b: number, fill: string) => {
      c.fillStyle = fill;
      c.fillRect(x, y, a, b);
    };
    /** Rows of rough stone. */
    const stone = (x: number, y: number, a: number, b: number, seed: number) => {
      c.save();
      c.beginPath();
      c.rect(x, y, a, b);
      c.clip();
      box(x, y, a, b, "#4a2812");
      for (let row = 0; row * 7 < b; row++) {
        for (let at = x - rnd(seed + row) * 22, i = 0; at < x + a; i++) {
          const long = 12 + rnd(seed + row * 17 + i * 3) * 20;
          box(at, y + row * 7, long - 0.9, 6.1, STONE[Math.floor(rnd(seed + row * 31 + i * 7) * STONE.length)]!);
          at += long;
        }
      }
      c.restore();
    };

    c.save();
    box(0, 0, w, h, BLUE);
    // A narrow screen comes in closer, to the sign and the door, so the sign can still be read. A wide one has the whole building and little else.
    const across = Math.min(956, Math.max(660, w / 0.6)), k = w / across;
    const left = Math.max(-28, 928 - across);
    c.translate(-left * k, h * 0.86 - FOOT * k);
    c.scale(k, k);
    const right = left + across, deep = (h * 0.14) / k;

    // The walk and the road.
    box(left, FOOT, across, deep + 1, SHADE);
    box(left, FOOT, across, 5, "#e5cfa4");
    box(left, FOOT + 5, across, 3, "#24356f");

    // The low wing on the left, and the flour silo and the back building on the right.
    box(-64, 66, 66, FOOT - 66, "#d9bf92");
    stone(-146, 64, 82, FOOT - 64, 5);
    stone(-64, 150, 66, FOOT - 150, 9);
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(-26 - i * 1.3, 84 + i * 7.4);
      c.lineTo(0, 88 + i * 7.4);
      c.strokeStyle = "#7a4420";
      c.lineWidth = 4;
      c.stroke();
    }
    c.fillStyle = "#a9b1c1";
    c.beginPath();
    c.roundRect(WIDE + 4, 74, 52, 80, [8, 8, 0, 0]);
    c.fill();
    box(WIDE + 34, 76, 22, 78, "#d5dae3");
    for (const y of [92, 110, 128]) box(WIDE + 4, y, 52, 1.6, "#77819a");
    box(WIDE, 140, right - WIDE, FOOT - 140, "#d9bf92");
    box(WIDE, 140, right - WIDE, 4, "#f3dfb6");

    // The long wall, and the stone at each end of it.
    box(0, 4, WIDE, FOOT - 4, "#e2c38e");
    box(0, 4, WIDE, 3, "#f7e6c2");
    stone(0, 2, 60, FOOT - 2, 21);
    stone(WIDE - 80, 0, 80, FOOT, 43);
    // The light is up on the right, so the end wall shades what's beside it.
    c.fillStyle = "rgb(74 40 18 / 0.28)";
    c.beginPath();
    c.moveTo(WIDE - 80, 4);
    c.lineTo(WIDE - 80, 52);
    c.lineTo(WIDE - 106, 52);
    c.closePath();
    c.fill();

    // The white front stands out from the wall, with the windows set back in it.
    c.fillStyle = "rgb(47 24 11 / 0.35)";
    c.fillRect(26, 56, 12, 62);
    c.fillStyle = "#fdf3df";
    c.beginPath();
    c.moveTo(30, 52);
    c.lineTo(836, 52);
    c.lineTo(836, 122);
    c.lineTo(38, 122);
    c.closePath();
    c.fill();
    box(30, 52, 806, 2.4, "#fffdf6");
    bays.forEach((x, i) => {
      const side = Math.max(0, 13 - i * 1.9);
      box(x, 70, OPEN, 50, "#cfae7c");
      // Curtains are drawn in the last three.
      box(x + side, 75, OPEN - side, 45, i > 5 ? "#ecd7ae" : "#46587f");
      if (i > 5) {
        for (let j = 1; j < 10; j++) box(x + (j * OPEN) / 10, 75, 1.2, 45, j === 5 ? "#8a6238" : "#dcc292");
      } else {
        box(x + side + 9, 79, OPEN - side - 20, 41, "#f1dfba");
        box(x + side + 9, 79, OPEN - side - 20, 41, "rgb(63 88 166 / 0.12)");
        box(x + side + 8, 75, 2, 45, "#2f180b");
        box(x + OPEN - 12, 75, 2, 45, "#2f180b");
      }
      box(x, 70, OPEN, 5.5, "#7d5a34");
    });

    // The ground floor: stone between the bays, a covered door in the fourth and the way in at the seventh.
    box(60, 157, WIDE - 140, FOOT - 157, "#4a2812");
    bays.forEach((x, i) => {
      const [at, long] = [x - 2, OPEN + 4];
      if (i < 8) stone(at + long, 157, PITCH - long, FOOT - 157, 60 + i);
      if (i === 3) {
        box(at, 157, long, FOOT - 157, "#d9bf92");
        return;
      }
      box(at, 157, long, 16, "#c9a672");
      box(at, 173, long, FOOT - 173, "#2b3a66");
      c.fillStyle = "rgb(255 255 255 / 0.1)";
      c.beginPath();
      c.moveTo(at + long * 0.62, 173);
      c.lineTo(at + long * 0.92, 173);
      c.lineTo(at + long * 0.5, FOOT);
      c.lineTo(at + long * 0.2, FOOT);
      c.closePath();
      c.fill();
      if (i === 6) {
        box(at, 157, long, 13, "#2f180b");
        for (const [a, b, d, e] of [[0, 170, long, 5], [0, 170, 5, 80], [long - 5, 170, 5, 80], [long / 2 - 2, 170, 4, 80]] as const) box(at + a, b, d, e, "#fdf3df");
      }
    });
    c.fillStyle = "rgb(47 24 11 / 0.42)";
    c.fillRect(8, 157, 842, 9);

    // The balcony, in long slats.
    box(8, 116, 842, 41, "#5b3015");
    for (let i = 0; i < 7; i++) box(8, 116 + i * 5.9, 842, i > 3 ? 5 : 3.7, i ? "#a9713f" : "#c98d52");
    for (let x = 46; x < 850; x += 42.5) box(x, 118, 2.4, 22, "#7a4420");
    box(846, 116, 4, 41, "#d79a4c");

    // The fence along the walk.
    box(left, 236, 990 - left, 14, "#3a1f0e");
    for (const y of [204, 212, 220, 228]) box(left, y, 990 - left, y === 204 ? 2.8 : 1.7, "#fffaf0");
    for (let x = -60; x < 992; x += 27) box(x, 204, 2.5, 34, "#fffaf0");

    // The sign: their round mark, and their name.
    if (mark) c.drawImage(mark, 311, 8, 40, 40);
    c.fillStyle = "#2f180b";
    c.textBaseline = "alphabetic";
    c.font = '800 26px "Besley Variable", Rockwell, serif';
    c.fillText("American Bakery", 360, 37);
    c.restore();
  };
}
