/**
 * UI Controller for ERPsim Logistics Sustainability (Preset 3) Command Center
 * 100% Dedicated to Preset 3 Dairy (T01..T06, V04 vs V08, MD61 Target, ZMB1B, VK32 DC 16, ESG Credit Gate & 8 Disruptors)
 */

document.addEventListener('DOMContentLoaded', () => {
  const fmtEur = (n) => {
    const sign = n < 0 ? '-' : '';
    return sign + '€' + Math.round(Math.abs(n)).toLocaleString('en-US');
  };
  const fmtDec = (n, d = 2) => Number(n).toFixed(d);
  const numVal = (id, fallback = 0) => {
    const el = document.getElementById(id);
    if (!el || el.value === '') return fallback;
    const v = Number(el.value);
    return Number.isFinite(v) ? v : fallback;
  };

  // 1. TAB SWITCHING
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add('active');
    });
  });

  // =========================================================================
  // SHARED STATE FOR THE 6 DAIRY PRODUCTS (T01..T06) IN PRESET 3
  // =========================================================================
  // Winning Top-1/Top-2 Velocity (~362 units/day = ~3,620 units/round like Team B & Team L)
  const skuInventoryState = {
    T01: { dailySalesRate: 115, physicalStock: 570, openPoQty: 0, currentStockAndOpenPo: 570, desiredOrderQty: 465, salesNO: 380, salesSO: 310, salesWE: 310, hasLocBreakdown: false, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0 },
    T02: { dailySalesRate: 36,  physicalStock: 180, openPoQty: 0, currentStockAndOpenPo: 180, desiredOrderQty: 144, salesNO: 110, salesSO: 140, salesWE: 100, hasLocBreakdown: false, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0 },
    T03: { dailySalesRate: 85,  physicalStock: 420, openPoQty: 0, currentStockAndOpenPo: 420, desiredOrderQty: 345, salesNO: 250, salesSO: 290, salesWE: 220, hasLocBreakdown: false, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0 },
    T04: { dailySalesRate: 42,  physicalStock: 210, openPoQty: 0, currentStockAndOpenPo: 210, desiredOrderQty: 168, salesNO: 190, salesSO: 130, salesWE: 150, hasLocBreakdown: false, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0 },
    T05: { dailySalesRate: 48,  physicalStock: 240, openPoQty: 0, currentStockAndOpenPo: 240, desiredOrderQty: 192, salesNO: 150, salesSO: 160, salesWE: 190, hasLocBreakdown: false, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0 },
    T06: { dailySalesRate: 36,  physicalStock: 180, openPoQty: 0, currentStockAndOpenPo: 180, desiredOrderQty: 144, salesNO: 120, salesSO: 170, salesWE: 130, hasLocBreakdown: false, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0 }
  };

  let dairyPricingState = [
    { skuCode: 'T01', landedCogs: 24.30, prevPrice: 25.25, prevQty: 125, currPrice: 28.05, currQty: 115, inventoryRemaining: 570 },
    { skuCode: 'T02', landedCogs: 73.42, prevPrice: 79.78, prevQty: 40,  currPrice: 87.40, currQty: 36,  inventoryRemaining: 180 },
    { skuCode: 'T03', landedCogs: 27.20, prevPrice: 28.43, prevQty: 95,  currPrice: 31.55, currQty: 85,  inventoryRemaining: 420 },
    { skuCode: 'T04', landedCogs: 84.03, prevPrice: 90.95, prevQty: 46,  currPrice: 100.50, currQty: 42, inventoryRemaining: 210 },
    { skuCode: 'T05', landedCogs: 61.23, prevPrice: 65.87, prevQty: 53,  currPrice: 72.40, currQty: 48,  inventoryRemaining: 240 },
    { skuCode: 'T06', landedCogs: 44.50, prevPrice: 47.47, prevQty: 40,  currPrice: 52.25, currQty: 36,  inventoryRemaining: 180 }
  ];

  // =========================================================================
  // TAB 1: LOGISTICS SUSTAINABILITY (PRESET 3) & 8 DISRUPTORS SOLVER
  // =========================================================================
  let currentRoundNumber = 1;
  let lastSolvedAnalysis = [];

  const logInputs = [
    'log-base-tax', 'log-po-lot', 'log-total-stock', 'log-transfers-day',
    'log-reg-orders', 'log-dir-orders', 'log-coverage-days', 'log-auto-order', 'log-cap-4000',
    'log-cap-cash', 'log-available-cash', 'log-zmb1b-mode', 'log-day-in-round', 'log-total-rounds', 'log-is-final-round',
    'log-auto-sync-totals',
    'dis-1-cold', 'dis-1-combo', 'dis-2-carbon', 'dis-3-supplier', 'dis-3-vendor',
    'dis-4-gridlock', 'dis-5-glitch', 'dis-6-breach', 'dis-7-flood', 'dis-7-warehouse', 'dis-8-ai'
  ];

  function buildSolverParams(overrideLot) {
    const totalMatchRounds = Math.max(1, numVal('log-total-rounds', 5));
    return {
      roundNumber: currentRoundNumber,
      totalMatchRounds,
      dayInRound: Math.max(1, numVal('log-day-in-round', 4)),
      isFinalRound: document.getElementById('log-is-final-round').checked || currentRoundNumber >= totalMatchRounds,
      baseCarbonTax: numVal('log-base-tax', 0.10),
      orderLotSizePerPo: overrideLot !== undefined ? overrideLot : Math.max(50, numVal('log-po-lot', 1800)),
      totalWarehouseUnits: numVal('log-total-stock', 1800),
      coverageDays: Math.max(0, numVal('log-coverage-days', 9)),
      autoOrderCalc: document.getElementById('log-auto-order').checked,
      capWarehouse4000: document.getElementById('log-cap-4000').checked,
      availableCash: Math.max(0, numVal('log-available-cash', 250000)),
      capCashSafety: document.getElementById('log-cap-cash').checked,
      zmb1bMode: document.getElementById('log-zmb1b-mode').value || 'PULL',
      transfersPerDay: numVal('log-transfers-day', 1.5),
      regionalSalesOrdersPerDay: numVal('log-reg-orders', 8),
      directSalesOrdersPerDay: numVal('log-dir-orders', 0),
      coldSpellActive: document.getElementById('dis-1-cold').checked,
      coldSpellCombo: document.getElementById('dis-1-combo').value,
      carbonDecreeActive: document.getElementById('dis-2-carbon').checked,
      supplierDisruptionActive: document.getElementById('dis-3-supplier').checked,
      impactedSupplier: document.getElementById('dis-3-vendor').value,
      hubGridlockActive: document.getElementById('dis-4-gridlock').checked,
      flashFloodActive: document.getElementById('dis-7-flood').checked,
      flashFloodWarehouse: document.getElementById('dis-7-warehouse').value,
      skuInventoryState
    };
  }

  function updateLogisticsPreset3Module() {
    const coldActive = document.getElementById('dis-1-cold').checked;
    const carbonActive = document.getElementById('dis-2-carbon').checked;
    const supplierActive = document.getElementById('dis-3-supplier').checked;
    const gridlockActive = document.getElementById('dis-4-gridlock').checked;
    const glitchActive = document.getElementById('dis-5-glitch').checked;
    const breachActive = document.getElementById('dis-6-breach').checked;
    const floodActive = document.getElementById('dis-7-flood').checked;
    const floodWh = document.getElementById('dis-7-warehouse').value;
    const aiActive = document.getElementById('dis-8-ai').checked;
    const autoOrderCalc = document.getElementById('log-auto-order').checked;
    const availableCash = Math.max(0, numVal('log-available-cash', 250000));
    const zmb1bMode = document.getElementById('log-zmb1b-mode').value || 'PULL';
    const autoSyncTotals = document.getElementById('log-auto-sync-totals').checked;

    if (autoSyncTotals) {
      const sumStock = Object.values(skuInventoryState).reduce((acc, st) => acc + (Number(st.currentStockAndOpenPo) || 0), 0);
      document.getElementById('log-total-stock').value = sumStock;
    }

    let res = ERPsimEngine.solveLogisticsSustainabilityPreset3(buildSolverParams());

    // Sync PO lot size cleanly when order is meaningful (>= 600u); when 0 or tiny, keep realistic 1,800u batch for pricing
    if (autoSyncTotals) {
      const effectiveLot = res.totalNewOrderUnits >= 600 ? res.totalNewOrderUnits : 1800;
      if (Math.abs(numVal('log-po-lot', 1800) - res.totalNewOrderUnits) > 2) {
        document.getElementById('log-po-lot').value = res.totalNewOrderUnits > 0 ? res.totalNewOrderUnits : 1800;
      }
      res = ERPsimEngine.solveLogisticsSustainabilityPreset3(buildSolverParams(effectiveLot));
    }

    lastSolvedAnalysis = res.skuAnalysis;

    // 0. Render 5-Round Strategic Roadmap Strip & Live Round/Day Coach
    const totalMatchRounds = Math.max(1, numVal('log-total-rounds', 5));
    const dayNow = Math.max(1, numVal('log-day-in-round', 4));
    const stripEl = document.getElementById('five-round-roadmap-strip');
    if (stripEl && ERPsimEngine.FIVE_ROUND_ROADMAP) {
      stripEl.innerHTML = ERPsimEngine.FIVE_ROUND_ROADMAP.map(rm => {
        const isAct = rm.round === currentRoundNumber;
        const isThisFinal = rm.round === totalMatchRounds;
        const titleColor = isThisFinal ? '#fda4af' : (isAct ? '#34d399' : '#93c5fd');
        const tagText = isThisFinal ? `🏁 Chung Kết • ×${rm.aaaMult}` : `ZVAL ×${rm.aaaMult}`;
        return `
          <button type="button" class="round-step-card ${isAct ? 'active' : ''} ${isThisFinal ? 'is-final' : ''}" data-jump-round="${rm.round}">
            <div class="round-step-head">
              <span style="color:${titleColor};">Hiệp ${rm.round} (€${fmtDec(rm.baseTax, 2)})</span>
              <span class="badge-tcode ${isThisFinal ? 'rose' : (isAct ? 'emerald' : '')}" style="font-size:0.63rem;padding:0.05rem 0.32rem;">${tagText}</span>
            </div>
            <div class="round-step-desc">${rm.diceLabel}</div>
          </button>
        `;
      }).join('');
      stripEl.querySelectorAll('.round-step-card').forEach(card => {
        card.addEventListener('click', () => applyRoundSelection(Number(card.dataset.jumpRound) || 1));
      });
    }

    const coachEl = document.getElementById('five-round-live-coach');
    if (coachEl && ERPsimEngine.FIVE_ROUND_ROADMAP) {
      const rmInfo = ERPsimEngine.FIVE_ROUND_ROADMAP.find(r => r.round === currentRoundNumber) || ERPsimEngine.FIVE_ROUND_ROADMAP[4];
      coachEl.style.borderLeftColor = res.effectiveIsFinalRound ? '#f43f5e' : '#10b981';
      coachEl.innerHTML = `
        <strong style="color:${res.effectiveIsFinalRound ? '#fda4af' : '#34d399'};">
          🎯 Chiến thuật Hiệp ${currentRoundNumber}/${totalMatchRounds} • Ngày ${dayNow}/10 ${res.effectiveIsFinalRound ? '(HIỆP CHUNG KẾT CHỐT ĐIỂM!)' : ''} — Hệ số ZVAL tại AAA+: ×${res.aaaValuationMultiplier} lần Lãi ròng:
        </strong>
        <span style="color:#cbd5e1; margin-left:0.3rem;">${rmInfo.focus}</span>
      `;
    }

    // 1. Update HERO ACTION CARD ① (VK32)
    const heroVk32Sub = document.getElementById('hero-vk32-sub');
    if (heroVk32Sub) {
      heroVk32Sub.innerHTML = `Thuế CO₂: <strong style="color:#fbbf24;">€${fmtDec(res.effectiveCarbonTax, 2)}/kg</strong> • Biên gộp dự kiến <strong style="color:#34d399;">~${fmtDec(res.projectedGrossMarginPct, 1)}%</strong>`;
    }
    const heroVk32Preview = document.getElementById('hero-vk32-preview');
    if (heroVk32Preview) {
      heroVk32Preview.innerHTML = res.skuAnalysis.map(s => `<span style="margin-right:0.55rem;">${s.code}: <strong style="color:#6ee7b7;">€${fmtDec(s.recommendedPriceDC16, 2)}</strong></span>`).join('');
    }

    // 2. Update HERO ACTION CARD ② (ZMB1B + 4-Warehouse Anti-Flood Meter)
    const zmb1bRecEl = document.getElementById('zmb1b-live-recommendation');
    if (zmb1bRecEl) {
      zmb1bRecEl.innerHTML = `Chế độ <strong>${zmb1bMode}</strong> • Chu kỳ <strong>${res.recommendedZmb1bFreqDays} ngày</strong> • <strong style="color:#fb7185;">🚫 BỎ TÍCH SLoc 03!</strong>`;
    }
    const floodMeterEl = document.getElementById('hero-flood-meter');
    if (floodMeterEl && res.warehouseExposure) {
      const we = res.warehouseExposure;
      const warn03 = we.isConcentrated03;
      floodMeterEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; gap:0.4rem; flex-wrap:wrap;">
          <span>03: <strong style="color:${warn03 ? '#fb7185' : '#34d399'};">${we.loc03Units}u (${we.loc03SharePct}%)</strong></span>
          <span>N:<strong>${we.loc03NUnits}</strong> | S:<strong>${we.loc03SUnits}</strong> | W:<strong>${we.loc03WUnits}</strong></span>
        </div>
        <div style="font-size:0.69rem; margin-top:0.15rem; color:${warn03 ? '#fda4af' : '#94a3b8'};">
          ${warn03
            ? `🌊 Kho 03 đang giữ ~${fmtEur(we.loc03Eur)}! Hãy chạy ZMB1B tản ra 3 miền trước Ngày 10!`
            : `🛡️ Rủi ro Lũ Quét tối đa 1 kho: ~${fmtEur(we.maxFloodLossEur)} (${we.worstWhCode}) — An toàn!`}
        </div>
      `;
    }

    // 3. Update HERO ACTION CARD ③ (MD61 -> ZME12 -> ME59N)
    const heroPoBadge = document.getElementById('hero-po-badge');
    if (heroPoBadge) {
      heroPoBadge.textContent = res.poTimingShortBadge;
      if (res.poTimingCode === 'ORDER_NOW') {
        heroPoBadge.className = 'status-badge-lg go';
      } else if (res.poTimingCode === 'PRE_DICE_FREEZE' || res.poTimingCode === 'ENDGAME_STOP' || res.poTimingCode === 'PRE_DICE_EMERGENCY') {
        heroPoBadge.className = 'status-badge-lg shield';
      } else {
        heroPoBadge.className = 'status-badge-lg wait';
      }
    }
    const heroPoSub = document.getElementById('hero-po-sub');
    if (heroPoSub) {
      const nccTag = res.portfolioPoStrategy === 'ALL_V08' ? 'Gom 1 PO V08' : (res.portfolioPoStrategy === 'SPLIT' ? 'Tách V04+V08' : 'Gom 1 PO V04');
      heroPoSub.innerHTML = `
        <div>Mua thêm: <strong style="color:#93c5fd;">+${res.totalNewOrderUnits.toLocaleString('en-US')} hộp</strong> (${nccTag}) • Đích MD61: <strong>${res.totalMd61TargetUnits.toLocaleString('en-US')} / 4,000u</strong></div>
        <div style="font-size:0.69rem; color:#94a3b8; margin-top:0.12rem;">Cần chi: <strong style="color:#fde047;">${fmtEur(res.totalPoCashNeeded)}</strong> / Tiền mặt: ${fmtEur(availableCash)}</div>
      `;
    }

    // Update Top Telemetry Bar
    const topProfitEl = document.getElementById('top-round-profit');
    if (topProfitEl) {
      topProfitEl.textContent = `${fmtEur(res.projectedRoundNetIncome)} (${fmtDec(res.projectedGrossMarginPct, 1)}% GM)`;
      topProfitEl.style.color = res.projectedRoundNetIncome >= 18000 ? '#10b981' : (res.projectedRoundNetIncome >= 10000 ? '#fbbf24' : '#fb7185');
    }
    document.getElementById('top-md61-cap').textContent = `${res.totalMd61TargetUnits.toLocaleString('en-US')} / 4,000 u`;
    document.getElementById('top-md61-cap').style.color = res.totalMd61TargetUnits > 4000 ? '#fb7185' : '#60a5fa';
    document.getElementById('top-carbon-tax').textContent = `€${fmtDec(res.effectiveCarbonTax, 2)} / kg CO₂e`;

    // Update KPI Cards on Tab 1
    const projProfitEl = document.getElementById('log-proj-profit');
    if (projProfitEl) {
      projProfitEl.textContent = `${fmtEur(res.projectedRoundNetIncome)} / hiệp`;
      projProfitEl.style.color = res.projectedRoundNetIncome >= 18000 ? '#10b981' : '#fbbf24';
    }
    const projGmSubEl = document.getElementById('log-proj-gm-sub');
    if (projGmSubEl) {
      projGmSubEl.textContent = `Doanh thu ~${fmtEur(res.projectedRoundRevenue)} • Biên gộp ~${fmtDec(res.projectedGrossMarginPct, 1)}% (${res.sumDailySalesUnits * 10} hộp)`;
    }
    const esgCo2El = document.getElementById('log-esg-co2-unit');
    if (esgCo2El) {
      esgCo2El.textContent = `${fmtDec(res.projectedCo2PerUnitSold, 2)} kg / hộp`;
      esgCo2El.style.color = res.projectedCo2PerUnitSold <= 4.00 ? '#10b981' : (res.projectedCo2PerUnitSold <= 4.25 ? '#34d399' : (res.projectedCo2PerUnitSold <= 4.90 ? '#fbbf24' : '#fb7185'));
    }
    const esgSubEl = document.getElementById('log-esg-rating-sub');
    if (esgSubEl) {
      if (res.hasCo2DlGreenShield) {
        esgSubEl.innerHTML = `🛡️ Khiên xanh <code>CO2DLIMPCT = +€1,000,000</code> (<strong style="color:#34d399;">AAA+ Bất Tử</strong>)`;
      } else if (res.projectedCo2PerUnitSold <= 4.25) {
        esgSubEl.innerHTML = `Cổng ESG: <strong style="color:#34d399;">${res.projectedEsgCreditRating}</strong> (Mất khiên +€1M, cần giữ Cash+AR &ge; AP)`;
      } else {
        esgSubEl.innerHTML = `⚠️ Vượt 4.25 kg/u &rarr; Nguy cơ tụt xuống <strong style="color:#fb7185;">${res.projectedEsgCreditRating}</strong>!`;
      }
    }

    document.getElementById('log-eff-tax').textContent = `€${fmtDec(res.effectiveCarbonTax, 2)}/kg`;
    document.getElementById('log-overstock-fee').textContent = `${fmtEur(res.overstockFeePerDay)} / ngày`;
    document.getElementById('log-overstock-fee').style.color = res.overstockFeePerDay > 0 ? '#f43f5e' : '#10b981';
    document.getElementById('log-overstock-co2').textContent = `Vượt ${res.excessUnits.toLocaleString('en-US')} units (+${res.overstockCo2PerDay} kg CO₂e/ngày)`;
    document.getElementById('log-daily-total-cost').textContent = `${fmtEur(res.dailyCarbonTaxEur + res.dailyTransportAndStorageFeesEur)} / ngày`;
    document.getElementById('log-daily-co2-sub').textContent = `${res.dailyLogisticsCo2.toLocaleString('en-US')} kg CO₂/ngày`;
    document.getElementById('log-direct-loss').textContent = `-€${fmtDec(res.lossPerDirectSaleOrder, 2)}/đơn`;

    // Smart PO Timing & Pre-Dice Anti-Flood Shield Banner
    const poBanner = document.getElementById('po-timing-banner');
    if (poBanner) {
      if (res.poTimingCode === 'ENDGAME_STOP' || res.poTimingCode === 'PRE_DICE_FREEZE') {
        poBanner.className = 'alert-card danger';
      } else if (res.poTimingCode === 'HOLD_FULL' || res.poTimingCode === 'HOLD_CONSOLIDATE' || res.poTimingCode === 'PRE_DICE_EMERGENCY') {
        poBanner.className = 'alert-card warning';
      } else {
        poBanner.className = 'alert-card';
      }
      poBanner.innerHTML = `<strong>${res.poTimingMessage}</strong>`;
    }

    // Sync full effective marginal cost into Tab 2 Dairy Pricing State so Tab 1 & Tab 2 stay consistent
    res.skuAnalysis.forEach(s => {
      const pRow = dairyPricingState.find(r => r.skuCode === s.code);
      if (pRow) {
        pRow.landedCogs = s.fullEffectiveMarginalCost;
      }
    });

    // Active Disruptor Alert Banner
    const activeFlags = {
      1: coldActive,
      2: carbonActive,
      3: supplierActive,
      4: gridlockActive,
      5: glitchActive,
      6: breachActive,
      7: floodActive,
      8: aiActive
    };
    const activeAlerts = [];
    if (coldActive) activeAlerts.push(`<li><strong>[Event 1 - Cold Spell]:</strong> Đã cộng +5.0 kg CO₂/hộp vào 2 mã bị trúng, đồng thời <strong>kìm trần giá +19.5% &amp; giảm 15% lượng nhập</strong> 2 mã này để tránh hàng ứ ở Kho 03 làm nổ chỉ số <code>CO₂e/hộp</code> như Hiệp 4!</li>`);
    if (carbonActive) activeAlerts.push(`<li><strong>[Event 2 - Carbon Decree]:</strong> Thuế Carbon đã cộng +€0.20/kg (lên <strong>€${fmtDec(res.effectiveCarbonTax, 2)}/kg</strong>). Bấm <strong>📋 COPY 6 GIÁ VK32</strong> ngay và giãn <code>ZMB1B Scheduling = 3 days</code>!</li>`);
    if (supplierActive) activeAlerts.push(`<li><strong>[Event 3 - Supplier Disruption (${document.getElementById('dis-3-vendor').value})]:</strong> Đã tính lại bài toán gộp PO + bảo vệ khiên xanh <code>CO2DLIMPCT (+€1M)</code> ở cột <strong>CHỌN NCC (ZME12)</strong>!</li>`);
    if (gridlockActive) activeAlerts.push(`<li><strong>[Event 4 - Hub Gridlock]:</strong> Bán từ Kho 03 hiện phạt tới <strong>-€${fmtDec(res.lossPerDirectSaleOrder, 2)}/đơn</strong>! Đổi ngay <code>ZMB1B Scheduling = 3 days</code> và gom PO lớn!</li>`);
    if (glitchActive) activeAlerts.push(`<li><strong>[Event 5 - System Glitch]:</strong> TIẾT KIỆM €5,000–€15,000: Không mở khóa trong ZITM! Gõ T-code chuẩn <strong><code>MD07</code></strong> (Collective Access &rarr; Plant = Mã đội) để xem miễn phí cả <code>Stock</code> lẫn <code>POitem</code>!</li>`);
    if (breachActive) activeAlerts.push(`<li><strong>[Event 6 - Data Breach]:</strong> Quét OData tìm miền (NO/SO/WE) đối thủ đang hết sạch Cheese/Cream/Butter &rarr; Đẩy hàng <code>ZMB1B</code> vào đó và tăng giá <code>VK32</code> +8–10%!</li>`);
    if (floodActive) {
      const floodBtnHtml = `<button type="button" class="btn btn-outline" id="btn-apply-flood-once" style="margin-left:0.5rem;padding:0.15rem 0.45rem;font-size:0.72rem;border-color:#fb7185;color:#fb7185;">⚡ Trừ Tồn Kho Kho ${floodWh} Về 0 (1 Lần)</button>`;
      if (floodWh === '03') {
        activeAlerts.push(`<li><strong>[Event 7 - Flash Flood trúng Kho Tổng 03]:</strong> Nhờ tản hàng ra 3 miền, <code>03N / 03S / 03W</code> vẫn tiếp tục bán thu tiền! Hãy dán <code>ZMB52</code> mới (hoặc bấm ${floodBtnHtml}) rồi đặt ngay 1 PO <code>V04</code> (1–2 ngày hàng về)!</li>`);
      } else {
        activeAlerts.push(`<li><strong>[Event 7 - Flash Flood trúng Kho Vùng ${floodWh}]:</strong> Đổi tạm <code>ZMB1B</code> sang <strong>PUSH + Scheduling = 1 day</strong> trong 1 ngày để bơm hàng từ <code>03</code> cứu kho <strong>${floodWh}</strong> (sau đó trả về PULL + 2 days)! ${floodBtnHtml}</li>`);
      }
    }
    if (aiActive) activeAlerts.push(`<li><strong>[Event 8 - AI Innovation]:</strong> Đã mở khóa <code>ZRPA</code>. Tuyệt đối giữ kỷ luật <strong>Khóa PO Ngày 8–10</strong> và dùng <strong>Giá VK32 của Dashboard</strong> (~15.5% biên gộp)!</li>`);

    const alertBox = document.getElementById('active-disruptor-alerts');
    if (activeAlerts.length > 0) {
      alertBox.style.display = 'block';
      alertBox.className = 'alert-card warning';
      alertBox.innerHTML = `<strong>⚡ LỆNH PHẢN CÔNG CHO SỰ KIỆN ĐANG BẬT:</strong><ul style="margin-left:1.2rem;margin-top:0.3rem;font-size:0.8rem;">${activeAlerts.join('')}</ul>`;
      const floodOnceBtn = document.getElementById('btn-apply-flood-once');
      if (floodOnceBtn) {
        floodOnceBtn.addEventListener('click', () => {
          res.skuAnalysis.forEach(s => {
            const st = skuInventoryState[s.code];
            if (!st) return;
            if (st.hasLocBreakdown) {
              if (floodWh === '03') st.loc03 = 0;
              else if (floodWh === '03N') st.loc03N = 0;
              else if (floodWh === '03S') st.loc03S = 0;
              else if (floodWh === '03W') st.loc03W = 0;
              st.physicalStock = st.loc03 + st.loc03N + st.loc03S + st.loc03W;
              st.currentStockAndOpenPo = st.physicalStock + (st.openPoQty || 0);
            } else {
              let keepRatio = 0.72;
              if (floodWh === '03') keepRatio = 0.70;
              else if (floodWh === '03N') keepRatio = 1 - s.shareNO * 0.75;
              else if (floodWh === '03S') keepRatio = 1 - s.shareSO * 0.75;
              else if (floodWh === '03W') keepRatio = 1 - s.shareWE * 0.75;
              st.currentStockAndOpenPo = Math.round(st.currentStockAndOpenPo * keepRatio);
              st.physicalStock = st.currentStockAndOpenPo;
            }
          });
          updateLogisticsPreset3Module();
        });
      }
    } else {
      alertBox.style.display = 'none';
    }

    // Render Tab 1 Streamlined 10-Column Master Table
    const skuTbody = document.getElementById('logistics-sku-tbody');
    skuTbody.innerHTML = res.skuAnalysis.map(s => {
      const vColor = s.recommendedVendor === 'V04' ? '#10b981' : '#3b82f6';
      const orderCellHtml = autoOrderCalc
        ? `<div style="font-weight:900;color:${s.desiredOrderQty > 0 ? '#6ee7b7' : '#94a3b8'};font-size:0.96rem;">+${s.desiredOrderQty.toLocaleString('en-US')}</div>
           <div style="font-size:0.67rem;color:#94a3b8;">${s.orderNote || `Phủ ${s.effectiveCoverageDays}d`}</div>`
        : `<input type="number" class="table-input log-inv-inp" data-sku="${s.code}" data-field="desiredOrderQty" value="${s.desiredOrderQty}" step="50" style="width:72px;" />`;

      const locSubHtml = s.hasLocBreakdown
        ? `<div style="font-size:0.67rem;margin-top:0.18rem;color:#94a3b8;">
             03:<strong>${s.loc03}</strong> |
             <span style="${s.loc03N <= 0 && s.shareNO > 0.05 ? 'color:#fb7185;font-weight:800;' : ''}">N:${s.loc03N}</span> |
             <span style="${s.loc03S <= 0 && s.shareSO > 0.05 ? 'color:#fb7185;font-weight:800;' : ''}">S:${s.loc03S}</span> |
             <span style="${s.loc03W <= 0 && s.shareWE > 0.05 ? 'color:#fb7185;font-weight:800;' : ''}">W:${s.loc03W}</span>
           </div>`
        : `<div style="font-size:0.67rem;margin-top:0.15rem;color:${s.daysOfStockOnHand < 2.0 ? '#fb7185' : '#94a3b8'};">Đủ ~${s.daysOfStockOnHand} ngày</div>`;

      const stockoutAlertBadge = s.stockoutRegions.length > 0
        ? `<div style="font-size:0.67rem;color:#fb7185;font-weight:800;margin-top:0.15rem;">🔴 Đứt kho: ${s.stockoutRegions.join(', ')}!</div>`
        : '';

      return `
        <tr>
          <td>
            <strong style="font-size:0.88rem;">${s.name}</strong>
            ${s.isColdHit ? '<div><span class="badge-tcode rose">❄ Cold +5kg CO₂</span></div>' : ''}
          </td>
          <td style="font-size:0.77rem; line-height:1.38;">
            <div style="${s.recommendedVendor === 'V04' ? 'color:#34d399;font-weight:700;' : 'color:#94a3b8;'}">V04: €${fmtDec(s.v04LandedUnitCost, 2)} <span style="font-size:0.68rem;">(${fmtDec(s.v04UnitCo2, 1)}kg)</span></div>
            <div style="${s.recommendedVendor === 'V08' ? 'color:#60a5fa;font-weight:700;' : 'color:#94a3b8;'}">V08: €${fmtDec(s.v08LandedUnitCost, 2)} <span style="font-size:0.68rem;">(${fmtDec(s.v08UnitCo2, 1)}kg)</span></div>
          </td>
          <td>
            <span style="display:inline-block;padding:0.22rem 0.55rem;border-radius:5px;font-weight:800;background:${vColor}22;color:${vColor};border:1px solid ${vColor}66;">
              ${s.recommendedVendor} (-€${fmtDec(s.savingsPerUnit, 2)})
            </span>
          </td>
          <td>
            <input type="number" class="table-input log-inv-inp" data-sku="${s.code}" data-field="dailySalesRate" value="${s.dailySalesRate}" step="10" style="width:68px;" />
          </td>
          <td>
            <input type="number" class="table-input log-inv-inp" data-sku="${s.code}" data-field="currentStockAndOpenPo" value="${s.currentStockAndOpenPo}" step="25" style="width:74px;" />
            ${locSubHtml}
          </td>
          <td style="background:rgba(16,185,129,0.08);text-align:center;">
            ${orderCellHtml}
          </td>
          <td class="click-copy-cell" data-copy-val="${s.md61TargetToEnter}" data-copy-label="MD61 ${s.shortName}" title="Bấm để copy lẻ số ${s.md61TargetToEnter}" style="background:rgba(59,130,246,0.22);color:#93c5fd;font-weight:900;font-size:1rem;text-align:center;">
            ${s.md61TargetToEnter.toLocaleString('en-US')}
          </td>
          <td class="click-copy-cell" data-copy-val="${s.zmb1bTargetNO}\t${s.zmb1bTargetSO}\t${s.zmb1bTargetWE}" data-copy-label="ZMB1B ${s.shortName}" title="Bấm để copy dòng ZMB1B ${s.shortName}" style="background:rgba(245,158,11,0.1);font-size:0.8rem;color:#fde68a;">
            <strong>${s.zmb1bTargetNO}</strong> | <strong>${s.zmb1bTargetSO}</strong> | <strong>${s.zmb1bTargetWE}</strong>
            <div style="font-size:0.65rem;color:#94a3b8;">Bắc ${s.shareNOPct}% • Nam ${s.shareSOPct}% • Tây ${s.shareWEPct}%</div>
            ${stockoutAlertBadge}
          </td>
          <td class="click-copy-cell" data-copy-val="${fmtDec(s.recommendedPriceDC16, 2)}" data-copy-label="Giá VK32 ${s.shortName}" title="Bấm để copy lẻ giá ${fmtDec(s.recommendedPriceDC16, 2)}" style="background:rgba(16,185,129,0.16);color:#10b981;font-weight:900;font-size:1rem;">
            €${fmtDec(s.recommendedPriceDC16, 2)}
            <div style="font-size:0.66rem;color:#94a3b8;font-weight:600;">${s.priceActionNote}</div>
          </td>
          <td style="color:#34d399;font-weight:800;font-size:0.9rem;">+€${fmtDec(s.netProfitPerUnit, 2)}</td>
        </tr>
      `;
    }).join('');

    skuTbody.querySelectorAll('.log-inv-inp').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const code = e.target.dataset.sku;
        const field = e.target.dataset.field;
        const val = Number(e.target.value);
        if (skuInventoryState[code]) {
          skuInventoryState[code][field] = Number.isFinite(val) ? Math.max(0, val) : 0;
          if (field === 'currentStockAndOpenPo') {
            skuInventoryState[code].physicalStock = skuInventoryState[code].currentStockAndOpenPo;
            skuInventoryState[code].openPoQty = 0;
            skuInventoryState[code].hasLocBreakdown = false;
          }
          updateLogisticsPreset3Module();
        }
      });
    });

    const capSummaryEl = document.getElementById('md61-cap-summary');
    const overCap = res.totalMd61TargetUnits > 4000;
    const cashWarning = res.totalPoCashNeeded > availableCash * 0.85;
    capSummaryEl.className = overCap ? 'alert-card danger' : (cashWarning ? 'alert-card warning' : 'alert-card');
    capSummaryEl.innerHTML = `
      <div style="font-size:0.82rem; line-height:1.55;">
        <strong>📊 Kiểm Tra An Toàn Kho Bãi, Đơn Gộp PO &amp; Tiền Mặt Weizen Bank:</strong>
        Tổng đích <code>MD61</code>: <strong style="color:${overCap ? '#fb7185' : '#34d399'};">${res.totalMd61TargetUnits.toLocaleString('en-US')} / 4,000 hộp</strong>
        ${overCap ? '⚠️ Vượt trần kho!' : (res.wasCappedTo4000 ? '(✅ Đã tự khóa ≤ 3,950 hộp)' : '(✅ Không tốn phí lưu kho)')}
        &nbsp;•&nbsp; Chiến lược NCC: <strong style="color:#60a5fa;">${res.portfolioPoFixedNote}</strong>
        &nbsp;•&nbsp; Chi phí PO này: <strong style="color:${cashWarning ? '#fb7185' : '#fbbf24'};">${fmtEur(res.totalPoCashNeeded)}</strong> / Tiền mặt: <strong>${fmtEur(availableCash)}</strong>
        ${res.wasCappedByCash ? '<strong style="color:#34d399;">(🛡️ Đã co PO ≤ 82% Cash chống thấu chi!)</strong>' : ''}
      </div>
    `;

    // Render 4-Column Proactive + Reactive 8 Disruptors Matrix
    const disTbody = document.getElementById('logistics-disruptors-tbody');
    disTbody.innerHTML = ERPsimEngine.LOGISTICS_DISRUPTORS.map(d => {
      const isAct = Boolean(activeFlags[d.id]);
      return `
        <tr class="${isAct ? 'active-tier' : ''}">
          <td style="white-space:nowrap;"><strong style="color:#fbbf24;">${d.name} ${isAct ? '◀ ĐANG BẬT' : ''}</strong></td>
          <td style="font-family:var(--font-sans); font-size:0.79rem; color:#cbd5e1;">${d.summary}</td>
          <td style="font-family:var(--font-sans); font-size:0.79rem; color:#93c5fd;"><strong>🛡️ Chuẩn bị trước:</strong> ${d.preShield || ''}</td>
          <td style="font-family:var(--font-sans); font-size:0.79rem; color:#34d399;"><strong>⚡ Xử lý ngay:</strong> ${d.counterStrategy}</td>
        </tr>
      `;
    }).join('');

    // Keep Tab 2 synced
    renderDairyPricingTable();
    renderZmb1bRegionalTable(res.skuAnalysis);
  }

  logInputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', updateLogisticsPreset3Module);
      el.addEventListener('change', updateLogisticsPreset3Module);
    }
  });

  // Quick Round Selection (Rounds 1..5 + Auto Final-Round Sync)
  function applyRoundSelection(roundNum) {
    const totalMatchRounds = Math.max(1, numVal('log-total-rounds', 5));
    currentRoundNumber = Math.max(1, Number(roundNum) || 1);

    document.querySelectorAll('.round-quick-btn').forEach(b => {
      const bRound = Number(b.dataset.round) || 1;
      if (bRound === currentRoundNumber) {
        b.classList.remove('btn-outline');
        b.classList.add('btn-primary');
      } else {
        b.classList.remove('btn-primary');
        b.classList.add('btn-outline');
      }
    });

    const tax = ERPsimEngine.getPreset3BaseCarbonTax
      ? ERPsimEngine.getPreset3BaseCarbonTax(currentRoundNumber)
      : 0.10;
    document.getElementById('log-base-tax').value = fmtDec(tax, 2);

    // Automatically check/uncheck "Hiệp Cuối" when switching to/from the final tournament round (e.g. Hiệp 5 of 5!)
    const isNowFinal = currentRoundNumber >= totalMatchRounds;
    document.getElementById('log-is-final-round').checked = isNowFinal;

    const dayInRound = Math.max(1, numVal('log-day-in-round', 4));
    if (isNowFinal && dayInRound >= 7) {
      document.getElementById('log-zmb1b-mode').value = 'PUSH';
    } else if (!isNowFinal && document.getElementById('log-zmb1b-mode').value === 'PUSH') {
      document.getElementById('log-zmb1b-mode').value = 'PULL';
    }

    const elapsedEl = document.getElementById('val-elapsed');
    if (elapsedEl) {
      elapsedEl.value = (currentRoundNumber - 1) * 10 + dayInRound;
      updateValuationModule();
    }
    updateLogisticsPreset3Module();
  }

  document.querySelectorAll('.round-quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyRoundSelection(Number(btn.dataset.round) || 1);
    });
  });

  const totalRoundsSelect = document.getElementById('log-total-rounds');
  if (totalRoundsSelect) {
    totalRoundsSelect.addEventListener('change', () => {
      const totalMatchRounds = Math.max(1, numVal('log-total-rounds', 5));
      document.getElementById('log-is-final-round').checked = (currentRoundNumber >= totalMatchRounds);
      updateLogisticsPreset3Module();
    });
  }

  document.getElementById('log-day-in-round').addEventListener('change', () => {
    const dayInRound = Math.max(1, numVal('log-day-in-round', 4));
    const elapsedEl = document.getElementById('val-elapsed');
    if (elapsedEl) {
      elapsedEl.value = (currentRoundNumber - 1) * 10 + dayInRound;
      updateValuationModule();
    }
    updateLogisticsPreset3Module();
  });

  document.getElementById('log-available-cash').addEventListener('input', () => {
    const cashVal = numVal('log-available-cash', 250000);
    const valCashEl = document.getElementById('val-cash');
    if (valCashEl) {
      valCashEl.value = cashVal;
      updateValuationModule();
    }
  });

  function showCopyToast(msg, targetId = 'copy-toast-msg') {
    const el = document.getElementById(targetId);
    if (!el) return;
    el.textContent = msg;
    setTimeout(() => { el.textContent = ''; }, 4000);
  }

  function legacyExecCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function flashButtonCopied(btnEl) {
    if (!btnEl) return;
    if (!btnEl.dataset.origHtml) {
      btnEl.dataset.origHtml = btnEl.innerHTML;
    }
    btnEl.innerHTML = '✅ ĐÃ COPY!';
    btnEl.style.background = 'rgba(16, 185, 129, 0.28)';
    btnEl.style.color = '#ffffff';
    setTimeout(() => {
      if (btnEl.dataset.origHtml) btnEl.innerHTML = btnEl.dataset.origHtml;
      btnEl.style.background = '';
      btnEl.style.color = '';
    }, 1800);
  }

  function openCopiedBufferDrawer(title, rawText, chipItems) {
    const drawer = document.getElementById('copied-buffer-drawer');
    const titleEl = document.getElementById('copied-buffer-title');
    const chipsWrap = document.getElementById('copied-chips-wrap');
    const rawBox = document.getElementById('copied-raw-box');
    if (!drawer || !rawBox || !chipsWrap) return;

    drawer.style.display = 'block';
    if (titleEl) titleEl.textContent = `${title} (Đã copy toàn bộ — hoặc bấm từng ô bên dưới để copy lẻ từng dòng vào SAP):`;
    rawBox.value = rawText;

    if (Array.isArray(chipItems) && chipItems.length > 0) {
      chipsWrap.innerHTML = chipItems.map(c => `
        <button type="button" class="copy-chip" data-chip-val="${c.val}">
          <span style="color:#94a3b8;">${c.label}:</span> <strong style="color:#34d399;">${c.display || c.val}</strong>
        </button>
      `).join('');
      chipsWrap.querySelectorAll('.copy-chip').forEach(ch => {
        ch.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const v = ch.dataset.chipVal;
          copyTextRobust(v, `✅ Đã copy lẻ: ${v}`, 'copy-toast-msg', ch, null);
        });
      });
    }
  }

  function copyTextRobust(text, successMsg, targetId = 'copy-toast-msg', btnEl = null, drawerData = null) {
    if (!text) {
      showCopyToast('⚠️ Chưa có dữ liệu để copy!', targetId);
      return;
    }
    // 1. Run synchronous execCommand FIRST while user click gesture is 100% active!
    const syncOk = legacyExecCopy(text);

    // 2. Also write via modern Clipboard API if available
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).catch(() => {});
    }

    flashButtonCopied(btnEl);
    showCopyToast(successMsg, targetId);

    if (drawerData) {
      openCopiedBufferDrawer(drawerData.title, text, drawerData.chips);
    }

    if (!syncOk && !(navigator.clipboard && window.isSecureContext)) {
      const rawBox = document.getElementById('copied-raw-box');
      if (rawBox) {
        rawBox.focus();
        rawBox.select();
      }
    }
  }

  const closeCopiedBtn = document.getElementById('btn-close-copied-drawer');
  if (closeCopiedBtn) {
    closeCopiedBtn.addEventListener('click', () => {
      const dr = document.getElementById('copied-buffer-drawer');
      if (dr) dr.style.display = 'none';
    });
  }

  // Click-to-copy on any calculated table cell (ignores if user dragged to highlight text)
  document.getElementById('logistics-sku-tbody').addEventListener('click', (e) => {
    if (window.getSelection && window.getSelection().toString().trim().length > 0) return;
    const cell = e.target.closest('.click-copy-cell');
    if (!cell || !cell.dataset.copyVal) return;
    copyTextRobust(cell.dataset.copyVal, `✅ Đã copy ${cell.dataset.copyLabel}: ${cell.dataset.copyVal}`);
  });

  document.getElementById('btn-copy-md61').addEventListener('click', (e) => {
    e.stopPropagation();
    const text = lastSolvedAnalysis.map(s => s.md61TargetToEnter).join('\n');
    const chips = lastSolvedAnalysis.map(s => ({ label: `${s.code} ${s.shortName}`, val: String(s.md61TargetToEnter) }));
    copyTextRobust(text, '✅ Đã copy 6 số MD61!', 'copy-toast-msg', e.currentTarget, {
      title: '✅ ĐÃ COPY 6 SỐ MD61',
      chips
    });
  });

  document.getElementById('btn-copy-vk32').addEventListener('click', (e) => {
    e.stopPropagation();
    const text = lastSolvedAnalysis.map(s => fmtDec(s.recommendedPriceDC16, 2)).join('\n');
    const chips = lastSolvedAnalysis.map(s => ({ label: `${s.code} ${s.shortName}`, val: fmtDec(s.recommendedPriceDC16, 2) }));
    copyTextRobust(text, '✅ Đã copy 6 giá VK32!', 'copy-toast-msg', e.currentTarget, {
      title: '✅ ĐÃ COPY 6 GIÁ TỐI ƯU VK32 (DC 16)',
      chips
    });
  });

  document.getElementById('btn-copy-zmb1b').addEventListener('click', (e) => {
    e.stopPropagation();
    const text = lastSolvedAnalysis.map(s => `${s.zmb1bTargetNO}\t${s.zmb1bTargetSO}\t${s.zmb1bTargetWE}`).join('\n');
    const chips = lastSolvedAnalysis.map(s => ({
      label: `${s.code} ${s.shortName}`,
      val: `${s.zmb1bTargetNO}\t${s.zmb1bTargetSO}\t${s.zmb1bTargetWE}`,
      display: `${s.zmb1bTargetNO} | ${s.zmb1bTargetSO} | ${s.zmb1bTargetWE}`
    }));
    copyTextRobust(text, '✅ Đã copy bảng 6×3 ZMB1B!', 'copy-toast-msg', e.currentTarget, {
      title: '✅ ĐÃ COPY MA TRẬN 6×3 ZMB1B (NORTH | SOUTH | WEST)',
      chips
    });
  });

  document.getElementById('btn-toggle-quick-paste').addEventListener('click', () => {
    const drawer = document.getElementById('tab1-quick-paste-drawer');
    if (drawer) {
      const opening = drawer.style.display === 'none';
      drawer.style.display = opening ? 'block' : 'none';
      if (opening) {
        const ta = document.getElementById('tab1-raw-paste');
        if (ta) setTimeout(() => ta.focus(), 30);
      }
    }
  });

  // 4 Tactical Presets on Tab 1
  const btnR1D1 = document.getElementById('btn-md61-preset-r1d1');
  if (btnR1D1) {
    btnR1D1.addEventListener('click', () => {
      document.getElementById('log-day-in-round').value = '1';
      document.getElementById('log-zmb1b-mode').value = 'PULL';
      document.getElementById('log-is-final-round').checked = false;
      document.getElementById('log-auto-order').checked = true;
      document.getElementById('log-cap-4000').checked = true;
      document.getElementById('log-cap-cash').checked = true;
      document.getElementById('log-coverage-days').value = 8;
      document.getElementById('log-available-cash').value = 372646;
      ERPsimEngine.LOGISTICS_PRESET3_SKUS.forEach(sku => {
        const st = skuInventoryState[sku.code];
        st.dailySalesRate = sku.defaultDailyRate;
        st.physicalStock = sku.initialStock;
        st.openPoQty = 0;
        st.currentStockAndOpenPo = sku.initialStock;
        st.hasLocBreakdown = true;
        st.loc03 = sku.initialStock;
        st.loc03N = 0;
        st.loc03S = 0;
        st.loc03W = 0;
        st.salesNO = 100;
        st.salesSO = 100;
        st.salesWE = 100;
      });
      applyRoundSelection(1);
    });
  }

  document.getElementById('btn-md61-preset-start').addEventListener('click', () => {
    document.getElementById('log-is-final-round').checked = false;
    document.getElementById('log-auto-order').checked = true;
    document.getElementById('log-cap-4000').checked = true;
    document.getElementById('log-cap-cash').checked = true;
    document.getElementById('log-coverage-days').value = 8;
    ERPsimEngine.LOGISTICS_PRESET3_SKUS.forEach(sku => {
      skuInventoryState[sku.code].dailySalesRate = sku.defaultDailyRate;
    });
    updateLogisticsPreset3Module();
  });

  const btnTop1 = document.getElementById('btn-md61-preset-top1');
  if (btnTop1) {
    btnTop1.addEventListener('click', () => {
      document.getElementById('log-is-final-round').checked = false;
      document.getElementById('log-auto-order').checked = true;
      document.getElementById('log-cap-4000').checked = true;
      document.getElementById('log-cap-cash').checked = true;
      document.getElementById('log-coverage-days').value = 9.5;
      ERPsimEngine.LOGISTICS_PRESET3_SKUS.forEach(sku => {
        skuInventoryState[sku.code].dailySalesRate = sku.fastDailyRate;
      });
      updateLogisticsPreset3Module();
    });
  }

  document.getElementById('btn-md61-preset-endgame').addEventListener('click', () => {
    const totalMatchRounds = Math.max(1, numVal('log-total-rounds', 5));
    document.getElementById('log-day-in-round').value = '7';
    document.getElementById('log-auto-order').checked = true;
    document.getElementById('log-zmb1b-mode').value = 'PUSH';
    applyRoundSelection(Math.min(5, totalMatchRounds));
    document.getElementById('log-is-final-round').checked = true;
    updateLogisticsPreset3Module();
  });

  // =========================================================================
  // TAB 2: DAIRY DC 16 ELASTICITY & ZMB1B REGIONAL ALLOCATION
  // =========================================================================
  let lastTab2SolvedPrices = [];

  function renderDairyPricingTable() {
    const tbody = document.getElementById('pricing-solver-tbody');
    if (!tbody) return;

    let totalCurrProfit = 0;
    let totalOptProfit = 0;
    let stockoutCount = 0;
    lastTab2SolvedPrices = [];

    tbody.innerHTML = dairyPricingState.map((row, idx) => {
      const solved = ERPsimEngine.solveDairyDc16Pricing(row);
      lastTab2SolvedPrices.push(solved.recommendedPrice);
      totalCurrProfit += solved.currentDailyProfit;
      totalOptProfit += solved.projectedOptimalProfit;
      if (solved.isStockout) stockoutCount++;

      const deltaSign = solved.priceDelta > 0 ? '+' : '';
      const deltaColor = solved.priceDelta > 0.25 ? '#34d399' : (solved.priceDelta < -0.25 ? '#fbbf24' : '#94a3b8');

      return `
        <tr>
          <td><strong>${solved.skuName}</strong></td>
          <td><input type="number" class="table-input dp-inp" data-idx="${idx}" data-field="landedCogs" value="${fmtDec(row.landedCogs, 2)}" step="0.25" /></td>
          <td><input type="number" class="table-input dp-inp" data-idx="${idx}" data-field="prevPrice" value="${fmtDec(row.prevPrice, 2)}" step="0.25" /></td>
          <td><input type="number" class="table-input dp-inp" data-idx="${idx}" data-field="prevQty" value="${row.prevQty}" step="10" /></td>
          <td><input type="number" class="table-input dp-inp" data-idx="${idx}" data-field="currPrice" value="${fmtDec(row.currPrice, 2)}" step="0.25" /></td>
          <td><input type="number" class="table-input dp-inp" data-idx="${idx}" data-field="currQty" value="${row.currQty}" step="10" /></td>
          <td><input type="number" class="table-input dp-inp" data-idx="${idx}" data-field="inventoryRemaining" value="${row.inventoryRemaining}" step="50" style="${solved.isStockout ? 'border-color:#f43f5e;color:#fb7185;' : ''}" /></td>
          <td style="color:#60a5fa; font-weight:700;">${fmtDec(solved.effectiveElasticity, 2)}</td>
          <td style="color:#94a3b8;">€${fmtDec(solved.priceCeiling, 2)}</td>
          <td style="background:rgba(16,185,129,0.14); font-weight:800; color:#10b981; font-size:0.95rem;">
            €${fmtDec(solved.recommendedPrice, 2)}
            <span style="font-size:0.72rem; color:${deltaColor};">(${deltaSign}${fmtDec(solved.priceDelta, 2)})</span>
          </td>
          <td>${fmtDec(solved.marginPct, 1)}%</td>
          <td style="color:#34d399; font-weight:700;">+${fmtEur(solved.profitGainPerDay)}</td>
          <td>
            <span style="display:inline-block; padding:0.18rem 0.45rem; border-radius:4px; font-size:0.7rem; font-weight:700; background:${solved.actionColor}22; color:${solved.actionColor}; border:1px solid ${solved.actionColor}55;">
              ${solved.actionTag}
            </span>
          </td>
        </tr>
      `;
    }).join('');

    document.getElementById('price-curr-profit').textContent = fmtEur(totalCurrProfit);
    document.getElementById('price-opt-profit').textContent = fmtEur(totalOptProfit);
    document.getElementById('price-profit-gain').textContent = `+${fmtEur(Math.max(0, totalOptProfit - totalCurrProfit))} / ngày nếu cập nhật VK32 (DC 16)`;
    document.getElementById('price-stockout-count').textContent = `${stockoutCount} mã`;

    tbody.querySelectorAll('.dp-inp').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const idx = Number(e.target.dataset.idx);
        const field = e.target.dataset.field;
        const val = Number(e.target.value);
        dairyPricingState[idx][field] = Number.isFinite(val) ? Math.max(0, val) : 0;
        renderDairyPricingTable();
      });
    });
  }

  document.getElementById('btn-apply-optimal-prices').addEventListener('click', () => {
    dairyPricingState = dairyPricingState.map(row => {
      const solved = ERPsimEngine.solveDairyDc16Pricing(row);
      return {
        ...row,
        prevPrice: row.currPrice,
        prevQty: row.currQty,
        currPrice: solved.recommendedPrice,
        currQty: solved.expectedQtyAtOptimal
      };
    });
    renderDairyPricingTable();
  });

  const btnCopyTab2Vk32 = document.getElementById('btn-copy-tab2-vk32');
  if (btnCopyTab2Vk32) {
    btnCopyTab2Vk32.addEventListener('click', () => {
      const text = lastTab2SolvedPrices.map(p => fmtDec(p, 2)).join('\n');
      copyTextRobust(text, '✅ Đã copy 6 giá P* VK32!', 'tab2-copy-toast');
    });
  }

  const btnCopyTab2Zmb1b = document.getElementById('btn-copy-tab2-zmb1b');
  if (btnCopyTab2Zmb1b) {
    btnCopyTab2Zmb1b.addEventListener('click', () => {
      const text = lastSolvedAnalysis.map(s => `${s.zmb1bTargetNO}\t${s.zmb1bTargetSO}\t${s.zmb1bTargetWE}`).join('\n');
      copyTextRobust(text, '✅ Đã copy đúng 6×3 số ZMB1B!', 'tab2-copy-toast');
    });
  }

  function renderZmb1bRegionalTable(skuAnalysis) {
    const tbody = document.getElementById('zmb1b-regional-tbody');
    if (!tbody) return;

    tbody.innerHTML = skuAnalysis.map(s => `
      <tr>
        <td><strong>${s.name}</strong></td>
        <td><input type="number" class="table-input zva-inp" data-sku="${s.code}" data-field="salesNO" value="${s.salesNO}" step="20" /></td>
        <td><input type="number" class="table-input zva-inp" data-sku="${s.code}" data-field="salesSO" value="${s.salesSO}" step="20" /></td>
        <td><input type="number" class="table-input zva-inp" data-sku="${s.code}" data-field="salesWE" value="${s.salesWE}" step="20" /></td>
        <td><span class="badge-tcode">${s.shareNOPct}%</span> : <span class="badge-tcode">${s.shareSOPct}%</span> : <span class="badge-tcode">${s.shareWEPct}%</span></td>
        <td style="font-weight:700;">${s.md61TargetToEnter} units</td>
        <td style="background:rgba(16,185,129,0.14);color:#34d399;font-weight:800;font-size:0.95rem;">${s.zmb1bTargetNO}</td>
        <td style="background:rgba(59,130,246,0.14);color:#60a5fa;font-weight:800;font-size:0.95rem;">${s.zmb1bTargetSO}</td>
        <td style="background:rgba(245,158,11,0.14);color:#fbbf24;font-weight:800;font-size:0.95rem;">${s.zmb1bTargetWE}</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.zva-inp').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const code = e.target.dataset.sku;
        const field = e.target.dataset.field;
        const val = Number(e.target.value);
        if (skuInventoryState[code]) {
          skuInventoryState[code][field] = Number.isFinite(val) ? Math.max(0, val) : 0;
          updateLogisticsPreset3Module();
        }
      });
    });
  }

  // =========================================================================
  // TAB 3: COMPANY VALUATION (ZVAL) & WEIZEN BANK + ESG CREDIT GATE
  // =========================================================================
  const valInputs = [
    'val-profit', 'val-elapsed', 'val-rounds', 'val-steps-round', 'val-co2-unit', 'val-use-esg',
    'val-mkt-risk', 'val-cash', 'val-ar', 'val-loans', 'val-ap', 'val-inventory'
  ];

  function updateValuationModule() {
    const useEsgEl = document.getElementById('val-use-esg');
    const params = {
      currentProfit: numVal('val-profit', 0),
      elapsedSteps: Math.max(1, numVal('val-elapsed', 20)),
      totalRounds: Math.max(1, numVal('val-rounds', 8)),
      stepsPerRound: Math.max(1, numVal('val-steps-round', 10)),
      co2PerUnitSold: Math.max(0, numVal('val-co2-unit', 3.48)),
      useEsgGate: useEsgEl ? useEsgEl.checked : true,
      marketRiskRate: numVal('val-mkt-risk', 7) / 100,
      cash: numVal('val-cash', 0),
      accountsReceivable: numVal('val-ar', 0),
      bankLoans: numVal('val-loans', 0),
      accountsPayable: numVal('val-ap', 0),
      inventoryValue: numVal('val-inventory', 0)
    };

    const res = ERPsimEngine.calculateCompanyValuation(params);

    document.getElementById('top-valuation').textContent = fmtEur(res.companyValuation);
    document.getElementById('top-credit').textContent = `${res.creditInfo.rating} (${fmtDec(res.creditInfo.interestRate * 100, 2)}%)`;
    document.getElementById('top-credit').style.color = res.creditInfo.color;

    document.getElementById('res-company-valuation').textContent = fmtEur(res.companyValuation);
    document.getElementById('res-val-multiplier').textContent = `Hệ số nhân hiện tại: ×${fmtDec(res.effectiveRoundMultiplier, 2)} lần Lãi ròng lũy kế`;
    document.getElementById('res-credit-rating').textContent = `${res.creditInfo.rating} (Lãi vay ${fmtDec(res.creditInfo.interestRate * 100, 2)}%)`;
    document.getElementById('res-credit-rating').style.color = res.creditInfo.color;
    document.getElementById('res-discount-rate').textContent = `Tổng mẫu số chiết khấu: ${fmtDec(res.discountRate * 100, 2)}%`;
    document.getElementById('res-debt-loading').textContent = fmtEur(res.debtLoading);
    document.getElementById('res-debt-loading').style.color = res.debtLoading >= 0 ? '#10b981' : '#f59e0b';
    document.getElementById('res-aaa-valuation').textContent = fmtEur(res.potentialAAAValuation);
    document.getElementById('res-lost-valuation').textContent = Math.abs(res.valuationLostToCreditRisk) > 1
      ? `Mất ${fmtEur(Math.abs(res.valuationLostToCreditRisk))} do chưa đạt AAA+`
      : 'Đang đạt đỉnh tín dụng AAA+ tối đa!';

    const advBox = document.getElementById('valuation-advisor-box');
    if (params.cash <= 20000) {
      advBox.className = 'alert-card danger';
      advBox.innerHTML = `
        <strong>🚨 CẢNH BÁO ĐỎ WEIZEN BANK:</strong> Số dư Tiền mặt (<code>113300 Bank Cash</code>) đang ở mức nguy hiểm (<strong>${fmtEur(params.cash)}</strong>)!
        Nếu tiền mặt âm (&lt; €0), Weizen Bank sẽ tự động cho vay thấu chi và hạ bậc Credit Rating. Tạm hoãn chạy <code>ME59N</code> 1–2 ngày để thu tiền khách hàng!
      `;
    } else if (res.creditInfo.penalizedByEsg) {
      advBox.className = 'alert-card warning';
      advBox.innerHTML = `
        <strong>⚠️ BỊ HẠ HẠNG TÍN DỤNG DO PHÁT THẢI CARBON CAO (ESG Gate — giống Team A ở R2!):</strong>
        <ul style="margin-left: 1.2rem; margin-top: 0.35rem; font-size: 0.83rem;">
          <li>Tài chính của bạn đủ chuẩn <strong>${res.creditInfo.financialRating}</strong> (Debt Loading = <strong>${fmtEur(res.debtLoading)}</strong>), NHƯNG chỉ số <code>CO₂e per Unit Sold = ${fmtDec(params.co2PerUnitSold, 2)} kg/hộp</code> (&gt; 4.25 kg/u) đang kéo hạng tín dụng xuống <strong>${res.creditInfo.rating}</strong> (mất trắng <strong style="color:#fb7185;">${fmtEur(Math.abs(res.valuationLostToCreditRisk))}</strong> Valuation)!</li>
          <li><strong>Cách kéo ngay về AAA+ (&le; 4.25 kg/hộp):</strong> Tắt sạch <code>Sales from SLoc 03</code>, gộp đơn PO lớn từ <code>V04/V08</code> và đẩy mạnh sản lượng bán để pha loãng lượng CO₂ cố định (2,000 kg/hiệp)!</li>
        </ul>
      `;
    } else if (res.creditInfo.rating === 'AAA+') {
      advBox.className = 'alert-card';
      advBox.innerHTML = `
        <strong>✅ Đỉnh Cao Kép Tài Chính + Xanh ESG (AAA+ • Lãi suất 6.00%):</strong> Debt Loading dương (<strong>${fmtEur(res.debtLoading)}</strong>) VÀ <code>CO₂e/hộp = ${fmtDec(params.co2PerUnitSold, 2)} kg</code> (&le; 4.25 kg/u)!
        Mẫu số chiết khấu đang ở đáy <strong>10.00%</strong> (nhân <strong>×${fmtDec(res.effectiveRoundMultiplier, 2)}</strong> lần Lãi ròng!). Ở Ngày 8–10 Hiệp Cuối, nhớ ngừng chạy <code>ME59N</code> và không bao giờ hạ giá dưới giá vốn!
      `;
    } else {
      const next = res.creditInfo.nextBetter;
      advBox.className = 'alert-card warning';
      advBox.innerHTML = `
        <strong>⚠️ Cảnh Báo Đòn Bẩy Nợ Ngắn Hạn (AP / Loans):</strong>
        <ul style="margin-left: 1.2rem; margin-top: 0.35rem; font-size: 0.83rem;">
          <li>Chỉ cần thu thêm tiền bán hàng (hoặc giảm Phải trả NCC <code>160000 AP</code>) <strong>${fmtEur(res.creditInfo.amountToNextTier)}</strong>, bạn sẽ nhảy lên hạng <strong>${next.rating}</strong> và tăng Định giá thêm <strong style="color:#34d399;">+${fmtEur(res.nextTierValuationGain)}</strong>!</li>
          <li>Ở Ngày 8–10 của Hiệp Cuối, hãy <strong>ngừng chạy <code>ME59N</code></strong> để đẩy Debt Loading về <strong>&ge; €0 (AAA+)</strong>!</li>
        </ul>
      `;
    }

    const tbody = document.getElementById('credit-tier-tbody');
    tbody.innerHTML = ERPsimEngine.CREDIT_RATING_TABLE.map(tier => {
      const isCurrent = tier.rating === res.creditInfo.rating;
      const totDisc = params.marketRiskRate + tier.riskRate;
      const mult = 1 / totDisc;
      const valAtTier = res.numerator / totDisc;
      const minStr = tier.minDebtLoading === -Infinity ? '< -€950,000' : `≥ ${fmtEur(tier.minDebtLoading)}`;
      return `
        <tr class="${isCurrent ? 'active-tier' : ''}">
          <td>#${tier.tierIndex}</td>
          <td>${minStr}</td>
          <td style="color:${tier.color}; font-weight:700;">${tier.rating} (${fmtDec(tier.interestRate * 100, 2)}%) ${isCurrent ? '◀ HIỆN TẠI' : ''}</td>
          <td>+${fmtDec(tier.riskRate * 100, 2)}%</td>
          <td>${fmtDec(totDisc * 100, 2)}%</td>
          <td>×${fmtDec(mult, 2)}</td>
          <td>${fmtEur(valAtTier)}</td>
        </tr>
      `;
    }).join('');
  }

  valInputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', updateValuationModule);
      el.addEventListener('change', updateValuationModule);
    }
  });

  const btnTeamER5 = document.getElementById('btn-load-team-e-r5');
  if (btnTeamER5) {
    btnTeamER5.addEventListener('click', () => {
      document.getElementById('val-profit').value = 92500;
      document.getElementById('val-elapsed').value = 50;
      document.getElementById('val-rounds').value = 8;
      document.getElementById('val-co2-unit').value = 3.85;
      document.getElementById('val-use-esg').checked = true;
      document.getElementById('val-cash').value = 285000;
      document.getElementById('val-ar').value = 68000;
      document.getElementById('val-loans').value = 0;
      document.getElementById('val-ap').value = 0;
      document.getElementById('val-inventory').value = 55000;
      updateValuationModule();
    });
  }

  const btnTeamER2 = document.getElementById('btn-load-team-e-r2');
  if (btnTeamER2) {
    btnTeamER2.addEventListener('click', () => {
      document.getElementById('val-profit').value = 21314.85;
      document.getElementById('val-elapsed').value = 20;
      document.getElementById('val-co2-unit').value = 3.48;
      document.getElementById('val-use-esg').checked = true;
      document.getElementById('val-cash').value = 310000;
      document.getElementById('val-ar').value = 46000;
      document.getElementById('val-loans').value = 0;
      document.getElementById('val-ap').value = 0;
      document.getElementById('val-inventory').value = 95000;
      updateValuationModule();
    });
  }

  document.getElementById('btn-load-start-demo').addEventListener('click', () => {
    document.getElementById('val-profit').value = 21893.68;
    document.getElementById('val-elapsed').value = 10;
    document.getElementById('val-co2-unit').value = 3.39;
    document.getElementById('val-use-esg').checked = true;
    document.getElementById('val-cash').value = 225000;
    document.getElementById('val-ar').value = 65000;
    document.getElementById('val-loans').value = 0;
    document.getElementById('val-ap').value = 32000;
    document.getElementById('val-inventory').value = 115000;
    updateValuationModule();
  });

  document.getElementById('btn-load-endgame-demo').addEventListener('click', () => {
    document.getElementById('val-profit').value = 26285.56;
    document.getElementById('val-elapsed').value = 20;
    document.getElementById('val-co2-unit').value = 5.39;
    document.getElementById('val-use-esg').checked = true;
    document.getElementById('val-cash').value = 185000;
    document.getElementById('val-ar').value = 42000;
    document.getElementById('val-loans').value = 0;
    document.getElementById('val-ap').value = 35000;
    document.getElementById('val-inventory').value = 120000;
    updateValuationModule();
  });

  // =========================================================================
  // UNIVERSAL SAP FIORI REPORT PARSER (ZMB52 / ZVC2 / ZVA05 / ZME2N)
  // Handles grouped blank cells (Round, Day, Location, Area, Status) cleanly!
  // =========================================================================
  const SAMPLE_SAP_PASTE = [
    'Round\tDay\tArea\tLocation\tD. Channel\tMaterial\tDescription\tNet Price\tQuantity\tNet Value\tCost',
    '01\t04\tNO\t03N\t16\tEE-T01\tMilk\t28.10\t55\t1,545.50\t1,262.25',
    '\t\tSO\t03S\t16\tEE-T01\tMilk\t28.10\t32\t899.20\t734.40',
    '\t\tWE\t03W\t16\tEE-T01\tMilk\t28.10\t35\t983.50\t803.25',
    '01\t05\tNO\t03N\t16\tEE-T01\tMilk\t28.10\t58\t1,629.80\t1,331.10',
    '\t\tSO\t03S\t16\tEE-T01\tMilk\t28.10\t34\t955.40\t780.30',
    '\t\tWE\t03W\t16\tEE-T01\tMilk\t28.10\t36\t1,011.60\t826.20',
    '\t\tNO\t03N\t16\tEE-T02\tCream\t87.40\t12\t1,048.80\t864.84',
    '\t\tSO\t03S\t16\tEE-T02\tCream\t87.40\t22\t1,922.80\t1,585.54',
    '\t\tWE\t03W\t16\tEE-T02\tCream\t87.40\t10\t874.00\t720.70',
    '\t\tNO\t03N\t16\tEE-T03\tYoghurt\t31.55\t30\t946.50\t775.50',
    '\t\tSO\t03S\t16\tEE-T03\tYoghurt\t31.55\t38\t1,198.90\t982.30',
    '\t\tWE\t03W\t16\tEE-T03\tYoghurt\t31.55\t24\t757.20\t620.40',
    '\t\tNO\t03N\t16\tEE-T04\tCheese\t100.50\t22\t2,211.00\t1,818.96',
    '\t\tSO\t03S\t16\tEE-T04\tCheese\t100.50\t14\t1,407.00\t1,157.52',
    '\t\tWE\t03W\t16\tEE-T04\tCheese\t100.50\t16\t1,608.00\t1,322.88',
    '\t\tNO\t03N\t16\tEE-T05\tButter\t72.40\t16\t1,158.40\t958.08',
    '\t\tSO\t03S\t16\tEE-T05\tButter\t72.40\t18\t1,303.20\t1,077.84',
    '\t\tWE\t03W\t16\tEE-T05\tButter\t72.40\t22\t1,592.80\t1,317.36',
    '\t\tNO\t03N\t16\tEE-T06\tIce Cream\t52.25\t12\t627.00\t517.80',
    '\t\tSO\t03S\t16\tEE-T06\tIce Cream\t52.25\t20\t1,045.00\t863.00',
    '\t\tWE\t03W\t16\tEE-T06\tIce Cream\t52.25\t14\t731.50\t604.10'
  ].join('\n');

  function parseAndSyncAnySapReport(rawText, statusEl) {
    const parsed = ERPsimEngine.parseSapTableText(rawText);
    const headersUpper = (parsed.headers || []).map(h => h.toUpperCase());
    let isZmb52Only = headersUpper.includes('STOCK') && (headersUpper.includes('SLOC') || headersUpper.includes('LOCATION') || headersUpper.includes('RESERVED')) && !headersUpper.includes('PRICE') && !headersUpper.includes('NET PRICE') && !headersUpper.includes('NET VALUE');
    const isZme2nOnly = headersUpper.includes('STATUS') && (headersUpper.includes('RECEPTION') || headersUpper.includes('VENDOR'));

    const dairyAgg = {};
    const globalDaysSet = new Set();
    let matchedRows = 0;

    // Carry-forward state for SAP Fiori grouped cells (where repeated Round/Day/Location/Area/Status cells are blank!)
    let carryRound = '01';
    let carryDay = '';
    let carryLocation = '';
    let carryArea = '';
    let carryStatus = '';

    if (parsed.records && parsed.records.length > 0) {
      parsed.records.forEach(rec => {
        const rawRound = (rec.Rnd || rec.Round || '').trim();
        const rawDay = (rec.Day || '').trim();
        const rawLoc = (rec.Location || rec.SLoc || rec.Sloc || '').trim().toUpperCase();
        const rawArea = (rec.Area || rec.Region || '').trim().toUpperCase();
        const rawStatus = (rec.Status || '').trim().toUpperCase();

        if (rawRound) carryRound = rawRound;
        if (rawDay) carryDay = rawDay;
        if (rawLoc) carryLocation = rawLoc;
        if (rawArea) carryArea = rawArea;
        if (rawStatus) carryStatus = rawStatus;

        const rawSku = (rec.Material || rec.MATERIAL || rec.SKU || '').trim();
        const dairyMatch = rawSku.match(/T0[1-6]$/i);
        if (!dairyMatch) return;

        const dCode = dairyMatch[0].toUpperCase();
        if (!dairyAgg[dCode]) {
          dairyAgg[dCode] = {
            NO: 0, SO: 0, WE: 0,
            totalQty: 0, totalNetVal: 0,
            stockSum: 0, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0, hasLoc: false,
            openPoSum: 0,
            lastPrice: null, lastInv: null,
            daysSet: new Set()
          };
        }

        if (carryDay) {
          const dayKey = `${carryRound}_${carryDay}`;
          dairyAgg[dCode].daysSet.add(dayKey);
          globalDaysSet.add(dayKey);
        }

        if (isZmb52Only) {
          const stQty = ERPsimEngine.parseSapNumber(rec.Stock || rec.STOCK || rec.Qty) || 0;
          dairyAgg[dCode].stockSum += stQty;
          if (carryLocation) {
            dairyAgg[dCode].hasLoc = true;
            if (carryLocation === '03N') dairyAgg[dCode].loc03N += stQty;
            else if (carryLocation === '03S') dairyAgg[dCode].loc03S += stQty;
            else if (carryLocation === '03W') dairyAgg[dCode].loc03W += stQty;
            else dairyAgg[dCode].loc03 += stQty;
          }
        } else if (isZme2nOnly) {
          if (!carryStatus.includes('DELIVERED')) {
            const poQty = ERPsimEngine.parseSapNumber(rec.Quantity || rec.Qty) || 0;
            dairyAgg[dCode].openPoSum += poQty;
          }
        } else {
          const qty = ERPsimEngine.parseSapNumber(rec.Qty || rec.Quantity) || 0;
          const netVal = ERPsimEngine.parseSapNumber(rec['Net Value'] || rec.Value) || 0;
          const effArea = carryArea || carryLocation;

          if (effArea.includes('N')) dairyAgg[dCode].NO += qty;
          else if (effArea.includes('S')) dairyAgg[dCode].SO += qty;
          else if (effArea.includes('W')) dairyAgg[dCode].WE += qty;

          dairyAgg[dCode].totalQty += qty;
          if (netVal > 0) dairyAgg[dCode].totalNetVal += netVal;

          const rawPrice = (rec['Net Price'] !== undefined && rec['Net Price'] !== '') ? rec['Net Price'] : rec.Price;
          if (rawPrice !== undefined && rawPrice !== '') {
            const parsedP = ERPsimEngine.parseSapNumber(rawPrice);
            if (Number.isFinite(parsedP) && parsedP > 0) dairyAgg[dCode].lastPrice = parsedP;
          }
          if (rec.Inventory !== undefined && rec.Inventory !== '') {
            const parsedInv = ERPsimEngine.parseSapNumber(rec.Inventory);
            if (Number.isFinite(parsedInv)) dairyAgg[dCode].lastInv = parsedInv;
          }
        }
        matchedRows++;
      });
    }

    // Fallback: Raw SAP Fiori Ctrl+A / drag-select extractor for ZMB52 Inventory Report (even without headers or with newlines per cell!)
    if (matchedRows === 0 && rawText && rawText.trim()) {
      const tokenRegex = /(?:^(03[NSW]?)\b)|([A-Z0-9]{1,3}-(T0[1-6])[\s\t|]+(?:Milk|Cream|Yoghurt|Cheese|Butter|Ice\s*Cream)[\s\t|]+([0-9.,]+))/gim;
      let m;
      let curLoc = '03';
      while ((m = tokenRegex.exec(rawText)) !== null) {
        if (m[1]) {
          curLoc = m[1].toUpperCase();
        } else if (m[3]) {
          const dCode = m[3].toUpperCase();
          const stQty = ERPsimEngine.parseSapNumber(m[4]) || 0;
          if (!dairyAgg[dCode]) {
            dairyAgg[dCode] = {
              NO: 0, SO: 0, WE: 0, totalQty: 0, totalNetVal: 0,
              stockSum: 0, loc03: 0, loc03N: 0, loc03S: 0, loc03W: 0, hasLoc: true,
              openPoSum: 0, lastPrice: null, lastInv: null, daysSet: new Set()
            };
          }
          dairyAgg[dCode].stockSum += stQty;
          dairyAgg[dCode].hasLoc = true;
          if (curLoc === '03N') dairyAgg[dCode].loc03N += stQty;
          else if (curLoc === '03S') dairyAgg[dCode].loc03S += stQty;
          else if (curLoc === '03W') dairyAgg[dCode].loc03W += stQty;
          else dairyAgg[dCode].loc03 += stQty;
          matchedRows++;
        }
      }
      if (matchedRows > 0) {
        isZmb52Only = true;
      }
    }

    if (matchedRows === 0) {
      if (statusEl) {
        statusEl.style.color = '#fb7185';
        statusEl.textContent = 'Không tìm thấy dòng dữ liệu T01..T06 hợp lệ. Hãy bấm Ctrl+A, Ctrl+C ngay trên màn hình bảng SAP Fiori (hoặc nút Xuất bảng góc trên phải) rồi dán vào đây.';
      }
      return;
    }

    const totalObservedDays = Math.max(1, globalDaysSet.size);

    Object.keys(dairyAgg).forEach(code => {
      const agg = dairyAgg[code];
      const st = skuInventoryState[code];
      if (!st) return;

      if (isZmb52Only) {
        st.physicalStock = agg.stockSum;
        st.currentStockAndOpenPo = st.physicalStock + (st.openPoQty || 0);
        if (agg.hasLoc) {
          st.hasLocBreakdown = true;
          st.loc03 = agg.loc03;
          st.loc03N = agg.loc03N;
          st.loc03S = agg.loc03S;
          st.loc03W = agg.loc03W;
        }
      } else if (isZme2nOnly) {
        // Idempotent Open PO sync: never double-counts if ZME2N is pasted multiple times!
        st.openPoQty = agg.openPoSum;
        st.currentStockAndOpenPo = (st.physicalStock !== undefined ? st.physicalStock : st.currentStockAndOpenPo) + st.openPoQty;
      } else {
        if (agg.NO + agg.SO + agg.WE > 0) {
          st.salesNO = agg.NO;
          st.salesSO = agg.SO;
          st.salesWE = agg.WE;
        }
        const daysCount = Math.max(totalObservedDays, agg.daysSet.size, 1);
        if (agg.totalQty > 0) {
          st.dailySalesRate = Math.max(5, Math.round(agg.totalQty / daysCount));
        }
        if (agg.lastPrice === null && agg.totalQty > 0 && agg.totalNetVal > 0) {
          agg.lastPrice = Number((agg.totalNetVal / agg.totalQty).toFixed(2));
        }
        if (agg.lastInv !== null) {
          st.physicalStock = agg.lastInv;
          st.currentStockAndOpenPo = agg.lastInv + (st.openPoQty || 0);
        }
      }

      const pIdx = dairyPricingState.findIndex(r => r.skuCode === code);
      if (pIdx >= 0) {
        if (agg.lastPrice) {
          dairyPricingState[pIdx].prevPrice = dairyPricingState[pIdx].currPrice;
          dairyPricingState[pIdx].currPrice = agg.lastPrice;
        }
        if (st.dailySalesRate > 0) {
          dairyPricingState[pIdx].prevQty = dairyPricingState[pIdx].currQty;
          dairyPricingState[pIdx].currQty = st.dailySalesRate;
        }
        dairyPricingState[pIdx].inventoryRemaining = st.currentStockAndOpenPo;
      }
    });

    updateLogisticsPreset3Module();
    const reportType = isZmb52Only
      ? 'ZMB52 (Tồn kho chi tiết 03 / 03N / 03S / 03W)'
      : (isZme2nOnly ? 'ZME2N (Đơn PO đang trên đường về — chống cộng trùng)' : `ZVA05 / ZVC2 (${totalObservedDays} ngày bán & Tỷ lệ 3 miền)`);
    if (statusEl) {
      statusEl.style.color = '#34d399';
      statusEl.textContent = `✅ Đã đồng bộ ${reportType} (${matchedRows} dòng) → Đã tính mới Con Số MD61, Bảng ZMB1B (6×3) & Giá VK32!`;
    }
  }

  document.getElementById('btn-load-sample-tsv').addEventListener('click', () => {
    document.getElementById('sap-raw-paste').value = SAMPLE_SAP_PASTE;
    parseAndSyncAnySapReport(SAMPLE_SAP_PASTE, document.getElementById('sap-parse-status'));
  });
  document.getElementById('btn-parse-sap-paste').addEventListener('click', () => {
    parseAndSyncAnySapReport(document.getElementById('sap-raw-paste').value, document.getElementById('sap-parse-status'));
  });
  document.getElementById('sap-raw-paste').addEventListener('paste', () => {
    setTimeout(() => parseAndSyncAnySapReport(document.getElementById('sap-raw-paste').value, document.getElementById('sap-parse-status')), 30);
  });
  document.getElementById('btn-tab1-sample-paste').addEventListener('click', () => {
    document.getElementById('tab1-raw-paste').value = SAMPLE_SAP_PASTE;
    parseAndSyncAnySapReport(SAMPLE_SAP_PASTE, document.getElementById('tab1-paste-status'));
  });
  document.getElementById('btn-tab1-apply-paste').addEventListener('click', () => {
    parseAndSyncAnySapReport(document.getElementById('tab1-raw-paste').value, document.getElementById('tab1-paste-status'));
  });
  document.getElementById('tab1-raw-paste').addEventListener('paste', () => {
    setTimeout(() => parseAndSyncAnySapReport(document.getElementById('tab1-raw-paste').value, document.getElementById('tab1-paste-status')), 30);
  });

  document.getElementById('btn-test-odata').addEventListener('click', async () => {
    const url = document.getElementById('odata-url').value.trim();
    const user = document.getElementById('odata-user').value.trim();
    const pass = document.getElementById('odata-pass').value;
    const statusBox = document.getElementById('odata-status-box');

    if (!url) {
      statusBox.textContent = 'Vui lòng nhập SAP OData Service Base URL trước khi đồng bộ.';
      return;
    }

    statusBox.textContent = 'Đang kết nối tới cổng SAP OData qua Local Proxy (/api/odata-proxy)...';
    try {
      const resp = await fetch('/api/odata-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, user, pass })
      });
      const data = await resp.json();
      if (resp.ok && data.ok) {
        statusBox.textContent = `Kết nối SAP S/4HANA ZODATA thành công (${data.bytes} bytes). Đang đồng bộ dữ liệu Dairy (T01..T06)...`;
        try {
          const jsonPayload = JSON.parse(data.raw);
          const records = (jsonPayload.d && jsonPayload.d.results) || jsonPayload.value || [];
          if (Array.isArray(records) && records.length > 0) {
            let synced = 0;
            records.forEach(item => {
              const rawSku = item.Material || item.MATERIAL || item.SKU || '';
              const match = String(rawSku).match(/T0[1-6]$/i);
              if (match) {
                const code = match[0].toUpperCase();
                const idx = dairyPricingState.findIndex(p => p.skuCode === code);
                if (idx >= 0) {
                  if (item.Net_Price || item.Price) dairyPricingState[idx].currPrice = Number(item.Net_Price || item.Price);
                  if (item.Quantity || item.Quantity_Sold) dairyPricingState[idx].currQty = Number(item.Quantity || item.Quantity_Sold);
                  if (item.Current_Inventory !== undefined) {
                    dairyPricingState[idx].inventoryRemaining = Number(item.Current_Inventory);
                    skuInventoryState[code].physicalStock = Number(item.Current_Inventory);
                    skuInventoryState[code].currentStockAndOpenPo = Number(item.Current_Inventory) + (skuInventoryState[code].openPoQty || 0);
                  }
                  synced++;
                }
              }
            });
            updateLogisticsPreset3Module();
            statusBox.textContent = `Đồng bộ trực tiếp S/4HANA OData hoàn tất! Đã cập nhật ${synced} bản ghi Dairy từ feed (${records.length} dòng).`;
          }
        } catch (_) {
          // XML or metadata feed
        }
      } else {
        statusBox.textContent = `Phản hồi từ Proxy: ${data.error || 'Không thể kết nối tới máy chủ SAP OData.'}`;
      }
    } catch (err) {
      statusBox.textContent = `Lưu ý: Để gọi trực tiếp OData không bị trình duyệt chặn CORS, hãy khởi chạy bằng lệnh "python server.py" tại thư mục dự án (Chi tiết: ${err.message}).`;
    }
  });

  // =========================================================================
  // INTERACTIVE SAP FIORI VISUAL SHORTCUT DOCK & HOTSPOT LIGHTBOX ENGINE
  // Uses the 11 official SAP Fiori competition screenshots in repo root
  // =========================================================================
  const FIORI_SCREENS = [
    {
      key: 'VK32',
      stepBadge: 'Phút 1',
      shortTitle: 'Sửa Giá Bán (DC 16)',
      fullTitle: 'VK32 — Sửa Bảng Giá Bán Lẻ (Change Condition Records)',
      subtitle: 'Người 1 phụ trách • Bấm ngay giây đầu tiên Hiệp 1 & đầu mỗi Hiệp mới (Nhớ Exit sau khi Save!)',
      img: '1795745897076_198706489928851749_85406405293001931_ba5a7ee41dc5ebeaf0cd2733ff8af35b.jpg',
      hotspots: [
        { x: 6, y: 20, label: '① Price List', danger: false, desc: 'Cây bên trái chọn <strong>Prices &rarr; Price List</strong> (kiểm tra tiêu đề đúng <code>Distribution Channel: 16 Retailers</code>).' },
        { x: 41, y: 40, label: '② Dán 6 Giá', danger: false, desc: 'Bấm <strong>📋 Copy 6 Giá VK32</strong> trên Dashboard rồi nhập/dán đè vào cột <strong>Amount</strong> của <code>EE-T01 .. EE-T06</code>.' },
        { x: 96, y: 96, label: '③ Save', danger: false, desc: 'Bấm nút xanh <strong>Save</strong> góc dưới phải.' },
        { x: 96.5, y: 11, label: '④ Exit!', danger: true, desc: '<strong>BẮT BUỘC bấm Exit</strong> góc trên phải ngay sau khi Save để không khóa màn hình của đồng đội!' }
      ]
    },
    {
      key: 'ZMB1B',
      stepBadge: '⚠️ Bẫy N1',
      trapWarn: true,
      shortTitle: 'Chia 3 Miền (Bẫy 03!)',
      fullTitle: 'ZMB1B — Điều Phối Chuyển Kho 3 Miền (Stock Transfer Planning)',
      subtitle: 'Người 2 phụ trách • PHÁ BẪY MẶC ĐỊNH NGAY NGÀY 1 (Đang tích sẵn Sales from SLoc 03 + Min Qty 10!)',
      img: '1795745689511_198706489928851749_85406405293001931_afd1ac0950d28709c8a6ef0bb2fc0532.jpg',
      hotspots: [
        { x: 5, y: 23.5, label: '① Chọn Pull', danger: false, desc: 'Chuyển từ <code>Push</code> sang nút tròn <strong>Pull</strong> (tự bù đúng định mức thiếu của từng kho vùng).' },
        { x: 15.5, y: 20, label: '② 2 days', danger: false, desc: 'Đổi <strong>Scheduling</strong> từ <code>3</code> xuống <strong>2 days</strong> (lên <code>3 days</code> nếu gặp thuế Carbon cao / Hub Gridlock).' },
        { x: 26.5, y: 20, label: '⚠️ BỎ TÍCH NGAY!', danger: true, desc: '<strong>CÁI BẪY CHẾT NGƯỜI:</strong> Mặc định đang tích <code>Sales from SLoc 03</code> với <code>Min Qty = 10</code>! <strong>BỎ TÍCH NGAY LẬP TỨC</strong> để không mất -€372/đơn &amp; hỏng hạng AAA+!' },
        { x: 23, y: 42, label: '③ Dán 6×3 số', danger: false, desc: 'Click vào ô đầu tiên cột <strong>North</strong> (dòng <code>EE-T01 Milk</code>) &rarr; nhấn <code>Ctrl+V</code> dán ma trận <strong>6×3 số ZMB1B</strong> từ Dashboard.' },
        { x: 93, y: 97, label: '④ Save', danger: false, desc: 'Bấm nút xanh <strong>Save</strong> góc dưới phải.' }
      ]
    },
    {
      key: 'MD61',
      stepBadge: 'Mua B1',
      shortTitle: 'Nhập Đích Tồn Kho',
      fullTitle: 'MD61 — Bước 1 Mua Hàng: Nhập Tồn Kho Mục Tiêu (PIR)',
      subtitle: 'Người 3 phụ trách • Chạy vào Ngày 4 & Ngày 7 mỗi hiệp (Tổng 6 số ≤ 3,950 hộp!)',
      img: '1795745571417_198706489928851749_85406405293001931_9410f4a860a8c411bbb16482a33d0843.jpg',
      hotspots: [
        { x: 4, y: 31, label: '① Tích tròn 2!', danger: true, desc: '<strong>NHÌN KỸ:</strong> Bấm chọn nút tròn thứ 2 <strong>Product group</strong> (mặc định đang chọn <code>Material</code> — quên đổi sẽ báo lỗi!).' },
        { x: 22, y: 31, label: '② Gõ EE-T', danger: false, desc: 'Gõ <strong>EE-T</strong> (Mã đội của bạn + <code>-T</code>) vào ô <code>Product group</code>. Giữ nguyên <code>Plant: EE</code>, <code>Version: 00</code>, <code>M Month</code>.' },
        { x: 90.5, y: 97, label: '③ Continue → Cột 2', danger: false, desc: 'Bấm <strong>Continue</strong> &rarr; Sang bảng tiếp theo, dán <strong>6 Số MD61</strong> vào <strong>CỘT THÁNG THỨ 2</strong> (cột kế tiếp) &rarr; Bấm <strong>Save</strong>!' }
      ]
    },
    {
      key: 'MD01',
      stepBadge: 'Mua B2',
      shortTitle: 'Chạy Tính MRP',
      fullTitle: 'MD01 — Bước 2 Mua Hàng: Chạy Tính Toán Nhu Cầu (MRP Run)',
      subtitle: 'Người 3 phụ trách • Bấm ngay sau khi Save màn hình MD61',
      img: '1795745586833_198706489928851749_85406405293001931_03547c6d33c1be6ba1291b8186aa78b9.jpg',
      hotspots: [
        { x: 18, y: 39, label: '① Không sửa gì!', danger: false, desc: 'Toàn bộ thông số <code>EE / NEUPL / 1 / 3 / 1 / 3 / 1</code> đã được cài chuẩn 100% — <strong>không sửa bất kỳ ô nào</strong>!' },
        { x: 96, y: 97, label: '② Execute + Enter×2', danger: false, desc: 'Bấm nút xanh <strong>Execute</strong> &rarr; Nhấn phím <strong>Enter 2 lần</strong> để vượt qua dòng cảnh báo vàng/cam &rarr; Bấm <strong>Continue</strong> ở hộp thoại.' }
      ]
    },
    {
      key: 'ZME12',
      stepBadge: 'Mua B3',
      shortTitle: 'Chọn NCC V04/V08',
      fullTitle: 'ZME12 — Bước 3 Mua Hàng: Chọn Nhà Cung Cấp (Procurement Sourcing)',
      subtitle: 'Người 3 phụ trách • Mặc định đã tích sẵn V04 cho cả 6 mã (chỉ đổi khi Dashboard báo ALL_V08)',
      img: '1795745621490_198706489928851749_85406405293001931_35bace28b0c04e50f176171184e414a3.jpg',
      hotspots: [
        { x: 53, y: 26, label: '① Tích cùng 1 NCC', danger: false, desc: 'Mặc định cả 6 dòng đầu đã tích sẵn <strong>V04</strong>. Giữ cả 6 mã ở <strong>cùng 1 NCC</strong> để <code>ME59N</code> gộp thành 1 đơn PO duy nhất!' },
        { x: 17.5, y: 11, label: '② Assign Source', danger: false, desc: 'Nếu bạn đổi dấu tích sang <code>V08</code> (do Event 3), nhớ bấm nút <strong>Assign Source of Supply</strong> phía trên để lưu.' },
        { x: 86, y: 25, label: '③ Phí PO & CO₂', danger: false, desc: 'Bảng bên phải hiện rõ phí cố định: <code>V04 = €1,000 + 100kg</code> | <code>V08 = €600 + 400kg</code>.' }
      ]
    },
    {
      key: 'ME59N',
      stepBadge: 'Mua B4',
      shortTitle: 'Chốt Tạo Đơn PO',
      fullTitle: 'ME59N — Bước 4 Mua Hàng: Phát Hành Đơn Đặt Hàng Gộp (Create PO)',
      subtitle: 'Người 3 phụ trách • Kiểm tra Cash (F.01) đủ tiền trước khi bấm! Ngừng bấm từ Ngày 8 Hiệp Cuối!',
      img: '1795745635224_198706489928851749_85406405293001931_34bdec129c28564f19a9179f71c6ad28.jpg',
      hotspots: [
        { x: 23, y: 24, label: '① Để TRỐNG!', danger: true, desc: 'Ô <strong>Fixed Vendor PHẢI ĐỂ TRỐNG</strong> (hệ thống sẽ tự lấy V04/V08 từ ZME12).' },
        { x: 5, y: 76.5, label: '② Bỏ tích Test Run!', danger: true, desc: 'Đảm bảo ô <strong>Test Run KHÔNG ĐƯỢC TÍCH</strong> (nếu tích thì chỉ chạy thử chứ không tạo đơn thật!).' },
        { x: 96, y: 97, label: '③ Execute', danger: false, desc: 'Bấm nút xanh <strong>Execute</strong> góc dưới phải &rarr; Hệ thống tạo ra <strong>1 số PO duy nhất</strong> chứa đủ 6 mặt hàng!' }
      ]
    },
    {
      key: 'ZMB52',
      stepBadge: 'Soi Kho',
      shortTitle: 'Tồn Kho 4 Kho',
      fullTitle: 'ZMB52 — Báo Cáo Tồn Kho 4 Kho (Inventory Report)',
      subtitle: 'Người 2 phụ trách • Ctrl+A, Ctrl+C dán thẳng vào nút 📥 Dán Nhanh trên Dashboard!',
      img: '1795745703856_198706489928851749_85406405293001931_ab30dc0a5c880fed20fdee4be1203378.jpg',
      hotspots: [
        { x: 84, y: 16.5, label: '① Refresh 🔄', danger: false, desc: 'Bấm nút <strong>🔄 Refresh</strong> đầu tiên bên trái cụm icon để lấy tồn kho mới nhất.' },
        { x: 93, y: 28.5, label: '② Trần 4,000!', danger: true, desc: 'Canh kỹ <strong>Warehouse Capacity &le; 4,000</strong>. Vượt 4,001 là mất ngay €300 + 500kg CO₂e/ngày!' },
        { x: 30, y: 45, label: '③ Ctrl+A, Ctrl+C', danger: false, desc: 'Click vào bảng &rarr; nhấn <strong>Ctrl+A, Ctrl+C</strong> &rarr; dán vào Dashboard để tự đọc tồn <code>03, 03N, 03S, 03W</code> và báo đỏ kho vùng nào đang đứt hàng!' }
      ]
    },
    {
      key: 'ZVA05',
      stepBadge: 'Soi 3 Miền',
      shortTitle: 'Doanh Số 3 Miền',
      fullTitle: 'ZVA05 — Báo Cáo Bán Hàng Chi Tiết 3 Miền (Sales Report)',
      subtitle: 'Người 1 phụ trách • Mở cuối Ngày 3 Hiệp 1, Ctrl+A Ctrl+C dán vào Dashboard để khóa tỷ lệ NO : SO : WE!',
      img: '1795745973136_198706489928851749_85406405293001931_72a8b504212a1e7c6129b2647654a423.jpg',
      hotspots: [
        { x: 84, y: 16.5, label: '① Refresh 🔄', danger: false, desc: 'Bấm <strong>🔄 Refresh</strong> để tải toàn bộ hóa đơn bán hàng tại 3 miền.' },
        { x: 18, y: 24, label: '② Area & Location', danger: false, desc: 'Cột <strong>Area (NO/SO/WE)</strong> và <strong>Net Price</strong> giúp Dashboard giải ra chính xác thị hiếu cố định suốt 4 hiệp của 12 cửa hàng!' },
        { x: 96.5, y: 16.5, label: '③ Copy / Export', danger: false, desc: 'Bấm <strong>Ctrl+A, Ctrl+C</strong> trên bảng (hoặc nút Export ngoài cùng bên phải) rồi dán vào ô <strong>📥 Dán Nhanh</strong>.' }
      ]
    },
    {
      key: 'ZVC2',
      stepBadge: 'Tốc Độ Bán',
      shortTitle: 'Tổng Hợp Bán/Ngày',
      fullTitle: 'ZVC2 — Báo Cáo Tổng Hợp Đơn Bán Theo Ngày (Summary Sales Order Report)',
      subtitle: 'Người 1 phụ trách • Soi tốc độ tiêu thụ mỗi ngày & phát hiện sớm mã bán quá chạy',
      img: '1795745954807_198706489928851749_85406405293001931_b4a12b62383a0efa24a260109132e7a0.jpg',
      hotspots: [
        { x: 84, y: 16.5, label: '① Refresh 🔄', danger: false, desc: 'Bấm <strong>🔄 Refresh</strong> mỗi 2–3 ngày để cập nhật sản lượng bán.' },
        { x: 39, y: 28, label: '② Quantity & Net Value', danger: false, desc: 'Nhấn <strong>Ctrl+A, Ctrl+C</strong> dán vào Dashboard: hệ thống tự chia trung bình theo số ngày để điền cột <strong>Bán TB/ngày</strong>!' }
      ]
    },
    {
      key: 'ZME2N',
      stepBadge: 'Đơn Đang Về',
      shortTitle: 'Theo Dõi Đơn PO',
      fullTitle: 'ZME2N — Theo Dõi Trạng Thái Đơn Mua Hàng (Purchase Order Tracking)',
      subtitle: 'Người 3 phụ trách • Kiểm tra sau khi bấm ME59N để biết ngày hàng về & tránh đặt trùng!',
      img: '1795745651934_198706489928851749_85406405293001931_f8de88d43bf8caed381dbee32fbd7c2b.jpg',
      hotspots: [
        { x: 33, y: 28, label: '① Status', danger: false, desc: '<code>Unconfirmed / Expected</code> = hàng đang trên đường về; <code>Delivered</code> = đã vào Kho <code>03</code>.' },
        { x: 41, y: 28, label: '② Reception', danger: false, desc: 'Ngày hàng cập Kho <code>03</code>. Nếu dán bảng này vào Dashboard, máy chỉ cộng các dòng chưa <code>Delivered</code> (không bao giờ cộng trùng!).' }
      ]
    },
    {
      key: 'F01',
      stepBadge: 'Tiền & Nợ',
      shortTitle: 'Tiền Mặt 113300',
      fullTitle: 'F.01 — Bảng Cân Đối Kế Toán & Lãi Lỗ (Balance Sheet / Income Statement)',
      subtitle: 'Người 4 phụ trách • Luôn soi dòng 113300 Bank Cash > €0 trước khi cho phép bấm ME59N!',
      img: '1795745995550_198706489928851749_85406405293001931_76e8e55657d7be8b7ece36e184c40b16.jpg',
      hotspots: [
        { x: 8, y: 21, label: '① Company: EE', danger: false, desc: 'Nhập mã công ty đội bạn (ví dụ <strong>EE</strong>).' },
        { x: 32, y: 21, label: '② Version: SIM1', danger: true, desc: '<strong>BẮT BUỘC gõ SIM1</strong> vào ô <code>Statement Version</code> và chọn <code>Currency = EUR</code>!' },
        { x: 89.2, y: 21, label: '③ Bấm Go', danger: false, desc: 'Bấm nút xanh <strong>Go</strong> &rarr; Chuyển sang tab <strong>Balance Sheet</strong> để lấy số dư <code>113300 Bank Cash</code> nhập vào Dashboard!' }
      ]
    }
  ];

  let currentFioriIdx = 0;

  function openFioriModalByKey(key) {
    const idx = FIORI_SCREENS.findIndex(s => s.key === key);
    openFioriModalByIndex(idx >= 0 ? idx : 0);
  }

  function openFioriModalByIndex(idx) {
    currentFioriIdx = (idx + FIORI_SCREENS.length) % FIORI_SCREENS.length;
    const item = FIORI_SCREENS[currentFioriIdx];
    const modal = document.getElementById('fiori-modal');
    if (!modal) return;

    document.getElementById('fiori-modal-code').textContent = item.key === 'F01' ? 'F.01' : item.key;
    document.getElementById('fiori-modal-title').textContent = item.fullTitle;
    document.getElementById('fiori-modal-subtitle').textContent = item.subtitle;
    const imgEl = document.getElementById('fiori-modal-img');
    imgEl.src = item.img;
    imgEl.alt = item.fullTitle;

    const hsLayer = document.getElementById('fiori-hotspots-layer');
    hsLayer.innerHTML = item.hotspots.map((h, i) => `
      <div class="fiori-hotspot ${h.danger ? 'danger' : ''}" style="left:${h.x}%; top:${h.y}%;" data-hs-idx="${i}" title="${h.label}">
        ${h.label}
      </div>
    `).join('');

    const stepsEl = document.getElementById('fiori-modal-steps');
    stepsEl.innerHTML = item.hotspots.map((h, i) => `
      <div class="fiori-step-item ${h.danger ? 'danger' : ''}" id="fiori-step-card-${i}">
        <div style="font-weight:800; color:${h.danger ? '#fb7185' : '#34d399'}; margin-bottom:0.18rem;">${h.label}</div>
        <div>${h.desc}</div>
      </div>
    `).join('');

    // Render live copy box directly inside VK32 / ZMB1B / MD61 modal so users can copy right from the popup too!
    const liveCopyBox = document.getElementById('fiori-modal-live-copy');
    if (liveCopyBox && lastSolvedAnalysis.length > 0 && (item.key === 'VK32' || item.key === 'MD61' || item.key === 'ZMB1B')) {
      let btnLabel = '';
      let copyPayload = '';
      let previewLines = '';
      if (item.key === 'VK32') {
        btnLabel = '📋 Copy Ngay 6 Giá VK32';
        copyPayload = lastSolvedAnalysis.map(s => fmtDec(s.recommendedPriceDC16, 2)).join('\n');
        previewLines = lastSolvedAnalysis.map(s => `${s.code}: ${fmtDec(s.recommendedPriceDC16, 2)}`).join(' | ');
      } else if (item.key === 'MD61') {
        btnLabel = '📋 Copy Ngay 6 Số MD61';
        copyPayload = lastSolvedAnalysis.map(s => s.md61TargetToEnter).join('\n');
        previewLines = lastSolvedAnalysis.map(s => `${s.code}: ${s.md61TargetToEnter}`).join(' | ');
      } else if (item.key === 'ZMB1B') {
        btnLabel = '📋 Copy Ngay Bảng ZMB1B (6×3)';
        copyPayload = lastSolvedAnalysis.map(s => `${s.zmb1bTargetNO}\t${s.zmb1bTargetSO}\t${s.zmb1bTargetWE}`).join('\n');
        previewLines = lastSolvedAnalysis.map(s => `${s.code}: ${s.zmb1bTargetNO}/${s.zmb1bTargetSO}/${s.zmb1bTargetWE}`).join(' | ');
      }
      liveCopyBox.style.display = 'block';
      liveCopyBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.35rem;">
          <strong style="font-size:0.75rem; color:#6ee7b7;">⚡ SỐ LIỆU TỐI ƯU HIỆN TẠI:</strong>
          <button type="button" class="btn btn-emerald" id="btn-modal-inline-copy" style="padding:0.25rem 0.65rem; font-size:0.74rem;">${btnLabel}</button>
        </div>
        <div style="font-family:var(--font-mono); font-size:0.71rem; color:#e2e8f0; line-height:1.45;">${previewLines}</div>
      `;
      const modalCopyBtn = document.getElementById('btn-modal-inline-copy');
      if (modalCopyBtn) {
        modalCopyBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          copyTextRobust(copyPayload, '✅ Đã copy!', 'copy-toast-msg', modalCopyBtn);
        });
      }
    } else if (liveCopyBox) {
      liveCopyBox.style.display = 'none';
    }

    hsLayer.querySelectorAll('.fiori-hotspot').forEach(hs => {
      hs.addEventListener('click', () => {
        const card = document.getElementById(`fiori-step-card-${hs.dataset.hsIdx}`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          card.style.outline = '2px solid #60a5fa';
          setTimeout(() => { card.style.outline = 'none'; }, 1200);
        }
      });
    });

    const pillsEl = document.getElementById('fiori-modal-pills');
    pillsEl.innerHTML = FIORI_SCREENS.map((s, i) => {
      const active = i === currentFioriIdx;
      const label = s.key === 'F01' ? 'F.01' : s.key;
      return `<button type="button" class="btn ${active ? 'btn-primary' : 'btn-outline'} fiori-pill-jump" data-idx="${i}" style="padding:0.2rem 0.55rem; font-size:0.72rem;">${i + 1}. ${label} (${s.shortTitle})</button>`;
    }).join('');

    pillsEl.querySelectorAll('.fiori-pill-jump').forEach(b => {
      b.addEventListener('click', () => openFioriModalByIndex(Number(b.dataset.idx)));
    });

    modal.classList.add('open');
  }

  function initFioriVisualShortcuts() {
    const quickBar = document.getElementById('fiori-quick-pills-bar');
    if (quickBar) {
      quickBar.innerHTML = `<strong style="font-size:0.75rem; color:#60a5fa; margin-right:0.2rem;">📸 Xem nhanh màn SAP:</strong>` +
        FIORI_SCREENS.map((s, i) => {
          const codeLabel = s.key === 'F01' ? 'F.01' : s.key;
          const warnStyle = s.trapWarn ? 'border-color:rgba(244,63,94,0.65);color:#fda4af;background:rgba(244,63,94,0.16);' : '';
          return `<button type="button" class="btn-fiori-eye fiori-quick-pill" data-idx="${i}" style="${warnStyle}" title="${s.fullTitle}">${i + 1}.${codeLabel}${s.trapWarn ? '⚠️' : ''}</button>`;
        }).join('');
      quickBar.querySelectorAll('.fiori-quick-pill').forEach(p => {
        p.addEventListener('click', () => openFioriModalByIndex(Number(p.dataset.idx)));
      });
    }

    const dockGrid = document.getElementById('fiori-dock-grid');
    if (dockGrid) {
      dockGrid.innerHTML = FIORI_SCREENS.map((s, i) => {
        const codeLabel = s.key === 'F01' ? 'F.01' : s.key;
        return `
          <button type="button" class="fiori-shortcut-card ${s.trapWarn ? 'trap-warn' : ''}" data-idx="${i}" title="Bấm để phóng to màn hình ${codeLabel} và xem các nút cần bấm">
            <img class="fiori-shortcut-thumb" src="${s.img}" alt="${codeLabel}" loading="lazy" />
            <div class="fiori-shortcut-meta">
              <div class="fiori-shortcut-top">
                <span class="fiori-shortcut-code">${codeLabel}</span>
                <span class="fiori-shortcut-step" style="${s.trapWarn ? 'background:rgba(244,63,94,0.25);color:#fb7185;' : ''}">${s.stepBadge}</span>
              </div>
              <div class="fiori-shortcut-title">${s.shortTitle}</div>
            </div>
          </button>
        `;
      }).join('');

      dockGrid.querySelectorAll('.fiori-shortcut-card').forEach(card => {
        card.addEventListener('click', () => openFioriModalByIndex(Number(card.dataset.idx)));
      });
    }

    const btnToggleDock = document.getElementById('btn-toggle-fiori-dock');
    if (btnToggleDock && dockGrid) {
      btnToggleDock.addEventListener('click', () => {
        dockGrid.classList.toggle('collapsed');
      });
    }

    const btnTour = document.getElementById('btn-open-fiori-tour');
    if (btnTour) {
      btnTour.addEventListener('click', () => openFioriModalByIndex(0));
    }

    // Delegate clicks on any inline .btn-fiori-eye anywhere on the page!
    document.body.addEventListener('click', (e) => {
      const eyeBtn = e.target.closest('.btn-fiori-eye');
      if (eyeBtn && eyeBtn.dataset.fiori) {
        e.preventDefault();
        openFioriModalByKey(eyeBtn.dataset.fiori);
      }
    });

    const modal = document.getElementById('fiori-modal');
    const closeBtn = document.getElementById('fiori-modal-close');
    const prevBtn = document.getElementById('fiori-modal-prev');
    const nextBtn = document.getElementById('fiori-modal-next');

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('open'));
    }
    if (prevBtn) {
      prevBtn.addEventListener('click', () => openFioriModalByIndex(currentFioriIdx - 1));
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => openFioriModalByIndex(currentFioriIdx + 1));
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    }

    document.addEventListener('keydown', (e) => {
      if (!modal || !modal.classList.contains('open')) return;
      if (e.key === 'Escape') modal.classList.remove('open');
      else if (e.key === 'ArrowRight') openFioriModalByIndex(currentFioriIdx + 1);
      else if (e.key === 'ArrowLeft') openFioriModalByIndex(currentFioriIdx - 1);
    });
  }

  // Initial render of all Preset 3 modules & Visual Fiori Shortcuts
  initFioriVisualShortcuts();
  updateLogisticsPreset3Module();
  updateValuationModule();
});
