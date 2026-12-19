// Each sector has the same number of platforms. Coordinates are grid columns/rows.
export const W = 960, H = 600, CELL = 60, COLS = W / CELL, ROWS = H / CELL;
export const SECTOR_WAVES = 5;
export const MAPS = [
  {
    id: "jungle", name: "وادي النخيل", road: "#977044", edge: "#d5a361",
    route: [[0,3],[4,3],[4,7],[8,7],[8,2],[12,2],[12,6],[15,6]],
    pads: [[2,2],[4,2],[6,2],[10,1],[13,2],[1,5],[3,4],[5,4],[7,4],[9,3],[11,3],[13,4],
      [3,6],[5,6],[7,6],[9,5],[11,5],[2,8],[5,8],[8,8],[10,7],[12,7]],
    crates: [[1,7],[6,1],[10,4],[14,3]]
  },
  {
    id: "wadi", name: "كمين الصحراء", road: "#9d5b36", edge: "#ffc268",
    route: [[0,6],[3,6],[3,2],[7,2],[7,5],[10,5],[10,8],[13,8],[13,3],[15,3]],
    pads: [[2,3],[4,3],[6,3],[5,1],[8,2],[10,2],[12,2],[2,5],[4,5],[6,5],[8,4],[11,4],
      [12,5],[14,5],[2,7],[4,7],[6,7],[8,6],[9,8],[11,6],[12,7],[14,7]],
    crates: [[1,2],[5,8],[9,3],[11,1]]
  },
  {
    id: "port", name: "ميناء الدلتا", road: "#56595b", edge: "#99948a",
    route: [[0,3],[5,3],[5,7],[10,7],[10,4],[8,4],[8,2],[13,2],[13,5],[15,5]],
    pads: [[2,2],[4,2],[6,3],[7,1],[9,3],[11,1],[12,3],[14,3],[1,5],[3,4],[4,5],[6,5],
      [8,5],[9,6],[11,5],[12,4],[2,7],[4,7],[6,8],[8,8],[11,7],[13,6]],
    crates: [[3,6],[7,6],[10,1],[12,7]]
  },
  {
    id: "ice", name: "الجبهة المتجمّدة", road: "#677e95", edge: "#c4d8df",
    route: [[0,6],[4,6],[4,2],[11,2],[11,5],[7,5],[7,8],[13,8],[13,4],[15,4]],
    pads: [[2,5],[3,3],[4,1],[5,3],[7,3],[9,3],[11,1],[12,3],[14,2],[1,4],[5,5],[6,6],
      [8,4],[10,4],[12,5],[14,6],[2,7],[4,7],[8,7],[10,6],[11,7],[12,6]],
    crates: [[3,2],[6,1],[9,7],[13,2]]
  },
  {
    id: "basalt", name: "فوهة البركان", road: "#4f4140", edge: "#b76845",
    route: [[0,4],[3,4],[3,7],[6,7],[6,2],[10,2],[10,7],[13,7],[13,4],[15,4]],
    pads: [[2,3],[4,3],[5,2],[7,3],[9,3],[11,2],[13,3],[1,6],[2,5],[4,5],[5,6],[7,5],
      [9,5],[11,4],[12,5],[14,6],[3,8],[5,8],[7,7],[9,7],[11,6],[12,8]],
    crates: [[3,2],[8,1],[8,6],[12,3]]
  },
  {
    id: "night", name: "قلعة الفولاذ", road: "#354656", edge: "#60788c",
    route: [[0,5],[3,5],[3,2],[7,2],[7,7],[4,7],[4,5],[10,5],[10,2],[13,2],[13,6],[15,6]],
    pads: [[2,4],[4,3],[5,1],[6,3],[8,2],[9,3],[11,1],[12,3],[14,4],[2,6],[4,4],[5,6],
      [6,4],[8,4],[9,6],[11,5],[12,6],[3,7],[5,8],[7,8],[10,7],[13,7]],
    crates: [[1,3],[9,1],[11,4],[8,7]]
  },
  {
    id: "base", name: "حصار القاعدة", road: "#565a5e", edge: "#e3b83e",
    route: [[0,2],[5,2],[5,7],[9,7],[9,3],[12,3],[12,6],[15,6]],
    pads: [[2,1],[4,1],[7,1],[10,1],[13,1],[2,3],[7,3],[14,3],[3,4],[7,4],[10,4],[14,4],
      [2,5],[10,5],[14,5],[3,6],[7,6],[2,8],[5,8],[8,8],[11,8],[14,8]],
    crates: [[1,4],[6,1],[11,2],[13,8]]
  }
];

export const TOTAL_WAVES = SECTOR_WAVES * MAPS.length;
export const sectorFor = wave => Math.floor((Math.max(1, wave) - 1) / SECTOR_WAVES) % MAPS.length;
export const center = ([c, r]) => ({ x: (c + 0.5) * CELL, y: (r + 0.5) * CELL });

export let map, path, segments, pathLength;
export function setMap(index) {
  map = MAPS[index];
  path = map.route.map(center);
  // Enter and leave at the gates, just inside the edge of the board.
  path[0].x = 56;
  path.at(-1).x = W - 56;
  pathLength = 0;
  segments = path.slice(1).map((b, i) => {
    const a = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const start = pathLength;
    pathLength += len;
    return { a, b, start, len, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  });
}

export function posAt(dist) {
  const d = Math.max(0, Math.min(pathLength, dist));
  const s = segments.find(s => d <= s.start + s.len) || segments.at(-1);
  const t = (d - s.start) / s.len;
  return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, ang: s.ang };
}

setMap(0);
