/* ==========================================================================
   CISLUNAR RAIL — Domain Dataset
   Synthesized from:
   - 地月星際物流藍圖.pptx (15 slides)
   - 去月球加油如何啟動太空經濟.pdf (5-page graphic novel)
   - Deep-dive podcast .m4a (13.5 min)
   ========================================================================== */

export const PHASES = {
  1: {
    id: 1,
    code: 'P1',
    years: '0–5 年',
    shortName: '基礎展示',
    title: '階段 1：基礎與展示 (Foundation & Demo)',
    color: '#38BDF8',
    summary: '建立可重複使用太空拖船、簡易 LEO 補給站、早期月球通訊中繼，並在月球南極進行 ISRU 與雷射傳電技術展示。此時燃料仍從地球深重力井發射，商業尚未翻盈。',
    milestones: [
      '可重複使用拖船與簡易 LEO 補給站上線，建立軌道標準化介面（Ø1420mm 對接環、快拆接頭）。',
      '部署早期月球通訊中繼星座，確保地月基礎資料回傳。',
      '月球南極啟動就地資源利用（ISRU）水冰提取與極區高地雷射／微波傳電技術展示。',
      'GEO 與 SSO 衛星成為首批延壽與軌道服務客戶，但從地球打燃料上軌成本仍過高（K > 1）。'
    ],
    quotes: {
      accountant: '「GEO 那顆老衛星要加油延壽十年，但從地球深重力井打燃料上來，九成重量都在燒油爬出大氣層，報價單直接虧錢！」',
      pilot: '「別急著插旗拍照！這 5 年我們在做最『無聊』但最關鍵的事：把對接環尺寸、快拆油管和 LEO 補給站規格先統一。」'
    }
  },
  2: {
    id: 2,
    code: 'P2',
    years: '約 10 年',
    shortName: '本地生產',
    title: '階段 2：月球本地生產啟動 (Local Production)',
    color: '#F59E0B',
    summary: '月球極地探勘全面展開，先導型 ISRU 工廠將南極陰影坑水冰現地電解為液氧＋液氫推進劑，NRHO 與 EML1 補給站正式營運，燃料套利飛輪啟動！',
    milestones: [
      '月球南極陰影坑水冰大規模開採，防塵降落台抵擋帶靜電碎玻璃般的月塵。',
      '現地電解工廠量產 LOX/LH2 推進劑，配合飛輪與低溫儲能撐過 14 天漫長月夜。',
      'NRHO（近直線暈軌道）不斷訊補給站與 EML1 重力淺碗交流道正式投入營運。',
      'K 因子跌破 1.0！燃料套利飛輪開始自轉，開啟「高能直線（1天急件）」與「彈道捕獲（省油慢線）」快遞分級。'
    ],
    quotes: {
      accountant: '「K 因子終於跌破 1.0 了！從月球淺重力井（只要地球 1/22 能量）送油到 NRHO 與 GEO，報價單全部翻盈、淨利翻正！」',
      pilot: '「喀噠！統一貨櫃卡入標準油管。我們不是英雄艦長，而是照著數位提單跑 LEO↔NRHO『送奶路線』的太空長途卡車司機！」'
    }
  },
  3: {
    id: 3,
    code: 'P3',
    years: '20 年以上',
    shortName: '軌道重工',
    title: '階段 3：軌道重工業 (Orbital Heavy Industry)',
    color: '#C084FC',
    summary: '燃料套利的穩定利潤催生大規模投資！月球大宗材料（鋁、玻璃、氧氣、屏蔽磚）直接在軌道造船廠組裝居住環與太陽能桁架，鋪設通往太陽系的第一條星際鐵路。',
    milestones: [
      '月球風化層冶煉廠量產鋁材、光學玻璃與輻射屏蔽塊，直接送入軌道製造中心。',
      '在微重力軌道建造大型旋轉居住環、巨型太陽能桁架與 GEO 太空太陽能發電站。',
      'EML2 成為面向深空的海關與清算港，太陽能／核電重型貨船搭配大氣制動罩定班穿梭。',
      '地月空間成為「太陽系文明的車間」，星際鐵路延伸至火星、小行星帶與遠期太陽戴森雲。'
    ],
    quotes: {
      accountant: '「荒野變成有時刻表的貨運網！當月球承擔起燃料、金屬與能源成本，軌道重工業利潤成為太陽系擴張的永動機。」',
      pilot: '「我們不再只是蓋軌道倉庫，而是鋪設第一條星際鐵路！下一個停靠站：火星、小行星帶，甚至太陽戴森雲！」'
    }
  }
};

