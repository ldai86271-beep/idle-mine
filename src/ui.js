(function (IM) {
  'use strict';

  const B = IM.BALANCE;
  const BRANCH_ORDER = ['采掘', '物流', '管理', '钻机'];

  function minutesLabel(seconds) {
    const minutes = seconds / 60;
    return (Number.isInteger(minutes) ? String(minutes) : minutes.toFixed(1)) + ' 分钟';
  }

  class GameUI {
    constructor(state, actions) {
      this.state = state;
      this.actions = actions;
      this.adTimer = null;
      this.modalCloseCallback = null;
      this.upgradeRows = [];
      this.drillRow = null;
      this.flowNodes = {};
      this.layerButtons = [];
      this.storageWarned = false;

      this.el = {
        coins: document.getElementById('coins'),
        depthLabel: document.getElementById('depthLabel'),
        walletSub: document.getElementById('walletSub'),
        boostLabel: document.getElementById('boostLabel'),
        boostCopy: document.querySelector('.boost-copy'),
        boostTimer: document.getElementById('boostTimer'),
        miniAd: document.getElementById('miniAd'),
        sceneTag: document.getElementById('sceneTag'),
        sceneHint: document.getElementById('sceneHint'),
        income: document.getElementById('income'),
        bottleneck: document.getElementById('bottleneck'),
        bottleneckDot: document.getElementById('bottleneckDot'),
        stockU: document.getElementById('stockU'),
        stockS: document.getElementById('stockS'),
        capU: document.getElementById('capU'),
        capS: document.getElementById('capS'),
        veinBadge: document.getElementById('veinBadge'),
        veinName: document.getElementById('veinName'),
        veinDesc: document.getElementById('veinDesc'),
        flow: document.getElementById('flow'),
        upgrades: document.getElementById('upgrades'),
        layerBtn: document.getElementById('layerBtn'),
        layerBtnText: document.getElementById('layerBtnText'),
        layerFill: document.getElementById('layerFill'),
        layerHint: document.getElementById('layerHint'),
        layerDots: document.getElementById('layerDots'),
        adBtn: document.getElementById('adBtn'),
        adCard: document.getElementById('adCard'),
        adDurationTag: document.getElementById('adDurationTag'),
        drillCard: document.getElementById('drillCard'),
        drillProgress: document.getElementById('drillProgress'),
        drillDesc: document.getElementById('drillDesc'),
        drillAdTop: document.getElementById('drillAdTop'),
        pickaxeCard: document.getElementById('pickaxeCard'),
        pickaxeProgress: document.getElementById('pickaxeProgress'),
        pickaxeDesc: document.getElementById('pickaxeDesc'),
        pickaxeAdTop: document.getElementById('pickaxeAdTop'),
        itemAds: document.getElementById('itemAds'),
        prestigeCard: document.getElementById('prestigeCard'),
        prestigeTag: document.getElementById('prestigeTag'),
        prestigeText: document.getElementById('prestigeText'),
        prestigeBtn: document.getElementById('prestigeBtn'),
        talentBtn: document.getElementById('talentBtn'),
        autoSellerCard: document.getElementById('autoSellerCard'),
        autoSellerBtn: document.getElementById('autoSellerBtn'),
        autoSellerTag: document.getElementById('autoSellerTag'),
        cartCard: document.getElementById('cartCard'),
        elevatorCard: document.getElementById('elevatorCard'),
        contractChip: document.getElementById('contractChip'),
        contractsCard: document.getElementById('contractsCard'),
        contractsList: document.getElementById('contractsList'),
        contractsCount: document.getElementById('contractsCount'),
        contractsBonus: document.getElementById('contractsBonus'),
        btnAchievements: document.getElementById('btnAchievements'),
        btnLeaderboard: document.getElementById('btnLeaderboard'),
        bgmSelect: document.getElementById('bgmSelect'),
        toastWrap: document.getElementById('toastWrap'),
        modalRoot: document.getElementById('modalRoot'),
        btnHelp: document.getElementById('btnHelp'),
        btnReset: document.getElementById('btnReset'),
        btnDebug: document.getElementById('btnDebug'),
        btnSound: document.getElementById('btnSound')
      };

      this.buildFlow();
      this.buildUpgrades();
      this.buildDrillRow();
      this.buildLayerDots();
      this.buildContracts();
      this.bind();
      this.el.btnSound.textContent = '声音 ' + (IM.Audio.isEnabled() ? '开' : '关');
      this.el.bgmSelect.value = IM.Audio.getBgmMode();
      this.render();

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && this.el.modalRoot.innerHTML) {
          this.closeModal();
        }
      });
    }

    buildFlow() {
      this.el.flow.innerHTML = '';
      const stages = B.stages;
      for (let i = 0; i < stages.length; i += 1) {
        const stage = stages[i];
        const node = document.createElement('div');
        node.className = 'flow-node';
        node.dataset.stage = stage.id;
        node.style.setProperty('--c', stage.color);
        node.innerHTML =
          '<div class="fn-name"><i></i>' + stage.name + '</div>' +
          '<div class="fn-rate"><span>0.0</span><small>矿石/秒</small></div>';
        this.el.flow.appendChild(node);
        this.flowNodes[stage.id] = {
          node,
          rate: node.querySelector('.fn-rate span')
        };

        if (i < stages.length - 1) {
          const arrow = document.createElement('div');
          arrow.className = 'flow-arrow';
          arrow.textContent = '›';
          this.el.flow.appendChild(arrow);
        }
      }
    }

    buildUpgrades() {
      this.el.upgrades.innerHTML = '';
      for (const stage of B.stages) {
        const row = document.createElement('div');
        row.className = 'upgrade';
        row.dataset.stage = stage.id;
        row.style.setProperty('--c', stage.color);
        row.innerHTML =
          '<div class="upgrade-bar"></div>' +
          '<div class="stage-info">' +
            '<div class="stage-name">' +
              '<span>' + stage.name + '</span>' +
              '<span class="stage-level">Lv.1</span>' +
              '<span class="tag">瓶颈</span>' +
            '</div>' +
            '<div class="stage-sub">' +
              '<span class="stage-rate"><b>1.0</b> 矿石/秒</span>' +
              '<span class="stage-gain">+0%</span>' +
            '</div>' +
          '</div>' +
          '<button class="buy" type="button"><span>升级</span><b>0</b></button>';

        const buy = row.querySelector('.buy');
        buy.addEventListener('click', () => this.actions.upgrade(stage.id));

        this.el.upgrades.appendChild(row);
        this.upgradeRows.push({
          id: stage.id,
          row,
          level: row.querySelector('.stage-level'),
          tag: row.querySelector('.tag'),
          rate: row.querySelector('.stage-rate'),
          gain: row.querySelector('.stage-gain'),
          buy,
          cost: buy.querySelector('b')
        });
      }
    }

    buildDrillRow() {
      const row = document.createElement('div');
      row.className = 'upgrade drill-row';
      row.hidden = true;
      row.style.setProperty('--c', B.drill.color);
      row.innerHTML =
        '<div class="upgrade-bar"></div>' +
        '<div class="stage-info">' +
          '<div class="stage-name">' +
            '<span>钻机</span>' +
            '<span class="stage-level">Lv.1</span>' +
            '<span class="tag is-perm">全局</span>' +
          '</div>' +
          '<div class="stage-sub">' +
            '<span class="stage-rate"><b>+5.0%</b> 全产线</span>' +
            '<span class="stage-gain">+5.3%</span>' +
          '</div>' +
        '</div>' +
        '<button class="buy" type="button"><span>升级</span><b>80</b></button>';

      const buy = row.querySelector('.buy');
      buy.addEventListener('click', () => this.actions.upgradeDrill());

      this.el.upgrades.appendChild(row);
      this.drillRow = {
        row,
        level: row.querySelector('.stage-level'),
        rate: row.querySelector('.stage-rate'),
        gain: row.querySelector('.stage-gain'),
        buy,
        cost: buy.querySelector('b')
      };
    }

    buildContracts() {
      this.el.contractsList.innerHTML = '';
      this.contractRows = [];
      for (const contract of B.contracts) {
        const row = document.createElement('div');
        row.className = 'contract-row';
        row.innerHTML =
          '<div class="contract-info">' +
            '<div class="contract-name"><span>' + contract.name + '</span><em>0 / ' + IM.contractTarget(this.state, contract) + '</em></div>' +
            '<div class="contract-bar"><i></i></div>' +
          '</div>' +
          '<button class="contract-btn" type="button">领取</button>';
        const btn = row.querySelector('.contract-btn');
        btn.addEventListener('click', () => this.actions.claimContract(contract.id));
        this.el.contractsList.appendChild(row);
        this.contractRows.push({
          contract,
          row,
          count: row.querySelector('.contract-name em'),
          bar: row.querySelector('.contract-bar i'),
          btn
        });
      }
    }

    buildLayerDots() {
      this.el.layerDots.innerHTML = '';
      this.layerButtons = [];
      const layers = IM.sceneLayers(this.state);
      for (let i = 0; i < layers.length; i += 1) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'layer-dot';
        btn.textContent = String(i + 1);
        btn.addEventListener('click', () => this.actions.switchLayer(i));
        this.el.layerDots.appendChild(btn);
        this.layerButtons.push(btn);
      }
    }

    bind() {
      this.el.btnHelp.addEventListener('click', () => this.showHelp());
      this.el.btnReset.addEventListener('click', () => this.showReset());
      this.el.btnDebug.addEventListener('click', () => this.showDebug());
      this.el.btnAchievements.addEventListener('click', () => this.showAchievements());
      this.el.btnLeaderboard.addEventListener('click', () => this.showLeaderboard());
      this.el.contractChip.addEventListener('click', () => this.showContracts());
      this.el.btnSound.addEventListener('click', () => {
        const on = IM.Audio.toggle();
        this.el.btnSound.textContent = '声音 ' + (on ? '开' : '关');
        this.toast(on ? '音效和 BGM 已开启' : '音效和 BGM 已关闭');
      });
      this.el.layerBtn.addEventListener('click', () => {
        if (!IM.nextLayer(this.state) && IM.canPrestige(this.state)) {
          this.showPrestige();
          return;
        }
        this.actions.unlockNextLayer();
      });
      this.el.miniAd.addEventListener('click', () => this.openBoostAd());
      this.el.adBtn.addEventListener('click', () => {
        if (IM.adDisabled(this.state)) {
          this.toast(IM.layerModifier(this.state).name + '：广告加速失效', 'is-bad');
          return;
        }
        if (this.state.boostRemaining > 0) {
          this.toast('加速中，结束后再观看');
          return;
        }
        this.openBoostAd();
      });
      this.el.drillAdTop.addEventListener('click', () => this.showDrillAd());
      this.el.pickaxeAdTop.addEventListener('click', () => this.showPickaxeAd());
      this.el.prestigeBtn.addEventListener('click', () => this.showPrestige());
      this.el.talentBtn.addEventListener('click', () => this.showTalents());
      this.el.autoSellerBtn.addEventListener('click', () => this.actions.toggleAutoSeller());
      this.el.bgmSelect.addEventListener('change', () => {
        IM.Audio.setBgmMode(this.el.bgmSelect.value);
      });
    }

    openBoostAd() {
      if (IM.adDisabled(this.state)) {
        this.toast(IM.layerModifier(this.state).name + '：广告加速失效', 'is-bad');
        return;
      }
      if (this.state.boostRemaining > 0) {
        this.toast('加速中，结束后再观看');
        return;
      }
      this.showAd();
    }

    render() {
      const s = this.state;
      let dirty = false;
      if (IM.ensureDaily(s)) dirty = true;
      if (IM.updateAchievements(s)) dirty = true;
      if (dirty) IM.save(s);
      const scene = IM.currentScene(s);
      const layers = scene.layers;
      const layer = IM.currentLayer(s);
      const mod = IM.layerModifier(s);
      const price = IM.layerPrice(s);
      const caps = IM.storageCaps(s);
      const rates = IM.rates(s);
      const bnId = IM.bottleneck(s);
      const bnStage = IM.stageById(bnId);
      const next = IM.nextLayer(s);
      const boostActive = s.boostRemaining > 0;
      const boostDuration = IM.boostDuration(s);
      const adOff = IM.adDisabled(s);

      this.el.coins.textContent = s.coins >= 1000000 ? IM.formatCompact(s.coins) : IM.formatInt(s.coins);
      this.el.depthLabel.textContent = '开采至第 ' + (s.layer + 1) + ' 层';
      this.el.walletSub.textContent =
        '累计收入 ' + IM.formatCompact(s.totalEarned) + ' 金币 · 矿价 ' + IM.formatPrice(price);
      this.el.sceneTag.textContent = scene.name + ' · 第 ' + (s.layer + 1) + ' 层 · ' + layer.depth + 'm';
      this.el.sceneHint.textContent = adOff ? mod.name + ' · 加速失效' : bnStage.name + '是瓶颈';

      this.el.veinBadge.className = 'vein-badge tone-' + (mod.tone || 'mixed');
      this.el.veinName.textContent = mod.name;
      this.el.veinDesc.textContent = mod.desc;

      const achDone = B.achievements.filter(
        (achievement) => IM.achievementDone(s, achievement)
      ).length;
      this.el.btnAchievements.textContent = '成就 ' + achDone + '/' + B.achievements.length;
      IM.Audio.onScene(scene.id);

      this.el.boostLabel.textContent = adOff ? '生产 ×1' : '生产 ×' + (boostActive ? B.ad.multiplier : 1);
      this.el.boostLabel.classList.toggle('is-on', boostActive && !adOff);
      this.el.boostCopy.textContent = adOff
        ? mod.name + '：广告加速失效'
        : (boostActive ? '加速中' : '广告可开启三倍速');
      this.el.boostTimer.textContent = boostActive
        ? (adOff ? '暂停' : '剩余 ' + IM.formatTimer(s.boostRemaining))
        : '';
      this.el.miniAd.style.display = boostActive || adOff ? 'none' : '';
      this.el.miniAd.textContent = '看广告 ×3';

      this.el.income.textContent = IM.formatRate(IM.income(s));
      this.el.bottleneck.textContent = bnStage.name;
      this.el.bottleneck.style.color = bnStage.color;
      this.el.bottleneckDot.style.background = bnStage.color;
      this.el.bottleneckDot.style.boxShadow = '0 0 8px ' + bnStage.color;

      this.el.stockU.textContent = String(Math.min(caps.underground, Math.floor(s.underground)));
      this.el.stockS.textContent = String(Math.min(caps.surface, Math.floor(s.surface)));
      this.el.capU.textContent = '/' + caps.underground;
      this.el.capS.textContent = '/' + caps.surface;

      for (const stage of B.stages) {
        const flow = this.flowNodes[stage.id];
        flow.rate.textContent = IM.formatRate(rates[stage.id]);
        flow.node.classList.toggle('is-bottleneck', stage.id === bnId);
      }

      for (const row of this.upgradeRows) {
        const stage = IM.stageById(row.id);
        const cost = IM.stageCost(s, stage);
        const preview = IM.previewGain(s, row.id);
        const level = s.levels[row.id];
        const canBuy = IM.affordable(s, cost);
        const isBottleneck = row.id === bnId;

        row.level.textContent = 'Lv.' + level;
        row.rate.innerHTML = '<b>' + IM.formatRate(IM.rateFor(s, stage)) + '</b> 矿石/秒';

        if (isBottleneck) {
          row.tag.textContent = '瓶颈';
          row.tag.className = 'tag is-bn';
          row.tag.style.display = '';
        } else {
          row.tag.style.display = 'none';
        }

        if (preview.blocked) {
          row.gain.textContent = '卡在' + IM.stageById(preview.bottleneck).name;
          row.gain.className = 'stage-gain is-zero';
        } else {
          row.gain.textContent = IM.formatPercent(preview.gain) + ' 产能';
          row.gain.className = 'stage-gain';
        }

        row.cost.textContent = IM.formatInt(cost);
        row.buy.classList.toggle('is-locked', !canBuy);
        row.buy.setAttribute('aria-disabled', String(!canBuy));
        row.row.classList.toggle('is-bottleneck', isBottleneck);
      }

      this.renderDrillRow();
      this.renderDrillCard();
      this.renderPickaxeCard();
      this.renderItemAds();
      this.renderAutoSeller();
      this.renderCartGroup();
      this.renderContracts();
      this.renderPrestigeCard();
      this.renderLayer(layers, next, layer);
      this.renderAd(adOff, boostActive, boostDuration);

      for (let i = 0; i < this.layerButtons.length; i += 1) {
        const btn = this.layerButtons[i];
        const unlocked = i < s.unlocked;
        btn.classList.toggle('is-unlocked', unlocked);
        btn.classList.toggle('is-active', i === s.layer);
        btn.setAttribute('aria-disabled', String(!unlocked));
        const info = layers[i];
        if (info) {
          btn.title = '第 ' + (i + 1) + ' 层 · ' + info.depth + 'm · 矿价 ×' + info.price.toFixed(1);
        }
      }

      if (!IM.storageAvailable() && !this.storageWarned) {
        this.storageWarned = true;
        this.toast('这个环境无法存档，建议用本地服务器打开', 'is-bad');
      }
    }

    renderDrillRow() {
      const s = this.state;
      const unlocked = IM.drillUnlocked(s);
      if (!this.drillRow) return;
      this.drillRow.row.hidden = !unlocked;
      if (!unlocked) return;

      const preview = IM.drillPreviewGain(s);
      const cost = IM.drillCost(s);
      const maxed = s.drill.level >= B.drill.maxLevel;
      const canBuy = !maxed && IM.affordable(s, cost);

      this.drillRow.level.textContent = 'Lv.' + s.drill.level;
      this.drillRow.rate.innerHTML =
        '<b>' + IM.formatPercent(IM.drillBonusPercent(s)) + '</b> 全产线';
      this.drillRow.gain.textContent = maxed ? '已满级' : IM.formatPercent(preview.gain);
      this.drillRow.cost.textContent = maxed ? '—' : IM.formatInt(cost);
      this.drillRow.buy.classList.toggle('is-locked', !canBuy);
      this.drillRow.buy.setAttribute('aria-disabled', String(!canBuy));
    }

    renderDrillCard() {
      const s = this.state;
      const unlocked = IM.drillUnlocked(s);
      this.el.drillCard.hidden = false;
      this.el.drillCard.classList.toggle('is-unlocked', unlocked);
      this.el.drillProgress.textContent = unlocked ? '已解锁' : s.drill.ads + ' / ' + B.drill.unlockAds;
      this.el.drillDesc.textContent = unlocked
        ? '全产线 +' + Math.round(IM.drillBonusPercent(s)) + '% · Lv.' + s.drill.level + ' / ' + B.drill.maxLevel
        : '看广告获得钻机：满级 Lv.10，全产线 +100%，看 3 次永久解锁。';
    }

    renderPickaxeCard() {
      const s = this.state;
      const unlocked = s.pickaxe && s.pickaxe.unlocked;
      this.el.pickaxeProgress.textContent = unlocked
        ? '已解锁'
        : (s.pickaxe ? s.pickaxe.ads : 0) + ' / ' + B.pickaxe.unlockAds;
      this.el.pickaxeDesc.textContent = unlocked
        ? '全产线 +' + Math.round(B.pickaxe.bonus * 100) + '% · 永久生效'
        : '看广告获得黄金镐：全产线 +' + Math.round(B.pickaxe.bonus * 100) + '%，看 2 次永久解锁。';
      this.el.pickaxeCard.classList.toggle('is-unlocked', unlocked);
    }

    renderItemAds() {
      const s = this.state;
      const drillReady = IM.drillUnlocked(s);
      const pickaxeReady = s.pickaxe && s.pickaxe.unlocked;
      this.el.drillAdTop.textContent = drillReady
        ? '钻机已获得'
        : '看广告获得钻机 ' + s.drill.ads + '/' + B.drill.unlockAds;
      this.el.pickaxeAdTop.textContent = pickaxeReady
        ? '黄金镐已获得'
        : '看广告获得黄金镐 ' + (s.pickaxe ? s.pickaxe.ads : 0) + '/' + B.pickaxe.unlockAds;
      this.el.drillAdTop.classList.toggle('is-done', drillReady);
      this.el.pickaxeAdTop.classList.toggle('is-done', pickaxeReady);
      this.el.itemAds.hidden = drillReady && pickaxeReady;
    }

    renderAutoSeller() {
      const s = this.state;
      const unlocked = s.autoSeller && s.autoSeller.unlocked;
      this.el.autoSellerCard.hidden = !unlocked;
      if (!unlocked) return;
      const enabled = s.autoSeller.enabled;
      const rate = IM.autoSellerRate(s);
      this.el.autoSellerTag.textContent = enabled
        ? IM.formatRate(rate) + '/秒 · 80%'
        : '已暂停';
      this.el.autoSellerBtn.textContent = enabled
        ? '已开启 · 点击关闭'
        : '已关闭 · 点击开启';
      this.el.autoSellerCard.classList.toggle('is-off', !enabled);
    }

    renderCartGroup() {
      const unlocked = this.state.cartGroup && this.state.cartGroup.unlocked;
      this.el.cartCard.hidden = !unlocked;
      const elevator = this.state.doubleElevator && this.state.doubleElevator.unlocked;
      this.el.elevatorCard.hidden = !elevator;
    }

    renderContracts() {
      const s = this.state;
      let claimedCount = 0;
      let claimable = false;
      for (const item of this.contractRows) {
        const contract = item.contract;
        const progress = IM.contractProgress(s, contract);
        const target = IM.contractTarget(s, contract);
        const claimed = Boolean(s.daily.claimed[contract.id]);
        const complete = progress >= target;
        if (claimed) claimedCount += 1;
        if (complete && !claimed) claimable = true;

        item.count.textContent = Math.floor(progress) + ' / ' + target;
        item.bar.style.width = Math.min(100, (progress / target) * 100).toFixed(1) + '%';
        item.btn.disabled = !complete || claimed;
        item.btn.classList.toggle('is-claimed', claimed);
        if (claimed) {
          item.btn.textContent = '已领取';
        } else if (complete) {
          item.btn.textContent = '领取 +' + IM.formatCompact(IM.contractReward(s));
        } else {
          item.btn.textContent = '进行中';
        }
      }

      this.el.contractsCount.textContent = claimedCount + ' / ' + B.contracts.length;
      this.el.contractChip.textContent = claimable
        ? '合同 · 可领取'
        : '合同 ' + claimedCount + '/' + B.contracts.length + ' · 查看';
      this.el.contractChip.classList.toggle('is-ready', claimable);
      if (s.daily.bonusClaimed) {
        this.el.contractsBonus.textContent = '今日全部完成 · 天赋点已领取';
      } else if (IM.talentsMaxed(s)) {
        this.el.contractsBonus.textContent = '天赋已满 · 合同只给金币';
      } else {
        this.el.contractsBonus.textContent = '全部完成 +1 天赋点';
      }
    }

    renderPrestigeCard() {
      const s = this.state;
      const can = IM.canPrestige(s);
      const coreReady = IM.coreComplete(s);
      const atTop = s.unlocked >= B.prestige.minLayers;
      const shown = can || atTop || s.prestige.resets > 0;
      this.el.prestigeCard.hidden = !shown;
      if (!shown) return;

      const points = IM.prestigePoints(s);
      const maxed = IM.talentsMaxed(s);
      const nextScene = IM.nextScene(s);
      if (can) {
        this.el.prestigeTag.textContent = '可转生';
        this.el.prestigeText.innerHTML = maxed
          ? '矿脉核心已采完 · 天赋已满，本次转生不再获得天赋点'
          : '矿脉核心已采完 · 本次转生可获得 <b>' + points + '</b> 天赋点' +
            (nextScene ? '，并进入 <b>' + nextScene.name + '</b>' : '，继续留在 ' + IM.currentScene(s).name);
        this.el.prestigeBtn.disabled = false;
        this.el.prestigeBtn.textContent = maxed ? '转生 · 天赋已满' : '转生 · +' + points + ' 点';
      } else if (atTop && !coreReady) {
        const target = IM.coreTarget(s);
        this.el.prestigeTag.textContent = '核心开采中';
        this.el.prestigeText.innerHTML =
          '第 4 层矿脉核心 <b>' + Math.floor(Math.min(target, s.core || 0)) + ' / ' + target + '</b>，采完才能转生。';
        this.el.prestigeBtn.disabled = true;
        this.el.prestigeBtn.textContent = '采完核心可转生';
      } else {
        this.el.prestigeTag.textContent = '已转生 ' + s.prestige.resets + ' 次';
        this.el.prestigeText.innerHTML =
          '再次开拓到第 4 层并采完核心即可转生。已累计 <b>' + s.prestige.totalPoints + '</b> 天赋点。';
        this.el.prestigeBtn.disabled = true;
        this.el.prestigeBtn.textContent = '达到第 4 层后可转生';
      }
      this.el.talentBtn.textContent = s.prestige.points > 0
        ? '天赋树 · ' + s.prestige.points + ' 点'
        : '天赋树';
    }

    renderLayer(layers, next, layer) {
      const s = this.state;
      if (next) {
        const cost = IM.layerUnlockCost(s);
        this.el.layerBtnText.textContent = '开拓第 ' + (s.unlocked + 1) + ' 层 · ' + IM.formatInt(cost) + ' 金币';
        this.el.layerFill.style.width = Math.min(100, (s.coins / cost) * 100).toFixed(1) + '%';
        this.el.layerBtn.classList.toggle('is-ready', IM.affordable(s, cost));
        this.el.layerBtn.classList.remove('is-done');
        this.el.layerBtn.disabled = false;
        if (IM.affordable(s, cost)) {
          this.el.layerHint.innerHTML = '金币充足 · 下一层基础矿价 <b>×' + (next.price / layer.price).toFixed(1) + '</b>';
        } else {
          this.el.layerHint.innerHTML =
            '开拓下一层还需 <b>' + IM.formatInt(Math.ceil(cost - s.coins)) + '</b> 金币 · 深层矿价更高';
        }
      } else {
        if (IM.coreComplete(s)) {
          this.el.layerFill.style.width = '100%';
          const points = IM.prestigePoints(s);
          const maxed = IM.talentsMaxed(s);
          this.el.layerBtnText.textContent = maxed ? '转生 · 天赋已满' : '转生 · +' + points + ' 天赋点';
          this.el.layerBtn.classList.add('is-ready');
          this.el.layerBtn.classList.remove('is-done');
          this.el.layerBtn.disabled = false;
          this.el.layerHint.innerHTML = '矿脉核心已采完 · 转生后保留钻机、黄金镐、已解锁设备和天赋';
        } else {
          const target = IM.coreTarget(s);
          const progress = Math.min(target, s.core || 0);
          this.el.layerFill.style.width = Math.min(100, (progress / target) * 100).toFixed(1) + '%';
          this.el.layerBtnText.textContent = '矿脉核心 ' + Math.floor(progress) + ' / ' + target;
          this.el.layerBtn.classList.remove('is-ready');
          this.el.layerBtn.classList.add('is-done');
          this.el.layerBtn.disabled = true;
          this.el.layerHint.innerHTML = '在第 4 层继续采矿，采完核心后才能转生';
        }
      }
    }

    renderAd(adOff, boostActive, boostDuration) {
      const durationLabel = minutesLabel(boostDuration);
      if (adOff) {
        const mod = IM.layerModifier(this.state);
        this.el.adDurationTag.textContent = '失效';
        this.el.adBtn.textContent = mod.name + ' · 广告加速失效';
        this.el.adBtn.classList.remove('is-active');
        this.el.adBtn.classList.add('is-suppressed');
        return;
      }

      this.el.adBtn.classList.remove('is-suppressed');
      this.el.adDurationTag.textContent = durationLabel;
      if (boostActive) {
        this.el.adBtn.textContent = '加速中 · ' + IM.formatTimer(this.state.boostRemaining);
        this.el.adBtn.classList.add('is-active');
      } else {
        this.el.adBtn.textContent = '看广告，生产 ×3 持续 ' + durationLabel;
        this.el.adBtn.classList.remove('is-active');
      }
    }

    toast(message, kind) {
      const node = document.createElement('div');
      node.className = 'toast' + (kind ? ' ' + kind : '');
      node.textContent = message;
      this.el.toastWrap.appendChild(node);

      while (this.el.toastWrap.children.length > 3) {
        this.el.toastWrap.removeChild(this.el.toastWrap.firstElementChild);
      }

      window.setTimeout(() => {
        node.classList.add('is-out');
        window.setTimeout(() => {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 200);
      }, 2300);
    }

    shake() {
      const card = document.querySelector('.scene-card');
      if (!card) return;
      card.classList.remove('is-shake');
      void card.offsetWidth;
      card.classList.add('is-shake');
      window.setTimeout(() => card.classList.remove('is-shake'), 260);
    }

    showModal(html, options) {
      const opts = options || {};
      const previous = this.el.modalRoot.querySelector('.modal');
      const previousScroll = previous ? previous.scrollTop : 0;
      this.clearModal();
      this.el.modalRoot.innerHTML =
        '<div class="modal-backdrop"><div class="modal' + (opts.instant ? ' is-instant' : '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';

      const backdrop = this.el.modalRoot.querySelector('.modal-backdrop');
      const modal = this.el.modalRoot.querySelector('.modal');
      if (opts.instant) modal.scrollTop = previousScroll;
      this.modalCloseCallback = opts.onClose || null;

      modal.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => this.closeModal());
      });

      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop && opts.dismissible !== false) {
          this.closeModal();
        }
      });

      return modal;
    }

    clearModal() {
      if (this.adTimer) {
        window.clearInterval(this.adTimer);
        this.adTimer = null;
      }
      this.el.modalRoot.innerHTML = '';
      this.modalCloseCallback = null;
    }

    closeModal() {
      const callback = this.modalCloseCallback;
      this.clearModal();
      if (callback) callback();
    }

    showContracts() {
      IM.ensureDaily(this.state);
      const s = this.state;
      let rows = '';
      let claimedCount = 0;
      for (const contract of B.contracts) {
        const progress = IM.contractProgress(s, contract);
        const target = IM.contractTarget(s, contract);
        const claimed = Boolean(s.daily.claimed[contract.id]);
        const complete = progress >= target;
        if (claimed) claimedCount += 1;
        const btnText = claimed
          ? '已领取'
          : complete
            ? '领取 +' + IM.formatCompact(IM.contractReward(s))
            : '进行中';
        rows +=
          '<div class="contract-row">' +
            '<div class="contract-info">' +
              '<div class="contract-name"><span>' + contract.name + '</span><em>' + Math.floor(progress) + ' / ' + target + '</em></div>' +
              '<div class="contract-bar"><i style="width:' + Math.min(100, (progress / target) * 100).toFixed(1) + '%"></i></div>' +
            '</div>' +
            '<button class="contract-btn' + (claimed ? ' is-claimed' : '') + '" type="button" data-contract="' + contract.id + '"' +
              (!complete || claimed ? ' disabled' : '') + '>' + btnText + '</button>' +
          '</div>';
      }

      const bonusText = s.daily.bonusClaimed
        ? '今日全部完成 · 天赋点已领取'
        : IM.talentsMaxed(s)
          ? '天赋已满 · 合同只给金币'
          : '全部完成 +1 天赋点';

      this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">DAILY CONTRACTS</div>' +
        '<h2>每日合同 · ' + claimedCount + ' / ' + B.contracts.length + '</h2>' +
        '<p>按本地日期重置。每天 3 个，全部完成额外 +1 天赋点。</p>' +
        '<div class="contracts-list">' + rows + '</div>' +
        '<p class="fine">' + bonusText + '</p>' +
        '<div class="modal-actions"><button class="modal-btn is-ghost" type="button" data-close>关闭</button></div>',
        { dismissible: true }
      );

      for (const btn of this.el.modalRoot.querySelectorAll('[data-contract]')) {
        btn.addEventListener('click', () => this.actions.claimContract(btn.dataset.contract));
      }
    }

    showLeaderboard() {
      const s = this.state;
      const ranked = s.prestige.resets >= 1;
      const entries = B.leaderboard.map((entry) => ({
        name: entry.name,
        resets: entry.resets,
        seconds: entry.seconds,
        player: false
      }));
      if (ranked) {
        entries.push({
          name: '你',
          resets: s.prestige.resets,
          seconds: s.playSeconds,
          player: true
        });
      }
      entries.sort((a, b) => b.resets - a.resets || a.seconds - b.seconds);

      let rows = '';
      entries.forEach((entry, index) => {
        rows +=
          '<div class="lb-row' + (entry.player ? ' is-player' : '') + '">' +
            '<div class="lb-rank">' + (index + 1) + '</div>' +
            '<div class="lb-name">' + entry.name + '</div>' +
            '<div class="lb-meta"><b>' + entry.resets + '</b> 次 · ' + IM.formatOfflineTime(entry.seconds) + '</div>' +
          '</div>';
      });

      if (!ranked) {
        rows +=
          '<div class="lb-row is-player">' +
            '<div class="lb-rank">—</div>' +
            '<div class="lb-name">你</div>' +
            '<div class="lb-meta">完成 1 次转生后上榜</div>' +
          '</div>';
      }

      this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">LEADERBOARD</div>' +
        '<h2>转生排行榜</h2>' +
        '<p>按转生次数排序，同次数看总用时。完成第一次转生后才会进入榜单。当前是本地预演数据，后面接 TapTap 排行榜时替换。</p>' +
        '<div class="leaderboard-list">' + rows + '</div>' +
        '<div class="modal-actions"><button class="modal-btn is-ghost" type="button" data-close>关闭</button></div>',
        { dismissible: true }
      );
    }

    showAchievements() {
      const s = this.state;
      let done = 0;
      let rows = '';
      for (const achievement of B.achievements) {
        const complete = IM.achievementDone(s, achievement);
        if (complete) done += 1;
        rows +=
          '<div class="ach-row' + (complete ? ' is-done' : '') + '">' +
            '<div class="ach-mark">' + (complete ? '✓' : '·') + '</div>' +
            '<div><div class="ach-name">' + achievement.name + '</div><div class="ach-desc">' + achievement.desc + '</div></div>' +
          '</div>';
      }

      this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">ACHIEVEMENTS</div>' +
        '<h2>成就 · ' + done + ' / ' + B.achievements.length + '</h2>' +
        '<p>成就只记录里程碑，不提供数值奖励；先让每一局有可看的目标。</p>' +
        '<div class="ach-list">' + rows + '</div>' +
        '<div class="modal-actions"><button class="modal-btn is-ghost" type="button" data-close>关闭</button></div>',
        { dismissible: true }
      );
    }

    showHelp() {
      this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">HOW TO PLAY</div>' +
        '<h2>矿场运转说明</h2>' +
        '<p>矿石要经过三段设备才能变成金币，<b>实际产能由最慢的一段决定</b>。</p>' +
        '<ul class="help-list">' +
          '<li><span>01</span><span><b>采矿</b> 把矿石送进地下仓。地下仓满了，采矿就会停。</span></li>' +
          '<li><span>02</span><span><b>电梯</b> 把矿石从地下仓送到地面仓。地面仓满了，电梯也会停。</span></li>' +
          '<li><span>03</span><span><b>运输</b> 把地面仓的矿石卖成金币，矿价由当前矿层决定。</span></li>' +
        '</ul>' +
        '<p>升级按钮上的 <span class="green">+x%</span> 是真实产能提升；如果显示<b>“卡在某段”</b>，说明该段不是瓶颈，先升卡住的那一段。</p>' +
        '<p><b>矿脉</b>：每层随机一个词条，会改矿价、产速、仓容或广告；层按钮上方能看到本层规则。</p>' +
        '<p><b>钻机</b>：看 3 次广告永久解锁，随后可以升级，给全产线提供固定加成；钻机等级不会在转生时重置。</p>' +
        '<p><b>转生</b>：开拓到第 4 层后可选。重置金币、设备、矿层、仓库和加速，保留钻机以及已解锁的自动售矿机/矿车编组/双层电梯、天赋和累计进度，进入下一座矿区。</p>' +
        '<p><b>每日合同</b>：每天 3 个，全部完成额外 +1 天赋点；按本地日期重置。</p>' +
        '<p>广告加速只在前台计时，切后台会暂停。离线按基础产率结算，最多 4 小时；离线效率可由天赋提升。</p>' +
        '<div class="modal-actions"><button class="modal-btn is-primary" type="button" data-close>知道了</button></div>',
        { dismissible: true }
      );
    }

    showReset() {
      this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">RESET SAVE</div>' +
        '<h2>清空存档？</h2>' +
        '<p>这会删除整个存档，包括钻机、天赋和矿区进度。转生请使用第 4 层后的“转生”按钮。</p>' +
        '<div class="modal-actions">' +
          '<button class="modal-btn is-ghost" type="button" data-close>再想想</button>' +
          '<button class="modal-btn is-primary" type="button" data-confirm>清空并重开</button>' +
        '</div>',
        { dismissible: true }
      );
      this.el.modalRoot.querySelector('[data-confirm]').addEventListener('click', () => {
        this.closeModal();
        this.actions.reset();
      });
    }

    showOffline(result) {
      const amount = IM.formatInt(result.coins);
      const time = IM.formatOfflineTime(result.rawSeconds || result.seconds);
      const paidTime = IM.formatOfflineTime(result.seconds);
      const efficiency = Math.round(IM.offlineEfficiency(this.state) * 100);
      const capNote = result.capped
        ? '已按 ' + paidTime + ' 上限结算 · 离线效率 ' + efficiency + '%'
        : '离线效率 ' + efficiency + '% · 结算产率 ' + IM.formatRate(result.rate) + '/秒';

      this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">WELCOME BACK</div>' +
        '<h2>离线收益</h2>' +
        '<p>你离开了 <b>' + time + '</b>，矿场按基础产率继续运转。</p>' +
        '<div class="offline-box">' +
          '<div class="ob-label">获得金币</div>' +
          '<div class="ob-amount">+' + amount + '</div>' +
          '<div class="ob-time">' + capNote + '</div>' +
        '</div>' +
        '<div class="modal-actions"><button class="modal-btn is-primary" type="button" data-close>收下</button></div>',
        { dismissible: true }
      );
    }

    showRewardedAd(config) {
      let left = 5;
      let claimed = false;
      let finished = false;
      if (IM.Analytics) IM.Analytics.track('ad_start', { title: config.title });
      IM.Audio.pauseForAd();

      const modal = this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">' + (config.kicker || 'REWARDED VIDEO') + '</div>' +
        '<h2>' + config.title + '</h2>' +
        '<p>' + config.description + '</p>' +
        '<p class="ad-auto-note">看完自动发奖，不需要再点领取；关闭不会丢奖励。</p>' +
        '<div class="ad-stage" data-label="' + (config.stageLabel || 'REWARDED AD') + '"><span class="ad-count">5s</span></div>' +
        '<div class="ad-progress"><i></i></div>' +
        '<div class="modal-actions">' +
          '<button class="modal-btn is-primary" type="button" data-claim disabled>广告播放中…</button>' +
        '</div>',
        {
          dismissible: true,
          onClose: () => {
            IM.Audio.resumeAfterAd();
            if (finished && !claimed) {
              claimed = true;
              if (IM.Analytics) IM.Analytics.track('ad_complete', { title: config.title, auto: true });
              config.onReward();
            }
            if (!claimed && IM.Analytics) {
              IM.Analytics.track('ad_abort', { title: config.title, finished });
            }
            if (!claimed) {
              this.toast(finished ? '奖励已自动发放' : '完整观看才能领取奖励', finished ? 'is-gold' : 'is-bad');
            }
          }
        }
      );

      const count = modal.querySelector('.ad-count');
      const progress = modal.querySelector('.ad-progress i');
      const claim = modal.querySelector('[data-claim]');

      const grantReward = () => {
        if (claimed) return;
        claimed = true;
        if (IM.Analytics) IM.Analytics.track('ad_complete', { title: config.title, auto: true });
        config.onReward();
      };

      claim.addEventListener('click', () => {
        if (!claimed && finished) grantReward();
        this.closeModal();
      });

      this.adTimer = window.setInterval(() => {
        left = Math.max(0, left - 0.1);
        const played = 1 - left / 5;
        progress.style.width = (played * 100).toFixed(1) + '%';
        count.textContent = Math.ceil(left) + 's';

        if (left <= 0) {
          window.clearInterval(this.adTimer);
          this.adTimer = null;
          finished = true;
          grantReward();
          count.textContent = '已发放';
          claim.disabled = false;
          claim.textContent = '关闭';
        }
      }, 100);
    }

    showAd() {
      if (IM.adDisabled(this.state)) {
        this.toast(IM.layerModifier(this.state).name + '：广告加速失效', 'is-bad');
        return;
      }
      const durationLabel = minutesLabel(IM.boostDuration(this.state));
      this.showRewardedAd({
        title: '测试激励广告',
        description: '首版使用 5 秒测试广告，完整看完才能领取；正式版本再接入 TapTap / 穿山甲激励视频。',
        stageLabel: 'TEST REWARDED AD',
        rewardText: '领取 ×3 加速（' + durationLabel + '）',
        onReward: () => this.actions.grantBoost()
      });
    }

    showDrillAd() {
      const s = this.state;
      if (IM.drillUnlocked(s)) return;
      const next = Math.min(B.drill.unlockAds, s.drill.ads + 1);
      this.showRewardedAd({
        title: '钻机广告',
        description: '看 3 次广告永久解锁钻机。每次完整观看计 1 次进度，当前 ' + s.drill.ads + ' / ' + B.drill.unlockAds + '。',
        stageLabel: 'DRILL RIG',
        rewardText: '领取钻机进度（' + next + ' / ' + B.drill.unlockAds + '）',
        onReward: () => this.actions.watchDrillAd()
      });
    }

    showPickaxeAd() {
      const s = this.state;
      if (s.pickaxe && s.pickaxe.unlocked) return;
      const next = Math.min(B.pickaxe.unlockAds, (s.pickaxe ? s.pickaxe.ads : 0) + 1);
      this.showRewardedAd({
        title: '黄金镐广告',
        description: '看 2 次广告永久解锁黄金镐。每次完整观看计 1 次进度，当前 ' +
          (s.pickaxe ? s.pickaxe.ads : 0) + ' / ' + B.pickaxe.unlockAds + '。',
        stageLabel: 'GOLDEN PICKAXE',
        rewardText: '领取黄金镐进度（' + next + ' / ' + B.pickaxe.unlockAds + '）',
        onReward: () => this.actions.watchPickaxeAd()
      });
    }

    showPrestige() {
      const s = this.state;
      if (s.unlocked < B.prestige.minLayers) {
        this.toast('需要先开拓到第 4 层', 'is-bad');
        return;
      }
      if (!IM.coreComplete(s)) {
        this.toast('先采完第 4 层的矿脉核心', 'is-bad');
        return;
      }
      const points = IM.prestigePoints(s);
      const maxed = IM.talentsMaxed(s);
      const scene = IM.currentScene(s);
      const nextScene = IM.nextScene(s);
      const nextUnlock = s.prestige.resets === 0
        ? '自动售矿机'
        : s.prestige.resets === 1
          ? '矿车编组'
          : s.prestige.resets === 2
            ? '双层电梯'
            : '';

      this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">PRESTIGE</div>' +
        '<h2>转生 · 新矿区</h2>' +
        '<p>当前矿区：<b>' + scene.name + '</b>，本轮收入 <b>' + IM.formatCompact(s.runEarned) +
          '</b>，' + (maxed ? '天赋已满，本次不再获得天赋点。' : '本次可获得 <span class="gold">' + points + '</span> 天赋点。') + '</p>' +
        '<div class="prestige-box">' +
          '<div class="pb-row"><span>重置</span><b>金币 · 设备 · 矿层 · 仓库 · 加速</b></div>' +
          '<div class="pb-row"><span>保留</span><b>钻机解锁 · 已解锁的转生设备 · 天赋 · 累计收入</b></div>' +
          '<div class="pb-row"><span>前往</span><b>' + (nextScene ? nextScene.name : scene.name + '（最深矿区）') + '</b></div>' +
        '</div>' +
        (nextUnlock ? '<p>本次转生还会永久解锁 <b>' + nextUnlock + '</b>。</p>' : '') +
        '<div class="modal-actions">' +
          '<button class="modal-btn is-ghost" type="button" data-close>再想想</button>' +
          '<button class="modal-btn is-primary" type="button" data-prestige>' + (maxed ? '确认转生' : '确认转生 · +' + points + ' 点') + '</button>' +
        '</div>',
        { dismissible: true }
      );
      this.el.modalRoot.querySelector('[data-prestige]').addEventListener('click', () => {
        this.actions.prestige();
      });
    }

    showTalents(instant) {
      const s = this.state;
      const points = s.prestige.points;
      let recommendId = null;
      if ((s.prestige.talents.transport || 0) < 1) recommendId = 'transport';
      else if ((s.prestige.talents.global || 0) < 1) recommendId = 'global';
      else if ((s.prestige.talents.offline || 0) < 1) recommendId = 'offline';
      else if ((s.prestige.talents.startCoins || 0) < 1) recommendId = 'startCoins';

      const branches = {};
      for (const talent of B.prestige.talents) {
        if (!branches[talent.branch]) branches[talent.branch] = [];
        branches[talent.branch].push(talent);
      }

      let body = '';
      for (const branch of BRANCH_ORDER) {
        const talents = branches[branch];
        if (!talents) continue;
        body += '<div class="talent-branch"><div class="talent-branch-name">' + branch + '</div><div class="talent-grid">';
        for (const talent of talents) {
          const level = s.prestige.talents[talent.id] || 0;
          const maxed = level >= talent.max;
          const available = IM.talentAvailable(s, talent);
          const canBuy = available && !maxed && points > 0;
          let buttonText = '升级 · 1 点';
          if (maxed) buttonText = '已满级';
          else if (!available) buttonText = '前置未满足';
          else if (points < 1) buttonText = '缺少天赋点';

          let pips = '';
          for (let i = 0; i < talent.max; i += 1) {
            pips += '<i class="' + (i < level ? 'on' : '') + '"></i>';
          }

          body +=
            '<div class="talent-node' + (maxed ? ' is-maxed' : '') + (available ? '' : ' is-locked') + '">' +
              '<div class="tn-head"><span>' + talent.name + (recommendId === talent.id ? ' <em class="tn-recommend">推荐</em>' : '') + '</span><span class="tn-level">' + level + ' / ' + talent.max + '</span></div>' +
              '<p>' + talent.effect + '</p>' +
              '<div class="tn-pips">' + pips + '</div>' +
              (!available && talent.reqText ? '<div class="tn-req">' + talent.reqText + '</div>' : '') +
              '<button class="tn-btn" type="button" data-talent="' + talent.id + '"' + (canBuy ? '' : ' disabled') + '>' + buttonText + '</button>' +
            '</div>';
        }
        body += '</div></div>';
      }

      const modal = this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">TALENT TREE</div>' +
        '<h2>天赋树</h2>' +
        '<div class="talent-points"><span>可用天赋点</span><b>' + points + '</b><em>累计 ' + s.prestige.totalPoints + '</em><button class="talent-respec" type="button" data-respec>返还</button></div>' +
        '<p class="talent-tip">推荐路线：运输强化 1 → 全局协同 1 → 离线管理 / 启动资金。卡层时再补对应单段。</p>' +
        body +
        '<div class="modal-actions"><button class="modal-btn is-ghost" type="button" data-close>关闭</button></div>',
        { dismissible: true, instant: Boolean(instant) }
      );
      modal.classList.add('talent-modal');

      modal.querySelectorAll('[data-talent]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.upgradeTalent(btn.dataset.talent));
      });
      const respec = modal.querySelector('[data-respec]');
      if (respec) {
        respec.addEventListener('click', () => this.actions.resetTalents());
      }
    }

    showDebug() {
      const modal = this.showModal(
        '<button class="modal-close" type="button" data-close>×</button>' +
        '<div class="modal-kicker">DEBUG TOOLS</div>' +
        '<h2>原型调试</h2>' +
        '<p>用来快速验证中后期节奏，正式版本会移除。</p>' +
        '<div class="debug-grid">' +
          '<button class="modal-btn" type="button" data-debug="coins">+1,000 金币</button>' +
          '<button class="modal-btn" type="button" data-debug="levels">设备 +5 级</button>' +
          '<button class="modal-btn" type="button" data-debug="offline">模拟离线 1 小时</button>' +
          '<button class="modal-btn" type="button" data-debug="unlock">解锁下一层</button>' +
          '<button class="modal-btn" type="button" data-debug="drill">解锁钻机</button>' +
          '<button class="modal-btn" type="button" data-debug="talents">+5 天赋点</button>' +
          '<button class="modal-btn is-ghost" type="button" data-debug="talentTree">查看天赋树</button>' +
          '<button class="modal-btn is-ghost" type="button" data-debug="reset">清空存档</button>' +
          '<button class="modal-btn is-ghost" type="button" data-close>关闭</button>' +
        '</div>' +
        '<p class="debug-note">修改只影响本机存档。当前版本 ' + B.version + '。</p>',
        { dismissible: true }
      );

      modal.querySelectorAll('[data-debug]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const action = btn.dataset.debug;
          if (action === 'reset') {
            this.closeModal();
            this.actions.reset();
            return;
          }
          if (action === 'talentTree') {
            this.closeModal();
            this.showTalents();
            return;
          }
          this.closeModal();
          if (action === 'coins') this.actions.debugCoins(1000);
          if (action === 'levels') this.actions.debugLevels(5);
          if (action === 'offline') this.actions.debugOffline(3600);
          if (action === 'unlock') this.actions.debugUnlock();
          if (action === 'drill') this.actions.debugUnlockDrill();
          if (action === 'talents') this.actions.debugTalentPoints(5);
        });
      });
    }
  }

  IM.GameUI = GameUI;
})(window.IM = window.IM || {});
