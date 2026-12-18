/* Hi5 Phaser sample: every SDK feature a portal checks, on one screen. */
(function () {
  'use strict';
  // Key unique to this game: some portals serve every game from one origin, so a generic key such as 'progress'
  // can hold another game's save. Check the shape of whatever comes back before using it.
  var SAVE_KEY = 'hi5_phaser_sample_v1';
  function fresh() { return { v: 1, coins: 0, level: 1 }; }
  var state = fresh();
  function isCount(n, min) { return typeof n === 'number' && Math.floor(n) === n && n >= min && n < 1e9; }
  // Returns the save if it is this game's v1 shape, otherwise null (corrupt, older schema or another game's data).
  function parseSave(s) {
    var d; try { d = JSON.parse(s); } catch (e) { return null; }
    if (!d || typeof d !== 'object' || d.v !== 1 || !isCount(d.coins, 0) || !isCount(d.level, 1)) return null;
    return { v: 1, coins: d.coins, level: d.level };
  }

  function save() { return Hi5.save(SAVE_KEY, JSON.stringify(state)); }
  var actions = {};

  // Test hooks for the QA tool's scenario tests (h5-tests.json). They only answer under the QA tool's fake portal.
  Hi5.qa.register('next', function () { actions.next(); return 'ok'; });
  Hi5.qa.register('reward', function () { actions.reward(); return 'ok'; });
  Hi5.qa.register('level', function () { return String(state.level); });
  Hi5.qa.register('coins', function () { return String(state.coins); });

  var Boot = {
    key: 'Boot',
    preload: function () {
      this.hi5.trackLoading(this);   // loading bar of the portal
      this.load.audio('music', './music.wav');
    },
    create: function () {
      var scene = this;
      // Saves are read before the game says it is ready.
      Hi5.load(SAVE_KEY).then(function (s) {
        var d = s ? parseSave(s) : null;
        if (d) state = d;
        else if (s) console.warn('[sample] save ignored: not this game\'s format');
        scene.scene.start('Main');
      });
    }
  };

  var Main = {
    key: 'Main',
    create: function () {
      var s = this, W = this.scale.width;
      this.music = this.sound.add('music', { loop: true, volume: 0.5 });
      this.music.play();

      this.add.text(W / 2, 40, 'Hi5 Phaser sample', { fontSize: '28px', color: '#ffffff' }).setOrigin(0.5);
      // Three short lines, wrapped to the canvas, so the status never runs off the sides.
      this.info = this.add.text(W / 2, 92, '', { fontSize: '16px', color: '#ffd400', align: 'center', wordWrap: { width: W - 32 } }).setOrigin(0.5);
      // A spinning square shows whether the game loop runs (it stops while an ad is open).
      this.spinner = this.add.rectangle(W / 2, 168, 40, 40, 0x4fc3f7);

      actions.next = function () {
        Hi5.levelCompleted(String(state.level));
        state.level++; save();
        return Hi5.showInterstitial('level_end').then(function () { Hi5.levelStarted(String(state.level)); });
      };
      actions.reward = function () {
        // Standard analytics events (docs/api/iap-analytics.md). Never track game_ready or level_* here: Hi5.levelCompleted etc. already report them.
        Hi5.analytics.track('ad_offer_shown', { placement: 'coins', type: 'rewarded' });
        return Hi5.showRewarded('coins').then(function (earned) {
          if (earned) { state.coins += 10; save(); Hi5.analytics.track('currency_earned', { currency: 'coins', amount: 10, source: 'rewarded_ad' }); }
        });
      };
      var y = 230, gap = 56;
      button(this, W / 2, y, 'Next level (interstitial)', actions.next);
      button(this, W / 2, y + gap, 'Watch ad: +10 coins (rewarded)', actions.reward);
      this.muteBtn = button(this, W / 2, y + gap * 2, '', function () { s.gameMute = !s.gameMute; Hi5.setAudioMute(s.gameMute); });
      button(this, W / 2, y + gap * 3, 'Reset save', function () { state = fresh(); return save(); });
      this.gameMute = false;

      Hi5.gameReady();
      Hi5.levelStarted(String(state.level));
    },
    update: function (time, delta) {
      this.spinner.rotation += delta * 0.003;
      var line = 'Platform: ' + (Hi5.platform || '...') + '\nLevel ' + state.level + '   Coins ' + state.coins +
        '\npaused ' + Hi5.isPaused + '   muted ' + Hi5.isMuted;
      if (line !== this.lastInfo) { this.lastInfo = line; this.info.setText(line); }
      this.muteBtn.label.setText(this.gameMute ? 'Sound: off' : 'Sound: on');
    }
  };

  function button(scene, x, y, text, onClick) {
    var bg = scene.add.rectangle(x, y, 380, 44, 0x3949ab).setInteractive({ useHandCursor: true });
    var label = scene.add.text(x, y, text, { fontSize: '18px', color: '#ffffff' }).setOrigin(0.5);
    var busy = false;
    bg.on('pointerup', function () {
      if (busy) return;
      busy = true; bg.setFillStyle(0x283593);
      Promise.resolve(onClick()).then(function () { busy = false; bg.setFillStyle(0x3949ab); });
    });
    return { bg: bg, label: label };
  }

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#1b1d2b',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 480, height: 480 },
    scene: [Boot, Main],
    plugins: { global: [Hi5Phaser.pluginConfig()] }
  });
})();
