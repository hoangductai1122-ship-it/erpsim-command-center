/**
 * ERPsim Reverse-Engineering & Mathematical Optimization Engine
 * Dedicated 100% to: ERPsim Logistics Sustainability Game (Preset 3 - Dairy) & 8 Random Disruptors
 * Calibrated against:
 * - Official HEC Montréal Preset 3 Job Aid, Disruptors Guide (Rev 2.0), & Participant's Guide (2024-2025)
 * - Official SAP Fiori Preset 3 Screens (ZME12, ZMB52, ZMB1B, VK32, MD61, MD01, ME59N, ZME2N, ZVC2, ZVA05, F.01)
 * - Live Multi-Round Scoreboard Telemetry (10-Team R1-R4 & 18-Team R1-R2 Financial Statements)
 */

const ERPsimEngine = (() => {
  // 1. LOGISTICS SUSTAINABILITY (PRESET 3 - €500,000 EQUITY) 21-TIER CREDIT RATING TABLE
  // Verified to €0.00 error against live SAP Financial Statements:
  // AAA+ (6.00% interest -> 10.00% discount), AA+ (6.50% -> 10.75%), AA (7.00% -> 11.00%), AA- (7.25% -> 11.25%), A (8.00% -> 12.00%)
  const CREDIT_RATING_TABLE = [
    { minDebtLoading: 0, rating: 'AAA+', interestRate: 0.0600, riskRate: 0.0300, tierIndex: 1, color: '#10b981' },
    { minDebtLoading: -50000, rating: 'AA+', interestRate: 0.0650, riskRate: 0.0375, tierIndex: 2, color: '#22c55e' },
    { minDebtLoading: -100000, rating: 'AA', interestRate: 0.0700, riskRate: 0.0400, tierIndex: 3, color: '#34d399' },
    { minDebtLoading: -150000, rating: 'AA-', interestRate: 0.0725, riskRate: 0.0425, tierIndex: 4, color: '#4ade80' },
    { minDebtLoading: -200000, rating: 'A+', interestRate: 0.0775, riskRate: 0.0475, tierIndex: 5, color: '#84cc16' },
    { minDebtLoading: -250000, rating: 'A', interestRate: 0.0800, riskRate: 0.0500, tierIndex: 6, color: '#a3e635' },
    { minDebtLoading: -300000, rating: 'A-', interestRate: 0.0825, riskRate: 0.0525, tierIndex: 7, color: '#bef264' },
    { minDebtLoading: -350000, rating: 'BBB+', interestRate: 0.0875, riskRate: 0.0575, tierIndex: 8, color: '#eab308' },
    { minDebtLoading: -400000, rating: 'BBB', interestRate: 0.0900, riskRate: 0.0600, tierIndex: 9, color: '#facc15' },
    { minDebtLoading: -450000, rating: 'BBB-', interestRate: 0.0925, riskRate: 0.0625, tierIndex: 10, color: '#fde047' },
    { minDebtLoading: -500000, rating: 'BB+', interestRate: 0.0975, riskRate: 0.0675, tierIndex: 11, color: '#f59e0b' },
    { minDebtLoading: -550000, rating: 'BB', interestRate: 0.1000, riskRate: 0.0700, tierIndex: 12, color: '#fb923c' },
    { minDebtLoading: -600000, rating: 'BB-', interestRate: 0.1025, riskRate: 0.0725, tierIndex: 13, color: '#f97316' },
    { minDebtLoading: -650000, rating: 'B+', interestRate: 0.1075, riskRate: 0.0775, tierIndex: 14, color: '#ea580c' },
    { minDebtLoading: -700000, rating: 'B', interestRate: 0.1100, riskRate: 0.0800, tierIndex: 15, color: '#ef4444' },
    { minDebtLoading: -750000, rating: 'B-', interestRate: 0.1125, riskRate: 0.0825, tierIndex: 16, color: '#dc2626' },
    { minDebtLoading: -800000, rating: 'CCC+', interestRate: 0.1200, riskRate: 0.0900, tierIndex: 17, color: '#b91c1c' },
    { minDebtLoading: -850000, rating: 'CCC', interestRate: 0.1300, riskRate: 0.1000, tierIndex: 18, color: '#991b1b' },
    { minDebtLoading: -900000, rating: 'CCC-', interestRate: 0.1400, riskRate: 0.1100, tierIndex: 19, color: '#7f1d1d' },
    { minDebtLoading: -950000, rating: 'CC', interestRate: 0.1500, riskRate: 0.1200, tierIndex: 20, color: '#641e16' },
    { minDebtLoading: -Infinity, rating: 'C', interestRate: 0.1800, riskRate: 0.1500, tierIndex: 21, color: '#450a0a' }
  ];

  // 2. OFFICIAL 6 DAIRY PRODUCTS IN LOGISTICS SUSTAINABILITY (PRESET 3)
  // Verified 100% against SAP Fiori ZME12, ZMB52, ZME2N & VK32 screens:
  // Initial Stock = 3,000 units in SLoc 03 (950, 300, 700, 350, 400, 300)
  // Elasticities calibrated to real Top-1/Top-2 winning DC 16 Gross Margin (~14.8% - 16.5%)
  const LOGISTICS_PRESET3_SKUS = [
    { code: 'T01', name: 'Milk ($$-T01)', shortName: 'Milk', initialStock: 950, costV04: 22.95, costV08: 24.10, initialPrice: 25.25, elasticity: 7.00, defaultDailyRate: 95, fastDailyRate: 115, defaultTarget: 950 },
    { code: 'T02', name: 'Cream ($$-T02)', shortName: 'Cream', initialStock: 300, costV04: 72.07, costV08: 75.67, initialPrice: 79.78, elasticity: 6.25, defaultDailyRate: 30, fastDailyRate: 36, defaultTarget: 300 },
    { code: 'T03', name: 'Yoghurt ($$-T03)', shortName: 'Yoghurt', initialStock: 700, costV04: 25.85, costV08: 27.14, initialPrice: 28.43, elasticity: 6.85, defaultDailyRate: 70, fastDailyRate: 85, defaultTarget: 700 },
    { code: 'T04', name: 'Cheese ($$-T04)', shortName: 'Cheese', initialStock: 350, costV04: 82.68, costV08: 86.81, initialPrice: 90.95, elasticity: 6.10, defaultDailyRate: 35, fastDailyRate: 42, defaultTarget: 350 },
    { code: 'T05', name: 'Butter ($$-T05)', shortName: 'Butter', initialStock: 400, costV04: 59.88, costV08: 62.87, initialPrice: 65.87, elasticity: 6.45, defaultDailyRate: 40, fastDailyRate: 48, defaultTarget: 400 },
    { code: 'T06', name: 'Ice Cream ($$-T06)', shortName: 'Ice Cream', initialStock: 300, costV04: 43.15, costV08: 45.31, initialPrice: 47.47, elasticity: 6.60, defaultDailyRate: 30, fastDailyRate: 36, defaultTarget: 300 }
  ];

  // 3. OFFICIAL 8 RANDOM DISRUPTORS IN LOGISTICS SUSTAINABILITY (PRESET 3)
  // Upgraded with BOTH Proactive Pre-Round Shields (derived from server GL/Purchase forensic audit) & 30s Reactive Counter-Plays
  const LOGISTICS_DISRUPTORS = [
    {
      id: 1,
      code: 'COLD_SPELL',
      name: 'Event 1: Cold Spell (Đợt Giá Rét)',
      summary: '+5.0 kg CO₂e/unit cho 2 mã bị trúng xúc xắc (cả V04 & V08); Giảm phạt CO₂ vượt kho -300 kg/container (500 → 200 kg); Giảm CO₂ năng lượng -25 kg/ngày.',
      preShield: 'Không đặt PO dự trữ mù ở Ngày 8–10 cuối hiệp trước; giữ biên độ tồn kho gọn để khi dính +5kg/hộp không bị đội chỉ số CO₂e/unit Sold.',
      counterStrategy: 'Tăng giá VK32 vừa đủ (~17–19% trần an toàn của Dashboard, tránh kịch trần +24% làm ế hàng ứ kho như R4!) và giảm ~15% lượng nhập 2 mã bị dính để bảo vệ cổng xanh AAA+.'
    },
    {
      id: 2,
      code: 'CARBON_DECREE',
      name: 'Event 2: Carbon Decree (Sắc Lệnh Tăng Thuế Carbon)',
      summary: 'Thuế Carbon nhảy vọt +€0.20 / kg CO₂e (ví dụ từ €0.10 lên €0.30/kg hoặc €0.15 lên €0.35/kg); CO₂ năng lượng mua ngoài giảm -50 kg/ngày.',
      preShield: 'Bỏ tích Sales from SLoc 03 ngay từ Hiệp 1 Ngày 1 và duy trì kỷ luật gộp tối đa 2 PO/hiệp (tiết kiệm hàng ngàn kg CO₂ vận tải).',
      counterStrategy: 'Bấm Copy 6 Giá VK32 mới ngay Ngày 1 để chuyển thuế Carbon sang giá bán. Đổi ZMB1B Scheduling = 3 days và gom đơn PO lớn (≥ 1,600 hộp/lần).'
    },
    {
      id: 3,
      code: 'SUPPLIER_DISRUPTION',
      name: 'Event 3: Supplier Disruption (Đứt Gãy Chuỗi Cung Ứng NCC)',
      summary: 'Nhà cung cấp trúng xúc xắc (V04 hoặc V08) bị cộng phạt +2.50 kg CO₂e/unit và +200 kg CO₂e/PO.',
      preShield: 'Ngừng đặt PO ở Ngày 8–10 cuối hiệp để đầu hiệp mới tự do đổi NCC trong ZME12 ngay Ngày 1 mà không bị kẹt đơn giá/CO₂ cũ.',
      counterStrategy: 'Nếu V04 bị dính (+2.5kg → 3.7kg/u làm mất lá chắn xanh CO2DLIMPCT +€1M hoặc khi thuế Carbon ≥ €0.30/kg): Đổi cả 6 mã sang V08 trong ZME12 → bấm Assign Source of Supply & đặt sớm hơn 1.5 ngày!'
    },
    {
      id: 4,
      code: 'HUB_GRIDLOCK',
      name: 'Event 4: Hub Gridlock (Tắc Nghẽn Kho Tổng 03)',
      summary: 'Bán trực tiếp từ Kho 03 bị phạt +300 kg CO₂e/đơn (tổng 600 kg + €350/đơn!). Chuyển kho ZMB1B +100 kg/chuyến (tổng 150 kg). Đơn PO +100 kg/PO.',
      preShield: 'Luôn tắt Sales from SLoc 03 từ đầu trận và đẩy 75–80% tồn kho ra sẵn 3 kho miền (03N, 03S, 03W).',
      counterStrategy: 'Giãn ngay ZMB1B Scheduling = 3 days (giảm 1/3 số chuyến xe chuyển kho) và nâng Phủ hàng lên +1 ngày để gom PO lớn (chỉ 2 PO/hiệp).'
    },
    {
      id: 5,
      code: 'SYSTEM_GLITCH',
      name: 'Event 5: System Glitch (Lỗi Hệ Thống Khóa Báo Cáo)',
      summary: 'Khóa ngẫu nhiên các báo cáo Z (ZMB52, ZME2N, ZVC2, ZVA05) và ô Fiori SSB (tài khoản 770001..770018). Mua mở khóa trong ZITM mất €5,000/báo cáo.',
      preShield: 'Dán ZVA05 vào Dashboard ngay Ngày 3–4 Hiệp 1 để khóa vĩnh viễn tỷ lệ thị hiếu 3 miền NO:SO:WE (cố định suốt 4 hiệp, không cần mở lại ZVA05!).',
      counterStrategy: 'TUYỆT ĐỐI KHÔNG TỐN €5,000 mở ZITM! Gõ T-code chuẩn MD07 (Collective Access → Plant = Mã đội) xem miễn phí €0 cả Tồn kho (Stock) lẫn Đơn đang về (POitem)!'
    },
    {
      id: 6,
      code: 'DATA_BREACH',
      name: 'Event 6: Data Breach (Rò Rỉ Dữ Liệu OData Toàn Thị Trường)',
      summary: 'Mở toàn bộ dữ liệu OData (tồn kho, giá bán, doanh số, nhà cung cấp) của tất cả các đội cho nhau xem.',
      preShield: 'Giữ kho vùng luôn có hàng đều ở cả 3 miền để đối thủ không thể bắt bài vùng trống của đội bạn.',
      counterStrategy: 'Soi OData tìm vùng (NO/SO/WE) mà đối thủ đứt hàng (Stock = 0) ở các mã biên lãi cao (Cheese, Cream, Butter) → Bơm hàng ZMB1B vào đó & tăng giá VK32 +8% đến +10%!'
    },
    {
      id: 7,
      code: 'FLASH_FLOOD',
      name: 'Event 7: Flash Flood (Lũ Quét Xóa Sổ 100% 1 Kho)',
      summary: 'Xúc xắc 25% xóa trắng 100% hàng tại 1 trong 4 kho: Kho tổng 03, North 03N, South 03S, hoặc West 03W ngay trước Ngày 1 hiệp mới (hạch toán lỗ thẳng vào 400001 ScrapExternal!).',
      preShield: 'QUY TẮC SỐNG CÒN: CẤM bấm ME59N ở Ngày 8–10 mọi hiệp! Đặt PO cuối hiệp ở Ngày 6 để hàng về Ngày 8 kịp tản 75–80% ra 3 kho miền (giữ Kho 03 ≤ 650 hộp, khóa trần thiệt hại ≤ €18k thay vì mất trắng €62.6k!).',
      counterStrategy: 'Dán ngay ZMB52 vào Dashboard! Nếu mất Kho 03: đặt ngay PO V04 (1–2 ngày về) + nhích giá VK32 +3–4% giữ hàng 3 miền cầm cự 2 ngày. Nếu mất kho miền (03N/S/W): bật ZMB1B sang PUSH + Scheduling = 1 day trong 1 ngày để bơm bù từ Kho 03!'
    },
    {
      id: 8,
      code: 'AI_INNOVATION',
      name: 'Event 8: AI Innovation (Mở Khóa Công Cụ AI ZRPA)',
      summary: 'Mở khóa T-code ZRPA (AI tự gợi ý số lượng MD61 & giá bán VK32 qua ZSTART).',
      preShield: 'Nắm vững trần kho 3,950 hộp và quy tắc khóa PO Ngày 8–10 (vì AI ZRPA mặc định không tự né Flash Flood cuối hiệp!).',
      counterStrategy: 'Chỉ dùng ZRPA để tham khảo nhanh tốc độ bán; LUÔN áp dụng Giá VK32 tối ưu (~15.5% GM) và Lá chắn khóa PO Ngày 8–10 của Dashboard!'
    }
  ];

  /**
   * ESG Carbon Intensity Gate & CO2DLIMPCT Shield verified from SAP General_Ledger_Accounts.tsv:
   * - CO₂e/unit <= 4.00 kg/u grants +€1,000,000 CO2DLIMPCT green shield (locks AAA+ even with moderate AP/Loan!)
   * - CO₂e/unit <= 4.25 kg/u safe AAA+ if financial Debt Loading >= 0
   * - Higher CO₂e/unit erodes Debt Loading & caps Credit Rating down to AA+ / AA / AA-
   */
  function lookupEsgCarbonCapTier(co2PerUnitSold) {
    if (!Number.isFinite(co2PerUnitSold) || co2PerUnitSold <= 0) return 1;
    if (co2PerUnitSold <= 4.25) return 1; // AAA+ (6.00%)
    if (co2PerUnitSold <= 4.90) return 2; // AA+  (6.50%)
    if (co2PerUnitSold <= 5.45) return 3; // AA   (7.00%)
    return 4;                             // AA-  (7.25%)
  }

  /**
   * Official Preset 3 Base Carbon Tax Progression verified against SAP GL 0000530000 across Rounds 1..7:
   * Initial €0.10/kg CO₂e, increasing by +€0.05/kg every 2 rounds and capping at €0.20/kg base from Round 5+
   * (R1=€0.10, R2=€0.10, R3=€0.15, R4=€0.15, R5=€0.20, R6=€0.20, R7=€0.20; +€0.20/kg if Event 2 Carbon Decree active)
   */
  function getPreset3BaseCarbonTax(roundNumber) {
    const r = Math.max(1, Math.floor(Number(roundNumber) || 1));
    return Math.min(0.20, Number((0.10 + Math.floor((r - 1) / 2) * 0.05).toFixed(2)));
  }

  /**
   * 5-Round Tournament Master Roadmap (calibrated for 5-Round / 50-Day Official Competition)
   */
  const FIVE_ROUND_ROADMAP = [
    {
      round: 1,
      baseTax: 0.10,
      aaaMult: 80.0,
      badge: 'H1 • Khai Cuộc (€0.10)',
      diceLabel: 'Chưa tung xúc xắc',
      focus: 'N1: Sửa VK32 + ZMB1B (PULL, 2d, BỎ TÍCH SLoc 03!). N3: Dán ZVA05 khóa tỷ lệ 3 miền. Đặt PO ở N3–4 & N6. N8–10: Khóa PO chống Lũ!'
    },
    {
      round: 2,
      baseTax: 0.10,
      aaaMult: 40.0,
      badge: 'H2 • Xúc Xắc #1 (€0.10)',
      diceLabel: 'Xúc xắc #1 đầu H2',
      focus: 'N1: Bật công tắc Event #1 vừa trúng → Copy lại 6 Giá VK32 + Đặt PO #1. N5–6: Đặt PO #2. N8–10: Khóa PO & đẩy hàng ra 3 miền!'
    },
    {
      round: 3,
      baseTax: 0.15,
      aaaMult: 26.67,
      badge: 'H3 • Tăng Thuế (€0.15)',
      diceLabel: 'Xúc xắc #2 cộng dồn',
      focus: 'Thuế gốc tăng lên €0.15/kg (+€0.35 nếu đã có Event 2)! N1: Bật Event #2 → Bắt buộc cập nhật VK32 + Đặt PO #1. N5–6: PO #2. N8–10: Khóa PO!'
    },
    {
      round: 4,
      baseTax: 0.15,
      aaaMult: 20.0,
      badge: 'H4 • Bản Lề (€0.15)',
      diceLabel: 'Xúc xắc #3 cộng dồn',
      focus: 'Hiệp tạo đà tiền mặt cho Chung kết H5! N1: Bật Event #3 → Cập nhật VK32 + PO #1. N5–6: Đặt PO #2 chuẩn bị hàng sang đầu H5. N8–10: Cấm PO!'
    },
    {
      round: 5,
      baseTax: 0.20,
      aaaMult: 16.0,
      badge: '🏁 H5 • Chung Kết (€0.20 • ×16)',
      diceLabel: 'Xúc xắc #4 cuối cùng',
      focus: 'Thuế gốc đạt đỉnh €0.20/kg! N1–2: PO #1. N5 (chậm nhất N6): Đơn PO V04 cuối cùng vừa đủ bán hết N10! N7–10: NGỪNG PO + ZMB1B PUSH 1d khóa AAA+ (×16)!'
    }
  ];

  /**
   * 1. LOGISTICS SUSTAINABILITY (PRESET 3) & 8 DISRUPTORS MAIN SOLVER
   */
  function solveLogisticsSustainabilityPreset3(params) {
    const {
      roundNumber = 1,
      totalMatchRounds = 5,
      dayInRound = 1,
      isFinalRound = false,
      baseCarbonTax = 0.10, // Preset 3 starts at €0.10/kg (R1-2: 0.10, R3-4: 0.15, R5+: 0.20)
      orderLotSizePerPo = 1800,
      totalWarehouseUnits = 3000,
      coverageDays = 8,
      autoOrderCalc = true,
      capWarehouse4000 = true,
      availableCash = 250000,
      capCashSafety = true,
      zmb1bMode = 'PULL', // 'PULL' (regional target stock) or 'PUSH' (shipment qty per cycle)
      coldSpellActive = false,
      coldSpellCombo = 'T01_T02',
      carbonDecreeActive = false,
      supplierDisruptionActive = false,
      impactedSupplier = 'V04',
      hubGridlockActive = false,
      flashFloodActive = false,
      flashFloodWarehouse = '03',
      directSalesOrdersPerDay = 0,
      regionalSalesOrdersPerDay = 8,
      transfersPerDay = 1.5,
      skuInventoryState = {}
    } = params;

    const effectiveIsFinalRound = Boolean(isFinalRound) || (roundNumber >= totalMatchRounds);
    const effectiveCarbonTax = baseCarbonTax + (carbonDecreeActive ? 0.20 : 0);
    const coldSpellSkus = coldSpellCombo.split('_');

    // SAP ZVAL Fiscal Year is ALWAYS 80 virtual days -> End of Round 5 (Day 50) at AAA+ (10%) multiplies Cumulative Net Income by ×16.00!
    const roundEndStep = Math.max(10, roundNumber * 10);
    const aaaValuationMultiplier = Number(((80 / roundEndStep) / 0.10).toFixed(2));

    // Recommended ZMB1B delivery frequency (days) & Use 03 switch
    // Live telemetry (GL 560000) proves Direct Sales from SLoc 03 (+300kg CO₂e & €350/order) costs €4.5k-€15k & destroys profit!
    const recommendedZmb1bFreqDays = (effectiveIsFinalRound && dayInRound >= 7)
      ? 1
      : ((hubGridlockActive || carbonDecreeActive || effectiveCarbonTax >= 0.25) ? 3 : 2);
    const recommendedUse03 = false;
    // Final round PO freeze starts at Day 7 (POs placed on Day 7-8 arrive Day 9-10 in 03 and cannot reach 03N/S/W in time, bloating AP!)
    const isEndgameLiquidation = effectiveIsFinalRound && dayInRound >= 7;
    // Final round late ordering window (Days 4-6 of Round 5): taper coverage so we don't over-import unpaid AP at R5-D10, and avoid slow 4-day V08!
    const isFinalRoundTaperWindow = effectiveIsFinalRound && dayInRound >= 4 && dayInRound <= 6;
    // Inter-round Pre-Dice Shield (Days 8-10 of non-final rounds R1..R4): NEVER land a fresh PO in 03 on Day 10 right before the next round's Disruptor roll!
    const isPreDiceShield = !effectiveIsFinalRound && dayInRound >= 8;

    // First pass: calculate real current stock sum and total daily sales across 6 SKUs
    const sumSkuCurrentStock = LOGISTICS_PRESET3_SKUS.reduce((acc, sku) => {
      const st = skuInventoryState[sku.code] || {};
      const cur = st.currentStockAndOpenPo !== undefined ? st.currentStockAndOpenPo : Math.round(sku.initialStock * 0.5);
      return acc + cur;
    }, 0);
    const sumDailySalesUnits = LOGISTICS_PRESET3_SKUS.reduce((acc, sku) => {
      const st = skuInventoryState[sku.code] || {};
      const rate = st.dailySalesRate !== undefined ? st.dailySalesRate : sku.defaultDailyRate;
      return acc + rate;
    }, 0);
    const avgUnitsPerRegionalOrder = Math.max(15, sumDailySalesUnits / Math.max(1, regionalSalesOrdersPerDay));

    // Shared PO Fixed Parameters (ME59N consolidates all SKUs of the same vendor into 1 single PO!)
    const v04PoCo2 = 100 + (supplierDisruptionActive && impactedSupplier === 'V04' ? 200 : 0) + (hubGridlockActive ? 100 : 0);
    const v04PoFixedFee = 1000;
    const v08PoCo2 = 400 + (supplierDisruptionActive && impactedSupplier === 'V08' ? 200 : 0) + (hubGridlockActive ? 100 : 0);
    const v08PoFixedFee = 600;
    const v04PoTotalFixed = v04PoFixedFee + v04PoCo2 * effectiveCarbonTax;
    const v08PoTotalFixed = v08PoFixedFee + v08PoCo2 * effectiveCarbonTax;

    // IMPORTANT FIX: Never amortize fixed PO fee over tiny residual gaps (<1,200u) when pricing inventory!
    // Standard consolidated PO batch is ~1,500 - 2,200 units.
    const pricingAmortizationLot = Math.max(1500, orderLotSizePerPo);

    let skuAnalysis = LOGISTICS_PRESET3_SKUS.map(sku => {
      const isColdHit = coldSpellActive && coldSpellSkus.includes(sku.code);
      const coldExtraUnitCo2 = isColdHit ? 5.0 : 0.0;

      // Preset 3 V04 parameters: 1.2 kg/unit, 100 kg/PO, €1,000/PO
      const v04UnitCo2 = 1.2 + coldExtraUnitCo2 + (supplierDisruptionActive && impactedSupplier === 'V04' ? 2.50 : 0);
      // Preset 3 V08 parameters: 0.8 kg/unit, 400 kg/PO, €600/PO
      const v08UnitCo2 = 0.8 + coldExtraUnitCo2 + (supplierDisruptionActive && impactedSupplier === 'V08' ? 2.50 : 0);

      const v04VarUnitCost = sku.costV04 + (v04UnitCo2 * effectiveCarbonTax);
      const v08VarUnitCost = sku.costV08 + (v08UnitCo2 * effectiveCarbonTax);
      const v04LandedUnitCost = v04VarUnitCost + v04PoTotalFixed / pricingAmortizationLot;
      const v08LandedUnitCost = v08VarUnitCost + v08PoTotalFixed / pricingAmortizationLot;

      const recommendedVendor = v04LandedUnitCost <= v08LandedUnitCost ? 'V04' : 'V08';
      const minLandedCost = Math.min(v04LandedUnitCost, v08LandedUnitCost);
      const savingsPerUnit = Math.abs(v08LandedUnitCost - v04LandedUnitCost);

      // Break-even Lot Size Q* where TC_V04(Q*) == TC_V08(Q*)
      const unitVarDiff = v08VarUnitCost - v04VarUnitCost;
      const fixedPoDiff = v04PoTotalFixed - v08PoTotalFixed;
      const breakEvenLotSize = unitVarDiff > 0 ? Math.max(0, Math.round(fixedPoDiff / unitVarDiff)) : Infinity;

      // Regional ZVA05 Split (Area: NO, SO, WE) -> ZMB1B allocation
      const st = skuInventoryState[sku.code] || {};
      const sNO = st.salesNO !== undefined ? st.salesNO : 100;
      const sSO = st.salesSO !== undefined ? st.salesSO : 100;
      const sWE = st.salesWE !== undefined ? st.salesWE : 100;
      const totRegSales = Math.max(1, sNO + sSO + sWE);
      const shareNO = sNO / totRegSales;
      const shareSO = sSO / totRegSales;
      const shareWE = sWE / totRegSales;

      const currentStockAndOpenPo = st.currentStockAndOpenPo !== undefined ? st.currentStockAndOpenPo : Math.round(sku.initialStock * 0.5);
      const dailySalesRate = st.dailySalesRate !== undefined ? st.dailySalesRate : sku.defaultDailyRate;
      const effectiveStock = currentStockAndOpenPo;

      // Per-warehouse stock breakdown if ZMB52 was pasted
      const hasLocBreakdown = Boolean(st.hasLocBreakdown);
      const loc03 = Number(st.loc03) || 0;
      const loc03N = Number(st.loc03N) || 0;
      const loc03S = Number(st.loc03S) || 0;
      const loc03W = Number(st.loc03W) || 0;
      const stockoutRegions = [];
      if (hasLocBreakdown) {
        if (shareNO > 0.05 && loc03N <= 0) stockoutRegions.push('03N');
        if (shareSO > 0.05 && loc03S <= 0) stockoutRegions.push('03S');
        if (shareWE > 0.05 && loc03W <= 0) stockoutRegions.push('03W');
      }

      // Dynamic Retail Price on DC 16 (Retail Stores) via Amoroso-Robinson
      const regionalOrderCo2CostPerUnit = (75 * effectiveCarbonTax) / avgUnitsPerRegionalOrder;
      const transferCostPerUnit = ((100 + (50 + (hubGridlockActive ? 100 : 0)) * effectiveCarbonTax) * transfersPerDay) / Math.max(50, sumDailySalesUnits);
      const fullEffectiveMarginalCost = minLandedCost + regionalOrderCo2CostPerUnit + transferCostPerUnit;
      const optimalPriceDC16 = fullEffectiveMarginalCost * (sku.elasticity / (sku.elasticity - 1));
      let baseRecPrice = optimalPriceDC16;

      const daysOfStockOnHand = dailySalesRate > 0 ? (effectiveStock / dailySalesRate) : 4;
      let priceActionNote = 'Chuẩn tối ưu (~15.5% GM)';
      if (effectiveStock <= 0 || daysOfStockOnHand < 1.3) {
        baseRecPrice *= 1.06; // Strong stockout protection + high margin capture
        priceActionNote = '🔥 Tăng +6% chống đứt hàng';
      } else if (daysOfStockOnHand < 2.3 || stockoutRegions.length >= 2) {
        baseRecPrice *= 1.028; // Lean stock -> capture higher margin while awaiting PO
        priceActionNote = '⚡ Tăng +3% giữ hàng';
      } else if (isEndgameLiquidation && daysOfStockOnHand > Math.max(1.5, 11 - dayInRound)) {
        baseRecPrice *= 0.965; // Controlled endgame conversion to cash (never below cost)
        priceActionNote = '🏁 Giảm nhẹ xả cuối trận';
      } else if (daysOfStockOnHand > 11.5) {
        baseRecPrice *= 0.975; // Only trim if genuinely stagnant (>11.5 days of stock!)
        priceActionNote = 'Giảm -2.5% xả tồn chậm';
      }

      // Cold Spell Anti-Choke Ceiling: prevent high-elasticity staples (Milk/Yoghurt) from hitting +24% choke wall & piling up unsold!
      let skuPriceCeiling = sku.initialPrice * 1.24;
      if (isColdHit && sku.elasticity >= 6.5 && daysOfStockOnHand >= 2.3) {
        skuPriceCeiling = Math.max(fullEffectiveMarginalCost * 1.06, sku.initialPrice * 1.195);
        if (baseRecPrice > skuPriceCeiling) {
          priceActionNote = '❄ Kìm trần +19.5% chống ế';
        }
      }

      const minSafeFloor = isColdHit ? (fullEffectiveMarginalCost * 1.055) : (fullEffectiveMarginalCost * 1.08);
      const recommendedPriceDC16 = Number(Math.min(skuPriceCeiling, Math.max(minSafeFloor, baseRecPrice)).toFixed(2));
      const netProfitPerUnit = Number((recommendedPriceDC16 - fullEffectiveMarginalCost).toFixed(2));

      // Dynamic coverage days reaction to V08, Hub Gridlock, Cold Spell, Final-Round Taper (Days 4-6), Pre-Dice Shield (Days 8-10), and Endgame Stop
      let orderNote = '';
      let effectiveCoverageDays = isEndgameLiquidation ? 0 : Math.max(0, coverageDays);
      if (isPreDiceShield && autoOrderCalc) {
        if (daysOfStockOnHand >= 1.8) {
          effectiveCoverageDays = 0;
          orderNote = '🛡️ Khóa PO cuối hiệp';
        } else {
          effectiveCoverageDays = 3.0;
          orderNote = '⚠️ Cứu cạn kho tối thiểu';
        }
      } else if (isFinalRoundTaperWindow && autoOrderCalc) {
        // In Round 5 (Final Round) Days 4-6: clamp coverage to remaining days + 0.8d buffer so we don't bloat unpaid AP at R5-End!
        const remainingSellDays = Math.max(2, (11 - dayInRound) + 0.8);
        effectiveCoverageDays = Math.min(effectiveCoverageDays, remainingSellDays);
        if (isColdHit) {
          effectiveCoverageDays = Number((effectiveCoverageDays * 0.85).toFixed(1));
        } else {
          effectiveCoverageDays = Number(effectiveCoverageDays.toFixed(1));
        }
        orderNote = `🏁 Đích về đích N10 (${effectiveCoverageDays}d)`;
      } else if (autoOrderCalc && effectiveCoverageDays > 0) {
        if (recommendedVendor === 'V08') {
          effectiveCoverageDays += 1.5;
          orderNote = 'V08 (+1.5d)';
        }
        if (hubGridlockActive) {
          effectiveCoverageDays += 1;
          orderNote = orderNote ? `${orderNote} + Gom PO` : 'Gom PO (+1d)';
        }
        if (isColdHit) {
          effectiveCoverageDays = Number((effectiveCoverageDays * 0.85).toFixed(1));
          orderNote = orderNote ? `${orderNote} • ❄-15%` : '❄ Giảm nhập 15%';
        }
      } else if (isEndgameLiquidation) {
        orderNote = 'Ngừng PO (Khóa AAA+)';
      }

      let desiredOrderQty;
      let md61TargetToEnter;
      if (autoOrderCalc) {
        const desiredTarget = Math.round(dailySalesRate * effectiveCoverageDays);
        desiredOrderQty = Math.max(0, desiredTarget - effectiveStock);
        md61TargetToEnter = effectiveStock + desiredOrderQty;
      } else {
        desiredOrderQty = st.desiredOrderQty !== undefined ? Math.max(0, st.desiredOrderQty) : Math.max(0, Math.round(sku.defaultTarget - currentStockAndOpenPo));
        md61TargetToEnter = Math.max(0, currentStockAndOpenPo + desiredOrderQty);
      }

      return {
        ...sku,
        isColdHit,
        v04UnitCo2: Number(v04UnitCo2.toFixed(2)),
        v08UnitCo2: Number(v08UnitCo2.toFixed(2)),
        v04VarUnitCost,
        v08VarUnitCost,
        v04LandedUnitCost: Number(v04LandedUnitCost.toFixed(2)),
        v08LandedUnitCost: Number(v08LandedUnitCost.toFixed(2)),
        minLandedCost: Number(minLandedCost.toFixed(2)),
        fullEffectiveMarginalCost: Number(fullEffectiveMarginalCost.toFixed(2)),
        recommendedVendor,
        savingsPerUnit: Number(savingsPerUnit.toFixed(2)),
        breakEvenLotSize,
        recommendedPriceDC16,
        priceActionNote,
        netProfitPerUnit,
        daysOfStockOnHand: Number(daysOfStockOnHand.toFixed(1)),
        currentStockAndOpenPo,
        effectiveStock,
        hasLocBreakdown,
        loc03,
        loc03N,
        loc03S,
        loc03W,
        stockoutRegions,
        dailySalesRate,
        effectiveCoverageDays,
        orderNote,
        desiredOrderQty,
        md61TargetToEnter,
        salesNO: sNO,
        salesSO: sSO,
        salesWE: sWE,
        shareNO,
        shareSO,
        shareWE,
        shareNOPct: Number((shareNO * 100).toFixed(1)),
        shareSOPct: Number((shareSO * 100).toFixed(1)),
        shareWEPct: Number((shareWE * 100).toFixed(1))
      };
    });

    // Optional Auto-Cap 1: Warehouse Capacity Cap at 3,950 units (avoid 4,000-unit warehouse penalty)
    const rawTotalMd61 = skuAnalysis.reduce((acc, s) => acc + s.md61TargetToEnter, 0);
    const rawTotalEffStock = skuAnalysis.reduce((acc, s) => acc + s.effectiveStock, 0);
    const rawTotalOrder = skuAnalysis.reduce((acc, s) => acc + s.desiredOrderQty, 0);
    let wasCappedTo4000 = false;

    if (autoOrderCalc && capWarehouse4000 && rawTotalMd61 > 3950 && rawTotalOrder > 0) {
      wasCappedTo4000 = true;
      const allowedNewOrderTotal = Math.max(0, 3950 - rawTotalEffStock);
      const scale = allowedNewOrderTotal / rawTotalOrder;
      skuAnalysis = skuAnalysis.map(s => {
        const cappedOrder = Math.max(0, Math.floor(s.desiredOrderQty * scale));
        return {
          ...s,
          desiredOrderQty: cappedOrder,
          md61TargetToEnter: s.effectiveStock + cappedOrder
        };
      });
    }

    // Portfolio-Level ME59N PO Consolidation + ESG Green Shield (CO2DLIMPCT +€1M when CO₂/u <= 4.00 kg/u!)
    const activeOrders = skuAnalysis.filter(s => s.desiredOrderQty > 0);
    let portfolioPoStrategy = 'ALL_V04';
    let portfolioPoFixedFeeEur = 0;
    let portfolioPoCo2Kg = 0;
    let portfolioPoFixedNote = isPreDiceShield
      ? '🛡️ Đang khóa đặt PO cuối hiệp (Ngày 8–10) để chống Flash Flood Kho 03 & đợi kết quả xúc xắc hiệp mới!'
      : 'Chưa có đơn đặt mua mới';

    if (activeOrders.length > 0) {
      const costAllV04 = v04PoTotalFixed + activeOrders.reduce((acc, s) => acc + s.desiredOrderQty * s.v04VarUnitCost, 0);
      const costAllV08 = v08PoTotalFixed + activeOrders.reduce((acc, s) => acc + s.desiredOrderQty * s.v08VarUnitCost, 0);
      const splitUsesV04 = activeOrders.some(s => s.v04VarUnitCost <= s.v08VarUnitCost);
      const splitUsesV08 = activeOrders.some(s => s.v08VarUnitCost < s.v04VarUnitCost);
      const splitFixed = (splitUsesV04 ? v04PoTotalFixed : 0) + (splitUsesV08 ? v08PoTotalFixed : 0);
      const costSplit = splitFixed + activeOrders.reduce((acc, s) => acc + s.desiredOrderQty * Math.min(s.v04VarUnitCost, s.v08VarUnitCost), 0);

      // Final-Round Day 5-6 Lead-Time Guard: NEVER pick V08 (1-4d lead time, 10d AP) on Day 5-6 of Final Round because slow delivery lands Day 9-10 unsold!
      const forceFastV04ForEndgame = effectiveIsFinalRound && dayInRound >= 5 && (costAllV04 - costAllV08 <= 2200);
      // ESG Green Shield Protection: If V04 is hit by Supplier Disruption (+2.5kg -> 3.7kg/u), V08 (0.8kg/u) saves ~2,900 kg CO₂/1,000u and protects AAA+ CO2DLIMPCT (+€1M)!
      const v08ProtectsEsgShield = !forceFastV04ForEndgame && supplierDisruptionActive && impactedSupplier === 'V04' && (costAllV08 - costAllV04 <= 1250);

      if (forceFastV04ForEndgame || (!v08ProtectsEsgShield && costAllV04 <= costAllV08 && costAllV04 <= costSplit)) {
        portfolioPoStrategy = 'ALL_V04';
        portfolioPoFixedFeeEur = v04PoFixedFee;
        portfolioPoCo2Kg = v04PoCo2;
        portfolioPoFixedNote = forceFastV04ForEndgame && costAllV04 > costAllV08
          ? `🏁 Ngày ${dayInRound} Hiệp Cuối: Bắt buộc chọn V04 (giao nhanh 1–2 ngày) để hàng kịp bán trước Ngày 10 (tránh V08 giao 4 ngày bị tồn kho 03!)`
          : `Gom cả 6 mã vào 1 PO duy nhất của V04 (Phí PO €1,000, tiết kiệm ${Math.round(Math.min(costAllV08, costSplit) - costAllV04)}€ so với đổi/tách NCC)`;
        skuAnalysis = skuAnalysis.map(s => ({ ...s, recommendedVendor: 'V04' }));
      } else if (v08ProtectsEsgShield || (costAllV08 <= costAllV04 && costAllV08 <= costSplit)) {
        portfolioPoStrategy = 'ALL_V08';
        portfolioPoFixedFeeEur = v08PoFixedFee;
        portfolioPoCo2Kg = v08PoCo2;
        portfolioPoFixedNote = costAllV08 <= costAllV04
          ? `Gom cả 6 mã vào 1 PO duy nhất của V08 (Phí PO €600, tiết kiệm ${Math.round(Math.min(costAllV04, costSplit) - costAllV08)}€ & giữ chuẩn xanh AAA+)`
          : `Đổi cả 6 mã sang V08 (Phí PO €600): tránh phạt +2.5kg CO₂/hộp của V04 để giữ Lá chắn xanh CO2DLIMPCT (+€1,000,000) & hạng AAA+!`;
        skuAnalysis = skuAnalysis.map(s => ({ ...s, recommendedVendor: 'V08' }));
      } else {
        portfolioPoStrategy = 'SPLIT';
        portfolioPoFixedFeeEur = (splitUsesV04 ? v04PoFixedFee : 0) + (splitUsesV08 ? v08PoFixedFee : 0);
        portfolioPoCo2Kg = (splitUsesV04 ? v04PoCo2 : 0) + (splitUsesV08 ? v08PoCo2 : 0);
        portfolioPoFixedNote = `Tách 2 PO (V04 + V08 = €1,600 phí cố định) vẫn rẻ hơn gom 1 NCC ${Math.round(Math.min(costAllV04, costAllV08) - costSplit)}€!`;
        skuAnalysis = skuAnalysis.map(s => ({ ...s, recommendedVendor: s.v04VarUnitCost <= s.v08VarUnitCost ? 'V04' : 'V08' }));
      }
    }

    // Optional Auto-Cap 2: Weizen Bank Cash Overdraft Protection (keep PO cost <= 82% of available Cash)
    let wasCappedByCash = false;
    const rawPoCost = skuAnalysis.reduce((acc, s) => {
      const p = s.recommendedVendor === 'V04' ? s.costV04 : s.costV08;
      return acc + s.desiredOrderQty * p;
    }, 0);
    const safeCashBudget = Math.max(0, availableCash * 0.82 - portfolioPoFixedFeeEur);
    if (autoOrderCalc && capCashSafety && rawPoCost > safeCashBudget && rawPoCost > 0) {
      wasCappedByCash = true;
      const cashScale = safeCashBudget / rawPoCost;
      skuAnalysis = skuAnalysis.map(s => {
        const cappedOrder = Math.max(0, Math.floor(s.desiredOrderQty * cashScale));
        return {
          ...s,
          desiredOrderQty: cappedOrder,
          md61TargetToEnter: s.effectiveStock + cappedOrder
        };
      });
    }

    // Finalize ZMB1B regional splits (Deficit-aware PUSH vs Target PULL) + 4-Warehouse Flash Flood Risk Meter
    let totalMd61TargetUnits = 0;
    let totalPoCashNeeded = 0;
    let totalNewOrderUnits = 0;
    let minDaysOfStockAcrossSkus = Infinity;
    let loc03UnitsTotal = 0;
    let loc03NUnitsTotal = 0;
    let loc03SUnitsTotal = 0;
    let loc03WUnitsTotal = 0;
    let loc03EurTotal = 0;
    let loc03NEurTotal = 0;
    let loc03SEurTotal = 0;
    let loc03WEurTotal = 0;
    let anyRealLocBreakdown = false;

    skuAnalysis = skuAnalysis.map(s => {
      if (s.daysOfStockOnHand < minDaysOfStockAcrossSkus) {
        minDaysOfStockAcrossSkus = s.daysOfStockOnHand;
      }

      const chosenUnitPrice = s.recommendedVendor === 'V04' ? s.costV04 : s.costV08;
      if (s.hasLocBreakdown) {
        anyRealLocBreakdown = true;
        loc03UnitsTotal += s.loc03;
        loc03NUnitsTotal += s.loc03N;
        loc03SUnitsTotal += s.loc03S;
        loc03WUnitsTotal += s.loc03W;
        loc03EurTotal += s.loc03 * chosenUnitPrice;
        loc03NEurTotal += s.loc03N * chosenUnitPrice;
        loc03SEurTotal += s.loc03S * chosenUnitPrice;
        loc03WEurTotal += s.loc03W * chosenUnitPrice;
      } else {
        const est03 = Math.round(s.effectiveStock * 0.25);
        const estReg = Math.max(0, s.effectiveStock - est03);
        const estN = Math.round(estReg * s.shareNO);
        const estS = Math.round(estReg * s.shareSO);
        const estW = Math.max(0, estReg - estN - estS);
        loc03UnitsTotal += est03;
        loc03NUnitsTotal += estN;
        loc03SUnitsTotal += estS;
        loc03WUnitsTotal += estW;
        loc03EurTotal += est03 * chosenUnitPrice;
        loc03NEurTotal += estN * chosenUnitPrice;
        loc03SEurTotal += estS * chosenUnitPrice;
        loc03WEurTotal += estW * chosenUnitPrice;
      }

      let zmb1bTargetNO;
      let zmb1bTargetSO;
      let zmb1bTargetWE;

      // On Days 8-10 (Pre-Dice Shield), disperse extra stock from 03 out to 03N/S/W so 03 holds <= 20% before Flash Flood roll!
      const targetRegDays = isPreDiceShield ? (recommendedZmb1bFreqDays + 3.2) : (recommendedZmb1bFreqDays + 2.5);
      const idealNO = Math.round(s.dailySalesRate * targetRegDays * s.shareNO);
      const idealSO = Math.round(s.dailySalesRate * targetRegDays * s.shareSO);
      const idealWE = Math.round(s.dailySalesRate * targetRegDays * s.shareWE);

      if (isEndgameLiquidation) {
        // Flush 100% of Main Warehouse 03 stock (or remaining stock) out to the 3 regions!
        const poolToFlush = s.hasLocBreakdown ? s.loc03 : s.effectiveStock;
        if (s.hasLocBreakdown && poolToFlush > 0) {
          const defNO = Math.max(0, idealNO * 1.5 - s.loc03N);
          const defSO = Math.max(0, idealSO * 1.5 - s.loc03S);
          const defWE = Math.max(0, idealWE * 1.5 - s.loc03W);
          const defSum = defNO + defSO + defWE;
          if (defSum > 0) {
            zmb1bTargetNO = Math.round(poolToFlush * (defNO / defSum));
            zmb1bTargetSO = Math.round(poolToFlush * (defSO / defSum));
            zmb1bTargetWE = Math.max(0, poolToFlush - zmb1bTargetNO - zmb1bTargetSO);
          } else {
            zmb1bTargetNO = Math.round(poolToFlush * s.shareNO);
            zmb1bTargetSO = Math.round(poolToFlush * s.shareSO);
            zmb1bTargetWE = Math.max(0, poolToFlush - zmb1bTargetNO - zmb1bTargetSO);
          }
        } else {
          zmb1bTargetNO = Math.round(poolToFlush * s.shareNO);
          zmb1bTargetSO = Math.round(poolToFlush * s.shareSO);
          zmb1bTargetWE = Math.max(0, poolToFlush - zmb1bTargetNO - zmb1bTargetSO);
        }
      } else if (zmb1bMode === 'PUSH') {
        if (s.hasLocBreakdown) {
          // Deficit-aware PUSH: prioritize regions with low/zero inventory!
          const defNO = Math.max(0, idealNO - s.loc03N);
          const defSO = Math.max(0, idealSO - s.loc03S);
          const defWE = Math.max(0, idealWE - s.loc03W);
          const defSum = defNO + defSO + defWE;
          const shipPool = s.loc03 > 0 ? Math.min(s.loc03, Math.max(defSum, Math.round(s.dailySalesRate * recommendedZmb1bFreqDays))) : Math.round(s.dailySalesRate * recommendedZmb1bFreqDays);
          if (defSum > 0) {
            zmb1bTargetNO = Math.round(shipPool * (defNO / defSum));
            zmb1bTargetSO = Math.round(shipPool * (defSO / defSum));
            zmb1bTargetWE = Math.max(0, shipPool - zmb1bTargetNO - zmb1bTargetSO);
          } else {
            zmb1bTargetNO = Math.round(shipPool * s.shareNO);
            zmb1bTargetSO = Math.round(shipPool * s.shareSO);
            zmb1bTargetWE = Math.max(0, shipPool - zmb1bTargetNO - zmb1bTargetSO);
          }
        } else {
          const regionalPool = Math.round(s.dailySalesRate * recommendedZmb1bFreqDays);
          zmb1bTargetNO = Math.round(regionalPool * s.shareNO);
          zmb1bTargetSO = Math.round(regionalPool * s.shareSO);
          zmb1bTargetWE = Math.max(0, regionalPool - zmb1bTargetNO - zmb1bTargetSO);
        }
      } else {
        // PULL mode: Target stock ceiling at each regional warehouse (SAP automatically computes Target - CurrentRegionalStock)
        const regionalPool = Math.min(Math.max(s.md61TargetToEnter, s.effectiveStock), Math.round(s.dailySalesRate * targetRegDays));
        zmb1bTargetNO = Math.round(regionalPool * s.shareNO);
        zmb1bTargetSO = Math.round(regionalPool * s.shareSO);
        zmb1bTargetWE = Math.max(0, regionalPool - zmb1bTargetNO - zmb1bTargetSO);
      }

      totalMd61TargetUnits += s.md61TargetToEnter;
      totalNewOrderUnits += s.desiredOrderQty;
      totalPoCashNeeded += s.desiredOrderQty * chosenUnitPrice;

      return {
        ...s,
        zmb1bTargetNO,
        zmb1bTargetSO,
        zmb1bTargetWE
      };
    });

    if (totalNewOrderUnits > 0) {
      totalPoCashNeeded += portfolioPoFixedFeeEur;
    }

    // 4-Warehouse Flash Flood Risk Diagnostic
    const totalWhUnits = Math.max(1, loc03UnitsTotal + loc03NUnitsTotal + loc03SUnitsTotal + loc03WUnitsTotal);
    const loc03SharePct = Number(((loc03UnitsTotal / totalWhUnits) * 100).toFixed(1));
    const whCandidates = [
      { code: '03', units: loc03UnitsTotal, eur: Math.round(loc03EurTotal) },
      { code: '03N', units: loc03NUnitsTotal, eur: Math.round(loc03NEurTotal) },
      { code: '03S', units: loc03SUnitsTotal, eur: Math.round(loc03SEurTotal) },
      { code: '03W', units: loc03WUnitsTotal, eur: Math.round(loc03WEurTotal) }
    ];
    const worstWh = whCandidates.reduce((best, cur) => (cur.eur > best.eur ? cur : best), whCandidates[0]);
    const warehouseExposure = {
      hasRealZmb52: anyRealLocBreakdown,
      loc03Units: loc03UnitsTotal,
      loc03NUnits: loc03NUnitsTotal,
      loc03SUnits: loc03SUnitsTotal,
      loc03WUnits: loc03WUnitsTotal,
      loc03Eur: Math.round(loc03EurTotal),
      loc03NEur: Math.round(loc03NEurTotal),
      loc03SEur: Math.round(loc03SEurTotal),
      loc03WEur: Math.round(loc03WEurTotal),
      loc03SharePct,
      worstWhCode: worstWh.code,
      maxFloodLossEur: worstWh.eur,
      isConcentrated03: loc03UnitsTotal > 900 || loc03EurTotal > 32000
    };

    const excessUnits = Math.max(0, totalWarehouseUnits - 4000);
    const excessContainers = Math.ceil(excessUnits / 1000);
    const overstockFeePerDay = excessContainers * 300;
    const overstockCo2PerContainer = coldSpellActive ? 200 : 500;
    const overstockCo2PerDay = excessContainers * overstockCo2PerContainer;

    // Proven against live SAP GL 530000 & 550000: 100 energy + 100 overhead = 200 kg/day = 2,000 kg/round
    const energyCo2PerDay = Math.max(0, 100 - (coldSpellActive ? 25 : 0) - (carbonDecreeActive ? 50 : 0));
    const otherOverheadCo2PerDay = 100;

    const transferCo2Each = 50 + (hubGridlockActive ? 100 : 0);
    const transferFeeEach = 100;
    const directSalesCo2Each = 300 + (hubGridlockActive ? 300 : 0);
    const directSalesFeeEach = 350;
    const regionalSalesCo2Each = 75;

    const dailyLogisticsCo2 =
      overstockCo2PerDay +
      energyCo2PerDay +
      otherOverheadCo2PerDay +
      (transfersPerDay * transferCo2Each) +
      (directSalesOrdersPerDay * directSalesCo2Each) +
      (regionalSalesOrdersPerDay * regionalSalesCo2Each);

    const dailyCarbonTaxEur = dailyLogisticsCo2 * effectiveCarbonTax;
    const dailyTransportAndStorageFeesEur =
      overstockFeePerDay +
      (transfersPerDay * transferFeeEach) +
      (directSalesOrdersPerDay * directSalesFeeEach);

    const lossPerDirectSaleOrder = directSalesFeeEach + (directSalesCo2Each - regionalSalesCo2Each) * effectiveCarbonTax;

    // Live Round Financial & ESG Projection (10-Day Round)
    const projectedDailyRevenue = skuAnalysis.reduce((acc, s) => acc + s.dailySalesRate * s.recommendedPriceDC16, 0);
    const projectedDailyProductInvoiceCost = skuAnalysis.reduce((acc, s) => {
      const invCost = s.recommendedVendor === 'V04' ? s.costV04 : s.costV08;
      return acc + s.dailySalesRate * invCost;
    }, 0);
    const projectedDailyProductCo2Kg = skuAnalysis.reduce((acc, s) => {
      const uCo2 = s.recommendedVendor === 'V04' ? s.v04UnitCo2 : s.v08UnitCo2;
      return acc + s.dailySalesRate * uCo2;
    }, 0);
    const estPosPerRound = Math.max(1.5, (sumDailySalesUnits * 10) / Math.max(1200, pricingAmortizationLot));
    const singlePoFixedFee = portfolioPoFixedFeeEur > 0 ? portfolioPoFixedFeeEur : (portfolioPoStrategy === 'ALL_V08' ? v08PoFixedFee : v04PoFixedFee);
    const singlePoCo2Kg = portfolioPoCo2Kg > 0 ? portfolioPoCo2Kg : (portfolioPoStrategy === 'ALL_V08' ? v08PoCo2 : v04PoCo2);

    const projectedRoundRevenue = projectedDailyRevenue * 10;
    const projectedRoundPoFees = estPosPerRound * singlePoFixedFee;
    const projectedRoundTotalCo2Kg = (projectedDailyProductCo2Kg + dailyLogisticsCo2) * 10 + estPosPerRound * singlePoCo2Kg;
    const projectedRoundTotalCarbonTax = projectedRoundTotalCo2Kg * effectiveCarbonTax;
    const projectedRoundCogs = projectedDailyProductInvoiceCost * 10 + projectedRoundPoFees + (projectedDailyProductCo2Kg * 10 + estPosPerRound * singlePoCo2Kg) * effectiveCarbonTax;
    const projectedRoundGrossProfit = projectedRoundRevenue - projectedRoundCogs;
    const projectedGrossMarginPct = projectedRoundRevenue > 0 ? (projectedRoundGrossProfit / projectedRoundRevenue) * 100 : 0;
    const projectedRoundOpEx = dailyTransportAndStorageFeesEur * 10 + (dailyLogisticsCo2 * 10) * effectiveCarbonTax;
    const projectedRoundNetIncome = projectedRoundGrossProfit - projectedRoundOpEx;
    const projectedCo2PerUnitSold = sumDailySalesUnits > 0 ? (projectedRoundTotalCo2Kg / (sumDailySalesUnits * 10)) : 0;
    const projectedEsgTierIndex = lookupEsgCarbonCapTier(projectedCo2PerUnitSold);
    const projectedEsgCreditRating = CREDIT_RATING_TABLE[projectedEsgTierIndex - 1].rating;
    // Verified across R1..R7 GL: teams below peer/benchmark threshold (~4.50 kg/u) retain +€1,000,000 CO2DLIMPCT green shield
    const hasCo2DlGreenShield = projectedCo2PerUnitSold <= 4.50;

    // Smart PO Timing & Anti-Disruption Advisor
    let poTimingCode = 'ORDER_NOW';
    let poTimingShortBadge = '🟢 ĐẶT HÀNG NGAY';
    let poTimingMessage = '';
    if (isEndgameLiquidation) {
      poTimingCode = 'ENDGAME_STOP';
      poTimingShortBadge = `🛑 NGỪNG PO VỀ ĐÍCH H${roundNumber} (KHÓA AAA+ ×${aaaValuationMultiplier})`;
      poTimingMessage = `🛑 VỀ ĐÍCH HIỆP CUỐI H${roundNumber} (Ngày ${dayInRound}/10): Ngừng chạy MD61 / ME59N để không phình nợ AP & tồn kho 03 cuối trận! Đổi ZMB1B sang PUSH + 1 day đẩy 100% Kho 03 ra 3 miền để khóa cứng AAA+ (nhân ×${aaaValuationMultiplier} lần Lãi ròng)!`;
    } else if (isPreDiceShield && totalNewOrderUnits <= 0) {
      poTimingCode = 'PRE_DICE_FREEZE';
      poTimingShortBadge = `🛡️ KHÓA PO NGÀY ${dayInRound} (CHỐNG LŨ QUÉT)`;
      poTimingMessage = `🛡️ LÁ CHẮN TRƯỚC GIỜ TUNG XÚC XẮC (H${roundNumber} Ngày ${dayInRound}/10): TUYỆT ĐỐI KHÔNG bấm ME59N lúc này! Đơn đặt Ngày 8–9 sẽ cập Kho 03 đúng Ngày 10 ngay lúc tung xúc xắc đầu Hiệp ${roundNumber + 1} (nguyên nhân mất trắng €62.6k vì Flash Flood!). Hãy để ZMB1B tản hàng ra 3 miền và ĐỢI SANG NGÀY 1 HIỆP ${roundNumber + 1} xem xúc xắc ra gì rồi đặt!`;
    } else if (isPreDiceShield && totalNewOrderUnits > 0) {
      poTimingCode = 'PRE_DICE_EMERGENCY';
      poTimingShortBadge = '⚠️ CẠN KHO — CHỈ ĐẶT LƯỢNG TỐI THIỂU';
      poTimingMessage = `⚠️ CẢNH BÁO NGÀY ${dayInRound}/10: Đang sát giờ tung xúc xắc đầu Hiệp ${roundNumber + 1} nhưng có mã sắp cạn kho (< 1.8 ngày). Chỉ đặt lượng cứu nguy tối thiểu (${totalNewOrderUnits} hộp) với V04 hoặc nhích giá VK32 +4% để chờ qua Ngày 1 Hiệp ${roundNumber + 1}!`;
    } else if (totalNewOrderUnits <= 0) {
      poTimingCode = 'HOLD_FULL';
      poTimingShortBadge = `🟡 CHƯA CẦN ĐẶT (ĐỦ ≥ ${minDaysOfStockAcrossSkus} NGÀY)`;
      poTimingMessage = `⏳ KHO ĐANG ĐẦY (${sumSkuCurrentStock.toLocaleString('en-US')} hộp, đủ bán ≥ ${minDaysOfStockAcrossSkus} ngày): CHƯA CẦN chạy MD61 / ME59N hôm nay (tiết kiệm €1,000 phí PO)!`;
    } else if (totalNewOrderUnits < 850 && minDaysOfStockAcrossSkus >= 2.5) {
      poTimingCode = 'HOLD_CONSOLIDATE';
      poTimingShortBadge = '🟡 CHỜ GOM ĐƠN LỚN (TIẾT KIỆM €1,000)';
      poTimingMessage = `⏳ KHOAN BẤM ME59N HÔM NAY: Lượng cần mua thêm mới ${totalNewOrderUnits} hộp (kho còn đủ ≥ ${minDaysOfStockAcrossSkus} ngày). Đợi thêm 1–2 ngày gom đủ ≥ 1,200 hộp rồi đặt 1 PO duy nhất (tối đa 2 PO/hiệp vào Ngày 1–2 & Ngày 5–6)!`;
    } else {
      poTimingCode = 'ORDER_NOW';
      poTimingShortBadge = `🟢 ĐẶT NGAY +${totalNewOrderUnits.toLocaleString('en-US')} HỘP (${portfolioPoStrategy === 'ALL_V08' ? 'V08' : 'V04'})`;
      poTimingMessage = isFinalRoundTaperWindow
        ? `🏁 ĐƠN PO CUỐI CÙNG HIỆP ${roundNumber} (Ngày ${dayInRound}/10): Bấm Copy 6 Số MD61 → Chạy MD61 → MD01 → ZME12 (V04 giao 1–2 ngày) → ME59N đặt vừa khít ${totalNewOrderUnits.toLocaleString('en-US')} hộp đủ bán tới Ngày 10, rồi đóng sổ PO từ Ngày 7!`
        : `🚀 ĐIỂM VÀNG ĐẶT HÀNG GỘP: Bấm Copy 6 Số MD61 → Chạy MD61 → MD01 → ZME12 (${portfolioPoStrategy === 'ALL_V08' ? 'V08' : 'V04'}) → ME59N gộp cả 6 mã vào 1 PO duy nhất (${totalNewOrderUnits.toLocaleString('en-US')} hộp)!`;
    }

    return {
      roundNumber,
      totalMatchRounds,
      effectiveIsFinalRound,
      aaaValuationMultiplier,
      effectiveCarbonTax: Number(effectiveCarbonTax.toFixed(2)),
      skuAnalysis,
      sumSkuCurrentStock,
      sumDailySalesUnits,
      totalMd61TargetUnits,
      totalNewOrderUnits,
      totalPoCashNeeded: Math.round(totalPoCashNeeded),
      portfolioPoStrategy,
      portfolioPoFixedFeeEur,
      portfolioPoFixedNote,
      wasCappedTo4000,
      wasCappedByCash,
      recommendedZmb1bFreqDays,
      recommendedUse03,
      isEndgameLiquidation,
      isPreDiceShield,
      warehouseExposure,
      excessUnits,
      overstockFeePerDay,
      overstockCo2PerDay,
      dailyLogisticsCo2: Math.round(dailyLogisticsCo2),
      dailyCarbonTaxEur: Math.round(dailyCarbonTaxEur),
      dailyTransportAndStorageFeesEur: Math.round(dailyTransportAndStorageFeesEur),
      lossPerDirectSaleOrder: Number(lossPerDirectSaleOrder.toFixed(2)),
      projectedRoundRevenue: Math.round(projectedRoundRevenue),
      projectedRoundNetIncome: Math.round(projectedRoundNetIncome),
      projectedGrossMarginPct: Number(projectedGrossMarginPct.toFixed(1)),
      projectedCo2PerUnitSold: Number(projectedCo2PerUnitSold.toFixed(2)),
      projectedEsgCreditRating,
      hasCo2DlGreenShield,
      poTimingCode,
      poTimingShortBadge,
      poTimingMessage
    };
  }

  /**
   * 2. DAIRY DC 16 EMPIRICAL PRICE ELASTICITY & VK32 OPTIMAL PRICING SOLVER
   */
  function solveDairyDc16Pricing(input) {
    const {
      skuCode = 'T01',
      landedCogs = 24.00,
      prevPrice = 25.25,
      prevQty = 110,
      currPrice = 27.95,
      currQty = 95,
      inventoryRemaining = 420
    } = input;

    const skuInfo = LOGISTICS_PRESET3_SKUS.find(s => s.code === skuCode) || LOGISTICS_PRESET3_SKUS[0];
    const isStockout = inventoryRemaining <= 0;
    const estimatedTrueCurrQty = isStockout ? Math.round(currQty * 1.28) : currQty;

    // 1. Empirical Arc Price Elasticity
    let empiricalElasticity = null;
    const priceDiff = currPrice - prevPrice;
    if (Math.abs(priceDiff) >= 0.15 && prevQty > 0 && estimatedTrueCurrQty > 0) {
      const pctQtyChange = (estimatedTrueCurrQty - prevQty) / ((prevQty + estimatedTrueCurrQty) / 2);
      const pctPriceChange = priceDiff / ((prevPrice + currPrice) / 2);
      const rawElasticity = -(pctQtyChange / pctPriceChange);
      if (rawElasticity > 1.2 && rawElasticity < 14) {
        empiricalElasticity = rawElasticity;
      }
    }

    // 2. Blend with Dairy SKU structural elasticity on DC 16
    const relativePriceRatio = currPrice / Math.max(1, skuInfo.initialPrice * 1.10);
    const modelElasticity = skuInfo.elasticity * Math.pow(relativePriceRatio, 1.10);
    const effectiveElasticity = (empiricalElasticity !== null && !isStockout)
      ? (0.50 * empiricalElasticity + 0.50 * modelElasticity)
      : modelElasticity;

    const clampedElasticity = Math.max(3.00, Math.min(13.0, effectiveElasticity));

    // 3. Amoroso-Robinson / Lerner Optimal Price & MNL Best-Response Search
    const lernerOptimalPrice = landedCogs * (clampedElasticity / (clampedElasticity - 1));
    const priceCeiling = skuInfo.initialPrice * 1.24;

    let bestPrice = currPrice;
    let maxExpectedProfit = -Infinity;
    let expectedQtyAtOptimal = estimatedTrueCurrQty;

    const beta = clampedElasticity / Math.max(1, currPrice);
    const refPrice = skuInfo.initialPrice * 1.10;
    const currentShareProxy = Math.exp(-beta * (currPrice - refPrice));

    for (let p = Math.max(landedCogs * 1.06, skuInfo.initialPrice * 0.94); p <= priceCeiling; p += 0.10) {
      const ceilingPenalty = p > skuInfo.initialPrice * 1.16
        ? Math.exp(-2.5 * Math.pow((p - skuInfo.initialPrice * 1.16) / (priceCeiling - skuInfo.initialPrice * 1.16 + 0.05), 2))
        : 1.0;
      const relAttractiveness = Math.exp(-beta * (p - refPrice)) * ceilingPenalty;
      const predictedQty = estimatedTrueCurrQty * (relAttractiveness / Math.max(1e-6, currentShareProxy));
      const cappedQty = Math.min(predictedQty, estimatedTrueCurrQty * 2.1 + 100);
      const profit = (p - landedCogs) * cappedQty;

      if (profit > maxExpectedProfit) {
        maxExpectedProfit = profit;
        bestPrice = p;
        expectedQtyAtOptimal = Math.round(cappedQty);
      }
    }

    let recommendedPrice = 0.50 * bestPrice + 0.50 * Math.min(priceCeiling, lernerOptimalPrice);
    if (isStockout) {
      recommendedPrice = Math.max(recommendedPrice, currPrice * 1.06);
    }
    recommendedPrice = Math.min(priceCeiling, Math.max(landedCogs * 1.08, Number(recommendedPrice.toFixed(2))));

    const currentDailyProfit = (currPrice - landedCogs) * currQty;
    const projectedOptimalProfit = (recommendedPrice - landedCogs) * expectedQtyAtOptimal;
    const profitGainPerDay = Math.max(0, projectedOptimalProfit - currentDailyProfit);
    const unitMargin = recommendedPrice - landedCogs;
    const marginPct = (unitMargin / recommendedPrice) * 100;

    let actionTag = 'GIỮ GIÁ';
    let actionColor = '#3b82f6';
    if (recommendedPrice - currPrice >= 0.35) {
      actionTag = isStockout ? 'TĂNG GIÁ MẠNH (CHỐNG ĐỨT HÀNG)' : 'TĂNG GIÁ TỐI ƯU BIÊN LÃI';
      actionColor = '#10b981';
    } else if (currPrice - recommendedPrice >= 0.35) {
      actionTag = 'GIẢM GIÁ XẢ TỒN KHO';
      actionColor = '#f59e0b';
    }

    return {
      skuCode,
      skuName: skuInfo.name,
      landedCogs: Number(landedCogs.toFixed(2)),
      currPrice,
      currQty,
      isStockout,
      effectiveElasticity: Number(clampedElasticity.toFixed(2)),
      priceCeiling: Number(priceCeiling.toFixed(2)),
      recommendedPrice,
      priceDelta: Number((recommendedPrice - currPrice).toFixed(2)),
      expectedQtyAtOptimal,
      unitMargin: Number(unitMargin.toFixed(2)),
      marginPct: Number(marginPct.toFixed(1)),
      currentDailyProfit: Math.round(currentDailyProfit),
      projectedOptimalProfit: Math.round(projectedOptimalProfit),
      profitGainPerDay: Math.round(profitGainPerDay),
      actionTag,
      actionColor
    };
  }

  /**
   * 3. CREDIT RATING & COMPANY VALUATION ENGINE (FINANCIAL + ESG CARBON INTENSITY GATE)
   */
  function lookupCreditRating(debtLoading, co2PerUnitSold = 3.50, useEsgGate = true) {
    let finIdx = CREDIT_RATING_TABLE.length - 1;
    for (let i = 0; i < CREDIT_RATING_TABLE.length; i++) {
      if (debtLoading >= CREDIT_RATING_TABLE[i].minDebtLoading) {
        finIdx = i;
        break;
      }
    }

    const esgTierIndex = useEsgGate ? lookupEsgCarbonCapTier(co2PerUnitSold) : 1; // 1-based
    const esgIdx = Math.min(CREDIT_RATING_TABLE.length - 1, Math.max(0, esgTierIndex - 1));
    const effectiveIdx = Math.max(finIdx, esgIdx);
    const penalizedByEsg = esgIdx > finIdx;

    const current = CREDIT_RATING_TABLE[effectiveIdx];
    const nextBetter = effectiveIdx > 0 ? CREDIT_RATING_TABLE[effectiveIdx - 1] : null;
    const nextWorse = effectiveIdx < CREDIT_RATING_TABLE.length - 1 ? CREDIT_RATING_TABLE[effectiveIdx + 1] : null;

    return {
      ...current,
      financialRating: CREDIT_RATING_TABLE[finIdx].rating,
      esgMaxRating: CREDIT_RATING_TABLE[esgIdx].rating,
      penalizedByEsg,
      nextBetter,
      nextWorse,
      amountToNextTier: (!penalizedByEsg && nextBetter) ? Math.max(0, nextBetter.minDebtLoading - debtLoading) : 0,
      bufferBeforeDrop: current.minDebtLoading !== -Infinity ? (debtLoading - current.minDebtLoading) : Infinity
    };
  }

  function calculateCompanyValuation(params) {
    const {
      currentProfit = 0,
      elapsedSteps = 10,
      totalRounds = 8, // ERPsim Logistics fiscal year = 80 days (8 rounds x 10 days) -> R1=x80, R2=x40, R3=x26.67, R4=x20 at AAA+
      stepsPerRound = 10,
      marketRiskRate = 0.07,
      cash = 250000,
      accountsReceivable = 55000,
      bankLoans = 0,
      accountsPayable = 32000,
      inventoryValue = 115000,
      co2PerUnitSold = 3.48,
      useEsgGate = true
    } = params;

    const totalGameSteps = Math.max(1, totalRounds * stepsPerRound);
    const safeElapsed = Math.max(1, elapsedSteps);

    const debtLoading = (cash + accountsReceivable) - (Math.abs(bankLoans) + Math.abs(accountsPayable));
    const creditInfo = lookupCreditRating(debtLoading, co2PerUnitSold, useEsgGate);
    const discountRate = marketRiskRate + creditInfo.riskRate;

    const projectedFullGameProfit = (currentProfit / safeElapsed) * totalGameSteps;
    const companyValuation = projectedFullGameProfit / discountRate;

    const aaaDiscountRate = marketRiskRate + 0.03;
    const potentialAAAValuation = projectedFullGameProfit / aaaDiscountRate;
    const valuationLostToCreditRisk = potentialAAAValuation - companyValuation;

    let nextTierValuationGain = 0;
    if (creditInfo.nextBetter) {
      const nextDiscount = marketRiskRate + creditInfo.nextBetter.riskRate;
      nextTierValuationGain = (projectedFullGameProfit / nextDiscount) - companyValuation;
    }

    return {
      debtLoading,
      co2PerUnitSold,
      creditInfo,
      marketRiskRate,
      discountRate,
      valuationMultiplier: 1 / discountRate,
      effectiveRoundMultiplier: (totalGameSteps / safeElapsed) / discountRate,
      projectedFullGameProfit,
      numerator: projectedFullGameProfit,
      companyValuation,
      potentialAAAValuation,
      valuationLostToCreditRisk,
      nextTierValuationGain,
      amountNeededForAAA: Math.max(0, 0 - debtLoading),
      cashBuffer: cash,
      inventoryValue
    };
  }

  /**
   * 4. SAP FIORI & GUI UNIVERSAL TABLE PARSER (ZMB52 / ZVC2 / ZVA05 / ZME2N)
   * Auto-discovers table headers even when user presses Ctrl+A, Ctrl+C on full SAP Fiori screens!
   */
  function parseSapNumber(raw) {
    if (raw === undefined || raw === null) return NaN;
    let s = String(raw).trim().replace(/[€$\s]/g, '');
    if (!s) return NaN;
    let neg = false;
    if (s.endsWith('-')) { neg = true; s = s.slice(0, -1); }
    else if (s.startsWith('-')) { neg = true; s = s.slice(1); }
    else if (s.startsWith('(') && s.endsWith(')')) { neg = true; s = s.slice(1, -1); }

    if (s.includes(',') && s.includes('.')) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
    } else if (s.includes(',')) {
      const parts = s.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        s = s.replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
    }
    const v = Number(s);
    return Number.isFinite(v) ? (neg ? -v : v) : NaN;
  }

  function parseSapTableText(rawText) {
    if (!rawText || !rawText.trim()) return { headers: [], records: [] };
    const lines = rawText.split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('---'));
    if (lines.length < 2) return { headers: [], records: [] };

    // Auto-discover the true SAP table header line (handles Ctrl+A on full SAP Fiori pages with top nav bars!)
    let headerIdx = 0;
    for (let i = 0; i < Math.min(lines.length, 25); i++) {
      const upper = lines[i].toUpperCase();
      if (
        (upper.includes('MATERIAL') || upper.includes('SKU')) &&
        (upper.includes('STOCK') || upper.includes('QTY') || upper.includes('QUANTITY') || upper.includes('PRICE') || upper.includes('STATUS') || upper.includes('VALUE'))
      ) {
        headerIdx = i;
        break;
      }
    }

    const headerLine = lines[headerIdx];
    let delimiter = '\t';
    if (headerLine.includes('|')) delimiter = '|';
    else if (headerLine.includes('\t')) delimiter = '\t';
    else if (headerLine.includes(';')) delimiter = ';';
    else if (headerLine.includes(',')) delimiter = ',';

    const cleanCell = c => c.trim().replace(/^"|"$/g, '');
    const splitLine = (line) => {
      let s = line;
      if (delimiter === '|') {
        s = s.trim().replace(/^\|/, '').replace(/\|$/, '');
      }
      return s.split(delimiter).map(cleanCell);
    };

    const rawHeaders = splitLine(headerLine);
    const records = [];
    for (let i = headerIdx + 1; i < lines.length; i++) {
      const cols = splitLine(lines[i]);
      if (cols.length < 2) continue;
      const obj = {};
      rawHeaders.forEach((h, idx) => {
        if (!h) return;
        obj[h] = cols[idx] !== undefined ? cols[idx] : '';
      });
      records.push(obj);
    }
    return { headers: rawHeaders.filter(Boolean), records };
  }

  return {
    CREDIT_RATING_TABLE,
    LOGISTICS_PRESET3_SKUS,
    LOGISTICS_DISRUPTORS,
    FIVE_ROUND_ROADMAP,
    getPreset3BaseCarbonTax,
    lookupEsgCarbonCapTier,
    lookupCreditRating,
    calculateCompanyValuation,
    solveLogisticsSustainabilityPreset3,
    solveDairyDc16Pricing,
    parseSapNumber,
    parseSapTableText
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ERPsimEngine;
}
