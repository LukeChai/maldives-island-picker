export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartAtoll {
  id: string;
  center: ChartPoint;
  halo: { rx: number; ry: number };
  reefPath: string;
  rimPath?: string;
  glow: boolean;
}

export interface ChartLabel {
  id: string;
  nameZh: string;
  nameEn: string;
  note: string;
  side: "left" | "right";
  anchor: ChartPoint;
  text: ChartPoint;
}

export interface ChartLeaderLine {
  id: string;
  from: ChartPoint;
  to: ChartPoint;
  bend: ChartPoint;
}

export interface ChartCompass {
  center: ChartPoint;
  radius: number;
  north: ChartPoint;
  starPath: string;
}

// DesktopMainChart.html:224,485-491
export const chartFrame: {
  width: 780;
  height: 680;
  maxWidth: 740;
  maxHeight: 620;
  airport: ChartPoint;
} = {
  width: 780,
  height: 680,
  maxWidth: 740,
  maxHeight: 620,
  airport: { x: 422, y: 314 },
};

// DesktopMainChart.html:263-275
export const oceanGridLines: Array<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}> = [
  { x1: 120, y1: 0, x2: 120, y2: 680 },
  { x1: 250, y1: 0, x2: 250, y2: 680 },
  { x1: 380, y1: 0, x2: 380, y2: 680 },
  { x1: 510, y1: 0, x2: 510, y2: 680 },
  { x1: 640, y1: 0, x2: 640, y2: 680 },
  { x1: 0, y1: 110, x2: 780, y2: 110 },
  { x1: 0, y1: 225, x2: 780, y2: 225 },
  { x1: 0, y1: 340, x2: 780, y2: 340 },
  { x1: 0, y1: 455, x2: 780, y2: 455 },
  { x1: 0, y1: 570, x2: 780, y2: 570 },
];

// DesktopMainChart.html:277-284
export const bathymetricContours = [
  "M352,14 C416,8 446,56 434,104 C482,116 504,168 480,218 C460,258 492,312 480,374 C470,428 438,468 440,514 C442,558 456,588 416,608 C368,626 326,602 316,556 C304,506 288,462 274,406 C258,342 278,288 300,240 C286,192 288,132 322,88 C326,54 324,22 352,14 Z",
  "M40,420 C110,395 145,455 190,485 C235,515 265,575 215,635",
  "M25,455 C95,435 130,485 170,515 C210,545 235,595 195,655",
  "M565,85 C630,115 660,175 640,235 C620,295 670,350 735,380",
  "M585,120 C640,145 675,195 655,250",
];

