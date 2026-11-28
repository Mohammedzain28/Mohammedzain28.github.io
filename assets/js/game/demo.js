/*
	Home page "attract mode": a small AI plays the game in the preview canvas.
	It aims the cannon at whichever target it can reach first and fires
	when a ball would line up.
*/
(function () {
	'use strict';

	document.addEventListener('DOMContentLoaded', function () {
		var canvas = document.getElementById('demo-canvas');
		if (!canvas || !window.CannonShooter) return;

		var game = new window.CannonShooter.Game(canvas, {
			input: false,
			onWin: function () { setTimeout(function () { game.restart(); }, 2500); }
		});
		game.started = true;

		var cooldown = 0;
		var originalUpdate = game.update;

		game.update = function () {
			if (!this.gameWon) {
				var cannonX = this.cannon.x + this.cannon.width / 2;
				var best = null, bestDist = Infinity;

				// Predict where each target will be when a ball reaches its height
				this.targets.forEach(function (t) {
					var frames = (game.cannon.y - t.y) / 9;
					var px = t.x + 5 * t.direction * frames;
					if (px < t.radius || px > 800 - t.radius) return;
					var d = Math.abs(px - cannonX);
					if (d < bestDist) { bestDist = d; best = px; }
				});

				this.touch.left = best !== null && best < cannonX - 4;
				this.touch.right = best !== null && best > cannonX + 4;

				if (cooldown > 0) cooldown--;
				if (best !== null && bestDist < 14 && cooldown === 0) {
					this.balls.push(this.cannon.fire());
					this.shots++;
					cooldown = 14;
				}
			}
			originalUpdate.call(this);
		};

		game.run();
	});
})();