export const NODES = [
  {
    id: 'earth',
    name: '地球 Earth',
    short: 'EARTH',
    minPhase: 1,
    color: '#38BDF8',
    radius: 42,
    px: 0.50, py: 0.88,
    lx: 0.12, ly: 0.54,
    altitude: '1G / 脫離速度 11.2 km/s',
    advantage: '既有龐大市場、資本與高精密製造源頭',
    usage: '超高關稅「深重力井」——適合發射高價值精密晶片與人員，不適合硬扛大宗燃料',
    infra: '商業發射場、地月調度控制總部',
    phaseStatus: {
      1: '階段1：所有燃料與設備皆須從地球硬扛上軌，90%火箭重量消耗在爬出深重力井。',
      2: '階段2：轉型為高價值設備與人員輸出港，大宗推進劑改由月球供應。',
      3: '階段3：接收 GEO 太空太陽能電力與高純度軌道製成品，成為太陽系消費與指揮中心。'
    }
  },
  {
    id: 'leo',
    name: 'LEO 低地球軌道',
    short: 'LEO',
    minPhase: 1,
    color: '#38BDF8',
    radius: 8,
    px: 0.35, py: 0.78,
    lx: 0.25, ly: 0.38,
    altitude: '< 2,000 km',
    advantage: '距離地球最近，如同國際機場繁忙卸貨區',
    usage: '地球貨物抵達的第一站、進出港與拖船集結停泊區（需耗油對抗稀薄大氣阻力）',
    infra: '基礎推進劑儲存槽、標準化對接環、太空拖船停泊區',
    phaseStatus: {
      1: '階段1：建立簡易 LEO 補給站與可重複使用拖船測試港，統一 Ø1420mm 對接標準。',
      2: '階段2：成為 LEO↔NRHO「送奶路線（Milk Run）」起點，貨櫃標準化轉運。',
      3: '階段3：配合大氣制動罩貨船頻繁返航，成為地球圈與軌道重工業的黃金轉運港。'
    }
  },
  {
    id: 'sso',
    name: 'SSO 極地太陽同步軌道',
    short: 'SSO',
    minPhase: 1,
    color: '#7DD3FC',
    radius: 7,
    px: 0.67, py: 0.80,
    lx: 0.21, ly: 0.79,
    altitude: '600–800 km 固定日照角',
    advantage: '維持固定日照角度，地球觀測與遙測主力區',
    usage: '氣候觀測與國安載荷密集區——軌道推進劑銷售與衛星延壽的首批大客戶',
    infra: '衛星加注服務拖船、小型軌道儲槽',
    phaseStatus: {
      1: '階段1：氣候與觀測衛星群從第一天起就需要軌道延壽與推進劑服務。',
      2: '階段2：改採月球來源推進劑進行衛星延壽與姿態維持，客戶成本大幅降低。',
      3: '階段3：納入常態化軌道維護與碎片清理服務網。'
    }
  },
  {
    id: 'meo',
    name: 'MEO 中地球軌道',
    short: 'MEO',
    minPhase: 1,
    color: '#60A5FA',
    radius: 7,
    px: 0.27, py: 0.67,
    lx: 0.37, ly: 0.67,
    altitude: '~20,000 km 半同步軌道',
    advantage: '少數衛星即可涵蓋全球導航訊號',
    usage: 'GPS 導航星座專屬區域，並向外延伸支援地月 PNT 授時基準',
    infra: '導航星座延壽拖船、太空定位導航授時（PNT）中繼節點',
    phaseStatus: {
      1: '階段1：既有導航星座提供穩定軌道維護需求。',
      2: '階段2：與月球中繼星座連線，擴建地月空間太空版 GPS（PNT）。',
      3: '階段3：結合全空間 SSA 狀態感知雷達，確保重型貨船精準導航。'
    }
  },
  {
    id: 'geo',
    name: 'GEO 地球同步軌道',
    short: 'GEO',
    minPhase: 1,
    color: '#38BDF8',
    radius: 9.5,
    px: 0.76, py: 0.53,
    lx: 0.42, ly: 0.23,
    altitude: '36,000 km 黃金地段',
    advantage: '與地球自轉同步，24 小時鎖定同一地表區域',
    usage: '全球通訊中樞、高價值衛星延壽市場，以及未來的太空太陽能發電站（SBSP）',
    infra: '衛星延壽服務站、碎片清理站、階段3太空太陽能發電陣列',
    phaseStatus: {
      1: '階段1：老舊通訊衛星急需延壽 10 年，但從地球送油上來運費貴到直接虧損！',
      2: '階段2：拖船改在 NRHO 加滿月球燃料順向滑入 GEO，延壽報價單全面翻盈！',
      3: '階段3：以月球玻璃與鋁桁架在軌興建巨型太空太陽能電站，向地球輸送綠能。'
    }
  },
  {
    id: 'eml1',
    name: 'EML1 地月拉格朗日點 1',
    short: 'EML1',
    minPhase: 2,
    color: '#F59E0B',
    radius: 9.5,
    px: 0.48, py: 0.41,
    lx: 0.58, ly: 0.54,
    altitude: '地月重力平衡「淺碗」',
    advantage: '地球與月球引力拉扯形成的低耗能駐留平衡點，微調即可長期停留',
    usage: '跨星際交流道、連接地球與月球正面的核心貨櫃轉運樞紐',
    infra: '標準化貨櫃分撥場、複雜維修廠、階段3軌道居住模組與配重站',
    phaseStatus: {
      1: '尚未啟用（階段2起正式投入營運）。',
      2: '階段2：成為地月高速公路核心交流道，匯聚「高能直線」與「彈道捕獲」雙軌貨船。',
      3: '階段3：擴建為大型軌道造船廠與重工業中心，就地組裝居住環與太陽能桁架！'
    }
  },
  {
    id: 'nrho',
    name: 'NRHO 近直線暈軌道',
    short: 'NRHO',
    minPhase: 2,
    color: '#FBBF24',
    radius: 9.5,
    px: 0.74, py: 0.27,
    lx: 0.71, ly: 0.24,
    altitude: '月球南極上方橢圓暈軌',
    advantage: '長期停留在南極上方且永不被月球遮擋，與地球 24 小時通訊無死角',
    usage: '最理想的太空加油站、登月轉運站與月球礦產集散地',
    infra: '大型低溫推進劑庫（LOX/LH2）、標準化貨櫃場、客運接駁樞紐',
    phaseStatus: {
      1: '階段1：僅部署早期通訊中繼測試軌跡。',
      2: '階段2：核心低溫推進劑庫正式營運！月球水冰提煉的燃料在此集散，驅動燃料套利飛輪。',
      3: '階段3：升級為高吞吐量礦產與金屬原料集散港，每日執行多班標準貨運接駁。'
    }
  },
  {
    id: 'moon_south_pole',
    name: '月球南極礦場 (ISRU)',
    short: 'MOON POLE',
    minPhase: 1,
    color: '#E2E8F0',
    radius: 20,
    px: 0.44, py: 0.21,
    lx: 0.75, ly: 0.56,
    altitude: '0.166G / 脫離速度 2.38 km/s',
    advantage: '淺重力井「免稅天堂」——將水冰、金屬、玻璃送上軌道只需地球 ~1/22 能量',
    usage: '永久陰影坑水冰開採、現地電解 LOX/LH2、風化層提煉鋁與光學玻璃',
    infra: '防塵降落台、高地微波／雷射傳電塔、14天暗夜飛輪儲能、ISRU 電解與冶煉廠',
    phaseStatus: {
      1: '階段1：極區水冰探測車與高地雷射向坑洞傳電技術展示。',
      2: '階段2：先導型 ISRU 工廠啟動！水冰現地電解為液氧＋液氫，裝入統一貨櫃送往 NRHO。',
      3: '階段3：全面工業化！風化層冶煉廠持續輸出鋁、玻璃、氧氣與輻射屏蔽材料至軌道車間。'
    }
  },
  {
    id: 'ohab',
    name: 'OHAB 旋轉軌道居住環',
    short: 'OHAB',
    minPhase: 3,
    color: '#C084FC',
    radius: 12,
    px: 0.25, py: 0.37,
    lx: 0.57, ly: 0.27,
    altitude: 'EML1 旁軌道造船廠（微重力組裝）',
    advantage: '直接以月球鋁材、光學玻璃與輻射屏蔽磚在軌建造，免除地球高昂發射成本',
    usage: '階段3 軌道重工業代表建築——提供人工重力居住模組與大型太陽能桁架供電',
    infra: '旋轉離心居住環、太陽能桁架、月球風化層輻射屏蔽殼、Ø1420mm 標準對接埠',
    phaseStatus: {
      1: '尚未建造（階段3 軌道重工業啟動後興建）。',
      2: '規劃與原料儲備中（待月球冶煉產能到位）。',
      3: '階段3：利用月球大宗材料（鋁、玻璃）直接在太空完成旋轉居住環與太陽能桁架組裝！'
    }
  },
  {
    id: 'eml2',
    name: 'EML2 拉格朗日點 2',
    short: 'EML2',
    minPhase: 3,
    color: '#C084FC',
    radius: 9,
    px: 0.52, py: 0.07,
    lx: 0.88, ly: 0.42,
    altitude: '月球背面重力平衡淺碗',
    advantage: '面向深空的無遮擋引力門戶，低 ΔV 彈射進入行星際軌道',
    usage: '深空海關與清算港、太陽系遠航艦隊整補與發射集結點',
    infra: '深空海關清算中心、核電重型貨船塢、星際鐵路出發月台',
    phaseStatus: {
      1: '尚未啟用（階段3啟用為深空門戶）。',
      2: '規劃中（預計隨軌道重工業同步啟用）。',
      3: '階段3：深空海關與清算中心正式運作！作為通往火星、小行星帶與戴森雲的星際鐵路總站。'
    }
  },
  {
    id: 'deep_space',
    name: '深空星際鐵路走廊',
    short: 'DEEP SPACE',
    minPhase: 3,
    color: '#10B981',
    radius: 8,
    px: 0.82, py: 0.08,
    lx: 0.94, ly: 0.72,
    altitude: '火星 / 小行星帶 / 戴森雲',
    advantage: '以地月車間為後勤母港，太陽系不再是荒野而是人類社區',
    usage: '行星際物資運輸、小行星採礦與遠期環日太陽能戴森雲建設',
    infra: '核電／太陽能電推重型運輸艦隊、跨行星標準貨櫃協議',
    phaseStatus: {
      1: '尚未開通。',
      2: '地月內圈物流標準化中，為深空鋪路。',
      3: '階段3：星際鐵路正式延伸！地月軌道重工業持續輸出太空船、燃料與建材至全太陽系。'
    }
  }
];