// DesktopMainChart.html:299-406
export const atolls: ChartAtoll[] = [
  {
    id: "haa-alif",
    center: { x: 362, y: 50 },
    halo: { rx: 50, ry: 34 },
    reefPath:
      "M-26,-16 C-8,-28 18,-24 28,-10 C36,2 28,18 8,20 C-10,22 -28,12 -34,-2 C-36,-8 -32,-12 -26,-16 Z",
    rimPath:
      "M-20,-10 C-4,-18 14,-16 20,-6 C24,4 16,12 2,13 C-12,14 -24,6 -24,-4",
    glow: true,
  },
  {
    id: "haa-dhaalu",
    center: { x: 332, y: 98 },
    halo: { rx: 38, ry: 26 },
    reefPath:
      "M-20,-10 C-6,-18 14,-16 22,-4 C26,6 14,16 -4,15 C-18,14 -28,2 -20,-10 Z",
    rimPath: "M-14,-6 C0,-12 12,-8 14,2",
    glow: true,
  },
  {
    id: "shaviyani",
    center: { x: 412, y: 102 },
    halo: { rx: 40, ry: 28 },
    reefPath:
      "M-22,-12 C-4,-20 18,-15 24,-2 C28,10 12,18 -6,16 C-22,14 -30,0 -22,-12 Z",
    rimPath: "M-15,-7 C2,-13 15,-7 16,4",
    glow: true,
  },
  {
    id: "raa",
    center: { x: 336, y: 162 },
    halo: { rx: 44, ry: 48 },
    reefPath:
      "M-20,-30 C6,-38 26,-22 22,6 C18,30 -6,38 -22,20 C-34,6 -32,-18 -20,-30 Z",
    rimPath:
      "M-14,-22 C4,-28 16,-14 14,6 C10,22 -4,26 -14,14",
    glow: true,
  },
  {
    id: "noonu",
    center: { x: 422, y: 158 },
    halo: { rx: 46, ry: 40 },
    reefPath:
      "M-24,-18 C-4,-28 22,-20 26,-2 C30,16 12,26 -10,22 C-28,18 -34,-4 -24,-18 Z",
    rimPath:
      "M-16,-12 C0,-18 16,-12 18,2 C18,12 6,16 -8,14",
    glow: true,
  },
  {
    id: "baa",
    center: { x: 338, y: 224 },
    halo: { rx: 48, ry: 34 },
    reefPath:
      "M-28,-12 C-10,-24 18,-22 28,-6 C34,8 18,22 -4,20 C-24,18 -36,4 -28,-12 Z",
    rimPath:
      "M-20,-6 C-4,-15 14,-13 20,-2 C22,8 10,14 -6,13",
    glow: true,
  },
  {
    id: "lhaviyani",
    center: { x: 434, y: 218 },
    halo: { rx: 40, ry: 32 },
    reefPath:
      "M-20,-14 C2,-24 24,-12 22,6 C18,22 -8,24 -22,12 C-30,2 -28,-8 -20,-14 Z",
    rimPath: "M-12,-8 C4,-14 16,-6 14,6",
    glow: true,
  },
  {
    id: "north-male",
    center: { x: 418, y: 294 },
    halo: { rx: 44, ry: 52 },
    reefPath:
      "M-20,-36 C10,-42 30,-18 26,10 C22,30 -4,36 -22,22 C-30,8 -28,-22 -20,-36 Z",
    rimPath:
      "M-12,-26 C8,-30 20,-12 16,8 C12,22 -4,26 -14,14",
    glow: true,
  },
  {
    id: "south-male",
    center: { x: 420, y: 352 },
    halo: { rx: 40, ry: 36 },
    reefPath:
      "M-20,-16 C0,-24 22,-16 24,2 C24,18 6,24 -12,20 C-24,16 -28,-4 -20,-16 Z",
    rimPath: "M-12,-10 C4,-16 16,-8 16,4",
    glow: true,
  },
  {
    id: "north-ari",
    center: { x: 312, y: 304 },
    halo: { rx: 44, ry: 48 },
    reefPath:
      "M-18,-26 C4,-32 24,-18 24,6 C22,26 2,32 -16,22 C-28,10 -28,-14 -18,-26 Z",
    rimPath:
      "M-12,-18 C4,-22 16,-10 16,6 C14,18 0,22 -10,14",
    glow: true,
  },
  {
    id: "south-ari",
    center: { x: 310, y: 366 },
    halo: { rx: 44, ry: 48 },
    reefPath:
      "M-20,-28 C2,-34 24,-20 26,6 C26,28 4,34 -16,24 C-28,14 -30,-14 -20,-28 Z",
    rimPath:
      "M-12,-18 C4,-24 16,-12 18,6 C16,18 2,24 -10,16",
    glow: true,
  },
  {
    id: "vaavu",
    center: { x: 422, y: 412 },
    halo: { rx: 34, ry: 30 },
    reefPath:
      "M-16,-14 C6,-20 24,-8 18,10 C12,24 -10,20 -18,8 C-22,-2 -22,-10 -16,-14 Z",
    glow: false,
  },
  {
    id: "faafu",
    center: { x: 328, y: 434 },
    halo: { rx: 32, ry: 26 },
    reefPath:
      "M-16,-10 C2,-18 20,-10 18,4 C16,16 -4,18 -16,8 C-22,2 -22,-4 -16,-10 Z",
    glow: false,
  },
  {
    id: "meemu",
    center: { x: 396, y: 468 },
    halo: { rx: 34, ry: 28 },
    reefPath:
      "M-18,-12 C2,-20 22,-10 20,6 C16,18 -6,20 -18,10 C-24,2 -24,-6 -18,-12 Z",
    glow: false,
  },
  {
    id: "dhaalu",
    center: { x: 332, y: 484 },
    halo: { rx: 40, ry: 34 },
    reefPath:
      "M-20,-14 C2,-22 24,-12 22,6 C18,20 -6,22 -20,12 C-26,4 -26,-8 -20,-14 Z",
    rimPath: "M-12,-8 C4,-14 14,-6 14,5",
    glow: true,
  },
  {
    id: "thaa",
    center: { x: 352, y: 534 },
    halo: { rx: 36, ry: 26 },
    reefPath:
      "M-20,-10 C0,-18 22,-12 22,2 C20,14 -2,18 -18,10 C-26,4 -26,-4 -20,-10 Z",
    glow: false,
  },
  {
    id: "laamu",
    center: { x: 392, y: 562 },
    halo: { rx: 42, ry: 30 },
    reefPath:
      "M-24,-10 C-4,-20 22,-14 24,2 C24,16 4,20 -16,14 C-28,10 -30,-2 -24,-10 Z",
    rimPath: "M-14,-6 C2,-12 16,-6 16,4",
    glow: true,
  },
  {
    id: "gaafu",
    center: { x: 395, y: 614 },
    halo: { rx: 54, ry: 38 },
    reefPath:
      "M-32,-12 C-12,-26 22,-22 34,-4 C40,12 20,24 -6,22 C-28,20 -42,4 -32,-12 Z",
    rimPath:
      "M-22,-6 C-4,-16 18,-12 24,0 C24,10 8,16 -10,14",
    glow: true,
  },
  {
    id: "addu",
    center: { x: 348, y: 656 },
    halo: { rx: 32, ry: 20 },
    reefPath:
      "M-16,-6 C-2,-12 16,-10 18,0 C18,10 2,12 -14,8 C-20,6 -22,-2 -16,-6 Z",
    glow: false,
  },
];

