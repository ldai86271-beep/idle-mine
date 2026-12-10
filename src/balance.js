(function (IM) {
  'use strict';

  const ironLayers = [
    { depth: 120, price: 1.0, cost: 0, ore: '#f2c14e' },
    { depth: 240, price: 1.6, cost: 300, ore: '#e8a04a' },
    { depth: 360, price: 2.6, cost: 1200, ore: '#d97b5a' },
    { depth: 480, price: 4.2, cost: 5000, ore: '#9ad5c8' }
  ];

  const crystalLayers = [
    { depth: 320, price: 2.6, cost: 0, ore: '#8fe3ef' },
    { depth: 440, price: 4.2, cost: 550, ore: '#a7c8ff' },
    { depth: 560, price: 6.8, cost: 2200, ore: '#c9a7f0' },
    { depth: 680, price: 11.0, cost: 9000, ore: '#9ad5c8' }
  ];

  const lavaLayers = [
    { depth: 520, price: 7.0, cost: 0, ore: '#ff9a5c' },
    { depth: 640, price: 11.0, cost: 900, ore: '#ffb347' },
    { depth: 760, price: 17.5, cost: 3600, ore: '#ff7a5c' },
    { depth: 880, price: 28.0, cost: 15000, ore: '#ffcf6e' }
  ];

  const abyssLayers = [
    { depth: 1040, price: 42, cost: 0, ore: '#7ff0d0' },
    { depth: 1160, price: 64, cost: 24000, ore: '#78d8ff' },
    { depth: 1280, price: 98, cost: 68000, ore: '#b49cff' },
    { depth: 1400, price: 150, cost: 190000, ore: '#e5f4ff' }
  ];

  const starLayers = [
    { depth: 1600, price: 240, cost: 0, ore: '#ffe28a' },
    { depth: 1720, price: 370, cost: 280000, ore: '#ffc857' },
    { depth: 1840, price: 560, cost: 760000, ore: '#fff1b8' },
    { depth: 1960, price: 860, cost: 2200000, ore: '#9fe8ff' }
  ];

  IM.BALANCE = {
    version: 3,
    startCoins: 60,

    storage: {
      underground: 36,
      surface: 34
    },

    stages: [
      {
        id: 'mining',
        name: '采矿',
        en: 'DRILL',
        baseRate: 1.2,
        baseCost: 18,
        rateGrowth: 1.12,
        costGrowth: 1.18,
        color: '#7bd88f',
        dark: '#2f6b45'
      },
      {
        id: 'elevator',
        name: '电梯',
        en: 'LIFT',
        baseRate: 1.3,
        baseCost: 16,
        rateGrowth: 1.12,
        costGrowth: 1.18,
        color: '#f2c14e',
        dark: '#8a5a12'
      },
      {
        id: 'transport',
        name: '运输',
        en: 'HAUL',
        baseRate: 1.1,
        baseCost: 14,
        rateGrowth: 1.12,
        costGrowth: 1.18,
        color: '#b39ddb',
        dark: '#5b4a7a'
      }
    ],

    scenes: [
      {
        id: 'iron',
        name: '铁矿',
        short: 'IRON',
        layers: ironLayers,
        theme: {
          sky0: '#071018',
          sky1: '#0a1a23',
          sky2: '#0e232d',
          sky3: '#12313c',
          rock: '#2a1b13',
          rockLine: '#3a271b',
          rockDark: '#1c110b',
          wood: '#7a5233',
          woodLight: '#a98050',
          woodDark: '#3a2617',
          beam: '#8a6340',
          rail: '#aab4b8',
          railDark: '#4a3120',
          metal: '#8b98a2',
          cable: '#6f7e87',
          tint: null
        }
      },
      {
        id: 'crystal',
        name: '水晶矿',
        short: 'CRYSTAL',
        layers: crystalLayers,
        theme: {
          sky0: '#070b1c',
          sky1: '#0a1430',
          sky2: '#0d2140',
          sky3: '#10364e',
          rock: '#1d2233',
          rockLine: '#2a3348',
          rockDark: '#101522',
          wood: '#4a3a5a',
          woodLight: '#7a628a',
          woodDark: '#2a2035',
          beam: '#5a4670',
          rail: '#a9c4d4',
          railDark: '#2b3b4a',
          metal: '#9bb8c8',
          cable: '#6f8ea0',
          tint: 'rgba(60, 90, 180, 0.10)'
        }
      },
      {
        id: 'lava',
        name: '熔岩矿',
        short: 'LAVA',
        layers: lavaLayers,
        theme: {
          sky0: '#1a0808',
          sky1: '#2a0e0a',
          sky2: '#3d160e',
          sky3: '#521f12',
          rock: '#2b1710',
          rockLine: '#3d2115',
          rockDark: '#1a0c08',
          wood: '#5a3a28',
          woodLight: '#8a5a3a',
          woodDark: '#332018',
          beam: '#6b4430',
          rail: '#d0b49a',
          railDark: '#3e281c',
          metal: '#c09a7a',
          cable: '#8a6a55',
          tint: 'rgba(200, 70, 20, 0.09)'
        }
      },
      {
        id: 'abyss',
        name: '深渊矿',
        short: 'ABYSS',
        layers: abyssLayers,
        theme: {
          sky0: '#060a14',
          sky1: '#0a1020',
          sky2: '#0d1830',
          sky3: '#102a3d',
          rock: '#171a28',
          rockLine: '#262b40',
          rockDark: '#0d0f19',
          wood: '#3f3a55',
          woodLight: '#6d628a',
          woodDark: '#221f33',
          beam: '#51476b',
          rail: '#9fb6c8',
          railDark: '#28313e',
          metal: '#8ea9b8',
          cable: '#6f8fa0',
          tint: 'rgba(70, 210, 190, 0.08)'
        }
      },
      {
        id: 'star',
        name: '星核矿',
        short: 'STAR',
        layers: starLayers,
        theme: {
          sky0: '#070b16',
          sky1: '#0b1226',
          sky2: '#111d38',
          sky3: '#1b3050',
          rock: '#1b1c24',
          rockLine: '#303246',
          rockDark: '#0e0f15',
          wood: '#4b3d32',
          woodLight: '#8a7054',
          woodDark: '#2b211a',
          beam: '#6a5139',
          rail: '#d8d2b8',
          railDark: '#3d3528',
          metal: '#c8bf9e',
          cable: '#8f8468',
          tint: 'rgba(242, 193, 78, 0.08)'
        }
      }
    ],

    drill: {
      name: '钻机',
      unlockAds: 3,
      maxLevel: 10,
      baseCost: 80,
      costGrowth: 1.18,
      bonusPerLevel: 0.10,
      color: '#5fd0c5',
      dark: '#2d6b64'
    },

    cartGroup: {
      name: '矿车编组',
      transportMultiplier: 1.5
    },

    pickaxe: {
      name: '黄金镐',
      unlockAds: 2,
      bonus: 0.15,
      color: '#f2c14e'
    },

    core: {
      baseTarget: 600,
      perReset: 200
    },

    veins: [
      {
        id: 'rich',
        name: '富矿层',
        desc: '矿价 ×1.5，采矿 ×0.7',
        price: 1.5,
        rates: { mining: 0.7 },
        tone: 'good'
      },
      {
        id: 'gas',
        name: '瓦斯层',
        desc: '广告加速失效，矿价 ×2.0',
        price: 2.0,
        adDisabled: true,
        tone: 'bad'
      },
      {
        id: 'collapse',
        name: '塌方层',
        desc: '仓库容量 ×0.5，电梯 ×1.1',
        storage: 0.5,
        rates: { elevator: 1.1 },
        tone: 'mixed'
      },
      {
        id: 'crystal',
        name: '水晶簇',
        desc: '运输 ×0.75，矿价 ×1.15',
        price: 1.15,
        rates: { transport: 0.75 },
        tone: 'mixed'
      },
      {
        id: 'veteran',
        name: '老矿工',
        desc: '采矿 ×1.3，离线收益 ×0.5',
        rates: { mining: 1.3 },
        offline: 0.5,
        tone: 'mixed'
      },
      {
        id: 'pressure',
        name: '深层高压',
        desc: '电梯 ×0.8，运输 ×1.2',
        rates: { elevator: 0.8, transport: 1.2 },
        tone: 'mixed'
      }
    ],

    ad: {
      duration: 300,
      multiplier: 3
    },

    offline: {
      capSeconds: 4 * 60 * 60,
      minSeconds: 60,
      efficiency: 0.5
    },

    prestige: {
      minLayers: 4,
      gainPerReset: 5,
      pointsBase: 2,
      pointsScale: 10000,
      pointsExp: 0.4,
      maxPoints: 30,
      talents: [        {
          id: 'mining',
          name: '采矿强化',
          branch: '采掘',
          max: 3,
          effect: '采矿速率 +6% / 级',
          requires: null
        },
        {
          id: 'elevator',
          name: '电梯强化',
          branch: '采掘',
          max: 3,
          effect: '电梯速率 +6% / 级',
          requires: null
        },
        {
          id: 'transport',
          name: '运输强化',
          branch: '物流',
          max: 3,
          effect: '运输速率 +6% / 级',
          requires: null
        },
        {
          id: 'global',
          name: '全局协同',
          branch: '采掘',
          max: 3,
          effect: '全产线 +2% / 级',
          requires: { anyRoot: 1 },
          reqText: '需任意基础天赋 1 级'
        },
        {
          id: 'offline',
          name: '离线管理',
          branch: '物流',
          max: 3,
          effect: '离线效率 +10% / 级',
          requires: { transport: 1 },
          reqText: '需运输强化 1 级'
        },
        {
          id: 'startCoins',
          name: '启动资金',
          branch: '管理',
          max: 3,
          effect: '转生初始金币 +50 / 级',
          requires: null
        },
        {
          id: 'adDuration',
          name: '广告合约',
          branch: '管理',
          max: 2,
          effect: '×3 加速 +30 秒 / 级',
          requires: { startCoins: 1 },
          reqText: '需启动资金 1 级'
        },
        {
          id: 'drill',
          name: '钻机强化',
          branch: '钻机',
          max: 2,
          effect: '钻机每级加成 +2% / 级',
          requires: { drillUnlocked: true },
          reqText: '需先解锁钻机'
        },
        {
          id: 'storage',
          name: '仓库扩容',
          branch: '物流',
          max: 3,
          effect: '仓容 +10% / 级',
          requires: { transport: 1 },
          reqText: '需运输强化 1 级'
        },
        {
          id: 'price',
          name: '矿价强化',
          branch: '采掘',
          max: 3,
          effect: '矿价 +3% / 级',
          requires: { mining: 1 },
          reqText: '需采矿强化 1 级'
        },
        {
          id: 'discount',
          name: '采购折扣',
          branch: '管理',
          max: 3,
          effect: '设备升级成本 -3% / 级',
          requires: { startCoins: 1 },
          reqText: '需启动资金 1 级'
        },
        {
          id: 'cart',
          name: '矿车调度',
          branch: '物流',
          max: 3,
          effect: '运输速率 +5% / 级',
          requires: { transport: 1 },
          reqText: '需运输强化 1 级'
        }
      ]
    },

    contracts: [
      { id: 'ore', name: '开采矿石', stat: 'ore', target: 1200, step: 400 },
      { id: 'layers', name: '开拓矿层', stat: 'layers', target: 3, step: 1 },
      { id: 'ads', name: '观看广告', stat: 'ads', target: 2, step: 1 }
    ],

    achievements: [
      { id: 'first_ore', name: '矿工入门', desc: '累计开采 300 矿石', type: 'totalOre', target: 300 },
      { id: 'first_upgrade', name: '第一台设备', desc: '任意设备升到 5 级', type: 'stageLevel', target: 5 },
      { id: 'drill', name: '钻机上线', desc: '永久解锁钻机', type: 'drill' },
      { id: 'layer4', name: '四层到顶', desc: '开拓到第 4 层', type: 'unlocked', target: 4 },
      { id: 'prestige1', name: '第一次转生', desc: '完成一次转生', type: 'resets', target: 1 },
      { id: 'ads', name: '广告达人', desc: '观看 30 次广告', type: 'ads', target: 30 },
      { id: 'rich', name: '单局富翁', desc: '单局收入 1,000,000 金币', type: 'runEarned', target: 1000000 },
      { id: 'marathon', name: '两小时', desc: '累计游玩 2 小时', type: 'playTime', target: 7200 },
      { id: 'allStages10', name: '全线十级', desc: '三段设备都到 10 级', type: 'allStages', target: 10 },
      { id: 'drillMax', name: '钻机满级', desc: '钻机升到 Lv.10', type: 'drillLevel', target: 10 },
      { id: 'prestige3', name: '三次轮回', desc: '转生 3 次', type: 'resets', target: 3 },
      { id: 'ore100k', name: '十万矿石', desc: '累计开采 100,000 矿石', type: 'totalOre', target: 100000 }
    ],

    leaderboard: [
      { name: '老矿工阿福', resets: 9, seconds: 8 * 3600 + 20 * 60 },
      { name: '黑石', resets: 7, seconds: 5 * 3600 + 10 * 60 },
      { name: '井底之蛙', resets: 6, seconds: 6 * 3600 },
      { name: '铜镐', resets: 5, seconds: 4 * 3600 + 15 * 60 },
      { name: '水晶迷', resets: 4, seconds: 3 * 3600 + 30 * 60 },
      { name: '矿灯', resets: 3, seconds: 2 * 3600 + 40 * 60 },
      { name: '岩层', resets: 2, seconds: 1 * 3600 + 50 * 60 },
      { name: '小推车', resets: 2, seconds: 1 * 3600 + 20 * 60 },
      { name: '新来的', resets: 1, seconds: 45 * 60 },
      { name: '夜班', resets: 1, seconds: 32 * 60 },
      { name: '刚下井', resets: 0, seconds: 10 * 60 }
    ],

    saveKey: 'idle-mine-pixel-save-v1'
  };
})(window.IM = window.IM || {});
