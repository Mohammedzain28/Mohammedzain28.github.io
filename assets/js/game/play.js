/*
	Play page controller: starts the game, shows live stats,
	handles touch controls and the leaderboard.

	GitHub Pages only serves static files, so the leaderboard is saved
	in the browser's localStorage (scores stay on this device).
*/
(function () {
	'use strict';

	var STORAGE_KEY = 'cannonShooter.leaderboard.v1';
	var NAME_KEY = 'cannonShooter.playerName';
	var MAX_ENTRIES = 10;

	function $(id) { return document.getElementById(id); }

	// ---------------- Leaderboard storage ----------------
	var Leaderboard = {
		load: function () {
			try {
				var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
				return Array.isArray(data) ? data : [];
			} catch (e) { return []; }
		},
		save: function (entries) {
			try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch (e) { /* storage full or blocked */ }
		},
		add: function (entry) {
			var entries = this.load();
			entries.push(entry);
			// Fastest time first; better accuracy breaks ties
			entries.sort(function (a, b) { return a.time - b.time || b.accuracy - a.accuracy; });
			entries = entries.slice(0, MAX_ENTRIES);
			this.save(entries);
			return entries.indexOf(entry);
		},
		clear: function () { this.save([]); }
	};

	function render(highlightIndex) {
		var entries = Leaderboard.load();
		var body = $('leaderboard-body');
		body.innerHTML = '';

		if (!entries.length) {
			var tr = document.createElement('tr');
			var td = document.createElement('td');
			td.colSpan = 5;
			td.textContent = 'No scores yet — be the first!';
			tr.appendChild(td);
			body.appendChild(tr);
			$('best-time').textContent = '—';
			return;
		}

		entries.forEach(function (e, i) {
			var tr = document.createElement('tr');
			if (i === highlightIndex) tr.className = 'highlight';
			[String(i + 1), e.name, e.time.toFixed(2) + 's', e.accuracy + '%', e.date].forEach(function (text) {
				var td = document.createElement('td');
				td.textContent = text; // textContent: player names can't inject HTML
				tr.appendChild(td);
			});
			body.appendChild(tr);
		});
		$('best-time').textContent = entries[0].time.toFixed(2) + 's';
	}

	// ---------------- Win dialog ----------------
	var pendingResult = null;

	function showWinForm(stats) {
		pendingResult = stats;
		$('win-time').textContent = stats.time.toFixed(2) + 's';
		$('win-accuracy').textContent = stats.accuracy + '%';
		$('win-shots').textContent = stats.shots;
		$('win-form').classList.add('visible');
		var input = $('player-name');
		input.value = localStorage.getItem(NAME_KEY) || '';
		setTimeout(function () { input.focus(); input.select(); }, 50);
	}

	function hideWinForm() {
		$('win-form').classList.remove('visible');
		pendingResult = null;
		$('game-canvas').focus();
	}

	// ---------------- Start ----------------
	document.addEventListener('DOMContentLoaded', function () {
		var canvas = $('game-canvas');

		var game = new window.CannonShooter.Game(canvas, {
			onUpdate: function (s) {
				$('stat-score').textContent = s.score + ' / ' + window.CannonShooter.WIN_SCORE;
				$('stat-time').textContent = s.time.toFixed(1) + 's';
				$('stat-accuracy').textContent = s.shots ? s.accuracy + '%' : '—';
				$('score-bar').style.width = Math.min(100, s.score / window.CannonShooter.WIN_SCORE * 100) + '%';
			},
			onWin: showWinForm,
			onRestart: function () {
				if (pendingResult) hideWinForm();
			}
		});
		game.run();

		$('save-score').addEventListener('submit', function (e) {
			e.preventDefault();
			if (!pendingResult) return;
			var name = $('player-name').value.trim().slice(0, 16) || 'Anonymous';
			try { localStorage.setItem(NAME_KEY, name); } catch (err) { /* ignore */ }
			var index = Leaderboard.add({
				name: name,
				time: Math.round(pendingResult.time * 100) / 100,
				accuracy: pendingResult.accuracy,
				date: new Date().toLocaleDateString()
			});
			render(index);
			hideWinForm();
		});

		$('skip-score').addEventListener('click', function () { hideWinForm(); });

		$('play-again').addEventListener('click', function () {
			hideWinForm();
			game.restart();
		});

		$('restart-btn').addEventListener('click', function (e) {
			e.preventDefault();
			hideWinForm();
			game.restart();
			canvas.focus();
		});

		$('clear-board').addEventListener('click', function (e) {
			e.preventDefault();
			if (confirm('Clear all saved scores on this device?')) {
				Leaderboard.clear();
				render();
			}
		});

		// Touch / mouse buttons for phones and tablets
		function hold(id, dir) {
			var el = $(id);
			function down(e) { e.preventDefault(); game.setTouch(dir, true); }
			function up(e) { e.preventDefault(); game.setTouch(dir, false); }
			el.addEventListener('pointerdown', down);
			el.addEventListener('pointerup', up);
			el.addEventListener('pointerleave', up);
			el.addEventListener('pointercancel', up);
		}
		hold('touch-left', 'left');
		hold('touch-right', 'right');
		$('touch-fire').addEventListener('pointerdown', function (e) {
			e.preventDefault();
			game.fire();
		});

		render();
	});
})();