// DesktopMainChart.html:442-476
export const labels: ChartLabel[] = [
  {
    id: "haa-dhaalu-label",
    nameZh: "哈达鲁环礁",
    nameEn: "Haa Dhaalu",
    note: "内飞",
    side: "left",
    anchor: { x: 310, y: 98 },
    text: { x: 197, y: 95 },
  },
  {
    id: "raa-label",
    nameZh: "拉环礁",
    nameEn: "Raa Atoll",
    note: "水飞 40m",
    side: "left",
    anchor: { x: 314, y: 162 },
    text: { x: 197, y: 159 },
  },
  {
    id: "baa-label",
    nameZh: "芭环礁 (保护区)",
    nameEn: "Baa Atoll",
    note: "魔鬼鱼季",
    side: "left",
    anchor: { x: 310, y: 224 },
    text: { x: 197, y: 221 },
  },
  {
    id: "north-ari-label",
    nameZh: "北阿里环礁",
    nameEn: "North Ari",
    note: "A级房礁",
    side: "left",
    anchor: { x: 290, y: 304 },
    text: { x: 187, y: 301 },
  },
  {
    id: "south-ari-label",
    nameZh: "南阿里环礁",
    nameEn: "South Ari",
    note: "鲸鲨水域",
    side: "left",
    anchor: { x: 286, y: 366 },
    text: { x: 187, y: 363 },
  },
  {
    id: "dhaalu-label",
    nameZh: "达哈阿鲁环礁",
    nameEn: "Dhaalu",
    note: "亲子水飞",
    side: "left",
    anchor: { x: 310, y: 484 },
    text: { x: 197, y: 481 },
  },
  {
    id: "addu-label",
    nameZh: "阿杜环礁",
    nameEn: "Addu",
    note: "赤道最南端",
    side: "left",
    anchor: { x: 330, y: 656 },
    text: { x: 212, y: 653 },
  },
  {
    id: "haa-alif-label",
    nameZh: "哈阿里夫环礁",
    nameEn: "Haa Alif",
    note: "最北静谧",
    side: "right",
    anchor: { x: 394, y: 52 },
    text: { x: 543, y: 49 },
  },
  {
    id: "noonu-label",
    nameZh: "诺鲁环礁",
    nameEn: "Noonu",
    note: "顶奢聚集",
    side: "right",
    anchor: { x: 448, y: 158 },
    text: { x: 553, y: 155 },
  },
  {
    id: "lhaviyani-label",
    nameZh: "拉薇娅妮环礁",
    nameEn: "Lhaviyani",
    note: "拖尾沙滩",
    side: "right",
    anchor: { x: 454, y: 218 },
    text: { x: 553, y: 215 },
  },
  {
    id: "north-male-label",
    nameZh: "北马累环礁",
    nameEn: "North Male",
    note: "快艇 15–35m",
    side: "right",
    anchor: { x: 442, y: 294 },
    text: { x: 553, y: 291 },
  },
  {
    id: "south-male-label",
    nameZh: "南马累环礁",
    nameEn: "South Male",
    note: "快艇直达",
    side: "right",
    anchor: { x: 442, y: 352 },
    text: { x: 553, y: 349 },
  },
  {
    id: "laamu-label",
    nameZh: "拉姆环礁",
    nameEn: "Laamu",
    note: "生态原野",
    side: "right",
    anchor: { x: 416, y: 562 },
    text: { x: 553, y: 559 },
  },
  {
    id: "gaafu-label",
    nameZh: "卡夫环礁",
    nameEn: "Gaafu",
    note: "深水大环礁",
    side: "right",
    anchor: { x: 429, y: 614 },
    text: { x: 553, y: 611 },
  },
];