export const INFRA_LAYERS = [
  {
    level: 5,
    name: '第五層：運輸 (Transport)',
    desc: '化學推進定期航班拖船（近程）、太陽能／核電推進器（重型貨運）、大氣制動罩。',
    highlightNodes: ['leo', 'geo', 'eml1', 'eml2', 'deep_space'],
    progressByPhase: { 1: 25, 2: 70, 3: 100 }
  },
  {
    level: 4,
    name: '第四層：能源 (Energy)',
    desc: '太陽能陣列、極地高地微波／雷射向坑內傳電、大型飛輪與低溫儲能（撐過 14 天月夜）。',
    highlightNodes: ['moon_south_pole', 'geo'],
    progressByPhase: { 1: 20, 2: 75, 3: 100 }
  },
  {
    level: 3,
    name: '第三層：通訊與導航 (Comms & Nav)',
    desc: '月球中繼星座、太空定位導航授時（PNT）與太空狀態感知（SSA，防碎片碰撞雷達網）。',
    highlightNodes: ['meo', 'nrho', 'geo'],
    progressByPhase: { 1: 35, 2: 85, 3: 100 }
  },
  {
    level: 2,
    name: '第二層：表面系統 (Surface Systems)',
    desc: '極地隕石坑水冰提取、風化層處理（氧氣／鋁／玻璃）、防塵降落台（抗帶電月塵）與跳躍車。',
    highlightNodes: ['moon_south_pole'],
    progressByPhase: { 1: 15, 2: 75, 3: 100 }
  },
  {
    level: 1,
    name: '第一層：物流 (Logistics)',
    desc: '標準化低溫儲存槽、推進劑等級、快速斷開接頭與 Ø1420mm 統一對接環（太空加油站與倉庫）。',
    highlightNodes: ['leo', 'nrho', 'eml1'],
    progressByPhase: { 1: 40, 2: 90, 3: 100 }
  }
];

