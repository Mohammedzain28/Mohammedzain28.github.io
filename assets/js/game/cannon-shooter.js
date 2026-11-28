/*
	Cannon Shooter — browser version.
	A JavaScript port of the original Pygame game (downloads/cannon_shooter.py).
	The same five classes are used: Cannon, Ball, Target, FloatingText, Game.
*/
(function () {
	'use strict';

	// ---- Settings (same values as the Python version) ----
	var SCREEN_W = 800, SCREEN_H = 600;
	var FPS = 60;
	var STEP = 1000 / FPS;

	var CANNON_SPEED = 6;
	var BALL_SPEED = 9;
	var TARGET_SPEED = 5;
	var TARGET_RADIUS = 22;
	var POINTS_PER_HIT = 10;
	var WIN_SCORE = 100;
	var NUM_TARGETS = 3;

	var SKY_COLOR = 'rgb(135,190,255)';
	var GROUND_COLOR = 'rgb(140,195,120)';
	var CANNON_COLOR = 'rgb(90,90,110)';
	var BALL_COLOR = 'rgb(139,0,0)';
	var TARGET_COLOR = 'rgb(235,70,70)';
	var TEXT_COLOR = '#ffffff';

	function randInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
	function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

	// ==================================================================
	// CLASS 1: Cannon
	// ==================================================================
	function Cannon(x, y) {
		this.x = x;
		this.y = y;
		this.width = 50;
		this.height = 40;
	}
	Cannon.prototype.move = function (direction) {
		this.x += CANNON_SPEED * direction;
		this.x = Math.max(0, Math.min(SCREEN_W - this.width, this.x));
	};
	Cannon.prototype.fire = function () {
		return new Ball(this.x + this.width / 2, this.y);
	};
	Cannon.prototype.draw = function (ctx) {
		ctx.fillStyle = CANNON_COLOR;
		ctx.fillRect(this.x, this.y, this.width, this.height);
		ctx.beginPath();
		ctx.arc(this.x + this.width / 2, this.y, 16, 0, Math.PI * 2);
		ctx.fill();
	};

	// ==================================================================
	// CLASS 2: Ball
	// ==================================================================
	function Ball(x, y) {
		this.x = x;
		this.y = y;
	}
	Ball.RADIUS = 8;
	Ball.prototype.update = function () { this.y -= BALL_SPEED; };
	Ball.prototype.isOffScreen = function () { return this.y < 0; };
	Ball.prototype.draw = function (ctx) {
		ctx.fillStyle = BALL_COLOR;
		ctx.beginPath();
		ctx.arc(this.x, this.y, Ball.RADIUS, 0, Math.PI * 2);
		ctx.fill();
	};
	Ball.prototype.hits = function (target) {
		var distance = Math.hypot(this.x - target.x, this.y - target.y);
		return distance < Ball.RADIUS + target.radius;
	};

	// ==================================================================
	// CLASS 3: Target
	// ==================================================================
	function Target(x, y, direction) {
		this.x = x;
		this.y = y;
		this.direction = direction || 1;
		this.radius = TARGET_RADIUS;
	}
	Target.prototype.update = function () {
		this.x += TARGET_SPEED * this.direction;
		// Point the direction away from the wall (instead of flipping it),
		// so a target spawned right on the edge can't get stuck jittering.
		if (this.x <= this.radius) this.direction = 1;
		else if (this.x >= SCREEN_W - this.radius) this.direction = -1;
	};
	Target.prototype.respawn = function () {
		this.x = randInt(this.radius, SCREEN_W - this.radius);
		this.y = randInt(60, 220);
	};
	Target.prototype.draw = function (ctx) {
		ctx.fillStyle = TARGET_COLOR;
		ctx.beginPath();
		ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
		ctx.fill();
	};

	// ==================================================================
	// CLASS 4: FloatingText
	// ==================================================================
	function FloatingText(x, y, text, lifetime) {
		this.x = x;
		this.y = y;
		this.text = text || '+10';
		this.timer = lifetime || 30;
	}
	FloatingText.prototype.update = function () {
		this.y -= 1;
		this.timer -= 1;
	};
	FloatingText.prototype.isFinished = function () { return this.timer <= 0; };
	FloatingText.prototype.draw = function (ctx) {
		ctx.fillStyle = TEXT_COLOR;
		ctx.font = '22px Arial, sans-serif';
		ctx.textBaseline = 'top';
		ctx.textAlign = 'left';
		ctx.fillText(this.text, this.x - 10, this.y);
	};

	// ==================================================================
	// CLASS 5: Game
	// ==================================================================
	function Game(canvas, options) {
		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		canvas.width = SCREEN_W;
		canvas.height = SCREEN_H;

		this.options = options || {};
		this.keys = {};
		this.touch = { left: false, right: false };
		this.started = false;
		this.paused = false;
		this.lastTime = 0;
		this.accumulator = 0;

		this.reset();
		if (this.options.input !== false) this.bindInput();
	}

	Game.prototype.reset = function () {
		this.cannon = new Cannon(SCREEN_W / 2 - 25, SCREEN_H - 60);
		this.balls = [];
		this.targets = [];
		for (var i = 0; i < NUM_TARGETS; i++) {
			this.targets.push(new Target(randInt(50, SCREEN_W - 50), randInt(60, 220), choice([-1, 1])));
		}
		this.floatingTexts = [];
		this.score = 0;
		this.gameWon = false;
		this.frames = 0;       // frames played, used for the timer
		this.shots = 0;
		this.hits = 0;
		this.paused = false;
		this.notify();
	};

	Game.prototype.elapsedSeconds = function () { return this.frames / FPS; };

	Game.prototype.notify = function () {
		if (this.options.onUpdate) this.options.onUpdate(this.stats());
	};

	Game.prototype.stats = function () {
		return {
			score: this.score,
			time: this.elapsedSeconds(),
			shots: this.shots,
			hits: this.hits,
			accuracy: this.shots ? Math.round((this.hits / this.shots) * 100) : 0,
			won: this.gameWon
		};
	};

	Game.prototype.fire = function () {
		if (!this.started) { this.start(); return; }
		if (this.gameWon || this.paused) return;
		this.balls.push(this.cannon.fire());
		this.shots++;
		this.notify();
	};

	Game.prototype.start = function () {
		this.started = true;
		this.canvas.focus();
	};

	Game.prototype.togglePause = function () {
		if (!this.started || this.gameWon) return;
		this.paused = !this.paused;
	};

	Game.prototype.restart = function () {
		this.reset();
		this.started = true;
		if (this.options.onRestart) this.options.onRestart();
	};

	Game.prototype.bindInput = function () {
		var self = this;
		var GAME_KEYS = ['ArrowLeft', 'ArrowRight', ' ', 'Spacebar'];

		function typing(e) {
			var t = e.target;
			return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
		}

		window.addEventListener('keydown', function (e) {
			if (typing(e)) return;
			if (GAME_KEYS.indexOf(e.key) !== -1) e.preventDefault();
			self.keys[e.key] = true;

			if ((e.key === ' ' || e.key === 'Spacebar') && !e.repeat) self.fire();
			if ((e.key === 'r' || e.key === 'R') && self.gameWon) self.restart();
			if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') self.togglePause();
			if (e.key === 'Enter' && !self.started) self.start();
		});
		window.addEventListener('keyup', function (e) { self.keys[e.key] = false; });
		window.addEventListener('blur', function () {
			self.keys = {};
			if (self.started && !self.gameWon) self.paused = true;
		});

		this.canvas.addEventListener('pointerdown', function () {
			if (!self.started) self.start();
			else if (self.paused) self.paused = false;
			else if (self.gameWon) self.restart();
		});
	};

	// Called by the on-screen touch buttons
	Game.prototype.setTouch = function (dir, pressed) { this.touch[dir] = pressed; };

	Game.prototype.update = function () {
		if (!this.started || this.paused || this.gameWon) return;

		this.frames++;

		if (this.keys.ArrowLeft || this.touch.left) this.cannon.move(-1);
		if (this.keys.ArrowRight || this.touch.right) this.cannon.move(1);

		var i;
		for (i = 0; i < this.balls.length; i++) this.balls[i].update();
		this.balls = this.balls.filter(function (b) { return !b.isOffScreen(); });

		for (i = 0; i < this.targets.length; i++) this.targets[i].update();

		this.checkCollisions();

		for (i = 0; i < this.floatingTexts.length; i++) this.floatingTexts[i].update();
		this.floatingTexts = this.floatingTexts.filter(function (t) { return !t.isFinished(); });

		if (this.score >= WIN_SCORE) {
			this.gameWon = true;
			if (this.options.onWin) this.options.onWin(this.stats());
		}

		if (this.frames % 6 === 0 || this.gameWon) this.notify();
	};

	Game.prototype.checkCollisions = function () {
		var remaining = [];
		for (var i = 0; i < this.balls.length; i++) {
			var ball = this.balls[i];
			var hit = false;
			for (var j = 0; j < this.targets.length; j++) {
				var target = this.targets[j];
				if (ball.hits(target)) {
					this.score += POINTS_PER_HIT;
					this.hits++;
					this.floatingTexts.push(new FloatingText(target.x, target.y));
					target.respawn();
					hit = true;
					break; // one ball can only score once
				}
			}
			if (!hit) remaining.push(ball);
		}
		this.balls = remaining;
	};

	Game.prototype.drawCentered = function (text, y, font, color) {
		var ctx = this.ctx;
		ctx.font = font;
		ctx.fillStyle = color;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		ctx.fillText(text, SCREEN_W / 2, y);
	};

	Game.prototype.drawOverlay = function () {
		this.ctx.fillStyle = 'rgba(0,0,0,0.63)';
		this.ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
	};

	Game.prototype.draw = function () {
		var ctx = this.ctx, i;

		ctx.fillStyle = SKY_COLOR;
		ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
		ctx.fillStyle = GROUND_COLOR;
		ctx.fillRect(0, SCREEN_H - 40, SCREEN_W, 40);

		this.cannon.draw(ctx);
		for (i = 0; i < this.balls.length; i++) this.balls[i].draw(ctx);
		for (i = 0; i < this.targets.length; i++) this.targets[i].draw(ctx);
		for (i = 0; i < this.floatingTexts.length; i++) this.floatingTexts[i].draw(ctx);

		ctx.font = 'bold 32px Arial, sans-serif';
		ctx.fillStyle = TEXT_COLOR;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		ctx.fillText('Score: ' + this.score, 15, 15);

		ctx.textAlign = 'right';
		ctx.font = 'bold 24px Arial, sans-serif';
		ctx.fillText(this.elapsedSeconds().toFixed(1) + 's', SCREEN_W - 15, 20);

		if (!this.started) {
			this.drawOverlay();
			this.drawCentered('CANNON SHOOTER', 200, 'bold 60px Arial, sans-serif', 'rgb(255,215,0)');
			this.drawCentered('Press SPACE or tap to start', 290, 'bold 32px Arial, sans-serif', TEXT_COLOR);
			this.drawCentered('← → move    SPACE fire    P pause', 345, '22px Arial, sans-serif', TEXT_COLOR);
		} else if (this.gameWon) {
			this.drawOverlay();
			this.drawCentered('YOU WIN!', 210, 'bold 60px Arial, sans-serif', 'rgb(255,215,0)');
			var s = this.stats();
			this.drawCentered('Time: ' + s.time.toFixed(2) + 's   Accuracy: ' + s.accuracy + '%', 285, '26px Arial, sans-serif', TEXT_COLOR);
			this.drawCentered('Press R to play again', 330, 'bold 32px Arial, sans-serif', TEXT_COLOR);
		} else if (this.paused) {
			this.drawOverlay();
			this.drawCentered('PAUSED', 230, 'bold 60px Arial, sans-serif', TEXT_COLOR);
			this.drawCentered('Press P or tap to resume', 305, '26px Arial, sans-serif', TEXT_COLOR);
		}
	};

	// Fixed 60-updates-per-second loop, so the game runs at the same speed
	// as the Pygame version even on 120Hz/144Hz screens.
	Game.prototype.run = function () {
		var self = this;
		function frame(now) {
			if (!self.lastTime) self.lastTime = now;
			self.accumulator += Math.min(now - self.lastTime, 250);
			self.lastTime = now;
			while (self.accumulator >= STEP) {
				self.update();
				self.accumulator -= STEP;
			}
			self.draw();
			requestAnimationFrame(frame);
		}
		requestAnimationFrame(frame);
	};

	window.CannonShooter = { Game: Game, WIN_SCORE: WIN_SCORE };
})();