// DesktopMainChart.html:424-440
export const leaderLines: ChartLeaderLine[] = [
  {
    id: "haa-dhaalu-label",
    from: { x: 310, y: 98 },
    to: { x: 205, y: 98 },
    bend: { x: 257.5, y: 98 },
  },
  {
    id: "raa-label",
    from: { x: 314, y: 162 },
    to: { x: 205, y: 162 },
    bend: { x: 259.5, y: 162 },
  },
  {
    id: "baa-label",
    from: { x: 310, y: 224 },
    to: { x: 205, y: 224 },
    bend: { x: 257.5, y: 224 },
  },
  {
    id: "north-ari-label",
    from: { x: 290, y: 304 },
    to: { x: 195, y: 304 },
    bend: { x: 242.5, y: 304 },
  },
  {
    id: "south-ari-label",
    from: { x: 286, y: 366 },
    to: { x: 195, y: 366 },
    bend: { x: 240.5, y: 366 },
  },
  {
    id: "dhaalu-label",
    from: { x: 310, y: 484 },
    to: { x: 205, y: 484 },
    bend: { x: 257.5, y: 484 },
  },
  {
    id: "addu-label",
    from: { x: 330, y: 656 },
    to: { x: 220, y: 656 },
    bend: { x: 275, y: 656 },
  },
  {
    id: "haa-alif-label",
    from: { x: 394, y: 52 },
    to: { x: 535, y: 52 },
    bend: { x: 464.5, y: 52 },
  },
  {
    id: "noonu-label",
    from: { x: 448, y: 158 },
    to: { x: 545, y: 158 },
    bend: { x: 496.5, y: 158 },
  },
  {
    id: "lhaviyani-label",
    from: { x: 454, y: 218 },
    to: { x: 545, y: 218 },
    bend: { x: 499.5, y: 218 },
  },
  {
    id: "north-male-label",
    from: { x: 442, y: 294 },
    to: { x: 545, y: 294 },
    bend: { x: 493.5, y: 294 },
  },
  {
    id: "south-male-label",
    from: { x: 442, y: 352 },
    to: { x: 545, y: 352 },
    bend: { x: 493.5, y: 352 },
  },
  {
    id: "laamu-label",
    from: { x: 416, y: 562 },
    to: { x: 545, y: 562 },
    bend: { x: 480.5, y: 562 },
  },
  {
    id: "gaafu-label",
    from: { x: 429, y: 614 },
    to: { x: 545, y: 614 },
    bend: { x: 487, y: 614 },
  },
];

// DesktopMainChart.html:408-422
export const reefIslets: ChartPoint[] = [
  { x: 340, y: 24 },
  { x: 378, y: 28 },
  { x: 395, y: 40 },
  { x: 322, y: 64 },
  { x: 364, y: 78 },
  { x: 392, y: 82 },
  { x: 310, y: 116 },
  { x: 368, y: 128 },
  { x: 436, y: 124 },
  { x: 308, y: 148 },
  { x: 376, y: 162 },
  { x: 452, y: 176 },
  { x: 304, y: 198 },
  { x: 384, y: 204 },
  { x: 456, y: 236 },
  { x: 380, y: 252 },
  { x: 364, y: 284 },
  { x: 452, y: 272 },
  { x: 286, y: 332 },
  { x: 362, y: 336 },
  { x: 452, y: 332 },
  { x: 284, y: 398 },
  { x: 366, y: 396 },
  { x: 444, y: 388 },
  { x: 362, y: 452 },
  { x: 430, y: 444 },
  { x: 306, y: 462 },
  { x: 374, y: 506 },
  { x: 322, y: 518 },
  { x: 424, y: 542 },
  { x: 348, y: 574 },
  { x: 432, y: 588 },
  { x: 346, y: 616 },
  { x: 438, y: 634 },
  { x: 382, y: 656 },
  { x: 322, y: 662 },
];

// DesktopMainChart.html:291-297
export const transferRings: Array<{
  radius: number;
  label: string;
  labelPoint: ChartPoint;
}> = [
  {
    radius: 56,
    label: "快艇 ~30m",
    labelPoint: { x: 468, y: 270 },
  },
  {
    radius: 132,
    label: "水飞 ~35m",
    labelPoint: { x: 490, y: 206 },
  },
];

// DesktopMainChart.html:551-557
export const compassRose: ChartCompass = {
  center: { x: 68, y: 608 },
  radius: 24,
  north: { x: 68, y: 580 },
  starPath:
    "M0,-18 L5,-2 L0,-6 L-5,-2 Z M0,18 L4,2 L0,6 L-4,2 Z",
};
