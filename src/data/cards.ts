import type { CardDefinition, DeckDefinition, Habitat } from "../game/types";

export const habitatLabels: Record<Habitat, string> = {
  forest: "森",
  swamp: "沼",
  sea: "海"
};

export const habitatTone: Record<Habitat, string> = {
  forest: "forest",
  swamp: "swamp",
  sea: "sea"
};

export const cards: Record<string, CardDefinition> = {
  acorn: {
    id: "acorn",
    name: "どんぐり",
    habitat: "forest",
    cost: 0,
    attack: 0,
    health: 1,
    resource: true,
    effect: "ターン開始時、リスを1枚手札に加える。"
  },
  squirrel: {
    id: "squirrel",
    name: "リス",
    habitat: "forest",
    cost: 0,
    attack: 1,
    health: 1,
    token: true,
    effect: "なし。"
  },
  fox: {
    id: "fox",
    name: "キツネ",
    habitat: "forest",
    cost: 1,
    attack: 1,
    health: 2,
    effect: "なし。"
  },
  jay: {
    id: "jay",
    name: "カケス",
    habitat: "forest",
    cost: 1,
    attack: 1,
    health: 1,
    keywords: ["飛行"],
    effect: "飛行。正面のどんぐりが攻撃される時、代わりにこの生物を攻撃する。"
  },
  wolf: {
    id: "wolf",
    name: "オオカミ",
    habitat: "forest",
    cost: 2,
    attack: 2,
    health: 2,
    effect: "敵を倒した時、どんぐりを1枚手札に加える。"
  },
  deer: {
    id: "deer",
    name: "シカ",
    habitat: "forest",
    cost: 2,
    attack: 1,
    health: 3,
    effect: "左右斜め前の2マスを同時に攻撃する。"
  },
  bear: {
    id: "bear",
    name: "クマ",
    habitat: "forest",
    cost: 3,
    attack: 2,
    health: 7,
    effect: "攻撃した後、隣接するどんぐりを1枚捕食する。捕食したなら、この生物の攻撃力+1。"
  },
  tadpole: {
    id: "tadpole",
    name: "オタマジャクシ",
    habitat: "swamp",
    cost: 0,
    attack: 0,
    health: 1,
    resource: true,
    effect: "ターン開始時、この生物をカエルに変化させる。"
  },
  frog: {
    id: "frog",
    name: "カエル",
    habitat: "swamp",
    cost: 0,
    attack: 1,
    health: 1,
    token: true,
    effect: "この生物を生贄にした生物の攻撃力+1。"
  },
  fly: {
    id: "fly",
    name: "ハエ",
    habitat: "swamp",
    cost: 1,
    attack: 1,
    health: 1,
    keywords: ["飛行"],
    effect: "飛行。"
  },
  waterBug: {
    id: "waterBug",
    name: "タガメ",
    habitat: "swamp",
    cost: 1,
    attack: 1,
    health: 1,
    effect: "敵のターン中、自分の生物が死亡した時、この生物を手札から場に出してもよい。"
  },
  leech: {
    id: "leech",
    name: "ヒル",
    habitat: "swamp",
    cost: 2,
    attack: 1,
    health: 3,
    effect: "敵を倒した時、資源デッキから1枚引く。"
  },
  snake: {
    id: "snake",
    name: "ヘビ",
    habitat: "swamp",
    cost: 2,
    attack: 2,
    health: 2,
    effect: "この生物が死亡した時、手札に戻る。"
  },
  crocodile: {
    id: "crocodile",
    name: "ワニ",
    habitat: "swamp",
    cost: 3,
    attack: 1,
    health: 3,
    effect: "このターン中に死亡した生物1体につき、このターン中、この生物の攻撃力+1。"
  },
  plankton: {
    id: "plankton",
    name: "プランクトン",
    habitat: "sea",
    cost: 0,
    attack: 0,
    health: 1,
    resource: true,
    effect: "ターン開始時、メインデッキから1枚引く。"
  },
  whale: {
    id: "whale",
    name: "クジラ",
    habitat: "sea",
    cost: 1,
    attack: 1,
    health: 1,
    effect: "召喚した時、自分の生物2体の位置を入れ替えてもよい。攻撃した後、この生物を山札に戻す。"
  },
  urchin: {
    id: "urchin",
    name: "ウニ",
    habitat: "sea",
    cost: 1,
    attack: 0,
    health: 2,
    effect: "この生物が攻撃を受けた時、攻撃した生物に1ダメージを与える。"
  },
  octopus: {
    id: "octopus",
    name: "タコ",
    habitat: "sea",
    cost: 1,
    attack: 1,
    health: 1,
    effect: "攻撃する前、正面の敵生物を好きな空きマスへ移動させてもよい。"
  },
  manta: {
    id: "manta",
    name: "マンタ",
    habitat: "sea",
    cost: 2,
    attack: 1,
    health: 3,
    effect: "この生物が移動したターン、この生物の攻撃力+1。"
  },
  shark: {
    id: "shark",
    name: "サメ",
    habitat: "sea",
    cost: 2,
    attack: 2,
    health: 3,
    effect: "敵を倒した時、この生物の攻撃力+1。"
  },
  giantSquid: {
    id: "giantSquid",
    name: "ダイオウイカ",
    habitat: "sea",
    cost: 3,
    attack: 2,
    health: 4,
    effect: "攻撃する前、自分の生物2体の位置を入れ替えてもよい。"
  }
};

export const decks: Record<Habitat, DeckDefinition> = {
  forest: {
    habitat: "forest",
    label: "森",
    resourceCardId: "acorn",
    main: [
      { cardId: "fox", count: 3 },
      { cardId: "jay", count: 2 },
      { cardId: "wolf", count: 2 },
      { cardId: "deer", count: 2 },
      { cardId: "bear", count: 1 }
    ]
  },
  swamp: {
    habitat: "swamp",
    label: "沼",
    resourceCardId: "tadpole",
    main: [
      { cardId: "fly", count: 3 },
      { cardId: "waterBug", count: 2 },
      { cardId: "leech", count: 2 },
      { cardId: "snake", count: 2 },
      { cardId: "crocodile", count: 1 }
    ]
  },
  sea: {
    habitat: "sea",
    label: "海",
    resourceCardId: "plankton",
    main: [
      { cardId: "urchin", count: 2 },
      { cardId: "whale", count: 2 },
      { cardId: "octopus", count: 2 },
      { cardId: "manta", count: 2 },
      { cardId: "shark", count: 1 },
      { cardId: "giantSquid", count: 1 }
    ]
  }
};