export const FLYWHEEL_STEPS = [
  '1. 月球冰層提取',
  '2. 精煉為推進劑',
  '3. 送至 NRHO 補給站',
  '4. 運輸成本大幅下降',
  '5. 運更多重設備登月',
  '6. 規模化降提取成本'
];

export const STANDARDS = [
  {
    id: 'docking',
    title: '1. 對接環 (Ø 1420 mm)',
    desc: '統一的機械鎖定機制與旋轉方向標準，確保跨企業拖船都能對接任何太空站。'
  },
  {
    id: 'coupler',
    title: '2. 推進劑快拆接頭',
    desc: '確保穿著笨重太空服的太空人或無複雜感測器的機器人都能完成「盲操作」加注。'
  },
  {
    id: 'protocol',
    title: '3. 資料與電力傳輸協定',
    desc: '即插即用的標準貨櫃尺寸與通用充電介面——誰定義標準，誰就主導太陽系商業秩序。'
  }
];

export function getDigitalManifest(activePhases, routeMode) {
  if (activePhases[3]) {
    return {
      id: '#TL-2048-884',
      vessel: 'HVY-TUG-12 "TITAN-RAIL"',
      route: routeMode === 'priority' ? 'MOON → EML1 (高能急件)' : 'NRHO → EML2 造船塢 (彈道重貨)',
      cargo: '鋁合金桁架×6 + 光學玻璃板×4 + LOX/LH2',
      dest: 'EML2-CUSTOMS-PORT-02',
      propellantPct: 96,
      status: '軌道重工業定班運輸 // 淨利高成長',
      marginTag: '+142% 淨利翻盈'
    };
  }
  if (activePhases[2]) {
    return {
      id: '#TL-2045-092',
      vessel: 'TUG-07 "MULE"',
      route: routeMode === 'ballistic' ? 'NRHO → GEO (彈道捕獲省油線)' : 'LEO ↔ NRHO 定期航班 (Milk Run)',
      cargo: 'STD CONTAINER × 4 (月球電解 LOX-LH2)',
      dest: 'NRHO-DEPOT-04 / GEO-SAT-19',
      propellantPct: 92,
      status: '燃料套利運作中 // 報價單翻盈',
      marginTag: '+38% 淨利翻正'
    };
  }
  return {
    id: '#DEMO-2029-014',
    vessel: 'TUG-01 "PATHFINDER"',
    route: 'EARTH → LEO → GEO (技術展示任務)',
    cargo: '地球發射推進劑 × 1 + 標準對接測試艙',
    dest: 'GEO-LEGACY-COMSAT',
    propellantPct: 48,
    status: '地球重力井高成本試營運 // 研發期',
    marginTag: '-64% 試營運虧損'
  };
}
